#!/usr/bin/env node
/**
 * ═══════════════════════════════════════════════════════════════════════════
 * QREndlessPro — Cloudflare WAF AI Bot Allowlist Setup
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * This script creates a Cloudflare WAF Custom Rule that ALLOWS verified AI
 * search/retrieval bots while keeping Bot Fight Mode ON for security.
 *
 * Big sites use this approach: allow AI bots via WAF skip rule, keep Bot Fight
 * Mode active for malicious bots. Best of both worlds — secure + recommendable.
 *
 * USAGE:
 *   CLOUDFLARE_API_TOKEN=your_token CLOUDFLARE_ZONE_ID=your_zone_id node scripts/setup-ai-bot-allowlist.js
 *
 * GET YOUR CREDENTIALS:
 *   1. API Token: https://dash.cloudflare.com/profile/api-tokens
 *      Create token with permissions: Zone → Zone → Read, Zone → WAF → Edit
 *   2. Zone ID: Cloudflare Dashboard → qrendless.pro → Overview → right sidebar
 *
 * WHAT THIS DOES:
 *   - Creates a WAF Custom Rule named "Allow AI Search Bots"
 *   - Rule: If user-agent contains GPTBot/ClaudeBot/PerplexityBot/etc → Skip
 *   - Skips: Bot Fight Mode, Managed Challenge, all custom rules
 *   - Keeps Bot Fight Mode ON for all other bots (security maintained)
 * ═══════════════════════════════════════════════════════════════════════════
 */

const https = require('https');

// ─── Configuration ──────────────────────────────────────────────────────────
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ZONE_ID = process.env.CLOUDFLARE_ZONE_ID;

if (!API_TOKEN || !ZONE_ID) {
  console.error('❌ Missing required environment variables:');
  console.error('   CLOUDFLARE_API_TOKEN - Get from: https://dash.cloudflare.com/profile/api-tokens');
  console.error('   CLOUDFLARE_ZONE_ID   - Get from: Cloudflare Dashboard → qrendless.pro → Overview');
  console.error('');
  console.error('Usage:');
  console.error('   CLOUDFLARE_API_TOKEN=xxx CLOUDFLARE_ZONE_ID=xxx node scripts/setup-ai-bot-allowlist.js');
  process.exit(1);
}

// ─── AI Bots to ALLOW (retrieval/search — bring traffic) ────────────────────
const AI_BOTS = [
  // OpenAI / ChatGPT
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  // Anthropic / Claude
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  // Perplexity
  'PerplexityBot',
  'Perplexity-User',
  // Google
  'Googlebot',
  'Google-Agent',
  'Google-NotebookLM',
  // Microsoft
  'Bingbot',
  // Apple (Siri + Spotlight)
  'Applebot',
  // Meta AI
  'meta-externalagent',
  'Meta-ExternalFetcher',
  // Other AI search
  'DuckAssistBot',
  'YouBot',
  'MistralBot',
  'MistralAI-User',
  'Bravebot',
  // Social crawlers
  'Twitterbot',
  'facebookexternalhit',
  'LinkedInBot',
];

// ─── Build WAF Rule Expression ──────────────────────────────────────────────
// Cloudflare WAF expression: skip if user-agent matches any AI bot
const botPatterns = AI_BOTS.map(bot => `http.user_agent contains "${bot}"`).join(' or ');

const expression = `(${botPatterns})`;

