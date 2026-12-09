#!/usr/bin/env python3
"""Deep dead-link audit of https://qrendless.pro/ — mimics deadlinkchecker.com.

Crawl: homepage + all sitemap URLs + all internal links found (BFS).
Check: every unique link (a href, img src, link href, og:image) with real GET.
Dead: HTTP >= 400, timeout, connection error. One retry for 429/5xx/timeout.
Output: /home/z/my-project/audit-reports/deadlink-audit.json + console summary.
"""
import html as html_mod
import json
import re
import sys
import time
import urllib.parse as up
import xml.etree.ElementTree as ET
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
HDRS = {"User-Agent": UA, "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9"}
SITE = "https://qrendless.pro/"
OWN = {"qrendless.pro", "www.qrendless.pro"}
MAX_PAGES = 4000
TIMEOUT = 20

session_local = requests.Session()
session_local.headers.update(HDRS)

A_RE = re.compile(r'<a\b[^>]*?href=["\']([^"\']+)["\']', re.I)
IMG_RE = re.compile(r'<img\b[^>]*?(?:data-src=["\']([^"\']+)["\']|src=["\']([^"\']+)["\'])', re.I)
LINK_TAG_RE = re.compile(r'<link\b[^>]*>', re.I)
LINK_HREF_RE = re.compile(r'href=["\']([^"\']+)["\']', re.I)
LINK_REL_RE = re.compile(r'rel=["\']([^"\']+)["\']', re.I)
# rel=preconnect / rel=dns-prefetch are resource HINTS, not links — the bare
# hosts (fonts.googleapis.com, fonts.gstatic.com, googletagmanager.com,
# static.cloudflareinsights.com) 404/timeout when fetched directly. Dead-link
# checkers must never test them.
SKIP_LINK_RELS = ('preconnect', 'dns-prefetch', 'modulepreload')
META_RE = re.compile(r'<meta\b[^>]*?(?:property|name)=["\'](?:og:image|twitter:image(?:src)?)["\'][^>]*?content=["\']([^"\']+)["\']', re.I)
META_REV_RE = re.compile(r'<meta\b[^>]*?content=["\']([^"\']+)["\'][^>]*?(?:property|name)=["\'](?:og:image|twitter:image(?:src)?)["\']', re.I)
TITLE_RE = re.compile(r'<title[^>]*>(.*?)</title>', re.I | re.S)

SKIP_SCHEMES = ("mailto:", "tel:", "sms:", "javascript:", "data:", "blob:", "intent:", "ftp:")


def norm(url, base):
    try:
        url = up.urljoin(base, url.strip())
    except Exception:
        return None
    if url.lower().startswith(SKIP_SCHEMES):
        return None
    p = up.urlsplit(url)
    if p.scheme not in ("http", "https"):
        return None
    if not p.netloc:
        return None
    # strip fragment
    return up.urlunsplit((p.scheme, p.netloc, p.path, p.query, ""))


def is_own(url):
    try:
        host = (up.urlsplit(url).netloc or "").lower().split(":")[0]
        return host in OWN
    except Exception:
        return False


def fetch(url, timeout=TIMEOUT):
    """GET with redirect chain capture. Returns dict."""
    try:
        r = session_local.get(url, timeout=timeout, stream=True, allow_redirects=True)
        # read tiny chunk to force completion status, then close
        try:
            next(r.iter_content(1024), b"")
        except Exception:
            pass
        return {"ok": r.status_code < 400, "status": r.status_code,
                "final": r.url, "redirected": str(r.url) != url}
    except requests.exceptions.Timeout:
        return {"ok": False, "status": None, "err": "timeout", "final": url, "redirected": False}
    except requests.exceptions.SSLError as e:
        return {"ok": False, "status": None, "err": "ssl: %s" % str(e)[:120], "final": url, "redirected": False}
    except requests.exceptions.ConnectionError as e:
        return {"ok": False, "status": None, "err": "conn: %s" % str(e)[:120], "final": url, "redirected": False}
    except Exception as e:
        return {"ok": False, "status": None, "err": "%s: %s" % (type(e).__name__, str(e)[:120]), "final": url, "redirected": False}


def check_url(url, kind):
    r = fetch(url)
    if not r["ok"] and r["status"] is not None and r["status"] in (429, 500, 502, 503, 504):
        time.sleep(2.5)
        r = fetch(url)  # one retry for rate-limit/server flake
    return (url, kind, r)


def sitemap_urls(sm_url):
    out = []
    try:
        r = session_local.get(sm_url, timeout=TIMEOUT)
        if r.status_code != 200:
            print("  sitemap %s -> HTTP %s" % (sm_url, r.status_code))
            return out
        root = ET.fromstring(r.content)
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        if root.tag.endswith("sitemapindex"):
            for loc in root.findall(".//s:sitemap/s:loc", ns):
                out.extend(sitemap_urls(loc.text.strip()))
        else:
            for loc in root.findall(".//s:url/s:loc", ns):
                out.append(loc.text.strip())
    except Exception as e:
        print("  sitemap parse fail %s: %s" % (sm_url, str(e)[:100]))
    return out


