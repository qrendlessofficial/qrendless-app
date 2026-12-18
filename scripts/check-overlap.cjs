const fs = require('fs');
const raw = fs.readFileSync('/tmp/changed.txt', 'utf8').trim();
const changed = new Set(raw.split('\n').map((s) => s.replace(/^[AM?\s]+/, '').trim()).filter(Boolean));
const errs = [
  'src/app/chrome-extension/ChromeExtensionClient.tsx',
  'src/app/dummy-data-generator/DummyDataGeneratorClient.tsx',
  'src/app/lorem-ipsum-generator/LoremIpsumGeneratorClient.tsx',
  'src/app/passphrase-generator/PassphraseGeneratorClient.tsx',
  'src/app/password-generator/PasswordGeneratorClient.tsx',
  'src/app/qr-generator/[category]/[type]/page.tsx',
  'src/app/uuid-generator/UuidGeneratorClient.tsx',
  'src/app/wordpress-plugin/WordPressPluginClient.tsx',
  'src/components/qr/AdSenseFooter.tsx',
  'src/components/shared/ContactForm.tsx',
  'src/components/shared/CookieConsentBanner.tsx',
  'src/components/shared/GoogleAnalytics.tsx',
  'src/lib/converter-store.ts',
];
const overlap = errs.filter((e) => changed.has(e));
console.log('changed files total:', changed.size);
console.log('error files also modified this session:', overlap.length ? overlap : 'NONE - all pre-existing');
