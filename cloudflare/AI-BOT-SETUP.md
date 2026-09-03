# Cloudflare AI Bot Allowlist Setup

## Problem
Cloudflare Bot Fight Mode blocks ALL bots with a JS challenge — including AI search bots (ClaudeBot, PerplexityBot, Googlebot, etc.). AI bots can't execute JavaScript, so they get 403.

## Solution: WAF Skip Rule (Big Site Approach)

Keep Bot Fight Mode **ON** for security, but create a WAF Custom Rule that **skips** the challenge for verified AI search bots.

## Quick Setup (Automated)

```bash
# Get your credentials:
# 1. API Token: https://dash.cloudflare.com/profile/api-tokens
#    Create token with: Zone → Zone → Read, Zone → WAF → Edit
# 2. Zone ID: Cloudflare Dashboard → qrendless.pro → Overview → right sidebar

# Run the setup script:
CLOUDFLARE_API_TOKEN=your_token \
CLOUDFLARE_ZONE_ID=your_zone_id \
node scripts/setup-ai-bot-allowlist.js
```

## Manual Setup (Dashboard)

If the script doesn't work, set up manually:

1. Go to: **Cloudflare Dashboard** → `qrendless.pro` → **Security** → **WAF** → **Custom Rules**
2. Click **"Create rule"**
3. Set:
   - **Name:** `Allow AI Search Bots`
   - **Field:** `User Agent`
   - **Operator:** `contains`
   - **Value:** (use Expression Editor with OR logic)
4. **Action:** `Skip`
5. **Select:** `All remaining custom rules` + `Bot Fight Mode`
6. **Save**

### WAF Expression (copy-paste into Expression Editor):

```
(http.user_agent contains "GPTBot") or (http.user_agent contains "OAI-SearchBot") or (http.user_agent contains "ChatGPT-User") or (http.user_agent contains "ClaudeBot") or (http.user_agent contains "Claude-User") or (http.user_agent contains "Claude-SearchBot") or (http.user_agent contains "PerplexityBot") or (http.user_agent contains "Perplexity-User") or (http.user_agent contains "Googlebot") or (http.user_agent contains "Google-Agent") or (http.user_agent contains "Google-NotebookLM") or (http.user_agent contains "Bingbot") or (http.user_agent contains "Applebot") or (http.user_agent contains "meta-externalagent") or (http.user_agent contains "Meta-ExternalFetcher") or (http.user_agent contains "DuckAssistBot") or (http.user_agent contains "YouBot") or (http.user_agent contains "MistralBot") or (http.user_agent contains "MistralAI-User") or (http.user_agent contains "Bravebot") or (http.user_agent contains "Twitterbot") or (http.user_agent contains "facebookexternalhit") or (http.user_agent contains "LinkedInBot")
```

## Bots Allowed (23 retrieval/search bots)

| Platform | Bots |
|----------|------|
| OpenAI/ChatGPT | GPTBot, OAI-SearchBot, ChatGPT-User |
| Anthropic/Claude | ClaudeBot, Claude-User, Claude-SearchBot |
| Perplexity | PerplexityBot, Perplexity-User |
| Google | Googlebot, Google-Agent, Google-NotebookLM |
| Microsoft | Bingbot (Copilot) |
| Apple | Applebot (Siri + Spotlight) |
| Meta | meta-externalagent, Meta-ExternalFetcher |
| Others | DuckAssistBot, YouBot, MistralBot, MistralAI-User, Bravebot |
| Social | Twitterbot, facebookexternalhit, LinkedInBot |

## Bots Still Blocked (training only)

These stay blocked by Bot Fight Mode (correct behavior):
- CCBot (Common Crawl)
- Google-Extended (training)
- Applebot-Extended (training)
- Amazonbot (training)
- Bytespider (ByteDance/TikTok)
- Webzio-Extended, PanguBot, ImagesiftBot, Diffbot, Omgilibot, Timpibot

## Verify It Works

```bash
# All should return 200 after setup:
curl -A "Googlebot" https://qrendless.pro/
curl -A "ClaudeBot" https://qrendless.pro/
curl -A "PerplexityBot" https://qrendless.pro/
curl -A "ChatGPT-User" https://qrendless.pro/
curl -A "Applebot" https://qrendless.pro/

# Training bots should return 403 (blocked):
curl -A "CCBot" https://qrendless.pro/
curl -A "Amazonbot" https://qrendless.pro/
```

## Track Results in GA4

Add referral segments for:
- `chatgpt.com` — ChatGPT traffic
- `perplexity.ai` — Perplexity traffic
- `claude.ai` — Claude traffic
- `copilot.microsoft.com` — Copilot traffic

First AI referrals appear in **2-6 weeks**.
