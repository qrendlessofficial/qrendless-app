"""Extract category sections + tool links from CategoryMarketingSections.tsx
and emit /audit/results/category-map.json used to build INVENTORY.csv."""
import json
import re

src = open(
    "/home/z/my-project/src/components/shared/CategoryMarketingSections.tsx"
).read()

badge_re = re.compile(r"badge:\s*'([^']+)'", re.S)
chunks = badge_re.split(src)
cats = []
for i in range(1, len(chunks), 2):
    badge, body = chunks[i], chunks[i + 1]
    tm = re.search(r"title:\s*'([^']+)'", body)
    tools = re.findall(r"name:\s*'([^']+)',\s*link:\s*'([^']+)'", body)
    cats.append({
        "badge": badge,
        "title": tm.group(1) if tm else badge,
        "tools": [{"name": n, "link": l} for n, l in tools],
    })

out = "/home/z/my-project/audit/results/category-map.json"
json.dump(cats, open(out, "w"), indent=1)
for c in cats:
    print(f"{c['title']} [{len(c['tools'])}]")