def main():
    t0 = time.time()
    pages = {}          # url -> title
    links = defaultdict(set)   # target url -> {(kind, source page)}
    to_crawl = [SITE]
    seen_crawl = set()

    # robots.txt sitemap declarations
    robots = session_local.get("https://qrendless.pro/robots.txt", timeout=TIMEOUT)
    smaps = re.findall(r"Sitemap:\s*(\S+)", robots.text, re.I)
    print("robots.txt sitemaps: %s" % smaps)
    for s in smaps:
        to_crawl.extend(u for u in sitemap_urls(s) if is_own(u))
    # also the type sitemap convention
    for extra in ("https://qrendless.pro/type-sitemap.xml",
                  "https://qrendless.pro/sitemap-0.xml"):
        to_crawl.extend(u for u in sitemap_urls(extra) if is_own(u))

    to_crawl = list(dict.fromkeys(to_crawl))
    print("seed pages (sitemap): %d" % len(to_crawl))

    # ---- crawl phase ----
    queue = list(to_crawl)
    crawled = 0
    while queue and len(seen_crawl) < MAX_PAGES:
        batch = []
        while queue and len(batch) < 10:
            u = queue.pop(0)
            if u in seen_crawl:
                continue
            seen_crawl.add(u)
            batch.append(u)
        if not batch:
            break

        def grab(u):
            r = fetch(u, timeout=25)
            html = ""
            if r["ok"] and r["status"] == 200:
                try:
                    rr = session_local.get(u, timeout=25)
                    html = rr.text
                except Exception:
                    pass
            return u, r, html

        with ThreadPoolExecutor(max_workers=10) as ex:
            futs = {ex.submit(grab, u): u for u in batch}
            for fut in as_completed(futs):
                u, r, html = fut.result()
                crawled += 1
                if r["ok"] and r["status"] == 200 and html:
                    m = TITLE_RE.search(html)
                    pages[u] = (m.group(1)[:80] if m else "(no title)").strip()
                    html = html_mod.unescape(html)  # &amp; -> & inside href attrs
                    for kind, pat in (("a", A_RE), ("img", IMG_RE),
                                      ("meta", META_RE), ("meta2", META_REV_RE)):
                        for mm in pat.findall(html):
                            raw = mm if isinstance(mm, str) else next(x for x in mm if x)
                            t = norm(raw, u)
                            if t and not t.startswith(SKIP_SCHEMES):
                                links[t].add((kind, u))
                                if is_own(t) and kind == "a":
                                    if t not in seen_crawl:
                                        queue.append(t)
                    # <link> tags: skip resource hints (preconnect/dns-prefetch)
                    for tag in LINK_TAG_RE.findall(html):
                        rel_m = LINK_REL_RE.search(tag)
                        rel = (rel_m.group(1) if rel_m else "").lower()
                        if any(s in rel for s in SKIP_LINK_RELS):
                            continue
                        href_m = LINK_HREF_RE.search(tag)
                        if href_m:
                            t = norm(href_m.group(1), u)
                            if t and not t.startswith(SKIP_SCHEMES):
                                links[t].add(("link", u))
                elif r["status"] and r["status"] >= 400:
                    print("  [CRAWL-DEAD] %s -> %s (from seed)" % (u, r["status"]))
        if crawled % 200 == 0:
            print("  crawled %d, queue %d, unique links %d, %.0fs"
                  % (crawled, len(queue), len(links), time.time() - t0))

    print("CRAWL DONE: pages=%d unique-urls=%d (%.0fs)" % (crawled, len(links), time.time() - t0))

    # ---- check phase ----
    results = {}
    lock_i = [0]
    with ThreadPoolExecutor(max_workers=6) as ex:
        futs = []
        for url, srcs in links.items():
            kind = sorted({k for k, _ in srcs})[0]
            futs.append(ex.submit(check_url, url, kind))
        for fut in as_completed(futs):
            url, kind, r = fut.result()
            results[url] = {"kind": kind, "ok": r["ok"], "status": r["status"],
                            "err": r.get("err"), "final": r.get("final"),
                            "redirected": r.get("redirected"),
                            "sources": sorted({s for _, s in links[url]})}
            lock_i[0] += 1
            if lock_i[0] % 300 == 0:
                print("  checked %d/%d (%.0fs)" % (lock_i[0], len(links), time.time() - t0))

    dead = {u: v for u, v in results.items() if not v["ok"]}
    redir = {u: v for u, v in results.items() if v["ok"] and v["redirected"]}

    out = {
        "generated": time.strftime("%Y-%m-%d %H:%M:%S"),
        "pages_crawled": crawled,
        "pages_with_title": len(pages),
        "unique_urls_checked": len(results),
        "dead_count": len(dead),
        "redirect_count": len(redir),
        "dead": dead,
        "redirects": redir,
        "titles": pages,
    }
    with open("/home/z/my-project/audit-reports/deadlink-audit.json", "w") as f:
        json.dump(out, f, indent=1)

    # ---- summary ----
    print("\n===== SUMMARY =====")
    print("pages crawled: %d | unique urls: %d" % (crawled, len(results)))
    by_status = defaultdict(int)
    for v in dead.values():
        by_status[v["status"] or v.get("err") or "ERR"] += 1
    print("DEAD: %d — by status: %s" % (len(dead), dict(by_status)))
    for u, v in sorted(dead.items(), key=lambda x: (str(x[1]["status"]), x[0])):
        srcs = v["sources"]
        print("  [%s] %s\n        refs: %s" % (v["status"] or v.get("err"), u, "; ".join(srcs[:3]) + (" (+%d more)" % (len(srcs) - 3) if len(srcs) > 3 else "")))
    print("\nREDIRECTS (ok but moved): %d" % len(redir))
    for u, v in sorted(redir.items())[:40]:
        print("  %s -> %s [%s]" % (u, v["final"], v["status"]))
    print("\nsaved: audit-reports/deadlink-audit.json  (%.0fs total)" % (time.time() - t0))


if __name__ == "__main__":
    main()