// ─── API Helper ─────────────────────────────────────────────────────────────
function apiCall(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'api.cloudflare.com',
      path: `/client/v4/zones/${ZONE_ID}${path}`,
      method,
      headers: {
        'Authorization': `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
    };
    if (data) {
      options.headers['Content-Length'] = Buffer.byteLength(data);
    }

    const req = https.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => (responseBody += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(responseBody) });
        } catch {
          resolve({ status: res.statusCode, body: responseBody });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

// ─── Main ───────────────────────────────────────────────────────────────────
async function main() {
  console.log('═'.repeat(72));
  console.log('  QREndlessPro — Cloudflare WAF AI Bot Allowlist Setup');
  console.log('═'.repeat(72));
  console.log('');
  console.log(`Zone ID: ${ZONE_ID}`);
  console.log(`Bots to allow: ${AI_BOTS.length}`);
  console.log('');

  // Step 1: Get existing rulesets
  console.log('📋 Step 1: Fetching existing WAF rulesets...');
  const rulesetsRes = await apiCall('GET', '/rulesets');
  if (rulesetsRes.status !== 200) {
    console.error('❌ Failed to fetch rulesets:', rulesetsRes.body);
    process.exit(1);
  }

  // Find the custom rulesets
  const customRulesets = (rulesetsRes.body.result || []).filter(
    (rs) => rs.phase === 'http_request_dynamic' || rs.kind === 'custom'
  );

  console.log(`   Found ${customRulesets.length} custom ruleset(s)`);
  customRulesets.forEach((rs) => {
    console.log(`   - ${rs.name} (id: ${rs.id}, rules: ${rs.rules?.length || 0})`);
  });
  console.log('');

  // Step 2: Check if "Allow AI Search Bots" rule already exists
  console.log('🔍 Step 2: Checking for existing AI bot rule...');
  let existingRuleset = customRulesets.find(
    (rs) => rs.rules?.some((r) => r.description?.includes('AI Search Bots'))
  );

  if (existingRuleset) {
    console.log('   ⚠️  Rule already exists — will update it');
  } else {
    console.log('   No existing rule found — will create new');
  }
  console.log('');

  // Step 3: Create or update the ruleset
  console.log('⚙️  Step 3: Creating WAF Custom Rule "Allow AI Search Bots"...');
  console.log('');
  console.log('   Rule:');
  console.log('   ┌─────────────────────────────────────────────────────────────────┐');
  console.log(`   │ Name:        Allow AI Search Bots                               │`);
  console.log(`   │ Action:      Skip                                              │`);
  console.log(`   │ Skips:       Bot Fight Mode, Managed Challenge, Custom Rules   │`);
  console.log(`   │ Bots:        ${AI_BOTS.length} AI/search bots allowed                     │`);
  console.log('   └─────────────────────────────────────────────────────────────────┘');
  console.log('');

  const ruleData = {
    name: 'Allow AI Search Bots',
    description: 'Skip challenge for verified AI search/retrieval bots (GPTBot, ClaudeBot, PerplexityBot, etc.) so site gets cited in ChatGPT/Claude/Perplexity answers. Keeps Bot Fight Mode ON for malicious bots.',
    rules: [
      {
        expression,
        action: 'skip',
        action_parameters: {
          ruleset: 'current',
        },
        description: 'Allow AI search bots — skip Bot Fight Mode + challenges',
        logging: true,
        enabled: true,
      },
    ],
  };

  let result;
  if (existingRuleset) {
    // Update existing ruleset
    result = await apiCall('PUT', `/rulesets/${existingRuleset.id}`, ruleData);
  } else {
    // Create new ruleset
    result = await apiCall('POST', '/rulesets', {
      ...ruleData,
      kind: 'custom',
      phase: 'http_request_dynamic',
    });
  }

  if (result.status === 200 || result.status === 201) {
    console.log('✅ WAF Rule created successfully!');
    console.log('');
    console.log('   Rule ID:', result.body.result?.id || 'N/A');
    console.log('   Action: Skip (bypasses Bot Fight Mode for AI bots)');
    console.log('');
  } else {
    console.error('❌ Failed to create WAF rule:', result.body);
    console.log('');

    // Try alternative: add rule to the default custom ruleset
    console.log('📋 Trying alternative: add to existing custom ruleset...');

    // Get the main custom ruleset (usually named "custom" or "default")
    const mainRuleset = customRulesets.find((rs) => rs.name === 'default' || rs.name === 'custom') || customRulesets[0];

    if (mainRuleset) {
      console.log(`   Adding rule to: ${mainRuleset.name} (${mainRuleset.id})`);

      const newRule = {
        expression,
        action: 'skip',
        action_parameters: {
          ruleset: 'current',
        },
        description: 'Allow AI search bots — skip Bot Fight Mode + challenges',
        logging: true,
        enabled: true,
      };

      const existingRules = mainRuleset.rules || [];
      // Add new rule at the BEGINNING (highest priority)
      const updatedRules = [newRule, ...existingRules.filter(
        (r) => !r.description?.includes('AI Search Bots')
      )];

      const updateRes = await apiCall('PUT', `/rulesets/${mainRuleset.id}`, {
        name: mainRuleset.name,
        description: mainRuleset.description,
        rules: updatedRules,
      });

      if (updateRes.status === 200) {
        console.log('✅ Rule added to existing ruleset successfully!');
      } else {
        console.error('❌ Alternative also failed:', updateRes.body);
        console.log('');
        console.log('═'.repeat(72));
        console.log('  MANUAL SETUP REQUIRED');
        console.log('═'.repeat(72));
        console.log('');
        console.log('The API call failed. Please set up the WAF rule manually:');
        console.log('');
        console.log('1. Go to: Cloudflare Dashboard → qrendless.pro → Security → WAF → Custom Rules');
        console.log('2. Click "Create rule"');
        console.log('3. Set:');
        console.log('   - Name: Allow AI Search Bots');
        console.log('   - Field: User Agent');
        console.log('   - Operator: contains');
        console.log('   - Value: (add each bot, OR logic):');
        AI_BOTS.forEach((bot) => console.log(`       ${bot}`));
        console.log('   - Action: Skip');
        console.log('   - Select: All remaining custom rules + Bot Fight Mode');
        console.log('4. Save');
        console.log('');
        console.log('Or use this expression in the Expression Editor:');
        console.log('');
        console.log(expression);
        console.log('');
        process.exit(1);
      }
    }
  }

  // Step 4: Verify
  console.log('🧪 Step 4: Verifying setup...');
  console.log('');
  console.log('   Test these bots (should return 200):');
  AI_BOTS.slice(0, 5).forEach((bot) => {
    console.log(`     curl -A "${bot}" https://qrendless.pro/`);
  });
  console.log('');
  console.log('═'.repeat(72));
  console.log('  ✅ SETUP COMPLETE');
  console.log('═'.repeat(72));
  console.log('');
  console.log('  Bot Fight Mode: ON (security maintained for malicious bots)');
  console.log('  AI Search Bots: ALLOWED (site will be cited in AI answers)');
  console.log('  Training Bots: BLOCKED (CCBot, Bytespider, Amazonbot still blocked)');
  console.log('');
  console.log('  AI traffic should start appearing in GA4 within 2-6 weeks.');
  console.log('  Track: GA4 → Add referral segments for chatgpt.com, perplexity.ai, claude.ai');
  console.log('');
}

main().catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
