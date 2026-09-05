# Contact Form Security Setup Guide

## Full Spam Protection Stack (Free, First-Party)

Your contact form now has 4 layers of protection:

| Layer | What It Catches | Cost |
|-------|----------------|:----:|
| 1. Cloudflare Turnstile | Bots (CAPTCHA) | Free |
| 2. Honeypot | Lazy bots (hidden field) | Free |
| 3. Per-IP rate limit | Flood from one IP (3/hour) | Free |
| 4. Per-email rate limit | IP rotation spam (2/hour) | Free |

## Setup Steps (3 steps, ~5 minutes)

### Step 1: Get Cloudflare Turnstile Keys

1. Go to: **https://dash.cloudflare.com** → **Turnstile** (left sidebar)
2. Click **"Add site"**
3. Enter:
   - Site name: `QREndlessPro Contact Form`
   - Domain: `qrendless.pro`
   - Widget mode: **Managed** (recommended)
4. Click **"Create"**
5. Copy both keys:
   - **Site Key** (public — starts with `0x4...`)
   - **Secret Key** (private — starts with `0x...`)

### Step 2: Add Environment Variables

#### In your `.env` file (for local development):
```
NEXT_PUBLIC_TURNSTILE_SITE_KEY=0x4your_site_key_here
```

#### In Cloudflare Pages (for production):
1. Go to: **Cloudflare Dashboard** → `qrendless.pro` → **Workers & Pages** → `qrendless-app`
2. Go to **Settings** → **Environment variables**
3. Add:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = your Site Key (public)
   - `TURNSTILE_SECRET_KEY` = your Secret Key (private)
4. Click **Save**

### Step 3: Run D1 Migration

#### Option A: Via Cloudflare Dashboard (easiest)
1. Go to: **Cloudflare Dashboard** → **Workers & Pages** → **D1** → `qrendless-db`
2. Click **"Query"** tab
3. Paste the contents of `cloudflare/d1-migration.sql`
4. Click **"Run"**
5. If you see "duplicate column name" — that's fine, the column already exists

#### Option B: Via CLI
```bash
npx wrangler d1 execute qrendless-db --remote --file=cloudflare/d1-migration.sql
```

## How It Works

### When a user submits the contact form:

```
1. User fills form + completes Turnstile widget
   ↓
2. Frontend sends: name, email, message, honeypot, turnstileToken
   ↓
3. Backend (contact.ts) checks:
   ├── Honeypot filled? → Silently accept (bot detected)
   ├── Turnstile token valid? → 403 if invalid
   ├── IP submitted 3+ times in last hour? → 429 rate limited
   ├── Email submitted 2+ times in last hour? → 429 rate limited
   ├── Input valid? → 400 if invalid
   └── All checks pass → Save to D1 + send email notification
```

### Rate Limiting Details

| Check | Limit | Window | Response |
|-------|:-----:|:------:|:--------:|
| Per-IP | 3 submissions | 1 hour | 429 Too Many Requests |
| Per-Email | 2 submissions | 1 hour | 429 Too Many Requests |
| Turnstile | 1 verification | Per submission | 403 if failed |
| Honeypot | Always checked | Per submission | Silent accept if triggered |

### Optional: Cloudflare Edge Rate Limiting (Layer 0)

For even faster protection (blocks before request reaches your code):

1. Go to: **Cloudflare Dashboard** → `qrendless.pro` → **Security** → **WAF** → **Rate limiting rules**
2. Click **"Create rule"**
3. Set:
   - **Rule name**: `Contact form rate limit`
   - **If**: `URI Path` equals `/api/contact`
   - **When**: Requests exceed `5` per `1 minute` (per IP)
   - **Then**: `Block` for `1 hour`
4. Save

This is your 1 free rate limit rule on the Free plan.

## Verification

After setup, test your contact form:

1. Submit normally → should work (200)
2. Submit 4 times quickly → 4th should get 429 (rate limited)
3. Submit without Turnstile → should get 400 (security check required)

## Troubleshooting

### Turnstile not showing?
- Check `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set in `.env`
- Check the script loads (browser console should show Turnstile)
- If no key is set, Turnstile is skipped (honeypot + rate limits still protect)

### Rate limit not working?
- Run the D1 migration (Step 3 above)
- Check `ip_address` column exists in the database
- Check indexes are created

### 429 errors for legitimate users?
- The limits are: 3/hour per IP, 2/hour per email
- These are generous — a real person rarely submits more than once
- If needed, increase the constants in `functions/api/contact.ts`
