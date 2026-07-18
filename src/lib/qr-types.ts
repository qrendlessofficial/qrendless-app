/**
 * QREndless - QR Type Definitions
 * 39 Categories · 1469 Types · Complete Form Specifications
 *
 * Types, CATEGORIES, POPULAR_TYPE_IDS, buildUrl, escapeVCard,
 * isCategoryActive, and getActiveCategories are imported from
 * the lightweight qr-categories module (no QR_TYPES dependency).
 */

// Re-export everything from the lightweight categories module for backward compatibility
export {
  type FieldType,
  type FormField,
  type QRType,
  type QRCategory,
  CATEGORIES,
  POPULAR_TYPE_IDS,
  buildUrl,
  escapeVCard,
  isCategoryActive,
  getActiveCategories,
} from './qr-categories';

// Import what we need locally (used by QR_TYPES encodeData functions and helpers below)
import {
  POPULAR_TYPE_IDS as _POPULAR_TYPE_IDS,
  isCategoryActive as _isCategoryActive,
  buildUrl,
  escapeVCard,
} from './qr-categories';
import type { QRType, QRCategory } from './qr-categories';

// ─── ALL 1469 QR TYPES ───────────────────────────────────────────────────────
// Lazy-loaded: The 14,000+ line array is wrapped in a getter function so it is
// NOT parsed on initial page load. Only when a component actually needs the
// full type list does the array get allocated. This cuts initial bundle parse
// time significantly.

let _QR_TYPES: QRType[] | null = null;

export function getQRTypes(): QRType[] {
  if (!_QR_TYPES) {
    _QR_TYPES = [
  {
    id: 1, name: 'Website URL', description: 'Link to any website or web page', icon: '🔗',
    categoryId: 1, popular: true, filenamePrefix: 'website-url',
    formFields: [
      { name: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com', required: true, helperText: 'Enter the full URL including https://', autoComplete: 'url' },
    ],
    encodeData: (d) => d.url?.startsWith('http') ? d.url : 'https://' + d.url,
  },
{
    id: 2, name: 'Email Address', description: 'Send an email with pre-filled subject and body', icon: '📧',
    categoryId: 1, popular: true, filenamePrefix: 'email-address',
    formFields: [
      { name: 'email', label: 'Email Address', type: 'email', placeholder: 'hello@example.com', required: true, autoComplete: 'email' },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Enter email subject' },
      { name: 'body', label: 'Message Body', type: 'textarea', placeholder: 'Pre-filled email message...', maxLength: 2000 },
    ],
    encodeData: (d) => buildUrl('mailto:' + d.email, { subject: d.subject, body: d.body }),
  },
{
    id: 3, name: 'Phone Number', description: 'Dial a phone number instantly', icon: '📞',
    categoryId: 1, popular: true, filenamePrefix: 'phone-number',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567', required: true, helperText: 'Include country code (e.g., +1, +91)', autoComplete: 'tel' },
    ],
    encodeData: (d) => 'tel:' + d.phone?.replace(/[\s()-]/g, ''),
  },
{
    id: 4, name: 'SMS Message', description: 'Send a text message with pre-filled content', icon: '💬',
    categoryId: 1, filenamePrefix: 'sms-message',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567', required: true, helperText: 'Include country code' },
      { name: 'message', label: 'Message', type: 'textarea', placeholder: 'Pre-filled SMS text...', helperText: 'Max 160 characters for standard SMS', maxLength: 160 },
    ],
    encodeData: (d) => buildUrl('sms:' + d.phone?.replace(/[\s()-]/g, ''), { body: d.message }),
  },
{
    id: 5, name: 'WhatsApp', description: 'Start a WhatsApp chat with pre-filled message', icon: '💚',
    categoryId: 1, popular: true, filenamePrefix: 'whatsapp',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210', required: true, helperText: 'Include country code' },
      { name: 'message', label: 'Pre-filled Message', type: 'textarea', placeholder: 'Hello! I found you via QR code...', maxLength: 1000 },
    ],
    encodeData: (d) => { const p = d.phone?.replace(/[^0-9]/g, ''); return buildUrl('https://wa.me/' + p, { text: d.message }); },
  },
{
    id: 6, name: 'Telegram', description: 'Open a Telegram chat', icon: '✈️',
    categoryId: 1, filenamePrefix: 'telegram',
    formFields: [
      { name: 'username', label: 'Telegram Username', type: 'text', placeholder: 'username', required: true, helperText: 'Enter username without @', prefix: '@' },
    ],
    encodeData: (d) => 'https://t.me/' + d.username?.replace('@', ''),
  },
{
    id: 7, name: 'Signal', description: 'Start a Signal conversation', icon: '🔔',
    categoryId: 1, filenamePrefix: 'signal',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567', required: true, helperText: 'Include country code' },
    ],
    encodeData: (d) => 'sgnl://signal.me/#p/' + d.phone?.replace(/[^0-9+]/g, ''),
  },
{
    id: 8, name: 'Skype', description: 'Start a Skype call or chat', icon: '🔷',
    categoryId: 1, filenamePrefix: 'skype',
    formFields: [
      { name: 'username', label: 'Skype Username', type: 'text', placeholder: 'live:username', required: true },
      { name: 'action', label: 'Action', type: 'select', defaultValue: 'call', options: [{ label: 'Call', value: 'call' }, { label: 'Chat', value: 'chat' }] },
    ],
    encodeData: (d) => 'skype:' + d.username + '?' + (d.action === 'chat' ? 'chat' : 'call'),
  },
{
    id: 9, name: 'Zoom Meeting', description: 'Join a Zoom meeting directly', icon: '📹',
    categoryId: 1, filenamePrefix: 'zoom-meeting',
    formFields: [
      { name: 'meeting_url', label: 'Zoom Meeting URL', type: 'url', placeholder: 'https://zoom.us/j/123456789', required: true, helperText: 'Paste the full Zoom meeting link' },
    ],
    encodeData: (d) => d.meeting_url,
  },
{
    id: 10, name: 'Google Meet', description: 'Join a Google Meet video call', icon: '🎥',
    categoryId: 1, filenamePrefix: 'google-meet',
    formFields: [
      { name: 'meeting_url', label: 'Google Meet URL', type: 'url', placeholder: 'https://meet.google.com/abc-defg-hij', required: true },
    ],
    encodeData: (d) => d.meeting_url,
  },
{
    id: 11, name: 'Microsoft Teams', description: 'Join a Microsoft Teams meeting', icon: '🟣',
    categoryId: 1, filenamePrefix: 'microsoft-teams',
    formFields: [
      { name: 'meeting_url', label: 'Teams Meeting URL', type: 'url', placeholder: 'https://teams.microsoft.com/l/meetup/...', required: true },
    ],
    encodeData: (d) => d.meeting_url,
  },
{
    id: 12, name: 'Slack Channel', description: 'Open a Slack channel or workspace', icon: '💬',
    categoryId: 1, filenamePrefix: 'slack-channel',
    formFields: [
      { name: 'channel_url', label: 'Slack Channel URL', type: 'url', placeholder: 'https://workspace.slack.com/channels/general', required: true },
    ],
    encodeData: (d) => d.channel_url,
  },
{
    id: 13, name: 'Discord Invite', description: 'Join a Discord server', icon: '🎮',
    categoryId: 1, filenamePrefix: 'discord-invite',
    formFields: [
      { name: 'invite_url', label: 'Discord Invite Link', type: 'url', placeholder: 'https://discord.gg/invite-code', required: true },
    ],
    encodeData: (d) => d.invite_url,
  },
{
    id: 14, name: 'Viber', description: 'Start a Viber chat', icon: '🟣',
    categoryId: 1, filenamePrefix: 'viber',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567', required: true },
    ],
    encodeData: (d) => 'viber://chat?number=' + encodeURIComponent(d.phone?.replace(/[^0-9+]/g, '')),
  },

{
    id: 15, name: 'Facebook Profile', description: 'Link to a Facebook profile or page', icon: '📘',
    categoryId: 2, filenamePrefix: 'facebook-profile',
    formFields: [
      { name: 'profile_url', label: 'Facebook Profile URL', type: 'url', placeholder: 'https://facebook.com/username', required: true },
    ],
    encodeData: (d) => d.profile_url,
  },
{
    id: 16, name: 'Instagram Profile', description: 'Link to an Instagram profile', icon: '📸',
    categoryId: 2, popular: true, filenamePrefix: 'instagram-profile',
    formFields: [
      { name: 'username', label: 'Instagram Username', type: 'text', placeholder: 'username', required: true, prefix: '@' },
    ],
    encodeData: (d) => 'https://instagram.com/' + d.username?.replace('@', ''),
  },
{
    id: 17, name: 'Twitter / X', description: 'Link to an X (Twitter) profile', icon: '🐦',
    categoryId: 2, filenamePrefix: 'twitter-x',
    formFields: [
      { name: 'username', label: 'X Username', type: 'text', placeholder: 'username', required: true, prefix: '@' },
    ],
    encodeData: (d) => 'https://x.com/' + d.username?.replace('@', ''),
  },
{
    id: 18, name: 'LinkedIn Profile', description: 'Link to a LinkedIn profile', icon: '💼',
    categoryId: 2, filenamePrefix: 'linkedin-profile',
    formFields: [
      { name: 'profile_url', label: 'LinkedIn Profile URL', type: 'url', placeholder: 'https://linkedin.com/in/username', required: true },
    ],
    encodeData: (d) => d.profile_url,
  },
{
    id: 19, name: 'TikTok Profile', description: 'Link to a TikTok profile', icon: '🎵',
    categoryId: 2, filenamePrefix: 'tiktok-profile',
    formFields: [
      { name: 'username', label: 'TikTok Username', type: 'text', placeholder: 'username', required: true, prefix: '@' },
    ],
    encodeData: (d) => 'https://tiktok.com/@' + d.username?.replace('@', ''),
  },
{
    id: 20, name: 'YouTube Channel', description: 'Link to a YouTube channel or video', icon: '▶️',
    categoryId: 2, filenamePrefix: 'youtube-channel',
    formFields: [
      { name: 'channel_url', label: 'YouTube URL', type: 'url', placeholder: 'https://youtube.com/@channel', required: true },
    ],
    encodeData: (d) => d.channel_url,
  },
{
    id: 21, name: 'Pinterest Board', description: 'Link to a Pinterest board or pin', icon: '📌',
    categoryId: 2, filenamePrefix: 'pinterest-board',
    formFields: [
      { name: 'board_url', label: 'Pinterest URL', type: 'url', placeholder: 'https://pinterest.com/username/board', required: true },
    ],
    encodeData: (d) => d.board_url,
  },
{
    id: 22, name: 'Snapchat Add', description: 'Add someone on Snapchat', icon: '👻',
    categoryId: 2, filenamePrefix: 'snapchat-add',
    formFields: [
      { name: 'username', label: 'Snapchat Username', type: 'text', placeholder: 'username', required: true },
    ],
    encodeData: (d) => 'https://snapchat.com/add/' + d.username,
  },
{
    id: 23, name: 'Reddit Profile', description: 'Link to a Reddit profile or subreddit', icon: '🤖',
    categoryId: 2, filenamePrefix: 'reddit-profile',
    formFields: [
      { name: 'username', label: 'Reddit Username', type: 'text', placeholder: 'username', required: true, prefix: 'u/' },
    ],
    encodeData: (d) => 'https://reddit.com/u/' + d.username?.replace('u/', ''),
  },
{
    id: 24, name: 'Tumblr Blog', description: 'Link to a Tumblr blog', icon: '📝',
    categoryId: 2, filenamePrefix: 'tumblr-blog',
    formFields: [
      { name: 'blog_url', label: 'Tumblr Blog URL', type: 'url', placeholder: 'https://blogname.tumblr.com', required: true },
    ],
    encodeData: (d) => d.blog_url,
  },
{
    id: 25, name: 'Twitch Channel', description: 'Link to a Twitch channel', icon: '🎮',
    categoryId: 2, filenamePrefix: 'twitch-channel',
    formFields: [
      { name: 'username', label: 'Twitch Username', type: 'text', placeholder: 'username', required: true },
    ],
    encodeData: (d) => 'https://twitch.tv/' + d.username,
  },
{
    id: 26, name: 'Spotify', description: 'Link to a Spotify artist, playlist, or track', icon: '🎧',
    categoryId: 2, filenamePrefix: 'spotify',
    formFields: [
      { name: 'spotify_url', label: 'Spotify URL', type: 'url', placeholder: 'https://open.spotify.com/artist/...', required: true },
    ],
    encodeData: (d) => d.spotify_url,
  },
{
    id: 27, name: 'SoundCloud', description: 'Link to a SoundCloud track or artist', icon: '☁️',
    categoryId: 2, filenamePrefix: 'soundcloud',
    formFields: [
      { name: 'track_url', label: 'SoundCloud URL', type: 'url', placeholder: 'https://soundcloud.com/artist/track', required: true },
    ],
    encodeData: (d) => d.track_url,
  },
{
    id: 28, name: 'Medium Article', description: 'Link to a Medium article or profile', icon: '📰',
    categoryId: 2, filenamePrefix: 'medium-article',
    formFields: [
      { name: 'article_url', label: 'Medium URL', type: 'url', placeholder: 'https://medium.com/@username/article', required: true },
    ],
    encodeData: (d) => d.article_url,
  },
{
    id: 29, name: 'Substack Newsletter', description: 'Link to a Substack newsletter', icon: '📬',
    categoryId: 2, filenamePrefix: 'substack-newsletter',
    formFields: [
      { name: 'newsletter_url', label: 'Substack URL', type: 'url', placeholder: 'https://name.substack.com', required: true },
    ],
    encodeData: (d) => d.newsletter_url,
  },
{
    id: 30, name: 'Mastodon Profile', description: 'Link to a Mastodon profile', icon: '🦣',
    categoryId: 2, filenamePrefix: 'mastodon-profile',
    formFields: [
      { name: 'profile_url', label: 'Mastodon Profile URL', type: 'url', placeholder: 'https://mastodon.social/@username', required: true },
    ],
    encodeData: (d) => d.profile_url,
  },
{
    id: 31, name: 'Threads Profile', description: 'Link to a Threads profile', icon: '🧵',
    categoryId: 2, filenamePrefix: 'threads-profile',
    formFields: [
      { name: 'username', label: 'Threads Username', type: 'text', placeholder: 'username', required: true, prefix: '@' },
    ],
    encodeData: (d) => 'https://threads.net/@' + d.username?.replace('@', ''),
  },
{
    id: 32, name: 'Bluesky Profile', description: 'Link to a Bluesky profile', icon: '🦋',
    categoryId: 2, filenamePrefix: 'bluesky-profile',
    formFields: [
      { name: 'username', label: 'Bluesky Handle', type: 'text', placeholder: 'username.bsky.social', required: true },
    ],
    encodeData: (d) => 'https://bsky.app/profile/' + d.username,
  },

{
    id: 33, name: 'UPI Payment', description: 'Receive UPI payments (India)', icon: '🇮🇳',
    categoryId: 3, popular: true, filenamePrefix: 'upi-payment',
    formFields: [
      { name: 'upi_id', label: 'UPI ID', type: 'text', placeholder: 'yourname@upi', required: true, helperText: 'Your UPI ID (VPA) like name@bank' },
      { name: 'payee_name', label: 'Payee Name', type: 'text', placeholder: 'Rahul Sharma', required: true },
      { name: 'amount', label: 'Amount (₹)', type: 'number', placeholder: '500.00', helperText: 'Leave blank for any amount', min: 0 },
      { name: 'note', label: 'Transaction Note', type: 'text', placeholder: 'Payment for order #1234', maxLength: 100 },
    ],
    encodeData: (d) => buildUrl('upi://pay', { pa: d.upi_id, pn: d.payee_name, am: d.amount, tn: d.note, cu: 'INR' }),
  },
{
    id: 34, name: 'PayPal.me', description: 'Personal PayPal payment link', icon: '💳',
    categoryId: 3, filenamePrefix: 'paypal-me',
    formFields: [
      { name: 'paypal_link', label: 'PayPal.me Link', type: 'url', placeholder: 'https://paypal.me/username', required: true },
      { name: 'amount', label: 'Amount', type: 'number', placeholder: '25.00', min: 0 },
    ],
    encodeData: (d) => d.amount ? d.paypal_link + '/' + d.amount : d.paypal_link,
  },
{
    id: 35, name: 'Stripe Payment', description: 'Direct checkout link via Stripe', icon: '💜',
    categoryId: 3, filenamePrefix: 'stripe-payment',
    formFields: [
      { name: 'payment_url', label: 'Stripe Payment Link', type: 'url', placeholder: 'https://buy.stripe.com/...', required: true },
    ],
    encodeData: (d) => d.payment_url,
  },
{
    id: 36, name: 'Cash App', description: 'Pay via Cash App $cashtag', icon: '💵',
    categoryId: 3, filenamePrefix: 'cash-app',
    formFields: [
      { name: 'cashtag', label: '$Cashtag', type: 'text', placeholder: '$username', required: true, prefix: '$' },
      { name: 'amount', label: 'Amount ($)', type: 'number', placeholder: '25.00', min: 0 },
      { name: 'note', label: 'Note', type: 'text', placeholder: 'For coffee', maxLength: 100 },
    ],
    encodeData: (d) => buildUrl('https://cash.app/' + d.cashtag?.replace('$', ''), { amount: d.amount, note: d.note }),
  },
{
    id: 37, name: 'Venmo', description: 'Pay via Venmo username', icon: '💚',
    categoryId: 3, filenamePrefix: 'venmo',
    formFields: [
      { name: 'username', label: 'Venmo Username', type: 'text', placeholder: 'username', required: true, prefix: '@' },
      { name: 'amount', label: 'Amount ($)', type: 'number', placeholder: '25.00', min: 0 },
      { name: 'note', label: 'Note', type: 'text', placeholder: 'Dinner split' },
    ],
    encodeData: (d) => buildUrl('https://venmo.com/' + d.username?.replace('@', ''), { amount: d.amount, note: d.note }),
  },
{
    id: 38, name: 'Google Pay', description: 'Google Pay payment (India/UPI)', icon: '🟢',
    categoryId: 3, filenamePrefix: 'google-pay',
    formFields: [
      { name: 'upi_id', label: 'UPI ID', type: 'text', placeholder: 'name@okbank', required: true },
      { name: 'payee_name', label: 'Payee Name', type: 'text', placeholder: 'Full Name', required: true },
      { name: 'amount', label: 'Amount (₹)', type: 'number', placeholder: '500.00', min: 0 },
    ],
    encodeData: (d) => buildUrl('upi://pay', { pa: d.upi_id, pn: d.payee_name, am: d.amount, cu: 'INR' }),
  },
{
    id: 39, name: 'PhonePe', description: 'PhonePe UPI payment (India)', icon: '💜',
    categoryId: 3, filenamePrefix: 'phonepe',
    formFields: [
      { name: 'upi_id', label: 'UPI ID', type: 'text', placeholder: 'name@ybl', required: true },
      { name: 'payee_name', label: 'Payee Name', type: 'text', placeholder: 'Full Name', required: true },
      { name: 'amount', label: 'Amount (₹)', type: 'number', placeholder: '500.00', min: 0 },
    ],
    encodeData: (d) => buildUrl('upi://pay', { pa: d.upi_id, pn: d.payee_name, am: d.amount, cu: 'INR' }),
  },
{
    id: 40, name: 'Paytm', description: 'Paytm UPI payment (India)', icon: '💰',
    categoryId: 3, filenamePrefix: 'paytm',
    formFields: [
      { name: 'upi_id', label: 'UPI ID', type: 'text', placeholder: 'name@paytm', required: true },
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210' },
      { name: 'amount', label: 'Amount (₹)', type: 'number', placeholder: '500.00', min: 0 },
    ],
    encodeData: (d) => buildUrl('upi://pay', { pa: d.upi_id, pn: d.phone, am: d.amount, cu: 'INR' }),
  },
{
    id: 41, name: 'GCash', description: 'GCash payment (Philippines)', icon: '🇵🇭',
    categoryId: 3, filenamePrefix: 'gcash',
    formFields: [
      { name: 'phone', label: 'GCash Number', type: 'tel', placeholder: '+63 917 123 4567', required: true },
      { name: 'amount', label: 'Amount (₱)', type: 'number', placeholder: '500.00', min: 0 },
    ],
    encodeData: (d) => buildUrl('https://gcash.app/' + d.phone?.replace(/[^0-9]/g, ''), { amount: d.amount }),
  },
{
    id: 42, name: 'bKash', description: 'bKash payment (Bangladesh)', icon: '🇧🇩',
    categoryId: 3, filenamePrefix: 'bkash',
    formFields: [
      { name: 'phone', label: 'bKash Number', type: 'tel', placeholder: '+880 1712 345678', required: true },
      { name: 'amount', label: 'Amount (৳)', type: 'number', placeholder: '500.00', min: 0 },
    ],
    encodeData: (d) => buildUrl('https://bkash.com/pay/' + d.phone?.replace(/[^0-9]/g, ''), { amount: d.amount }),
  },
{
    id: 43, name: 'M-Pesa', description: 'M-Pesa payment (Kenya/Africa)', icon: '🇰🇪',
    categoryId: 3, filenamePrefix: 'm-pesa',
    formFields: [
      { name: 'phone', label: 'M-Pesa Number', type: 'tel', placeholder: '+254 712 345678', required: true },
      { name: 'amount', label: 'Amount (KSh)', type: 'number', placeholder: '1000', min: 0 },
    ],
    encodeData: (d) => buildUrl('https://mpesa.com/pay/' + d.phone?.replace(/[^0-9]/g, ''), { amount: d.amount }),
  },

{
    id: 47, name: 'Bank Transfer', description: 'Bank transfer details (IBAN/SWIFT)', icon: '🏦',
    categoryId: 3, filenamePrefix: 'bank-transfer',
    formFields: [
      { name: 'iban', label: 'IBAN', type: 'text', placeholder: 'DE89 3704 0044 0532 0130 00', required: true },
      { name: 'bic', label: 'BIC/SWIFT', type: 'text', placeholder: 'COBADEFFXXX' },
      { name: 'recipient_name', label: 'Recipient Name', type: 'text', placeholder: 'John Doe' },
      { name: 'bank_name', label: 'Bank Name', type: 'text', placeholder: 'Commerzbank' },
    ],
    encodeData: (d) => { const l = ['Bank Transfer', 'IBAN: ' + d.iban]; if (d.bic) l.push('BIC: ' + d.bic); if (d.recipient_name) l.push('Name: ' + d.recipient_name); if (d.bank_name) l.push('Bank: ' + d.bank_name); return l.join('\n'); },
  },
{
    id: 48, name: 'PIX', description: 'PIX instant payment (Brazil)', icon: '🇧🇷',
    categoryId: 3, filenamePrefix: 'pix',
    formFields: [
      { name: 'pix_key', label: 'PIX Key', type: 'text', placeholder: 'email@example.com or phone', required: true },
      { name: 'pix_type', label: 'Key Type', type: 'select', defaultValue: 'email', options: [{ label: 'Email', value: 'email' }, { label: 'CPF', value: 'cpf' }, { label: 'Phone', value: 'phone' }, { label: 'Random', value: 'evp' }] },
      { name: 'amount', label: 'Amount (R$)', type: 'number', placeholder: '50.00', min: 0 },
      { name: 'recipient_name', label: 'Recipient Name', type: 'text', placeholder: 'João Silva' },
    ],
    encodeData: (d) => buildUrl('pix://' + d.pix_type + '/' + d.pix_key, { amount: d.amount, name: d.recipient_name }),
  },

{
    id: 49, name: 'vCard 3.0', description: 'Digital business card (vCard 3.0 format)', icon: '👤',
    categoryId: 4, popular: true, filenamePrefix: 'vcard-3-0',
    formFields: [
      { name: 'first_name', label: 'First Name', type: 'text', placeholder: 'John', required: true, section: 'Personal' },
      { name: 'last_name', label: 'Last Name', type: 'text', placeholder: 'Smith', required: true, section: 'Personal' },
      { name: 'organization', label: 'Company', type: 'text', placeholder: 'Acme Corp', section: 'Personal' },
      { name: 'title', label: 'Job Title', type: 'text', placeholder: 'CEO', section: 'Personal' },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 555 0100', required: true, section: 'Contact' },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'john@acme.com', required: true, section: 'Contact' },
      { name: 'website', label: 'Website', type: 'url', placeholder: 'https://acme.com', section: 'Contact' },
      { name: 'address', label: 'Address', type: 'text', placeholder: '123 Main St, City, State', section: 'Contact' },
    ],
    encodeData: (d) => { const l = ['BEGIN:VCARD','VERSION:3.0','N:'+escapeVCard(d.last_name)+';'+escapeVCard(d.first_name)+';;;','FN:'+escapeVCard(d.first_name)+' '+escapeVCard(d.last_name)]; if(d.organization) l.push('ORG:'+escapeVCard(d.organization)); if(d.title) l.push('TITLE:'+escapeVCard(d.title)); if(d.phone) l.push('TEL;TYPE=CELL:'+escapeVCard(d.phone)); if(d.email) l.push('EMAIL:'+escapeVCard(d.email)); if(d.website) l.push('URL:'+escapeVCard(d.website)); if(d.address) l.push('ADR;TYPE=WORK:;;'+escapeVCard(d.address)+';;;;'); l.push('END:VCARD'); return l.join('\n'); },
  },
{
    id: 50, name: 'vCard 4.0', description: 'Enhanced digital business card (vCard 4.0)', icon: '👤',
    categoryId: 4, popular: true, filenamePrefix: 'vcard-4-0',
    formFields: [
      { name: 'first_name', label: 'First Name', type: 'text', placeholder: 'John', required: true, section: 'Personal' },
      { name: 'last_name', label: 'Last Name', type: 'text', placeholder: 'Smith', required: true, section: 'Personal' },
      { name: 'organization', label: 'Company', type: 'text', placeholder: 'Acme Corp', section: 'Personal' },
      { name: 'title', label: 'Job Title', type: 'text', placeholder: 'CEO', section: 'Personal' },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 555 0100', required: true, section: 'Contact' },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'john@acme.com', required: true, section: 'Contact' },
      { name: 'website', label: 'Website', type: 'url', placeholder: 'https://acme.com', section: 'Contact' },
      { name: 'address', label: 'Address', type: 'text', placeholder: '123 Main St, City, State', section: 'Contact' },
      { name: 'linkedin', label: 'LinkedIn', type: 'url', placeholder: 'https://linkedin.com/in/username', section: 'Social' },
      { name: 'twitter', label: 'Twitter/X', type: 'text', placeholder: '@username', section: 'Social' },
      { name: 'instagram', label: 'Instagram', type: 'text', placeholder: '@username', section: 'Social' },
      { name: 'github', label: 'GitHub', type: 'url', placeholder: 'https://github.com/username', section: 'Social' },
    ],
    encodeData: (d) => { const l = ['BEGIN:VCARD','VERSION:4.0','N:'+escapeVCard(d.last_name)+';'+escapeVCard(d.first_name)+';;;','FN:'+escapeVCard(d.first_name)+' '+escapeVCard(d.last_name)]; if(d.organization) l.push('ORG:'+escapeVCard(d.organization)); if(d.title) l.push('TITLE:'+escapeVCard(d.title)); if(d.phone) l.push('TEL;TYPE=cell;VALUE=uri:tel:'+d.phone.replace(/[^0-9+]/g,'')); if(d.email) l.push('EMAIL:'+escapeVCard(d.email)); if(d.website) l.push('URL:'+escapeVCard(d.website)); if(d.address) l.push('ADR;TYPE=work:;;'+escapeVCard(d.address)+';;;;'); if(d.linkedin) l.push('URL;TYPE=linkedin:'+d.linkedin); if(d.twitter) l.push('URL;TYPE=twitter:https://x.com/'+d.twitter.replace('@','')); if(d.instagram) l.push('URL;TYPE=instagram:https://instagram.com/'+d.instagram.replace('@','')); if(d.github) l.push('URL;TYPE=github:'+d.github); l.push('END:VCARD'); return l.join('\n'); },
  },
{
    id: 51, name: 'Coupon Code', description: 'Redeem a discount coupon', icon: '🎟️',
    categoryId: 4, filenamePrefix: 'coupon-code',
    formFields: [
      { name: 'code', label: 'Coupon Code', type: 'text', placeholder: 'SAVE20', required: true },
      { name: 'discount', label: 'Discount', type: 'text', placeholder: '20% off' },
      { name: 'expiry', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => 'Coupon: ' + d.code + (d.discount ? ' | ' + d.discount : '') + (d.expiry ? ' | Valid until: ' + d.expiry : ''),
  },
{
    id: 52, name: 'Loyalty Program', description: 'Scan to earn or redeem loyalty points', icon: '⭐',
    categoryId: 4, filenamePrefix: 'loyalty-program',
    formFields: [
      { name: 'program_name', label: 'Program Name', type: 'text', placeholder: 'Star Rewards', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text', placeholder: 'LYL-12345', required: true },
    ],
    encodeData: (d) => 'Loyalty: ' + d.program_name + ' | Member: ' + d.member_id,
  },
{
    id: 53, name: 'Google My Business', description: 'Link to Google Business profile', icon: '📍',
    categoryId: 4, filenamePrefix: 'google-my-business',
    formFields: [
      { name: 'business_url', label: 'Business URL', type: 'url', placeholder: 'https://g.page/your-business', required: true },
    ],
    encodeData: (d) => d.business_url,
  },
{
    id: 54, name: 'Yelp Review', description: 'Leave a Yelp review', icon: '⭐',
    categoryId: 4, filenamePrefix: 'yelp-review',
    formFields: [
      { name: 'business_url', label: 'Yelp Business URL', type: 'url', placeholder: 'https://yelp.com/biz/...', required: true },
    ],
    encodeData: (d) => d.business_url,
  },
{
    id: 55, name: 'TripAdvisor', description: 'Link to TripAdvisor listing', icon: '✈️',
    categoryId: 4, filenamePrefix: 'tripadvisor',
    formFields: [
      { name: 'listing_url', label: 'TripAdvisor URL', type: 'url', placeholder: 'https://tripadvisor.com/...', required: true },
    ],
    encodeData: (d) => d.listing_url,
  },
{
    id: 56, name: 'App Store Link', description: 'Link to iOS App Store app', icon: '🍎',
    categoryId: 4, filenamePrefix: 'app-store-link',
    formFields: [
      { name: 'app_url', label: 'App Store URL', type: 'url', placeholder: 'https://apps.apple.com/app/...', required: true },
    ],
    encodeData: (d) => d.app_url,
  },
{
    id: 57, name: 'Google Play Link', description: 'Link to Google Play app', icon: '🤖',
    categoryId: 4, filenamePrefix: 'google-play-link',
    formFields: [
      { name: 'app_url', label: 'Google Play URL', type: 'url', placeholder: 'https://play.google.com/store/apps/...', required: true },
    ],
    encodeData: (d) => d.app_url,
  },
{
    id: 59, name: 'Amazon Product', description: 'Link to Amazon product listing', icon: '📦',
    categoryId: 4, filenamePrefix: 'amazon-product',
    formFields: [
      { name: 'product_url', label: 'Amazon URL or ASIN', type: 'text', placeholder: 'B09V3KXJPB', required: true },
    ],
    encodeData: (d) => d.product_url?.startsWith('http') ? d.product_url : 'https://amazon.com/dp/' + d.product_url,
  },
{
    id: 60, name: 'Price Comparison', description: 'Compare prices across stores', icon: '💲',
    categoryId: 4, filenamePrefix: 'price-comparison',
    formFields: [
      { name: 'product_url', label: 'Product URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.product_url,
  },
{
    id: 61, name: 'Customer Survey', description: 'Link to a customer feedback survey', icon: '📋',
    categoryId: 4, filenamePrefix: 'customer-survey',
    formFields: [
      { name: 'survey_url', label: 'Survey URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.survey_url,
  },
{
    id: 62, name: 'Google Forms', description: 'Link to a Google Form', icon: '📝',
    categoryId: 4, filenamePrefix: 'google-forms',
    formFields: [
      { name: 'form_url', label: 'Google Form URL', type: 'url', placeholder: 'https://forms.gle/...', required: true },
    ],
    encodeData: (d) => d.form_url,
  },
{
    id: 63, name: 'Typeform', description: 'Link to a Typeform survey', icon: '📊',
    categoryId: 4, filenamePrefix: 'typeform',
    formFields: [
      { name: 'form_url', label: 'Typeform URL', type: 'url', placeholder: 'https://form.typeform.com/...', required: true },
    ],
    encodeData: (d) => d.form_url,
  },
{
    id: 64, name: 'Newsletter Signup', description: 'Link to newsletter subscription', icon: '📬',
    categoryId: 4, filenamePrefix: 'newsletter-signup',
    formFields: [
      { name: 'signup_url', label: 'Signup URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.signup_url,
  },
{
    id: 66, name: 'Referral Link', description: 'Share a referral link', icon: '🤝',
    categoryId: 4, filenamePrefix: 'referral-link',
    formFields: [
      { name: 'referral_url', label: 'Referral URL', type: 'url', placeholder: 'https://...?ref=code', required: true },
    ],
    encodeData: (d) => d.referral_url,
  },
{
    id: 67, name: 'A/B Testing Link', description: 'Alternate URL for A/B testing', icon: '🔬',
    categoryId: 4, filenamePrefix: 'a-b-testing-link',
    formFields: [
      { name: 'url_a', label: 'URL A', type: 'url', placeholder: 'https://variant-a.com', required: true },
      { name: 'url_b', label: 'URL B', type: 'url', placeholder: 'https://variant-b.com' },
    ],
    encodeData: (d) => ['A/B Testing Link', (d.url_a || ''), (d.url_b || '')].filter(Boolean).join(' | '),
  },
{
    id: 69, name: 'Student ID', description: 'Student identification card', icon: '🎓',
    categoryId: 5, filenamePrefix: 'student-id',
    formFields: [
      { name: 'student_name', label: 'Student Name', type: 'text', required: true },
      { name: 'student_id', label: 'Student ID', type: 'text', required: true },
      { name: 'institution', label: 'Institution', type: 'text', required: true },
    ],
    encodeData: (d) => 'Student ID | ' + d.student_name + ' | ' + d.student_id + ' | ' + d.institution,
  },
{
    id: 70, name: 'Employee ID', description: 'Employee identification card', icon: '🪪',
    categoryId: 5, filenamePrefix: 'employee-id',
    formFields: [
      { name: 'employee_name', label: 'Employee Name', type: 'text', required: true },
      { name: 'employee_id', label: 'Employee ID', type: 'text', required: true },
      { name: 'company', label: 'Company', type: 'text', required: true },
    ],
    encodeData: (d) => 'Employee ID | ' + d.employee_name + ' | ' + d.employee_id + ' | ' + d.company,
  },
{
    id: 71, name: 'Medical ID', description: 'Emergency medical information card', icon: '🏥',
    categoryId: 5, filenamePrefix: 'medical-id',
    formFields: [
      { name: 'name', label: 'Full Name', type: 'text', required: true },
      { name: 'blood_group', label: 'Blood Group', type: 'text', placeholder: 'O+', required: true },
      { name: 'allergies', label: 'Allergies', type: 'textarea', placeholder: 'Penicillin, Peanuts...' },
      { name: 'emergency_phone', label: 'Emergency Phone', type: 'tel' },
    ],
    encodeData: (d) => 'MEDICAL ID | ' + d.name + ' | Blood: ' + d.blood_group + ' | Allergies: ' + (d.allergies || 'None') + ' | Emergency: ' + d.emergency_phone,
  },
{
    id: 79, name: 'Library Card', description: 'Library membership card', icon: '📚',
    categoryId: 5, filenamePrefix: 'library-card',
    formFields: [
      { name: 'member_name', label: 'Member Name', type: 'text', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text', required: true },
      { name: 'library_name', label: 'Library Name', type: 'text', required: true },
    ],
    encodeData: (d) => 'Library Card | ' + d.member_name + ' | ' + d.member_id + ' | ' + d.library_name,
  },
{
    id: 80, name: 'Membership Card', description: 'Organization membership card', icon: '🏆',
    categoryId: 5, filenamePrefix: 'membership-card',
    formFields: [
      { name: 'member_name', label: 'Member Name', type: 'text', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text', required: true },
      { name: 'organization', label: 'Organization', type: 'text', required: true },
    ],
    encodeData: (d) => 'Member | ' + d.member_name + ' | ' + d.member_id + ' | ' + d.organization,
  },


{
    id: 83, name: 'Calendar Event', description: 'Add event to any calendar app (ICS)', icon: '📅',
    categoryId: 6, popular: true, filenamePrefix: 'calendar-event',
    formFields: [
      { name: 'title', label: 'Event Title', type: 'text', placeholder: 'Team Meeting', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'start_time', label: 'Start Time', type: 'time', required: true },
      { name: 'end_date', label: 'End Date', type: 'date' },
      { name: 'end_time', label: 'End Time', type: 'time' },
      { name: 'location', label: 'Location', type: 'text', placeholder: 'Conference Room B' },
      { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Meeting details...' },
    ],
    encodeData: (d) => { const ds = d.start_date?.replace(/-/g,'')+'T'+(d.start_time?.replace(':','')||'0000')+'00'; const de = (d.end_date?.replace(/-/g,'')||d.start_date?.replace(/-/g,''))+'T'+(d.end_time?.replace(':','')||d.start_time?.replace(':','')||'0100')+'00'; return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//QREndless//EN','BEGIN:VEVENT','SUMMARY:'+d.title,'DTSTART:'+ds,'DTEND:'+de,d.location?'LOCATION:'+d.location:'',d.description?'DESCRIPTION:'+d.description.replace(/\n/g,'\\n'):'','END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\n'); },
  },
{
    id: 84, name: 'Google Calendar', description: 'Add event to Google Calendar', icon: '📅',
    categoryId: 6, filenamePrefix: 'google-calendar',
    formFields: [
      { name: 'title', label: 'Event Title', type: 'text', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'start_time', label: 'Start Time', type: 'time', required: true },
      { name: 'end_date', label: 'End Date', type: 'date' },
      { name: 'end_time', label: 'End Time', type: 'time' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'description', label: 'Details', type: 'textarea' },
    ],
    encodeData: (d) => {
      const startDate = d.start_date?.replace(/-/g,'') || '';
      const startTime = d.start_time?.replace(':','') || '0000';
      const s = startDate + 'T' + startTime + '00';
      // End: use provided end_date/end_time, or default to 1 hour after start
      const endDate = (d.end_date?.replace(/-/g,'')) || startDate;
      let endTime: string;
      if (d.end_time) {
        endTime = d.end_time.replace(':','');
      } else {
        // Default 1 hour duration
        const startHour = parseInt(d.start_time?.split(':')[0] || '9');
        const startMin = d.start_time?.split(':')[1] || '00';
        const endHour = Math.min(23, startHour + 1);
        endTime = String(endHour).padStart(2, '0') + startMin;
      }
      const e = endDate + 'T' + endTime + '00';
      return buildUrl('https://calendar.google.com/calendar/render', { action: 'TEMPLATE', text: d.title, dates: s+'/'+e, location: d.location, details: d.description });
    },
  },
{
    id: 85, name: 'Event Ticket', description: 'Digital event ticket', icon: '🎫',
    categoryId: 6, filenamePrefix: 'event-ticket',
    formFields: [
      { name: 'event_name', label: 'Event Name', type: 'text', required: true },
      { name: 'ticket_id', label: 'Ticket ID', type: 'text', required: true },
      { name: 'attendee_name', label: 'Attendee', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date' },
    ],
    encodeData: (d) => 'Ticket | ' + d.event_name + ' | ' + d.attendee_name + ' | ' + d.ticket_id,
  },
{
    id: 86, name: 'Conference Badge', description: 'Conference attendee badge', icon: '🏷️',
    categoryId: 6, filenamePrefix: 'conference-badge',
    formFields: [
      { name: 'name', label: 'Full Name', type: 'text', required: true },
      { name: 'company', label: 'Company', type: 'text' },
      { name: 'event_name', label: 'Event', type: 'text', required: true },
    ],
    encodeData: (d) => 'Badge | ' + d.name + ' | ' + (d.company||'') + ' | ' + d.event_name,
  },
{
    id: 87, name: 'Wedding Invitation', description: 'Digital wedding invitation', icon: '💍',
    categoryId: 6, filenamePrefix: 'wedding-invitation',
    formFields: [
      { name: 'couple_names', label: 'Couple Names', type: 'text', placeholder: 'Rahul & Priya', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
      { name: 'rsvp_url', label: 'RSVP URL', type: 'url' },
    ],
    encodeData: (d) => ['Wedding Invitation', d.couple_names ? 'Couple: ' + d.couple_names : '', d.date ? 'Date: ' + d.date : '', d.venue ? 'Venue: ' + d.venue : '', d.rsvp_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 88, name: 'Birthday Party', description: 'Birthday party invitation', icon: '🎂',
    categoryId: 6, filenamePrefix: 'birthday-party',
    formFields: [
      { name: 'person_name', label: 'Birthday Person', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Time', type: 'time', required: true },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
    ],
    encodeData: (d) => 'Birthday | ' + d.person_name + ' | ' + d.date + ' | ' + d.time + ' | ' + d.venue,
  },
{
    id: 89, name: 'Graduation', description: 'Graduation ceremony info', icon: '🎓',
    categoryId: 6, filenamePrefix: 'graduation',
    formFields: [
      { name: 'graduate_name', label: 'Graduate Name', type: 'text', required: true },
      { name: 'institution', label: 'Institution', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
    ],
    encodeData: (d) => 'Graduation | ' + d.graduate_name + ' | ' + d.institution + ' | ' + d.date,
  },
{
    id: 90, name: 'Concert', description: 'Concert or music event', icon: '🎵',
    categoryId: 6, filenamePrefix: 'concert',
    formFields: [
      { name: 'event_name', label: 'Event Name', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
      { name: 'ticket_url', label: 'Ticket URL', type: 'url' },
    ],
    encodeData: (d) => ['Concert', d.event_name ? 'Event: ' + d.event_name : '', d.date ? 'Date: ' + d.date : '', d.venue ? 'Venue: ' + d.venue : '', d.ticket_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 91, name: 'Sports Event', description: 'Sports match or tournament', icon: '⚽',
    categoryId: 6, filenamePrefix: 'sports-event',
    formFields: [
      { name: 'event_name', label: 'Event', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'venue', label: 'Venue', type: 'text', required: true },
    ],
    encodeData: (d) => 'Sports | ' + d.event_name + ' | ' + d.date + ' | ' + d.venue,
  },
{
    id: 92, name: 'Workshop', description: 'Workshop or training event', icon: '🔧',
    categoryId: 6, filenamePrefix: 'workshop',
    formFields: [
      { name: 'title', label: 'Workshop Title', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'venue', label: 'Venue', type: 'text' },
      { name: 'registration_url', label: 'Registration URL', type: 'url' },
    ],
    encodeData: (d) => ['Workshop', d.title ? 'Title: ' + d.title : '', d.date ? 'Date: ' + d.date : '', d.venue ? 'Venue: ' + d.venue : '', d.registration_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 93, name: 'Webinar', description: 'Online webinar link', icon: '💻',
    categoryId: 6, filenamePrefix: 'webinar',
    formFields: [
      { name: 'title', label: 'Webinar Title', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'join_url', label: 'Join URL', type: 'url', required: true },
    ],
    encodeData: (d) => ['Webinar', (d.title ? 'Webinar Title: ' + d.title : ''), (d.date ? 'Date: ' + d.date : ''), (d.join_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 94, name: 'Meetup', description: 'Community meetup event', icon: '👥',
    categoryId: 6, filenamePrefix: 'meetup',
    formFields: [
      { name: 'title', label: 'Meetup Title', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'venue', label: 'Venue', type: 'text' },
      { name: 'rsvp_url', label: 'RSVP URL', type: 'url' },
    ],
    encodeData: (d) => ['Meetup', d.title ? 'Title: ' + d.title : '', d.date ? 'Date: ' + d.date : '', d.venue ? 'Venue: ' + d.venue : '', d.rsvp_url || ''].filter(Boolean).join(' | '),
  },

{
    id: 95, name: 'Course Enrollment', description: 'Link to course enrollment', icon: '📚',
    categoryId: 7, filenamePrefix: 'course-enrollment',
    formFields: [
      { name: 'course_name', label: 'Course', type: 'text', required: true },
      { name: 'enrollment_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => ['Course Enrollment', (d.course_name ? 'Course: ' + d.course_name : ''), (d.enrollment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 96, name: 'Online Class', description: 'Join an online class', icon: '🖥️',
    categoryId: 7, filenamePrefix: 'online-class',
    formFields: [
      { name: 'class_url', label: 'Class URL', type: 'url', required: true },
      { name: 'class_name', label: 'Class Name', type: 'text' },
    ],
    encodeData: (d) => ['Online Class', (d.class_name ? 'Class Name: ' + d.class_name : ''), (d.class_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 97, name: 'Study Material', description: 'Link to study resources', icon: '📖',
    categoryId: 7, filenamePrefix: 'study-material',
    formFields: [
      { name: 'material_url', label: 'Material URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.material_url,
  },
{
    id: 98, name: 'Exam Schedule', description: 'Exam schedule information', icon: '📝',
    categoryId: 7, filenamePrefix: 'exam-schedule',
    formFields: [
      { name: 'exam_name', label: 'Exam', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Time', type: 'time', required: true },
    ],
    encodeData: (d) => 'Exam | ' + d.exam_name + ' | ' + d.date + ' | ' + d.time,
  },
{
    id: 99, name: 'Library Book', description: 'Library book information', icon: '📕',
    categoryId: 7, filenamePrefix: 'library-book',
    formFields: [
      { name: 'book_title', label: 'Book Title', type: 'text', required: true },
      { name: 'isbn', label: 'ISBN', type: 'text' },
    ],
    encodeData: (d) => 'Book | ' + d.book_title + (d.isbn ? ' | ISBN: ' + d.isbn : ''),
  },
{
    id: 100, name: 'Research Paper', description: 'Link to research paper (DOI)', icon: '🔬',
    categoryId: 7, filenamePrefix: 'research-paper',
    formFields: [
      { name: 'doi', label: 'DOI or URL', type: 'text', required: true },
    ],
    encodeData: (d) => d.doi?.startsWith('http') ? d.doi : 'https://doi.org/' + d.doi,
  },
{
    id: 101, name: 'Scholarship', description: 'Scholarship application link', icon: '🎓',
    categoryId: 7, filenamePrefix: 'scholarship',
    formFields: [
      { name: 'scholarship_name', label: 'Scholarship', type: 'text', required: true },
      { name: 'application_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => ['Scholarship', (d.scholarship_name ? 'Scholarship: ' + d.scholarship_name : ''), (d.application_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 102, name: 'Campus Map', description: 'Interactive campus map', icon: '🗺️',
    categoryId: 7, filenamePrefix: 'campus-map',
    formFields: [
      { name: 'map_url', label: 'Map URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.map_url,
  },
{
    id: 103, name: 'Academic Calendar', description: 'Academic calendar link', icon: '📆',
    categoryId: 7, filenamePrefix: 'academic-calendar',
    formFields: [
      { name: 'calendar_url', label: 'Calendar URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.calendar_url,
  },
{
    id: 104, name: 'Certificate Verify', description: 'Certificate verification link', icon: '✅',
    categoryId: 7, filenamePrefix: 'certificate-verify',
    formFields: [
      { name: 'certificate_id', label: 'Certificate ID', type: 'text', required: true },
      { name: 'verification_url', label: 'Verify URL', type: 'url', required: true },
    ],
    encodeData: (d) => ['Certificate Verify', (d.certificate_id ? 'Certificate ID: ' + d.certificate_id : ''), (d.verification_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 108, name: 'Hospital Directory', description: 'Hospital directory link', icon: '🏥',
    categoryId: 8, filenamePrefix: 'hospital-directory',
    formFields: [
      { name: 'hospital_name', label: 'Hospital', type: 'text', required: true },
      { name: 'directory_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => ['Hospital Directory', (d.hospital_name ? 'Hospital: ' + d.hospital_name : ''), (d.directory_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 109, name: 'Doctor Appointment', description: 'Book a doctor appointment', icon: '👨‍⚕️',
    categoryId: 8, filenamePrefix: 'doctor-appointment',
    formFields: [
      { name: 'doctor_name', label: 'Doctor', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Time', type: 'time', required: true },
    ],
    encodeData: (d) => 'Appointment | Dr. ' + d.doctor_name + ' | ' + d.date + ' | ' + d.time,
  },
{
    id: 110, name: 'Telemedicine', description: 'Online consultation link', icon: '💻',
    categoryId: 8, filenamePrefix: 'telemedicine',
    formFields: [
      { name: 'consultation_url', label: 'Consultation URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.consultation_url,
  },
{
    id: 112, name: 'Pharmacy Locator', description: 'Find nearby pharmacies', icon: '💊',
    categoryId: 8, filenamePrefix: 'pharmacy-locator',
    formFields: [
      { name: 'pharmacy_url', label: 'Pharmacy URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.pharmacy_url,
  },
{
    id: 113, name: 'Blood Bank', description: 'Blood bank information', icon: '🩸',
    categoryId: 8, filenamePrefix: 'blood-bank',
    formFields: [
      { name: 'blood_bank_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.blood_bank_url,
  },
{
    id: 114, name: 'Mental Health', description: 'Mental health helpline', icon: '🧠',
    categoryId: 8, filenamePrefix: 'mental-health',
    formFields: [
      { name: 'helpline_number', label: 'Helpline', type: 'tel', required: true },
      { name: 'organization', label: 'Organization', type: 'text' },
    ],
    encodeData: (d) => 'tel:' + d.helpline_number?.replace(/[^0-9+]/g, ''),
  },
{
    id: 115, name: 'Fitness Tracker', description: 'Fitness profile link', icon: '🏃',
    categoryId: 8, filenamePrefix: 'fitness-tracker',
    formFields: [
      { name: 'profile_url', label: 'Profile URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.profile_url,
  },
{
    id: 116, name: 'Diet Plan', description: 'Diet plan link or info', icon: '🥗',
    categoryId: 8, filenamePrefix: 'diet-plan',
    formFields: [
      { name: 'plan_url', label: 'Plan URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.plan_url,
  },

{
    id: 117, name: 'Hotel Check-in', description: 'Hotel check-in QR', icon: '🏨',
    categoryId: 9, filenamePrefix: 'hotel-check-in', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'hotel_name', label: 'Hotel', type: 'text', required: true },
      { name: 'booking_id', label: 'Booking ID', type: 'text', required: true },
      { name: 'guest_name', label: 'Guest', type: 'text', required: true },
    ],
    encodeData: (d) => 'Check-in | ' + d.hotel_name + ' | ' + d.booking_id + ' | ' + d.guest_name,
  },
{
    id: 118, name: 'Restaurant Reservation', description: 'Restaurant booking', icon: '🍽️',
    categoryId: 9, filenamePrefix: 'restaurant-reservation', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'restaurant_name', label: 'Restaurant', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Time', type: 'time', required: true },
      { name: 'guests', label: 'Guests', type: 'number' },
    ],
    encodeData: (d) => 'Reservation | ' + d.restaurant_name + ' | ' + d.date + ' | ' + d.time + ' | ' + (d.guests||1) + ' guests',
  },
{
    id: 119, name: 'Airbnb Listing', description: 'Airbnb property link', icon: '🏠',
    categoryId: 9, filenamePrefix: 'airbnb-listing', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'listing_url', label: 'Airbnb URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.listing_url,
  },
{
    id: 120, name: 'Tourist Attraction', description: 'Tourist spot information', icon: '🏛️',
    categoryId: 9, filenamePrefix: 'tourist-attraction', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'attraction_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.attraction_url,
  },
{
    id: 121, name: 'City Guide', description: 'City guide and maps', icon: '🗺️',
    categoryId: 9, filenamePrefix: 'city-guide', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'guide_url', label: 'Guide URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.guide_url,
  },
{
    id: 122, name: 'Travel Itinerary', description: 'Travel itinerary link', icon: '✈️',
    categoryId: 9, filenamePrefix: 'travel-itinerary', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'itinerary_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.itinerary_url,
  },
{
    id: 123, name: 'Boarding Pass', description: 'Flight boarding pass', icon: '✈️',
    categoryId: 9, filenamePrefix: 'boarding-pass', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'flight_number', label: 'Flight', type: 'text', required: true },
      { name: 'passenger_name', label: 'Passenger', type: 'text', required: true },
    ],
    encodeData: (d) => 'Boarding | ' + d.flight_number + ' | ' + d.passenger_name,
  },
{
    id: 125, name: 'Currency Exchange', description: 'Currency exchange info', icon: '💱',
    categoryId: 9, filenamePrefix: 'currency-exchange', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'exchange_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.exchange_url,
  },
{
    id: 126, name: 'Taxi / Ride Share', description: 'Book a ride', icon: '🚕',
    categoryId: 9, filenamePrefix: 'taxi-ride-share', subcategory: 'Hotel & Travel',
    formFields: [
      { name: 'booking_url', label: 'Booking URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.booking_url,
  },


{
    id: 664, name: 'Menu QR', description: 'Access the full menu digitally', icon: '📋',
    categoryId: 9, filenamePrefix: 'menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'menu_url', label: 'Menu URL', type: 'url', placeholder: 'https://restaurant.com/menu', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 665, name: 'Smart Menu QR', description: 'AI-powered smart menu with recommendations', icon: '🧠',
    categoryId: 9, filenamePrefix: 'smart-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'menu_url', label: 'Menu URL', type: 'url', placeholder: 'https://restaurant.com/smart-menu', required: true },
      { name: 'language', label: 'Language', type: 'select', defaultValue: 'en', options: [{ label: 'English', value: 'en' }, { label: 'Spanish', value: 'es' }, { label: 'French', value: 'fr' }, { label: 'Hindi', value: 'hi' }, { label: 'Chinese', value: 'zh' }] },
    ],
    encodeData: (d) => ['Smart Menu QR', (d.language ? 'Language: ' + d.language : ''), (d.menu_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 666, name: 'Digital Menu QR', description: 'Browse the digital menu on your phone', icon: '📱',
    categoryId: 9, filenamePrefix: 'digital-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'menu_url', label: 'Digital Menu URL', type: 'url', placeholder: 'https://restaurant.com/digital-menu', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 667, name: 'Interactive Menu QR', description: 'Interactive menu with images and descriptions', icon: '🖱️',
    categoryId: 9, filenamePrefix: 'interactive-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'menu_url', label: 'Interactive Menu URL', type: 'url', placeholder: 'https://restaurant.com/interactive', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 668, name: 'Multi Language Menu QR', description: 'Menu available in multiple languages', icon: '🌐',
    categoryId: 9, filenamePrefix: 'multi-language-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'menu_url', label: 'Menu URL', type: 'url', placeholder: 'https://restaurant.com/multilang-menu', required: true },
      { name: 'language', label: 'Default Language', type: 'select', defaultValue: 'en', options: [{ label: 'English', value: 'en' }, { label: 'Spanish', value: 'es' }, { label: 'French', value: 'fr' }, { label: 'Hindi', value: 'hi' }, { label: 'Arabic', value: 'ar' }, { label: 'Japanese', value: 'ja' }] },
    ],
    encodeData: (d) => ['Multi Language Menu QR', (d.language ? 'Default Language: ' + d.language : ''), (d.menu_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 669, name: 'PDF Menu QR', description: 'Download or view the menu as PDF', icon: '📄',
    categoryId: 9, filenamePrefix: 'pdf-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'pdf_url', label: 'PDF Menu URL', type: 'url', placeholder: 'https://restaurant.com/menu.pdf', required: true },
    ],
    encodeData: (d) => d.pdf_url,
  },
{
    id: 670, name: 'Image Menu QR', description: 'View the menu as an image gallery', icon: '🖼️',
    categoryId: 9, filenamePrefix: 'image-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'image_url', label: 'Menu Image URL', type: 'url', placeholder: 'https://restaurant.com/menu-image', required: true },
    ],
    encodeData: (d) => d.image_url,
  },
{
    id: 671, name: 'Contactless Menu QR', description: 'Scan to view menu without touching', icon: '🚫',
    categoryId: 9, filenamePrefix: 'contactless-menu-qr', subcategory: 'Core Menu',
    formFields: [
      { name: 'menu_url', label: 'Contactless Menu URL', type: 'url', placeholder: 'https://restaurant.com/contactless-menu', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },

{
    id: 672, name: 'Restaurant Menu QR', description: 'Full restaurant menu with categories', icon: '🍽️',
    categoryId: 9, filenamePrefix: 'restaurant-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Restaurant Menu URL', type: 'url', placeholder: 'https://restaurant.com/menu', required: true },
      { name: 'restaurant_name', label: 'Restaurant Name', type: 'text', placeholder: 'My Restaurant' },
    ],
    encodeData: (d) => ['Restaurant Menu QR', (d.restaurant_name ? 'Restaurant Name: ' + d.restaurant_name : ''), (d.menu_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 673, name: 'Cafe Menu QR', description: 'Cafe menu with beverages and snacks', icon: '☕',
    categoryId: 9, filenamePrefix: 'cafe-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Cafe Menu URL', type: 'url', placeholder: 'https://cafe.com/menu', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 674, name: 'Bar Menu QR', description: 'Bar drinks and cocktails menu', icon: '🍸',
    categoryId: 9, filenamePrefix: 'bar-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Bar Menu URL', type: 'url', placeholder: 'https://bar.com/drinks', required: true },
      { name: 'happy_hour', label: 'Happy Hour Info', type: 'text' },
    ],
    encodeData: (d) => ['Bar Menu QR', (d.happy_hour ? 'Happy Hour Info: ' + d.happy_hour : ''), (d.menu_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 675, name: 'Hotel Menu QR', description: 'Hotel restaurant and room service menu', icon: '🏨',
    categoryId: 9, filenamePrefix: 'hotel-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Hotel Menu URL', type: 'url', placeholder: 'https://hotel.com/dining', required: true },
      { name: 'room_service_url', label: 'Room Service URL', type: 'url', placeholder: 'https://hotel.com/room-service' },
    ],
    encodeData: (d) => ['Hotel Menu QR', (d.menu_url || ''), (d.room_service_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 676, name: 'Bakery Menu QR', description: 'Bakery items, cakes, and pastries menu', icon: '🧁',
    categoryId: 9, filenamePrefix: 'bakery-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Bakery Menu URL', type: 'url', placeholder: 'https://bakery.com/menu', required: true },
      { name: 'preorder_url', label: 'Pre-order URL', type: 'url', placeholder: 'https://bakery.com/preorder' },
    ],
    encodeData: (d) => ['Bakery Menu QR', (d.menu_url || ''), (d.preorder_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 677, name: 'Fast Food Menu QR', description: 'Quick-service restaurant menu', icon: '🍔',
    categoryId: 9, filenamePrefix: 'fast-food-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Fast Food Menu URL', type: 'url', placeholder: 'https://fastfood.com/menu', required: true },
      { name: 'combo_deals', label: 'Combo Deals URL', type: 'url', placeholder: 'https://fastfood.com/deals' },
    ],
    encodeData: (d) => ['Fast Food Menu QR', (d.menu_url || ''), (d.combo_deals || '')].filter(Boolean).join(' | '),
  },
{
    id: 678, name: 'Fine Dining Menu QR', description: 'Upscale restaurant menu and wine list', icon: '🍷',
    categoryId: 9, filenamePrefix: 'fine-dining-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Fine Dining Menu URL', type: 'url', placeholder: 'https://finedining.com/menu', required: true },
      { name: 'wine_list_url', label: 'Wine List URL', type: 'url', placeholder: 'https://finedining.com/wine' },
    ],
    encodeData: (d) => ['Fine Dining Menu QR', (d.menu_url || ''), (d.wine_list_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 679, name: 'Food Court Menu QR', description: 'Food court directory with all stalls', icon: '🏬',
    categoryId: 9, filenamePrefix: 'food-court-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Food Court Menu URL', type: 'url', placeholder: 'https://foodcourt.com/directory', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 680, name: 'Cloud Kitchen Menu QR', description: 'Cloud kitchen or ghost kitchen menu', icon: '☁️',
    categoryId: 9, filenamePrefix: 'cloud-kitchen-menu-qr', subcategory: 'Restaurant Types',
    formFields: [
      { name: 'menu_url', label: 'Cloud Kitchen Menu URL', type: 'url', placeholder: 'https://cloudkitchen.com/menu', required: true },
      { name: 'delivery_url', label: 'Order Delivery URL', type: 'url', placeholder: 'https://cloudkitchen.com/order' },
    ],
    encodeData: (d) => ['Cloud Kitchen Menu QR', (d.menu_url || ''), (d.delivery_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 681, name: 'Table QR', description: 'Scan to access table-specific services', icon: '🪑',
    categoryId: 9, filenamePrefix: 'table-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'ordering_url', label: 'Ordering URL', type: 'url', placeholder: 'https://restaurant.com/table', required: true },
      { name: 'table_number', label: 'Table Number', type: 'text', placeholder: 'T1', required: true },
    ],
    encodeData: (d) => ['Table QR', (d.table_number ? 'Table Number: ' + d.table_number : ''), (d.ordering_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 682, name: 'Table Number QR', description: 'Identify your table number for service', icon: '🔢',
    categoryId: 9, filenamePrefix: 'table-number-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'table_number', label: 'Table Number', type: 'text', placeholder: '5', required: true },
      { name: 'section', label: 'Section / Zone', type: 'text' },
    ],
    encodeData: (d) => 'Table: ' + d.table_number + (d.section ? ' | Section: ' + d.section : ''),
  },
{
    id: 683, name: 'Table Ordering QR', description: 'Order food directly from your table', icon: '📋',
    categoryId: 9, filenamePrefix: 'table-ordering-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'ordering_url', label: 'Table Ordering URL', type: 'url', placeholder: 'https://restaurant.com/order', required: true },
      { name: 'table_number', label: 'Table Number', type: 'text', placeholder: 'T1', required: true },
    ],
    encodeData: (d) => ['Table Ordering QR', (d.table_number ? 'Table Number: ' + d.table_number : ''), (d.ordering_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 684, name: 'Table Payment QR', description: 'Pay your bill from the table', icon: '💳',
    categoryId: 9, filenamePrefix: 'table-payment-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'payment_url', label: 'Payment URL', type: 'url', placeholder: 'https://restaurant.com/pay', required: true },
      { name: 'table_number', label: 'Table Number', type: 'text', placeholder: 'T1', required: true },
    ],
    encodeData: (d) => ['Table Payment QR', (d.table_number ? 'Table Number: ' + d.table_number : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 685, name: 'Table Reservation QR', description: 'Reserve a table for your next visit', icon: '📅',
    categoryId: 9, filenamePrefix: 'table-reservation-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'reservation_url', label: 'Reservation URL', type: 'url', placeholder: 'https://restaurant.com/reserve', required: true },
      { name: 'table_number', label: 'Table Number', type: 'text' },
    ],
    encodeData: (d) => ['Table Reservation QR', (d.table_number ? 'Table Number: ' + d.table_number : ''), (d.reservation_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 686, name: 'Waiter Call QR', description: 'Call a waiter to your table', icon: '🙋',
    categoryId: 9, filenamePrefix: 'waiter-call-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'call_url', label: 'Waiter Call URL', type: 'url', placeholder: 'https://restaurant.com/call-waiter', required: true },
      { name: 'table_number', label: 'Table Number', type: 'text', placeholder: 'T1', required: true },
      { name: 'request_type', label: 'Request Type', type: 'select', defaultValue: 'general', options: [{ label: 'General', value: 'general' }, { label: 'Water', value: 'water' }, { label: 'Bill', value: 'bill' }, { label: 'Menu', value: 'menu' }, { label: 'Utensils', value: 'utensils' }] },
    ],
    encodeData: (d) => ['Waiter Call QR', (d.table_number ? 'Table Number: ' + d.table_number : ''), (d.request_type ? 'Request Type: ' + d.request_type : ''), (d.call_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 687, name: 'Service Request QR', description: 'Request specific service at your table', icon: '🔔',
    categoryId: 9, filenamePrefix: 'service-request-qr', subcategory: 'Dining Table',
    formFields: [
      { name: 'service_url', label: 'Service Request URL', type: 'url', placeholder: 'https://restaurant.com/service', required: true },
      { name: 'table_number', label: 'Table Number', type: 'text', placeholder: 'T1', required: true },
    ],
    encodeData: (d) => ['Service Request QR', (d.table_number ? 'Table Number: ' + d.table_number : ''), (d.service_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 688, name: 'Ordering QR', description: 'Place an order via QR code', icon: '📋',
    categoryId: 9, filenamePrefix: 'ordering-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'ordering_url', label: 'Ordering URL', type: 'url', placeholder: 'https://restaurant.com/order', required: true },
    ],
    encodeData: (d) => d.ordering_url,
  },
{
    id: 689, name: 'Online Ordering QR', description: 'Order food online for pickup or delivery', icon: '🖥️',
    categoryId: 9, filenamePrefix: 'online-ordering-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'ordering_url', label: 'Online Ordering URL', type: 'url', placeholder: 'https://restaurant.com/online-order', required: true },
      { name: 'order_type', label: 'Order Type', type: 'select', defaultValue: 'pickup', options: [{ label: 'Pickup', value: 'pickup' }, { label: 'Delivery', value: 'delivery' }, { label: 'Dine-in', value: 'dinein' }] },
    ],
    encodeData: (d) => ['Online Ordering QR', (d.order_type ? 'Order Type: ' + d.order_type : ''), (d.ordering_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 690, name: 'Mobile Ordering QR', description: 'Order from your mobile device', icon: '📱',
    categoryId: 9, filenamePrefix: 'mobile-ordering-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'ordering_url', label: 'Mobile Order URL', type: 'url', placeholder: 'https://restaurant.com/mobile-order', required: true },
    ],
    encodeData: (d) => d.ordering_url,
  },
{
    id: 691, name: 'Self Order QR', description: 'Self-service ordering kiosk', icon: '🤳',
    categoryId: 9, filenamePrefix: 'self-order-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'ordering_url', label: 'Self Order URL', type: 'url', placeholder: 'https://restaurant.com/self-order', required: true },
    ],
    encodeData: (d) => d.ordering_url,
  },
{
    id: 692, name: 'Quick Order QR', description: 'Quick reorder your favorite items', icon: '⚡',
    categoryId: 9, filenamePrefix: 'quick-order-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'ordering_url', label: 'Quick Order URL', type: 'url', placeholder: 'https://restaurant.com/quick-order', required: true },
      { name: 'favorite_id', label: 'Favorite Order ID', type: 'text' },
    ],
    encodeData: (d) => ['Quick Order QR', (d.favorite_id ? 'Favorite Order ID: ' + d.favorite_id : ''), (d.ordering_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 693, name: 'Combo Order QR', description: 'Order combo meals and deals', icon: '🍱',
    categoryId: 9, filenamePrefix: 'combo-order-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'ordering_url', label: 'Combo Order URL', type: 'url', placeholder: 'https://restaurant.com/combo', required: true },
      { name: 'combo_id', label: 'Combo ID', type: 'text' },
    ],
    encodeData: (d) => ['Combo Order QR', (d.combo_id ? 'Combo ID: ' + d.combo_id : ''), (d.ordering_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 694, name: 'Delivery QR', description: 'Track or manage your food delivery', icon: '🛵',
    categoryId: 9, filenamePrefix: 'delivery-qr', subcategory: 'Delivery',
    formFields: [
      { name: 'delivery_url', label: 'Delivery URL', type: 'url', placeholder: 'https://restaurant.com/delivery', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text' },
    ],
    encodeData: (d) => ['Delivery QR', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.delivery_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 695, name: 'Food Pickup QR', description: 'Pickup your food order', icon: '📦',
    categoryId: 9, filenamePrefix: 'food-pickup-qr', subcategory: 'Delivery',
    formFields: [
      { name: 'pickup_url', label: 'Pickup URL', type: 'url', placeholder: 'https://restaurant.com/pickup', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text' },
    ],
    encodeData: (d) => ['Food Pickup QR', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.pickup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 696, name: 'Takeaway QR', description: 'Place a takeaway order', icon: '🥡',
    categoryId: 9, filenamePrefix: 'takeaway-qr', subcategory: 'Delivery',
    formFields: [
      { name: 'takeaway_url', label: 'Takeaway URL', type: 'url', placeholder: 'https://restaurant.com/takeaway', required: true },
    ],
    encodeData: (d) => d.takeaway_url,
  },
{
    id: 697, name: 'Delivery Status QR', description: 'Check your delivery status in real time', icon: '📍',
    categoryId: 9, filenamePrefix: 'delivery-status-qr', subcategory: 'Delivery',
    formFields: [
      { name: 'tracking_url', label: 'Tracking URL', type: 'url', placeholder: 'https://restaurant.com/track', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text' },
    ],
    encodeData: (d) => ['Delivery Status QR', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.tracking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 698, name: 'Delivery Staff QR', description: 'Delivery staff identification and assignment', icon: '🧑‍✈️',
    categoryId: 9, filenamePrefix: 'delivery-staff-qr', subcategory: 'Delivery',
    formFields: [
      { name: 'staff_url', label: 'Staff Portal URL', type: 'url', placeholder: 'https://restaurant.com/delivery-staff', required: true },
      { name: 'staff_id', label: 'Staff ID', type: 'text' },
    ],
    encodeData: (d) => ['Delivery Staff QR', (d.staff_id ? 'Staff ID: ' + d.staff_id : ''), (d.staff_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 699, name: 'Parcel QR', description: 'Food parcel tracking and identification', icon: '📮',
    categoryId: 9, filenamePrefix: 'parcel-qr', subcategory: 'Delivery',
    formFields: [
      { name: 'parcel_url', label: 'Parcel Tracking URL', type: 'url', placeholder: 'https://restaurant.com/parcel', required: true },
      { name: 'parcel_id', label: 'Parcel ID', type: 'text' },
    ],
    encodeData: (d) => ['Parcel QR', (d.parcel_id ? 'Parcel ID: ' + d.parcel_id : ''), (d.parcel_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 700, name: 'Checkout QR', description: 'Complete your order and pay', icon: '✅',
    categoryId: 9, filenamePrefix: 'checkout-qr', subcategory: 'Checkout',
    formFields: [
      { name: 'checkout_url', label: 'Checkout URL', type: 'url', placeholder: 'https://restaurant.com/checkout', required: true },
    ],
    encodeData: (d) => d.checkout_url,
  },
{
    id: 701, name: 'Restaurant Payment QR', description: 'Pay your restaurant bill', icon: '💳',
    categoryId: 9, filenamePrefix: 'restaurant-payment-qr', subcategory: 'Checkout',
    formFields: [
      { name: 'payment_url', label: 'Payment URL', type: 'url', placeholder: 'https://restaurant.com/pay', required: true },
      { name: 'amount', label: 'Amount', type: 'number' },
    ],
    encodeData: (d) => ['Restaurant Payment QR', (d.amount ? 'Amount: ' + d.amount : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 702, name: 'Bill Payment QR', description: 'Scan to pay your bill instantly', icon: '🧾',
    categoryId: 9, filenamePrefix: 'bill-payment-qr', subcategory: 'Checkout',
    formFields: [
      { name: 'payment_url', label: 'Bill Payment URL', type: 'url', placeholder: 'https://restaurant.com/bill-pay', required: true },
      { name: 'bill_id', label: 'Bill Number', type: 'text' },
    ],
    encodeData: (d) => ['Bill Payment QR', (d.bill_id ? 'Bill Number: ' + d.bill_id : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 703, name: 'Split Payment QR', description: 'Split the bill with your group', icon: '✂️',
    categoryId: 9, filenamePrefix: 'split-payment-qr', subcategory: 'Checkout',
    formFields: [
      { name: 'payment_url', label: 'Split Payment URL', type: 'url', placeholder: 'https://restaurant.com/split-pay', required: true },
      { name: 'split_count', label: 'Number of People', type: 'number', placeholder: '2', required: true },
      { name: 'bill_id', label: 'Bill Number', type: 'text' },
    ],
    encodeData: (d) => ['Split Payment QR', (d.split_count ? 'Number of People: ' + d.split_count : ''), (d.bill_id ? 'Bill Number: ' + d.bill_id : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 704, name: 'Tip QR', description: 'Leave a tip for your server', icon: '💰',
    categoryId: 9, filenamePrefix: 'tip-qr', subcategory: 'Checkout',
    formFields: [
      { name: 'tip_url', label: 'Tip URL', type: 'url', placeholder: 'https://restaurant.com/tip', required: true },
      { name: 'amount', label: 'Tip Amount', type: 'number' },
      { name: 'server_name', label: 'Server Name', type: 'text' },
    ],
    encodeData: (d) => ['Tip QR', (d.amount ? 'Tip Amount: ' + d.amount : ''), (d.server_name ? 'Server Name: ' + d.server_name : ''), (d.tip_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 705, name: 'Kitchen Workflow QR', description: 'Kitchen order workflow and tracking', icon: '👨‍🍳',
    categoryId: 9, filenamePrefix: 'kitchen-workflow-qr', subcategory: 'Kitchen Workflow',
    formFields: [
      { name: 'workflow_url', label: 'Workflow URL', type: 'url', placeholder: 'https://restaurant.com/kitchen', required: true },
    ],
    encodeData: (d) => d.workflow_url,
  },
{
    id: 706, name: 'Kitchen Order QR', description: 'View and manage kitchen orders', icon: '🍳',
    categoryId: 9, filenamePrefix: 'kitchen-order-qr', subcategory: 'Kitchen Workflow',
    formFields: [
      { name: 'order_url', label: 'Kitchen Orders URL', type: 'url', placeholder: 'https://restaurant.com/kitchen-orders', required: true },
      { name: 'station', label: 'Kitchen Station', type: 'select', defaultValue: 'main', options: [{ label: 'Main', value: 'main' }, { label: 'Grill', value: 'grill' }, { label: 'Pastry', value: 'pastry' }, { label: 'Salad', value: 'salad' }, { label: 'Fry', value: 'fry' }] },
    ],
    encodeData: (d) => ['Kitchen Order QR', (d.station ? 'Kitchen Station: ' + d.station : ''), (d.order_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 707, name: 'Recipe QR', description: 'Access the recipe for a dish', icon: '📖',
    categoryId: 9, filenamePrefix: 'recipe-qr', subcategory: 'Kitchen Workflow',
    formFields: [
      { name: 'recipe_url', label: 'Recipe URL', type: 'url', placeholder: 'https://restaurant.com/recipe', required: true },
      { name: 'recipe_name', label: 'Recipe Name', type: 'text' },
    ],
    encodeData: (d) => ['Recipe QR', (d.recipe_name ? 'Recipe Name: ' + d.recipe_name : ''), (d.recipe_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 708, name: 'Ingredient QR', description: 'Ingredient details and sourcing info', icon: '🥕',
    categoryId: 9, filenamePrefix: 'ingredient-qr', subcategory: 'Kitchen Workflow',
    formFields: [
      { name: 'ingredient_url', label: 'Ingredient Info URL', type: 'url', placeholder: 'https://restaurant.com/ingredient', required: true },
      { name: 'ingredient_name', label: 'Ingredient Name', type: 'text' },
    ],
    encodeData: (d) => ['Ingredient QR', (d.ingredient_name ? 'Ingredient Name: ' + d.ingredient_name : ''), (d.ingredient_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 709, name: 'Cooking Instruction QR', description: 'Step-by-step cooking instructions', icon: '📝',
    categoryId: 9, filenamePrefix: 'cooking-instruction-qr', subcategory: 'Kitchen Workflow',
    formFields: [
      { name: 'instruction_url', label: 'Instructions URL', type: 'url', placeholder: 'https://restaurant.com/cooking-instructions', required: true },
      { name: 'dish_name', label: 'Dish Name', type: 'text' },
    ],
    encodeData: (d) => ['Cooking Instruction QR', (d.dish_name ? 'Dish Name: ' + d.dish_name : ''), (d.instruction_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 710, name: 'Food Preparation QR', description: 'Food prep guidelines and timing', icon: '⏱️',
    categoryId: 9, filenamePrefix: 'food-preparation-qr', subcategory: 'Kitchen Workflow',
    formFields: [
      { name: 'prep_url', label: 'Prep Guide URL', type: 'url', placeholder: 'https://restaurant.com/prep', required: true },
      { name: 'prep_stage', label: 'Prep Stage', type: 'select', defaultValue: 'marination', options: [{ label: 'Marination', value: 'marination' }, { label: 'Chopping', value: 'chopping' }, { label: 'Cooking', value: 'cooking' }, { label: 'Plating', value: 'plating' }] },
    ],
    encodeData: (d) => ['Food Preparation QR', (d.prep_stage ? 'Prep Stage: ' + d.prep_stage : ''), (d.prep_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 711, name: 'Food Inventory QR', description: 'Track food inventory levels', icon: '📊',
    categoryId: 9, filenamePrefix: 'food-inventory-qr', subcategory: 'Inventory & Supply',
    formFields: [
      { name: 'inventory_url', label: 'Inventory URL', type: 'url', placeholder: 'https://restaurant.com/inventory', required: true },
    ],
    encodeData: (d) => d.inventory_url,
  },
{
    id: 712, name: 'Stock QR', description: 'Check stock levels and reorder', icon: '📦',
    categoryId: 9, filenamePrefix: 'stock-qr', subcategory: 'Inventory & Supply',
    formFields: [
      { name: 'stock_url', label: 'Stock URL', type: 'url', placeholder: 'https://restaurant.com/stock', required: true },
      { name: 'item_name', label: 'Item Name', type: 'text' },
    ],
    encodeData: (d) => ['Stock QR', (d.item_name ? 'Item Name: ' + d.item_name : ''), (d.stock_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 713, name: 'Supplier QR', description: 'Supplier information and ordering', icon: '🚚',
    categoryId: 9, filenamePrefix: 'supplier-qr', subcategory: 'Inventory & Supply',
    formFields: [
      { name: 'supplier_url', label: 'Supplier Portal URL', type: 'url', placeholder: 'https://restaurant.com/supplier', required: true },
      { name: 'supplier_name', label: 'Supplier Name', type: 'text' },
    ],
    encodeData: (d) => ['Supplier QR', (d.supplier_name ? 'Supplier Name: ' + d.supplier_name : ''), (d.supplier_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 714, name: 'Warehouse QR', description: 'Warehouse and storage management', icon: '🏭',
    categoryId: 9, filenamePrefix: 'warehouse-qr', subcategory: 'Inventory & Supply',
    formFields: [
      { name: 'warehouse_url', label: 'Warehouse URL', type: 'url', placeholder: 'https://restaurant.com/warehouse', required: true },
      { name: 'zone', label: 'Zone', type: 'text' },
    ],
    encodeData: (d) => ['Warehouse QR', (d.zone ? 'Zone: ' + d.zone : ''), (d.warehouse_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 715, name: 'Expiry Information QR', description: 'Check expiry dates of food items', icon: '📅',
    categoryId: 9, filenamePrefix: 'expiry-information-qr', subcategory: 'Inventory & Supply',
    formFields: [
      { name: 'expiry_url', label: 'Expiry Info URL', type: 'url', placeholder: 'https://restaurant.com/expiry', required: true },
      { name: 'item_name', label: 'Item Name', type: 'text' },
    ],
    encodeData: (d) => ['Expiry Information QR', (d.item_name ? 'Item Name: ' + d.item_name : ''), (d.expiry_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 716, name: 'Food Traceability QR', description: 'Trace food from farm to table', icon: '🔍',
    categoryId: 9, filenamePrefix: 'food-traceability-qr', subcategory: 'Food Safety',
    formFields: [
      { name: 'trace_url', label: 'Traceability URL', type: 'url', placeholder: 'https://restaurant.com/trace', required: true },
      { name: 'batch_id', label: 'Batch ID', type: 'text' },
    ],
    encodeData: (d) => ['Food Traceability QR', (d.batch_id ? 'Batch ID: ' + d.batch_id : ''), (d.trace_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 717, name: 'Batch QR', description: 'Track food batch and production details', icon: '🏷️',
    categoryId: 9, filenamePrefix: 'batch-qr', subcategory: 'Food Safety',
    formFields: [
      { name: 'batch_url', label: 'Batch URL', type: 'url', placeholder: 'https://restaurant.com/batch', required: true },
      { name: 'batch_id', label: 'Batch ID', type: 'text' },
    ],
    encodeData: (d) => ['Batch QR', (d.batch_id ? 'Batch ID: ' + d.batch_id : ''), (d.batch_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 718, name: 'Hygiene QR', description: 'Kitchen hygiene and sanitation checklist', icon: '🧼',
    categoryId: 9, filenamePrefix: 'hygiene-qr', subcategory: 'Food Safety',
    formFields: [
      { name: 'hygiene_url', label: 'Hygiene Checklist URL', type: 'url', placeholder: 'https://restaurant.com/hygiene', required: true },
    ],
    encodeData: (d) => d.hygiene_url,
  },
{
    id: 719, name: 'Food Safety QR', description: 'Food safety compliance and certification', icon: '🛡️',
    categoryId: 9, filenamePrefix: 'food-safety-qr', subcategory: 'Food Safety',
    formFields: [
      { name: 'safety_url', label: 'Food Safety URL', type: 'url', placeholder: 'https://restaurant.com/food-safety', required: true },
      { name: 'cert_type', label: 'Certification Type', type: 'select', defaultValue: 'fssai', options: [{ label: 'FSSAI', value: 'fssai' }, { label: 'HACCP', value: 'haccp' }, { label: 'ISO 22000', value: 'iso22000' }, { label: 'FDA', value: 'fda' }] },
    ],
    encodeData: (d) => ['Food Safety QR', (d.cert_type ? 'Certification Type: ' + d.cert_type : ''), (d.safety_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 720, name: 'Temperature Check QR', description: 'Log and monitor food temperatures', icon: '🌡️',
    categoryId: 9, filenamePrefix: 'temperature-check-qr', subcategory: 'Food Safety',
    formFields: [
      { name: 'temp_url', label: 'Temperature Log URL', type: 'url', placeholder: 'https://restaurant.com/temperature', required: true },
      { name: 'zone', label: 'Storage Zone', type: 'select', defaultValue: 'cold', options: [{ label: 'Cold Storage', value: 'cold' }, { label: 'Freezer', value: 'freezer' }, { label: 'Dry Storage', value: 'dry' }, { label: 'Hot Holding', value: 'hot' }] },
    ],
    encodeData: (d) => ['Temperature Check QR', (d.zone ? 'Storage Zone: ' + d.zone : ''), (d.temp_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 721, name: 'Restaurant Review QR', description: 'Leave a review for the restaurant', icon: '⭐',
    categoryId: 9, filenamePrefix: 'restaurant-review-qr', subcategory: 'Reviews & Feedback',
    formFields: [
      { name: 'review_url', label: 'Review URL', type: 'url', placeholder: 'https://restaurant.com/review', required: true },
    ],
    encodeData: (d) => d.review_url,
  },
{
    id: 722, name: 'Food Review QR', description: 'Review specific food items', icon: '🍴',
    categoryId: 9, filenamePrefix: 'food-review-qr', subcategory: 'Reviews & Feedback',
    formFields: [
      { name: 'review_url', label: 'Food Review URL', type: 'url', placeholder: 'https://restaurant.com/food-review', required: true },
      { name: 'dish_name', label: 'Dish Name', type: 'text' },
    ],
    encodeData: (d) => ['Food Review QR', (d.dish_name ? 'Dish Name: ' + d.dish_name : ''), (d.review_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 723, name: 'Google Review QR', description: 'Leave a Google review', icon: '🌟',
    categoryId: 9, filenamePrefix: 'google-review-qr', subcategory: 'Reviews & Feedback',
    formFields: [
      { name: 'review_url', label: 'Google Review URL', type: 'url', placeholder: 'https://search.google.com/local/writereview', required: true },
    ],
    encodeData: (d) => d.review_url,
  },
{
    id: 724, name: 'Feedback QR', description: 'Share your dining feedback', icon: '💬',
    categoryId: 9, filenamePrefix: 'feedback-qr', subcategory: 'Reviews & Feedback',
    formFields: [
      { name: 'feedback_url', label: 'Feedback URL', type: 'url', placeholder: 'https://restaurant.com/feedback', required: true },
      { name: 'feedback_type', label: 'Feedback Type', type: 'select', defaultValue: 'general', options: [{ label: 'General', value: 'general' }, { label: 'Food Quality', value: 'food' }, { label: 'Service', value: 'service' }, { label: 'Ambience', value: 'ambience' }] },
    ],
    encodeData: (d) => ['Feedback QR', (d.feedback_type ? 'Feedback Type: ' + d.feedback_type : ''), (d.feedback_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 725, name: 'Customer Survey QR', description: 'Complete a dining experience survey', icon: '📝',
    categoryId: 9, filenamePrefix: 'customer-survey-qr', subcategory: 'Reviews & Feedback',
    formFields: [
      { name: 'survey_url', label: 'Survey URL', type: 'url', placeholder: 'https://restaurant.com/survey', required: true },
    ],
    encodeData: (d) => d.survey_url,
  },
{
    id: 726, name: 'Experience Rating QR', description: 'Rate your overall experience', icon: '📊',
    categoryId: 9, filenamePrefix: 'experience-rating-qr', subcategory: 'Reviews & Feedback',
    formFields: [
      { name: 'rating_url', label: 'Rating URL', type: 'url', placeholder: 'https://restaurant.com/rate', required: true },
      { name: 'visit_date', label: 'Visit Date', type: 'date' },
    ],
    encodeData: (d) => ['Experience Rating QR', (d.visit_date ? 'Visit Date: ' + d.visit_date : ''), (d.rating_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 727, name: 'Loyalty QR', description: 'Restaurant loyalty program', icon: '🏅',
    categoryId: 9, filenamePrefix: 'loyalty-qr', subcategory: 'Loyalty & Retention',
    formFields: [
      { name: 'loyalty_url', label: 'Loyalty Program URL', type: 'url', placeholder: 'https://restaurant.com/loyalty', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text' },
    ],
    encodeData: (d) => ['Loyalty QR', (d.member_id ? 'Member ID: ' + d.member_id : ''), (d.loyalty_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 728, name: 'Reward QR', description: 'Redeem loyalty rewards', icon: '🎁',
    categoryId: 9, filenamePrefix: 'reward-qr', subcategory: 'Loyalty & Retention',
    formFields: [
      { name: 'reward_url', label: 'Rewards URL', type: 'url', placeholder: 'https://restaurant.com/rewards', required: true },
      { name: 'points', label: 'Points to Redeem', type: 'number' },
    ],
    encodeData: (d) => ['Reward QR', (d.points ? 'Points to Redeem: ' + d.points : ''), (d.reward_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 729, name: 'Membership QR', description: 'Restaurant membership card', icon: '💳',
    categoryId: 9, filenamePrefix: 'membership-qr', subcategory: 'Loyalty & Retention',
    formFields: [
      { name: 'membership_url', label: 'Membership URL', type: 'url', placeholder: 'https://restaurant.com/membership', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text' },
    ],
    encodeData: (d) => ['Membership QR', (d.member_id ? 'Member ID: ' + d.member_id : ''), (d.membership_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 730, name: 'VIP Customer QR', description: 'VIP customer benefits and access', icon: '👑',
    categoryId: 9, filenamePrefix: 'vip-customer-qr', subcategory: 'Loyalty & Retention',
    formFields: [
      { name: 'vip_url', label: 'VIP Portal URL', type: 'url', placeholder: 'https://restaurant.com/vip', required: true },
      { name: 'tier', label: 'VIP Tier', type: 'select', defaultValue: 'gold', options: [{ label: 'Silver', value: 'silver' }, { label: 'Gold', value: 'gold' }, { label: 'Platinum', value: 'platinum' }, { label: 'Diamond', value: 'diamond' }] },
    ],
    encodeData: (d) => ['VIP Customer QR', (d.tier ? 'VIP Tier: ' + d.tier : ''), (d.vip_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 731, name: 'Coupon QR', description: 'Redeem a restaurant coupon', icon: '🎟️',
    categoryId: 9, filenamePrefix: 'coupon-qr', subcategory: 'Loyalty & Retention',
    formFields: [
      { name: 'coupon_url', label: 'Coupon URL', type: 'url', placeholder: 'https://restaurant.com/coupon', required: true },
      { name: 'coupon_code', label: 'Coupon Code', type: 'text', placeholder: 'SAVE20' },
    ],
    encodeData: (d) => ['Coupon QR', (d.coupon_code ? 'Coupon Code: ' + d.coupon_code : ''), (d.coupon_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 732, name: 'Discount QR', description: 'Apply a discount to your order', icon: '🏷️',
    categoryId: 9, filenamePrefix: 'discount-qr', subcategory: 'Loyalty & Retention',
    formFields: [
      { name: 'discount_url', label: 'Discount URL', type: 'url', placeholder: 'https://restaurant.com/discount', required: true },
      { name: 'discount_type', label: 'Discount Type', type: 'select', defaultValue: 'percentage', options: [{ label: 'Percentage', value: 'percentage' }, { label: 'Fixed Amount', value: 'fixed' }, { label: 'Free Item', value: 'free_item' }] },
    ],
    encodeData: (d) => ['Discount QR', (d.discount_type ? 'Discount Type: ' + d.discount_type : ''), (d.discount_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 733, name: 'Social Media QR', description: 'Follow us on social media', icon: '📢',
    categoryId: 9, filenamePrefix: 'social-media-qr', subcategory: 'Engagement',
    formFields: [
      { name: 'social_url', label: 'Social Media URL', type: 'url', placeholder: 'https://restaurant.com/social', required: true },
    ],
    encodeData: (d) => d.social_url,
  },
{
    id: 734, name: 'Instagram QR', description: 'Follow our restaurant on Instagram', icon: '📸',
    categoryId: 9, filenamePrefix: 'instagram-qr', subcategory: 'Engagement',
    formFields: [
      { name: 'username', label: 'Instagram Username', type: 'text', placeholder: 'restaurant', required: true },
    ],
    encodeData: (d) => 'https://instagram.com/' + d.username?.replace('@', ''),
  },
{
    id: 735, name: 'WhatsApp QR', description: 'Chat with us on WhatsApp', icon: '💬',
    categoryId: 9, filenamePrefix: 'whatsapp-qr', subcategory: 'Engagement',
    formFields: [
      { name: 'phone', label: 'WhatsApp Number', type: 'tel', placeholder: '+91 98765 43210', required: true },
      { name: 'message', label: 'Welcome Message', type: 'text', placeholder: 'Hi! How can we help?' },
    ],
    encodeData: (d) => buildUrl('https://wa.me/' + d.phone?.replace(/[^0-9]/g, ''), { text: d.message }),
  },
{
    id: 736, name: 'WiFi QR', description: 'Connect to restaurant WiFi', icon: '📶',
    categoryId: 9, filenamePrefix: 'wifi-qr', subcategory: 'Engagement',
    formFields: [
      { name: 'ssid', label: 'WiFi Network Name', type: 'text', placeholder: 'Restaurant_WiFi', required: true },
      { name: 'password', label: 'WiFi Password', type: 'text' },
      { name: 'encryption', label: 'Encryption', type: 'select', defaultValue: 'WPA', options: [{ label: 'WPA/WPA2', value: 'WPA' }, { label: 'WEP', value: 'WEP' }, { label: 'None', value: 'nopass' }] },
    ],
    encodeData: (d) => 'WIFI:T:' + (d.encryption || 'WPA') + ';S:' + d.ssid + ';P:' + (d.password || '') + ';;',
  },
{
    id: 737, name: 'Newsletter QR', description: 'Subscribe to restaurant newsletter', icon: '📬',
    categoryId: 9, filenamePrefix: 'newsletter-qr', subcategory: 'Engagement',
    formFields: [
      { name: 'signup_url', label: 'Newsletter Signup URL', type: 'url', placeholder: 'https://restaurant.com/newsletter', required: true },
    ],
    encodeData: (d) => d.signup_url,
  },

{
    id: 738, name: 'Offer QR', description: 'Current restaurant offers and deals', icon: '🎯',
    categoryId: 9, filenamePrefix: 'offer-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://restaurant.com/offers', required: true },
      { name: 'offer_code', label: 'Offer Code', type: 'text' },
    ],
    encodeData: (d) => ['Offer QR', (d.offer_code ? 'Offer Code: ' + d.offer_code : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 739, name: 'Festival Offer QR', description: 'Special festival season offers', icon: '🎉',
    categoryId: 9, filenamePrefix: 'festival-offer-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'offer_url', label: 'Festival Offer URL', type: 'url', placeholder: 'https://restaurant.com/festival-offer', required: true },
      { name: 'festival', label: 'Festival', type: 'text' },
    ],
    encodeData: (d) => ['Festival Offer QR', (d.festival ? 'Festival: ' + d.festival : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 740, name: 'Combo Offer QR', description: 'Combo meal deals and bundles', icon: '🍱',
    categoryId: 9, filenamePrefix: 'combo-offer-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'offer_url', label: 'Combo Offer URL', type: 'url', placeholder: 'https://restaurant.com/combo-offer', required: true },
    ],
    encodeData: (d) => d.offer_url,
  },
{
    id: 741, name: 'Happy Hour QR', description: 'Happy hour specials and timings', icon: '🍹',
    categoryId: 9, filenamePrefix: 'happy-hour-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'happy_hour_url', label: 'Happy Hour URL', type: 'url', placeholder: 'https://restaurant.com/happy-hour', required: true },
      { name: 'timing', label: 'Happy Hour Timing', type: 'text', placeholder: '5 PM - 7 PM' },
    ],
    encodeData: (d) => ['Happy Hour QR', (d.timing ? 'Happy Hour Timing: ' + d.timing : ''), (d.happy_hour_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 742, name: 'Seasonal Menu QR', description: 'Seasonal specials and limited-time menu', icon: '🍂',
    categoryId: 9, filenamePrefix: 'seasonal-menu-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'menu_url', label: 'Seasonal Menu URL', type: 'url', placeholder: 'https://restaurant.com/seasonal', required: true },
      { name: 'season', label: 'Season', type: 'select', defaultValue: 'summer', options: [{ label: 'Spring', value: 'spring' }, { label: 'Summer', value: 'summer' }, { label: 'Autumn', value: 'autumn' }, { label: 'Winter', value: 'winter' }] },
    ],
    encodeData: (d) => ['Seasonal Menu QR', (d.season ? 'Season: ' + d.season : ''), (d.menu_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 743, name: 'Flash Sale QR', description: 'Limited-time flash sale deals', icon: '⚡',
    categoryId: 9, filenamePrefix: 'flash-sale-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'sale_url', label: 'Flash Sale URL', type: 'url', placeholder: 'https://restaurant.com/flash-sale', required: true },
      { name: 'validity', label: 'Valid Until', type: 'datetime-local' },
    ],
    encodeData: (d) => ['Flash Sale QR', (d.validity ? 'Valid Until: ' + d.validity : ''), (d.sale_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 744, name: 'Campaign QR', description: 'Marketing campaign landing page', icon: '📢',
    categoryId: 9, filenamePrefix: 'campaign-qr', subcategory: 'Advertising',
    formFields: [
      { name: 'campaign_url', label: 'Campaign URL', type: 'url', placeholder: 'https://restaurant.com/campaign', required: true },
      { name: 'utm_source', label: 'UTM Source', type: 'text', placeholder: 'qr-code' },
    ],
    encodeData: (d) => ['Campaign QR', (d.utm_source ? 'UTM Source: ' + d.utm_source : ''), (d.campaign_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 745, name: 'Poster QR', description: 'QR code for restaurant posters', icon: '🖼️',
    categoryId: 9, filenamePrefix: 'poster-qr', subcategory: 'Advertising',
    formFields: [
      { name: 'landing_url', label: 'Landing Page URL', type: 'url', placeholder: 'https://restaurant.com/poster-offer', required: true },
    ],
    encodeData: (d) => d.landing_url,
  },
{
    id: 746, name: 'Flyer QR', description: 'QR code for restaurant flyers', icon: '📃',
    categoryId: 9, filenamePrefix: 'flyer-qr', subcategory: 'Advertising',
    formFields: [
      { name: 'landing_url', label: 'Landing Page URL', type: 'url', placeholder: 'https://restaurant.com/flyer-offer', required: true },
    ],
    encodeData: (d) => d.landing_url,
  },
{
    id: 747, name: 'Table Tent QR', description: 'QR code for table tent displays', icon: '⛺',
    categoryId: 9, filenamePrefix: 'table-tent-qr', subcategory: 'Advertising',
    formFields: [
      { name: 'landing_url', label: 'Table Tent URL', type: 'url', placeholder: 'https://restaurant.com/table-tent', required: true },
    ],
    encodeData: (d) => d.landing_url,
  },
{
    id: 748, name: 'Window Sticker QR', description: 'QR code for window display', icon: '🪟',
    categoryId: 9, filenamePrefix: 'window-sticker-qr', subcategory: 'Advertising',
    formFields: [
      { name: 'landing_url', label: 'Landing Page URL', type: 'url', placeholder: 'https://restaurant.com/window-offer', required: true },
    ],
    encodeData: (d) => d.landing_url,
  },

{
    id: 749, name: 'Lead Capture QR', description: 'Capture customer leads and info', icon: '🧲',
    categoryId: 9, filenamePrefix: 'lead-capture-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'lead_url', label: 'Lead Form URL', type: 'url', placeholder: 'https://restaurant.com/lead-capture', required: true },
    ],
    encodeData: (d) => d.lead_url,
  },
{
    id: 750, name: 'Reservation QR', description: 'Make a restaurant reservation', icon: '📅',
    categoryId: 9, filenamePrefix: 'reservation-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'reservation_url', label: 'Reservation URL', type: 'url', placeholder: 'https://restaurant.com/reserve', required: true },
      { name: 'guests', label: 'Number of Guests', type: 'number', placeholder: '2' },
    ],
    encodeData: (d) => ['Reservation QR', (d.guests ? 'Number of Guests: ' + d.guests : ''), (d.reservation_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 751, name: 'Event Booking QR', description: 'Book restaurant for events and parties', icon: '🎊',
    categoryId: 9, filenamePrefix: 'event-booking-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'booking_url', label: 'Event Booking URL', type: 'url', placeholder: 'https://restaurant.com/events', required: true },
      { name: 'event_type', label: 'Event Type', type: 'select', defaultValue: 'birthday', options: [{ label: 'Birthday', value: 'birthday' }, { label: 'Corporate', value: 'corporate' }, { label: 'Wedding', value: 'wedding' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Event Booking QR', (d.event_type ? 'Event Type: ' + d.event_type : ''), (d.booking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 752, name: 'Catering Inquiry QR', description: 'Inquire about catering services', icon: '🍴',
    categoryId: 9, filenamePrefix: 'catering-inquiry-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'inquiry_url', label: 'Catering Inquiry URL', type: 'url', placeholder: 'https://restaurant.com/catering', required: true },
      { name: 'event_date', label: 'Event Date', type: 'date' },
    ],
    encodeData: (d) => ['Catering Inquiry QR', (d.event_date ? 'Event Date: ' + d.event_date : ''), (d.inquiry_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 753, name: 'Staff Attendance QR', description: 'Mark staff attendance', icon: '🕐',
    categoryId: 9, filenamePrefix: 'staff-attendance-qr', subcategory: 'Staff Management',
    formFields: [
      { name: 'attendance_url', label: 'Attendance URL', type: 'url', placeholder: 'https://restaurant.com/attendance', required: true },
      { name: 'staff_id', label: 'Staff ID', type: 'text' },
    ],
    encodeData: (d) => ['Staff Attendance QR', (d.staff_id ? 'Staff ID: ' + d.staff_id : ''), (d.attendance_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 754, name: 'Employee QR', description: 'Employee identification and access', icon: '🪪',
    categoryId: 9, filenamePrefix: 'employee-qr', subcategory: 'Staff Management',
    formFields: [
      { name: 'employee_url', label: 'Employee Portal URL', type: 'url', placeholder: 'https://restaurant.com/employee', required: true },
      { name: 'employee_id', label: 'Employee ID', type: 'text' },
    ],
    encodeData: (d) => ['Employee QR', (d.employee_id ? 'Employee ID: ' + d.employee_id : ''), (d.employee_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 755, name: 'Shift QR', description: 'View and manage work shifts', icon: '🕐',
    categoryId: 9, filenamePrefix: 'shift-qr', subcategory: 'Staff Management',
    formFields: [
      { name: 'shift_url', label: 'Shift Schedule URL', type: 'url', placeholder: 'https://restaurant.com/shifts', required: true },
      { name: 'shift_type', label: 'Shift Type', type: 'select', defaultValue: 'morning', options: [{ label: 'Morning', value: 'morning' }, { label: 'Afternoon', value: 'afternoon' }, { label: 'Evening', value: 'evening' }, { label: 'Night', value: 'night' }] },
    ],
    encodeData: (d) => ['Shift QR', (d.shift_type ? 'Shift Type: ' + d.shift_type : ''), (d.shift_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 756, name: 'Kitchen Staff QR', description: 'Kitchen staff identification', icon: '👨‍🍳',
    categoryId: 9, filenamePrefix: 'kitchen-staff-qr', subcategory: 'Staff Management',
    formFields: [
      { name: 'staff_url', label: 'Kitchen Staff URL', type: 'url', placeholder: 'https://restaurant.com/kitchen-staff', required: true },
      { name: 'role', label: 'Role', type: 'select', defaultValue: 'chef', options: [{ label: 'Head Chef', value: 'head_chef' }, { label: 'Sous Chef', value: 'sous_chef' }, { label: 'Line Cook', value: 'line_cook' }, { label: 'Prep Cook', value: 'prep_cook' }, { label: 'Dishwasher', value: 'dishwasher' }] },
    ],
    encodeData: (d) => ['Kitchen Staff QR', (d.role ? 'Role: ' + d.role : ''), (d.staff_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 757, name: 'Delivery Staff Ops QR', description: 'Delivery staff operations portal', icon: '🛵',
    categoryId: 9, filenamePrefix: 'delivery-staff-ops-qr', subcategory: 'Staff Management',
    formFields: [
      { name: 'ops_url', label: 'Operations URL', type: 'url', placeholder: 'https://restaurant.com/delivery-ops', required: true },
      { name: 'staff_id', label: 'Staff ID', type: 'text' },
    ],
    encodeData: (d) => ['Delivery Staff Ops QR', (d.staff_id ? 'Staff ID: ' + d.staff_id : ''), (d.ops_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 758, name: 'SOP QR', description: 'Standard operating procedures', icon: '📋',
    categoryId: 9, filenamePrefix: 'sop-qr', subcategory: 'Internal Systems',
    formFields: [
      { name: 'sop_url', label: 'SOP Document URL', type: 'url', placeholder: 'https://restaurant.com/sop', required: true },
      { name: 'department', label: 'Department', type: 'select', defaultValue: 'kitchen', options: [{ label: 'Kitchen', value: 'kitchen' }, { label: 'Front of House', value: 'foh' }, { label: 'Delivery', value: 'delivery' }, { label: 'Management', value: 'management' }] },
    ],
    encodeData: (d) => ['SOP QR', (d.department ? 'Department: ' + d.department : ''), (d.sop_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 759, name: 'Restaurant Training QR', description: 'Staff training materials and videos', icon: '📚',
    categoryId: 9, filenamePrefix: 'restaurant-training-qr', subcategory: 'Internal Systems',
    formFields: [
      { name: 'training_url', label: 'Training URL', type: 'url', placeholder: 'https://restaurant.com/training', required: true },
      { name: 'module', label: 'Training Module', type: 'text' },
    ],
    encodeData: (d) => ['Restaurant Training QR', (d.module ? 'Training Module: ' + d.module : ''), (d.training_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 760, name: 'Staff Guidelines QR', description: 'Staff guidelines and code of conduct', icon: '📜',
    categoryId: 9, filenamePrefix: 'staff-guidelines-qr', subcategory: 'Internal Systems',
    formFields: [
      { name: 'guidelines_url', label: 'Guidelines URL', type: 'url', placeholder: 'https://restaurant.com/guidelines', required: true },
    ],
    encodeData: (d) => d.guidelines_url,
  },
{
    id: 761, name: 'Cleaning Checklist QR', description: 'Daily cleaning and sanitization checklist', icon: '🧹',
    categoryId: 9, filenamePrefix: 'cleaning-checklist-qr', subcategory: 'Internal Systems',
    formFields: [
      { name: 'checklist_url', label: 'Checklist URL', type: 'url', placeholder: 'https://restaurant.com/cleaning', required: true },
      { name: 'area', label: 'Area', type: 'select', defaultValue: 'kitchen', options: [{ label: 'Kitchen', value: 'kitchen' }, { label: 'Dining Area', value: 'dining' }, { label: 'Restrooms', value: 'restrooms' }, { label: 'Exterior', value: 'exterior' }] },
    ],
    encodeData: (d) => ['Cleaning Checklist QR', (d.area ? 'Area: ' + d.area : ''), (d.checklist_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 762, name: 'Emergency Contact QR', description: 'Emergency contacts and procedures', icon: '🆘',
    categoryId: 9, filenamePrefix: 'emergency-contact-qr', subcategory: 'Internal Systems',
    formFields: [
      { name: 'emergency_url', label: 'Emergency Info URL', type: 'url', placeholder: 'https://restaurant.com/emergency', required: true },
      { name: 'contact_number', label: 'Emergency Number', type: 'tel' },
    ],
    encodeData: (d) => ['Emergency Contact QR', (d.contact_number ? 'Emergency Number: ' + d.contact_number : ''), (d.emergency_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 763, name: 'Inventory QR', description: 'Restaurant inventory management', icon: '📊',
    categoryId: 9, filenamePrefix: 'inventory-qr', subcategory: 'Management',
    formFields: [
      { name: 'inventory_url', label: 'Inventory URL', type: 'url', placeholder: 'https://restaurant.com/inventory-mgmt', required: true },
    ],
    encodeData: (d) => d.inventory_url,
  },
{
    id: 764, name: 'Supplier Management QR', description: 'Manage suppliers and purchase orders', icon: '🤝',
    categoryId: 9, filenamePrefix: 'supplier-management-qr', subcategory: 'Management',
    formFields: [
      { name: 'supplier_url', label: 'Supplier Management URL', type: 'url', placeholder: 'https://restaurant.com/suppliers', required: true },
    ],
    encodeData: (d) => d.supplier_url,
  },
{
    id: 765, name: 'Purchase Order QR', description: 'Create and track purchase orders', icon: '🛒',
    categoryId: 9, filenamePrefix: 'purchase-order-qr', subcategory: 'Management',
    formFields: [
      { name: 'po_url', label: 'Purchase Order URL', type: 'url', placeholder: 'https://restaurant.com/purchase-orders', required: true },
      { name: 'po_number', label: 'PO Number', type: 'text' },
    ],
    encodeData: (d) => ['Purchase Order QR', (d.po_number ? 'PO Number: ' + d.po_number : ''), (d.po_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 766, name: 'Expense QR', description: 'Track and manage restaurant expenses', icon: '💵',
    categoryId: 9, filenamePrefix: 'expense-qr', subcategory: 'Management',
    formFields: [
      { name: 'expense_url', label: 'Expense Tracker URL', type: 'url', placeholder: 'https://restaurant.com/expenses', required: true },
      { name: 'category', label: 'Expense Category', type: 'select', defaultValue: 'food_cost', options: [{ label: 'Food Cost', value: 'food_cost' }, { label: 'Labor', value: 'labor' }, { label: 'Utilities', value: 'utilities' }, { label: 'Rent', value: 'rent' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Expense QR', (d.category ? 'Expense Category: ' + d.category : ''), (d.expense_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 767, name: 'Cloud Kitchen QR', description: 'Cloud kitchen hub management', icon: '☁️',
    categoryId: 9, filenamePrefix: 'cloud-kitchen-qr', subcategory: 'Cloud Kitchen',
    formFields: [
      { name: 'hub_url', label: 'Cloud Kitchen URL', type: 'url', placeholder: 'https://cloudkitchen.com/hub', required: true },
    ],
    encodeData: (d) => d.hub_url,
  },
{
    id: 768, name: 'Virtual Restaurant QR', description: 'Virtual restaurant brand link', icon: '👻',
    categoryId: 9, filenamePrefix: 'virtual-restaurant-qr', subcategory: 'Cloud Kitchen',
    formFields: [
      { name: 'brand_url', label: 'Virtual Brand URL', type: 'url', placeholder: 'https://virtualrestaurant.com', required: true },
      { name: 'brand_name', label: 'Brand Name', type: 'text' },
    ],
    encodeData: (d) => ['Virtual Restaurant QR', (d.brand_name ? 'Brand Name: ' + d.brand_name : ''), (d.brand_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 769, name: 'Delivery Brand QR', description: 'Delivery-only restaurant brand', icon: '🛵',
    categoryId: 9, filenamePrefix: 'delivery-brand-qr', subcategory: 'Cloud Kitchen',
    formFields: [
      { name: 'brand_url', label: 'Delivery Brand URL', type: 'url', placeholder: 'https://deliverybrand.com', required: true },
    ],
    encodeData: (d) => d.brand_url,
  },
{
    id: 770, name: 'Online Food Brand QR', description: 'Online food brand storefront', icon: '🌐',
    categoryId: 9, filenamePrefix: 'online-food-brand-qr', subcategory: 'Cloud Kitchen',
    formFields: [
      { name: 'storefront_url', label: 'Storefront URL', type: 'url', placeholder: 'https://foodbrand.com/store', required: true },
    ],
    encodeData: (d) => d.storefront_url,
  },

{
    id: 771, name: 'Swiggy QR', description: 'Order from Swiggy', icon: '🟠',
    categoryId: 9, filenamePrefix: 'swiggy-qr', subcategory: 'Platforms',
    formFields: [
      { name: 'swiggy_url', label: 'Swiggy Restaurant URL', type: 'url', placeholder: 'https://swiggy.com/restaurants/...', required: true },
    ],
    encodeData: (d) => d.swiggy_url,
  },
{
    id: 772, name: 'Zomato QR', description: 'Order from Zomato', icon: '🔴',
    categoryId: 9, filenamePrefix: 'zomato-qr', subcategory: 'Platforms',
    formFields: [
      { name: 'zomato_url', label: 'Zomato Restaurant URL', type: 'url', placeholder: 'https://zomato.com/...', required: true },
    ],
    encodeData: (d) => d.zomato_url,
  },
{
    id: 773, name: 'Uber Eats QR', description: 'Order from Uber Eats', icon: '🟢',
    categoryId: 9, filenamePrefix: 'uber-eats-qr', subcategory: 'Platforms',
    formFields: [
      { name: 'uber_eats_url', label: 'Uber Eats URL', type: 'url', placeholder: 'https://ubereats.com/...', required: true },
    ],
    encodeData: (d) => d.uber_eats_url,
  },
{
    id: 774, name: 'Foodpanda QR', description: 'Order from Foodpanda', icon: '🐼',
    categoryId: 9, filenamePrefix: 'foodpanda-qr', subcategory: 'Platforms',
    formFields: [
      { name: 'foodpanda_url', label: 'Foodpanda URL', type: 'url', placeholder: 'https://foodpanda.com/...', required: true },
    ],
    encodeData: (d) => d.foodpanda_url,
  },

{
    id: 775, name: 'Delivery Confirmation QR', description: 'Confirm delivery receipt', icon: '✅',
    categoryId: 9, filenamePrefix: 'delivery-confirmation-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'confirm_url', label: 'Confirmation URL', type: 'url', placeholder: 'https://restaurant.com/delivery-confirm', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text', required: true },
    ],
    encodeData: (d) => ['Delivery Confirmation QR', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.confirm_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 776, name: 'Pickup Confirmation QR', description: 'Confirm order pickup', icon: '📦',
    categoryId: 9, filenamePrefix: 'pickup-confirmation-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'confirm_url', label: 'Pickup Confirmation URL', type: 'url', placeholder: 'https://restaurant.com/pickup-confirm', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text', required: true },
    ],
    encodeData: (d) => ['Pickup Confirmation QR', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.confirm_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 777, name: 'Franchise QR', description: 'Franchise information and inquiry', icon: '🏪',
    categoryId: 9, filenamePrefix: 'franchise-qr', subcategory: 'Franchise',
    formFields: [
      { name: 'franchise_url', label: 'Franchise URL', type: 'url', placeholder: 'https://brand.com/franchise', required: true },
      { name: 'brand_name', label: 'Brand Name', type: 'text' },
    ],
    encodeData: (d) => ['Franchise QR', (d.brand_name ? 'Brand Name: ' + d.brand_name : ''), (d.franchise_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 778, name: 'Branch QR', description: 'Specific branch information', icon: '📍',
    categoryId: 9, filenamePrefix: 'branch-qr', subcategory: 'Franchise',
    formFields: [
      { name: 'branch_url', label: 'Branch URL', type: 'url', placeholder: 'https://brand.com/branch', required: true },
      { name: 'branch_name', label: 'Branch Name', type: 'text' },
    ],
    encodeData: (d) => ['Branch QR', (d.branch_name ? 'Branch Name: ' + d.branch_name : ''), (d.branch_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 779, name: 'Multi Outlet QR', description: 'Access all restaurant outlets', icon: '🏬',
    categoryId: 9, filenamePrefix: 'multi-outlet-qr', subcategory: 'Franchise',
    formFields: [
      { name: 'outlets_url', label: 'Outlets URL', type: 'url', placeholder: 'https://brand.com/outlets', required: true },
    ],
    encodeData: (d) => d.outlets_url,
  },
{
    id: 780, name: 'Chain Restaurant QR', description: 'Chain restaurant directory', icon: '🔗',
    categoryId: 9, filenamePrefix: 'chain-restaurant-qr', subcategory: 'Franchise',
    formFields: [
      { name: 'chain_url', label: 'Chain Directory URL', type: 'url', placeholder: 'https://brand.com/chain', required: true },
    ],
    encodeData: (d) => d.chain_url,
  },

{
    id: 781, name: 'Store Locator QR', description: 'Find nearest restaurant location', icon: '🗺️',
    categoryId: 9, filenamePrefix: 'store-locator-qr', subcategory: 'Location Systems',
    formFields: [
      { name: 'locator_url', label: 'Store Locator URL', type: 'url', placeholder: 'https://brand.com/locations', required: true },
    ],
    encodeData: (d) => d.locator_url,
  },
{
    id: 782, name: 'Branch Menu QR', description: 'Branch-specific menu', icon: '📋',
    categoryId: 9, filenamePrefix: 'branch-menu-qr', subcategory: 'Location Systems',
    formFields: [
      { name: 'menu_url', label: 'Branch Menu URL', type: 'url', placeholder: 'https://brand.com/branch-menu', required: true },
      { name: 'branch_id', label: 'Branch ID', type: 'text' },
    ],
    encodeData: (d) => ['Branch Menu QR', (d.branch_id ? 'Branch ID: ' + d.branch_id : ''), (d.menu_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 783, name: 'Branch Review QR', description: 'Review a specific branch', icon: '⭐',
    categoryId: 9, filenamePrefix: 'branch-review-qr', subcategory: 'Location Systems',
    formFields: [
      { name: 'review_url', label: 'Branch Review URL', type: 'url', placeholder: 'https://brand.com/branch-review', required: true },
      { name: 'branch_name', label: 'Branch Name', type: 'text' },
    ],
    encodeData: (d) => ['Branch Review QR', (d.branch_name ? 'Branch Name: ' + d.branch_name : ''), (d.review_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 784, name: 'Regional Offer QR', description: 'Region-specific offers and deals', icon: '🎯',
    categoryId: 9, filenamePrefix: 'regional-offer-qr', subcategory: 'Location Systems',
    formFields: [
      { name: 'offer_url', label: 'Regional Offer URL', type: 'url', placeholder: 'https://brand.com/regional-offer', required: true },
      { name: 'region', label: 'Region', type: 'text' },
    ],
    encodeData: (d) => ['Regional Offer QR', (d.region ? 'Region: ' + d.region : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 785, name: 'Food Package QR', description: 'Food package information', icon: '📦',
    categoryId: 9, filenamePrefix: 'food-package-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'package_url', label: 'Package Info URL', type: 'url', placeholder: 'https://brand.com/package', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text' },
    ],
    encodeData: (d) => ['Food Package QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.package_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 786, name: 'Beverage QR', description: 'Beverage product information', icon: '🥤',
    categoryId: 9, filenamePrefix: 'beverage-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'beverage_url', label: 'Beverage Info URL', type: 'url', placeholder: 'https://brand.com/beverage', required: true },
      { name: 'beverage_name', label: 'Beverage Name', type: 'text' },
    ],
    encodeData: (d) => ['Beverage QR', (d.beverage_name ? 'Beverage Name: ' + d.beverage_name : ''), (d.beverage_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 787, name: 'Bottle QR', description: 'Bottle product details and traceability', icon: '🍾',
    categoryId: 9, filenamePrefix: 'bottle-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'bottle_url', label: 'Bottle Info URL', type: 'url', placeholder: 'https://brand.com/bottle', required: true },
      { name: 'batch_id', label: 'Batch ID', type: 'text' },
    ],
    encodeData: (d) => ['Bottle QR', (d.batch_id ? 'Batch ID: ' + d.batch_id : ''), (d.bottle_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 788, name: 'Snack QR', description: 'Snack product information', icon: '🍿',
    categoryId: 9, filenamePrefix: 'snack-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'snack_url', label: 'Snack Info URL', type: 'url', placeholder: 'https://brand.com/snack', required: true },
    ],
    encodeData: (d) => d.snack_url,
  },
{
    id: 789, name: 'Grocery QR', description: 'Grocery item details and origin', icon: '🛒',
    categoryId: 9, filenamePrefix: 'grocery-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'grocery_url', label: 'Grocery Info URL', type: 'url', placeholder: 'https://brand.com/grocery', required: true },
      { name: 'sku', label: 'SKU / Product Code', type: 'text' },
    ],
    encodeData: (d) => ['Grocery QR', (d.sku ? 'SKU / Product Code: ' + d.sku : ''), (d.grocery_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 790, name: 'Nutrition QR', description: 'Nutritional information and facts', icon: '📊',
    categoryId: 9, filenamePrefix: 'nutrition-qr', subcategory: 'Information',
    formFields: [
      { name: 'nutrition_url', label: 'Nutrition Info URL', type: 'url', placeholder: 'https://brand.com/nutrition', required: true },
      { name: 'serving_size', label: 'Serving Size', type: 'text' },
    ],
    encodeData: (d) => ['Nutrition QR', (d.serving_size ? 'Serving Size: ' + d.serving_size : ''), (d.nutrition_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 791, name: 'Ingredient Info QR', description: 'Full ingredient list and nutritional details', icon: '🥗',
    categoryId: 9, filenamePrefix: 'ingredient-info-qr', subcategory: 'Information',
    formFields: [
      { name: 'ingredient_url', label: 'Ingredient List URL', type: 'url', placeholder: 'https://brand.com/ingredients', required: true },
    ],
    encodeData: (d) => d.ingredient_url,
  },
{
    id: 792, name: 'Recipe on Pack QR', description: 'Recipe suggestion on food packaging', icon: '👨‍🍳',
    categoryId: 9, filenamePrefix: 'recipe-on-pack-qr', subcategory: 'Information',
    formFields: [
      { name: 'recipe_url', label: 'Recipe URL', type: 'url', placeholder: 'https://brand.com/recipe', required: true },
    ],
    encodeData: (d) => d.recipe_url,
  },
{
    id: 793, name: 'Expiry QR', description: 'Product expiry date and storage info', icon: '📅',
    categoryId: 9, filenamePrefix: 'expiry-qr', subcategory: 'Information',
    formFields: [
      { name: 'expiry_url', label: 'Expiry Info URL', type: 'url', placeholder: 'https://brand.com/expiry', required: true },
      { name: 'expiry_date', label: 'Expiry Date', type: 'date' },
      { name: 'storage', label: 'Storage Instructions', type: 'text' },
    ],
    encodeData: (d) => ['Expiry QR', (d.expiry_date ? 'Expiry Date: ' + d.expiry_date : ''), (d.storage ? 'Storage Instructions: ' + d.storage : ''), (d.expiry_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 794, name: 'Allergy Info QR', description: 'Allergen information and warnings', icon: '⚠️',
    categoryId: 9, filenamePrefix: 'allergy-info-qr', subcategory: 'Information',
    formFields: [
      { name: 'allergy_url', label: 'Allergy Info URL', type: 'url', placeholder: 'https://brand.com/allergens', required: true },
      { name: 'allergens', label: 'Contains', type: 'text' },
    ],
    encodeData: (d) => ['Allergy Info QR', (d.allergens ? 'Contains: ' + d.allergens : ''), (d.allergy_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 795, name: 'Authenticity QR', description: 'Verify product authenticity', icon: '✅',
    categoryId: 9, filenamePrefix: 'authenticity-qr', subcategory: 'Trust & Compliance',
    formFields: [
      { name: 'auth_url', label: 'Authenticity URL', type: 'url', placeholder: 'https://brand.com/verify', required: true },
      { name: 'serial_number', label: 'Serial Number', type: 'text' },
    ],
    encodeData: (d) => ['Authenticity QR', (d.serial_number ? 'Serial Number: ' + d.serial_number : ''), (d.auth_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 796, name: 'Certification QR', description: 'Food safety and quality certifications', icon: '🏅',
    categoryId: 9, filenamePrefix: 'certification-qr', subcategory: 'Trust & Compliance',
    formFields: [
      { name: 'cert_url', label: 'Certification URL', type: 'url', placeholder: 'https://brand.com/certifications', required: true },
      { name: 'cert_type', label: 'Certification Type', type: 'select', defaultValue: 'fssai', options: [{ label: 'FSSAI', value: 'fssai' }, { label: 'Organic', value: 'organic' }, { label: 'Halal', value: 'halal' }, { label: 'Kosher', value: 'kosher' }, { label: 'Non-GMO', value: 'nongmo' }] },
    ],
    encodeData: (d) => ['Certification QR', (d.cert_type ? 'Certification Type: ' + d.cert_type : ''), (d.cert_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 797, name: 'Source Information QR', description: 'Product origin and sourcing details', icon: '🌍',
    categoryId: 9, filenamePrefix: 'source-information-qr', subcategory: 'Trust & Compliance',
    formFields: [
      { name: 'source_url', label: 'Source Info URL', type: 'url', placeholder: 'https://brand.com/source', required: true },
      { name: 'origin', label: 'Country of Origin', type: 'text' },
    ],
    encodeData: (d) => ['Source Information QR', (d.origin ? 'Country of Origin: ' + d.origin : ''), (d.source_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 798, name: 'Dynamic QR', description: 'Dynamic QR with changeable destination', icon: '🔄',
    categoryId: 9, filenamePrefix: 'dynamic-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'dynamic_url', label: 'Dynamic URL', type: 'url', placeholder: 'https://restaurant.com/dynamic', required: true },
      { name: 'campaign_id', label: 'Campaign ID', type: 'text' },
    ],
    encodeData: (d) => ['Dynamic QR', (d.campaign_id ? 'Campaign ID: ' + d.campaign_id : ''), (d.dynamic_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 799, name: 'Scan Insights QR', description: 'Track scan analytics and metrics', icon: '📊',
    categoryId: 9, filenamePrefix: 'scan-insights-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'analytics_url', label: 'Analytics URL', type: 'url', placeholder: 'https://restaurant.com/scan-insights', required: true },
    ],
    encodeData: (d) => d.analytics_url,
  },
{
    id: 800, name: 'Customer Insights QR', description: 'Customer behavior and preferences data', icon: '👤',
    categoryId: 9, filenamePrefix: 'customer-insights-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'insights_url', label: 'Customer Insights URL', type: 'url', placeholder: 'https://restaurant.com/customer-insights', required: true },
    ],
    encodeData: (d) => d.insights_url,
  },
{
    id: 801, name: 'Device Insights QR', description: 'Device and platform analytics', icon: '📱',
    categoryId: 9, filenamePrefix: 'device-insights-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'device_url', label: 'Device Insights URL', type: 'url', placeholder: 'https://restaurant.com/device-insights', required: true },
    ],
    encodeData: (d) => d.device_url,
  },
{
    id: 802, name: 'Geo Insights QR', description: 'Geographic scan distribution data', icon: '🗺️',
    categoryId: 9, filenamePrefix: 'geo-insights-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'geo_url', label: 'Geo Insights URL', type: 'url', placeholder: 'https://restaurant.com/geo-insights', required: true },
    ],
    encodeData: (d) => d.geo_url,
  },

{
    id: 803, name: 'AI Menu QR', description: 'AI-curated personalized menu suggestions', icon: '🤖',
    categoryId: 9, filenamePrefix: 'ai-menu-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'ai_url', label: 'AI Menu URL', type: 'url', placeholder: 'https://restaurant.com/ai-menu', required: true },
      { name: 'preference', label: 'Dietary Preference', type: 'select', defaultValue: 'none', options: [{ label: 'None', value: 'none' }, { label: 'Vegetarian', value: 'vegetarian' }, { label: 'Vegan', value: 'vegan' }, { label: 'Gluten-Free', value: 'glutenfree' }, { label: 'Keto', value: 'keto' }] },
    ],
    encodeData: (d) => ['AI Menu QR', (d.preference ? 'Dietary Preference: ' + d.preference : ''), (d.ai_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 804, name: 'Personalized Menu QR', description: 'Personalized menu based on past orders', icon: '🎯',
    categoryId: 9, filenamePrefix: 'personalized-menu-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'personal_url', label: 'Personalized Menu URL', type: 'url', placeholder: 'https://restaurant.com/personalized', required: true },
      { name: 'customer_id', label: 'Customer ID', type: 'text' },
    ],
    encodeData: (d) => ['Personalized Menu QR', (d.customer_id ? 'Customer ID: ' + d.customer_id : ''), (d.personal_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 805, name: 'Smart Recommendation QR', description: 'Smart food recommendation engine', icon: '💡',
    categoryId: 9, filenamePrefix: 'smart-recommendation-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'recommend_url', label: 'Recommendation URL', type: 'url', placeholder: 'https://restaurant.com/recommend', required: true },
      { name: 'mood', label: 'Mood / Craving', type: 'select', defaultValue: 'comfort', options: [{ label: 'Comfort Food', value: 'comfort' }, { label: 'Healthy', value: 'healthy' }, { label: 'Spicy', value: 'spicy' }, { label: 'Sweet', value: 'sweet' }, { label: 'Light', value: 'light' }] },
    ],
    encodeData: (d) => ['Smart Recommendation QR', (d.mood ? 'Mood / Craving: ' + d.mood : ''), (d.recommend_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 806, name: 'Smart Table QR', description: 'IoT-enabled smart table experience', icon: '🪑',
    categoryId: 9, filenamePrefix: 'smart-table-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'smart_url', label: 'Smart Table URL', type: 'url', placeholder: 'https://restaurant.com/smart-table', required: true },
      { name: 'table_id', label: 'Table ID', type: 'text' },
    ],
    encodeData: (d) => ['Smart Table QR', (d.table_id ? 'Table ID: ' + d.table_id : ''), (d.smart_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 127, name: 'Product QR', description: 'Product page link', icon: '📦',
    categoryId: 10, filenamePrefix: 'product-qr', subcategory: 'Retail',
    formFields: [
      { name: 'product_url', label: 'Product URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.product_url,
  },
{
    id: 128, name: 'Price Tag', description: 'Product pricing label', icon: '🏷️',
    categoryId: 10, filenamePrefix: 'price-tag', subcategory: 'Retail',
    formFields: [
      { name: 'product_name', label: 'Product', type: 'text', required: true },
      { name: 'price', label: 'Price', type: 'text', required: true },
    ],
    encodeData: (d) => d.product_name + ' | ' + d.price,
  },
{
    id: 129, name: 'Inventory Tag', description: 'Inventory tracking tag', icon: '📋',
    categoryId: 10, filenamePrefix: 'inventory-tag', subcategory: 'Retail',
    formFields: [
      { name: 'sku', label: 'SKU', type: 'text', required: true },
      { name: 'product_name', label: 'Product', type: 'text', required: true },
    ],
    encodeData: (d) => 'SKU: ' + d.sku + ' | ' + d.product_name,
  },
{
    id: 130, name: 'Warranty Card', description: 'Product warranty information', icon: '🛡️',
    categoryId: 10, filenamePrefix: 'warranty-card', subcategory: 'Retail',
    formFields: [
      { name: 'product_name', label: 'Product', type: 'text', required: true },
      { name: 'serial_number', label: 'Serial Number', type: 'text', required: true },
      { name: 'purchase_date', label: 'Purchase Date', type: 'date', required: true },
    ],
    encodeData: (d) => 'Warranty | ' + d.product_name + ' | SN: ' + d.serial_number + ' | ' + d.purchase_date,
  },
{
    id: 132, name: 'Gift Card', description: 'Gift card information', icon: '🎁',
    categoryId: 10, filenamePrefix: 'gift-card', subcategory: 'Retail',
    formFields: [
      { name: 'card_number', label: 'Card Number', type: 'text', required: true },
      { name: 'amount', label: 'Amount', type: 'text', required: true },
    ],
    encodeData: (d) => 'Gift Card | ' + d.card_number + ' | ' + d.amount,
  },
{
    id: 134, name: 'Product Review', description: 'Product review link', icon: '⭐',
    categoryId: 10, filenamePrefix: 'product-review', subcategory: 'Retail',
    formFields: [
      { name: 'review_url', label: 'Review URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.review_url,
  },
{
    id: 135, name: 'Size Guide', description: 'Product size guide', icon: '📏',
    categoryId: 10, filenamePrefix: 'size-guide', subcategory: 'Retail',
    formFields: [
      { name: 'guide_url', label: 'Guide URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.guide_url,
  },
{
    id: 136, name: 'Care Instructions', description: 'Product care instructions', icon: '👔',
    categoryId: 10, filenamePrefix: 'care-instructions', subcategory: 'Retail',
    formFields: [
      { name: 'instructions_text', label: 'Instructions', type: 'textarea', required: true },
    ],
    encodeData: (d) => d.instructions_text,
  },
{
    id: 137, name: 'Authenticity Check', description: 'Product authenticity verification', icon: '✅',
    categoryId: 10, filenamePrefix: 'authenticity-check', subcategory: 'Retail',
    formFields: [
      { name: 'product_id', label: 'Product ID', type: 'text', required: true },
      { name: 'verification_url', label: 'Verify URL', type: 'url' },
    ],
    encodeData: (d) => ['Authenticity Check', d.product_id ? 'Product ID: ' + d.product_id : '', d.verification_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 138, name: 'Nutritional Info', description: 'Nutritional information', icon: '🥗',
    categoryId: 10, filenamePrefix: 'nutritional-info', subcategory: 'Retail',
    formFields: [
      { name: 'product_name', label: 'Product', type: 'text', required: true },
      { name: 'info_url', label: 'Info URL', type: 'url' },
    ],
    encodeData: (d) => ['Nutritional Info', d.product_name ? 'Product: ' + d.product_name : '', d.info_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 141, name: 'Tax Filing', description: 'Tax filing portal link', icon: '📋',
    categoryId: 11, filenamePrefix: 'tax-filing',
    formFields: [
      { name: 'filing_url', label: 'Filing URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.filing_url,
  },
{
    id: 142, name: 'Utility Bill', description: 'Utility bill payment link', icon: '💡',
    categoryId: 11, filenamePrefix: 'utility-bill',
    formFields: [
      { name: 'bill_url', label: 'Bill URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.bill_url,
  },
{
    id: 143, name: 'Public Transport', description: 'Public transport routes/schedule', icon: '🚌',
    categoryId: 11, filenamePrefix: 'public-transport',
    formFields: [
      { name: 'route_url', label: 'Route URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.route_url,
  },

{
    id: 148, name: 'Land Record', description: 'Land/property record', icon: '🏡',
    categoryId: 11, filenamePrefix: 'land-record',
    formFields: [
      { name: 'survey_number', label: 'Survey Number', type: 'text', required: true },
    ],
    encodeData: (d) => 'Land | ' + d.survey_number,
  },
{
    id: 149, name: 'Driving Test', description: 'Driving test application', icon: '🚗',
    categoryId: 11, filenamePrefix: 'driving-test',
    formFields: [
      { name: 'application_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.application_url,
  },
{
    id: 150, name: 'Tourist Visa', description: 'Tourist visa information', icon: '🛂',
    categoryId: 11, filenamePrefix: 'tourist-visa',
    formFields: [
      { name: 'visa_number', label: 'Visa Number', type: 'text', required: true },
      { name: 'country', label: 'Issuing Country', type: 'text', required: true },
      { name: 'valid_until', label: 'Valid Until', type: 'date' },
    ],
    encodeData: (d) => 'Tourist Visa | ' + d.visa_number + ' | ' + d.country + ' | ' + (d.valid_until || ''),
  },

{
    id: 151, name: 'Property Listing', description: 'Property for sale/rent', icon: '🏠',
    categoryId: 12, filenamePrefix: 'property-listing', subcategory: 'Property & Listing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.listing_url,
  },
{
    id: 152, name: 'Virtual Tour', description: '360° virtual property tour', icon: '👀',
    categoryId: 12, filenamePrefix: 'virtual-tour', subcategory: 'Property & Listing',
    formFields: [
      { name: 'tour_url', label: 'Tour URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.tour_url,
  },
{
    id: 153, name: 'Floor Plan', description: 'Property floor plan', icon: '📐',
    categoryId: 12, filenamePrefix: 'floor-plan', subcategory: 'Property & Listing',
    formFields: [
      { name: 'plan_url', label: 'Plan URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.plan_url,
  },
{
    id: 154, name: 'Mortgage Calculator', description: 'Mortgage calculation tool', icon: '🧮',
    categoryId: 12, filenamePrefix: 'mortgage-calculator', subcategory: 'Property & Listing',
    formFields: [
      { name: 'calculator_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 155, name: 'Agent Contact', description: 'Real estate agent contact', icon: '🤝',
    categoryId: 12, filenamePrefix: 'agent-contact', subcategory: 'Property & Listing',
    formFields: [
      { name: 'agent_name', label: 'Agent', type: 'text', required: true },
      { name: 'phone', label: 'Phone', type: 'tel', required: true },
    ],
    encodeData: (d) => 'Agent | ' + d.agent_name + ' | ' + d.phone,
  },
{
    id: 156, name: 'Open House', description: 'Open house event', icon: '🏡',
    categoryId: 12, filenamePrefix: 'open-house', subcategory: 'Property & Listing',
    formFields: [
      { name: 'property_address', label: 'Address', type: 'text', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
    ],
    encodeData: (d) => 'Open House | ' + d.property_address + ' | ' + d.date,
  },
{
    id: 157, name: 'Property Documents', description: 'Property documents link', icon: '📄',
    categoryId: 12, filenamePrefix: 'property-documents', subcategory: 'Property & Listing',
    formFields: [
      { name: 'document_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.document_url,
  },
{
    id: 158, name: 'HOA Info', description: 'Homeowners association info', icon: '🏘️',
    categoryId: 12, filenamePrefix: 'hoa-info', subcategory: 'Property & Listing',
    formFields: [
      { name: 'hoa_url', label: 'HOA URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.hoa_url,
  },

{
    id: 159, name: 'Shipping Label', description: 'Shipping label QR code', icon: '📮',
    categoryId: 13, filenamePrefix: 'shipping-label', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'tracking_number', label: 'Tracking #', type: 'text', required: true },
      { name: 'carrier', label: 'Carrier', type: 'text' },
    ],
    encodeData: (d) => 'Ship | ' + (d.carrier||'') + ' | ' + d.tracking_number,
  },
{
    id: 160, name: 'Package Tracking', description: 'Track a package', icon: '📦',
    categoryId: 13, filenamePrefix: 'package-tracking', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'tracking_number', label: 'Tracking #', type: 'text', required: true },
      { name: 'carrier', label: 'Carrier', type: 'select', required: true, options: [{ label: 'FedEx', value: 'fedex' }, { label: 'UPS', value: 'ups' }, { label: 'DHL', value: 'dhl' }, { label: 'USPS', value: 'usps' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => { const u = { fedex: 'https://fedex.com/tracking/', ups: 'https://ups.com/track?trackNums=', dhl: 'https://dhl.com/tracking/', usps: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=' }; return (u[d.carrier]||'') + d.tracking_number; },
  },
{
    id: 161, name: 'Warehouse Location', description: 'Warehouse bin location', icon: '🏭',
    categoryId: 13, filenamePrefix: 'warehouse-location', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'warehouse_id', label: 'Warehouse ID', type: 'text', required: true },
      { name: 'location_code', label: 'Location Code', type: 'text', required: true },
    ],
    encodeData: (d) => 'WH | ' + d.warehouse_id + ' | ' + d.location_code,
  },
{
    id: 162, name: 'Delivery Route', description: 'Delivery route map', icon: '🗺️',
    categoryId: 13, filenamePrefix: 'delivery-route', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'route_url', label: 'Route URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.route_url,
  },
{
    id: 163, name: 'Return Shipment', description: 'Return shipping label', icon: '↩️',
    categoryId: 13, filenamePrefix: 'return-shipment', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'return_url', label: 'Return URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.return_url,
  },
{
    id: 164, name: 'Freight Bill', description: 'Freight bill of lading', icon: '🚛',
    categoryId: 13, filenamePrefix: 'freight-bill', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'bill_number', label: 'Bill #', type: 'text', required: true },
      { name: 'carrier', label: 'Carrier', type: 'text', required: true },
    ],
    encodeData: (d) => 'Freight | ' + d.bill_number + ' | ' + d.carrier,
  },
{
    id: 165, name: 'Customs Declaration', description: 'Customs declaration form', icon: '🛃',
    categoryId: 13, filenamePrefix: 'customs-declaration', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'declaration_number', label: 'Declaration #', type: 'text', required: true },
    ],
    encodeData: (d) => 'Customs | ' + d.declaration_number,
  },
{
    id: 166, name: 'Supply Chain', description: 'Supply chain tracking', icon: '🔗',
    categoryId: 13, filenamePrefix: 'supply-chain', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'product_id', label: 'Product ID', type: 'text', required: true },
    ],
    encodeData: (d) => 'Supply | ' + d.product_id,
  },

{
    id: 807, name: 'Vehicle QR', description: 'Quick access to vehicle information', icon: '🚘',
    categoryId: 13, filenamePrefix: 'vehicle-qr', subcategory: 'Core Vehicle',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Toyota Camry 2024', required: true },
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'ABC-1234', required: true },
      { name: 'vehicle_url', label: 'Vehicle Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.vehicle_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 808, name: 'Vehicle Info QR', description: 'Detailed vehicle information portal', icon: '📋',
    categoryId: 13, filenamePrefix: 'vehicle-info-qr', subcategory: 'Core Vehicle',
    formFields: [
      { name: 'vehicle_type', label: 'Vehicle Type', type: 'select', required: true, options: [{ label: 'Car', value: 'car' }, { label: 'Bike', value: 'bike' }, { label: 'Truck', value: 'truck' }, { label: 'Bus', value: 'bus' }, { label: 'SUV', value: 'suv' }, { label: 'EV', value: 'ev' }] },
      { name: 'info_url', label: 'Info Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Info QR', (d.vehicle_type ? 'Vehicle Type: ' + d.vehicle_type : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 809, name: 'Car QR', description: 'Car-specific information and access', icon: '🚗',
    categoryId: 13, filenamePrefix: 'car-qr', subcategory: 'Core Vehicle',
    formFields: [
      { name: 'car_model', label: 'Car Model', type: 'text', placeholder: 'Honda Civic 2024', required: true },
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'XYZ-5678' },
      { name: 'car_url', label: 'Car Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Car QR', (d.car_model ? 'Car Model: ' + d.car_model : ''), (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.car_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 810, name: 'Bike QR', description: 'Motorcycle and bike information', icon: '🏍️',
    categoryId: 13, filenamePrefix: 'bike-qr', subcategory: 'Core Vehicle',
    formFields: [
      { name: 'bike_model', label: 'Bike Model', type: 'text', placeholder: 'Yamaha R15 V4', required: true },
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'BIKE-9012' },
      { name: 'bike_url', label: 'Bike Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Bike QR', (d.bike_model ? 'Bike Model: ' + d.bike_model : ''), (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.bike_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 811, name: 'Truck QR', description: 'Truck and heavy vehicle information', icon: '🚚',
    categoryId: 13, filenamePrefix: 'truck-qr', subcategory: 'Core Vehicle',
    formFields: [
      { name: 'truck_model', label: 'Truck Model', type: 'text', placeholder: 'Volvo FH16', required: true },
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'TRK-3456' },
      { name: 'truck_url', label: 'Truck Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Truck QR', (d.truck_model ? 'Truck Model: ' + d.truck_model : ''), (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.truck_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 812, name: 'EV Vehicle QR', description: 'Electric vehicle information and access', icon: '⚡',
    categoryId: 13, filenamePrefix: 'ev-vehicle-qr', subcategory: 'Core Vehicle',
    formFields: [
      { name: 'vehicle_model', label: 'EV Model', type: 'text', placeholder: 'Tesla Model 3', required: true },
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'EV-7890' },
      { name: 'vehicle_url', label: 'EV Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['EV Vehicle QR', (d.vehicle_model ? 'EV Model: ' + d.vehicle_model : ''), (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.vehicle_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 813, name: 'Vehicle Specification QR', description: 'Access vehicle technical specifications', icon: '📊',
    categoryId: 13, filenamePrefix: 'vehicle-specification-qr', subcategory: 'Vehicle Details',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Toyota Camry 2024', required: true },
      { name: 'spec_url', label: 'Specs Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Specification QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.spec_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 814, name: 'Owner Contact QR', description: 'Contact the vehicle owner', icon: '👤',
    categoryId: 13, filenamePrefix: 'owner-contact-qr', subcategory: 'Vehicle Details',
    formFields: [
      { name: 'owner_name', label: 'Owner Name', type: 'text', placeholder: 'John Doe', required: true },
      { name: 'owner_phone', label: 'Owner Phone', type: 'tel', placeholder: '+1 555 123 4567', required: true },
      { name: 'owner_url', label: 'Contact URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Owner Contact', d.owner_name ? 'Name: ' + d.owner_name : '', d.owner_phone ? 'Phone: ' + d.owner_phone : '', d.owner_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 815, name: 'Emergency Contact QR', description: 'Emergency contact information for vehicle', icon: '🆘',
    categoryId: 13, filenamePrefix: 'emergency-contact-qr', subcategory: 'Vehicle Details',
    formFields: [
      { name: 'contact_name', label: 'Contact Name', type: 'text', placeholder: 'Jane Smith', required: true },
      { name: 'contact_phone', label: 'Contact Phone', type: 'tel', placeholder: '+1 555 987 6543', required: true },
      { name: 'emergency_url', label: 'Emergency Info URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Emergency Contact', d.contact_name ? 'Name: ' + d.contact_name : '', d.contact_phone ? 'Phone: ' + d.contact_phone : '', d.emergency_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 816, name: 'Vehicle Manual QR', description: 'Access the vehicle owner manual', icon: '📖',
    categoryId: 13, filenamePrefix: 'vehicle-manual-qr', subcategory: 'Vehicle Details',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Honda Accord 2024', required: true },
      { name: 'manual_url', label: 'Manual URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Manual QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.manual_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 817, name: 'Vehicle Registration QR', description: 'Vehicle registration details', icon: '📑',
    categoryId: 13, filenamePrefix: 'vehicle-registration-qr', subcategory: 'Vehicle Details',
    formFields: [
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'REG-12345', required: true },
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Registration QR', (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.registration_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 818, name: 'Digital Vehicle Card QR', description: 'Digital vehicle identity card', icon: '💳',
    categoryId: 13, filenamePrefix: 'digital-vehicle-card-qr', subcategory: 'Smart Vehicle Access',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'BMW X5', required: true },
      { name: 'registration_number', label: 'Registration Number', type: 'text', placeholder: 'BMW-6789' },
      { name: 'card_url', label: 'Card URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Digital Vehicle Card QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.registration_number ? 'Registration Number: ' + d.registration_number : ''), (d.card_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 819, name: 'Vehicle Profile QR', description: 'Complete vehicle profile and details', icon: '🗂️',
    categoryId: 13, filenamePrefix: 'vehicle-profile-qr', subcategory: 'Smart Vehicle Access',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Audi A4', required: true },
      { name: 'profile_url', label: 'Profile URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Profile QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.profile_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 820, name: 'Vehicle History QR', description: 'Vehicle service and ownership history', icon: '📜',
    categoryId: 13, filenamePrefix: 'vehicle-history-qr', subcategory: 'Smart Vehicle Access',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VIN-1HGBH41JXMN109186', required: true },
      { name: 'history_url', label: 'History URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle History QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.history_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 821, name: 'EV Charging QR', description: 'Start EV charging session', icon: '🔋',
    categoryId: 13, filenamePrefix: 'ev-charging-qr', subcategory: 'EV Charging',
    formFields: [
      { name: 'station_id', label: 'Station ID', type: 'text', placeholder: 'STN-001', required: true },
      { name: 'charging_url', label: 'Charging URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['EV Charging QR', (d.station_id ? 'Station ID: ' + d.station_id : ''), (d.charging_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 822, name: 'Charging Station QR', description: 'Locate and access charging station', icon: '🔌',
    categoryId: 13, filenamePrefix: 'charging-station-qr', subcategory: 'EV Charging',
    formFields: [
      { name: 'station_id', label: 'Station ID', type: 'text', placeholder: 'CHG-002', required: true },
      { name: 'station_url', label: 'Station URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Charging Station QR', (d.station_id ? 'Station ID: ' + d.station_id : ''), (d.station_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 823, name: 'EV Navigation QR', description: 'Navigate to EV charging or destination', icon: '🧭',
    categoryId: 13, filenamePrefix: 'ev-navigation-qr', subcategory: 'EV Charging',
    formFields: [
      { name: 'destination', label: 'Destination', type: 'text', placeholder: 'Nearest Charging Station', required: true },
      { name: 'navigation_url', label: 'Navigation URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['EV Navigation QR', (d.destination ? 'Destination: ' + d.destination : ''), (d.navigation_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 824, name: 'Charging Payment QR', description: 'Pay for EV charging session', icon: '💳',
    categoryId: 13, filenamePrefix: 'charging-payment-qr', subcategory: 'EV Charging',
    formFields: [
      { name: 'station_id', label: 'Station ID', type: 'text', placeholder: 'STN-003', required: true },
      { name: 'amount', label: 'Amount', type: 'number', placeholder: '25.00', min: 0 },
      { name: 'payment_url', label: 'Payment URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Charging Payment QR', (d.station_id ? 'Station ID: ' + d.station_id : ''), (d.amount ? 'Amount: ' + d.amount : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 825, name: 'Charging Slot QR', description: 'Reserve or check charging slot availability', icon: '🅿️',
    categoryId: 13, filenamePrefix: 'charging-slot-qr', subcategory: 'EV Charging',
    formFields: [
      { name: 'station_id', label: 'Station ID', type: 'text', placeholder: 'STN-004', required: true },
      { name: 'slot_id', label: 'Slot ID', type: 'text', placeholder: 'SLOT-A1' },
      { name: 'slot_url', label: 'Slot URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Charging Slot QR', (d.station_id ? 'Station ID: ' + d.station_id : ''), (d.slot_id ? 'Slot ID: ' + d.slot_id : ''), (d.slot_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 826, name: 'Battery Info QR', description: 'Check EV battery status and health', icon: '🔋',
    categoryId: 13, filenamePrefix: 'battery-info-qr', subcategory: 'EV Information',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'EV-001', required: true },
      { name: 'battery_url', label: 'Battery Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Battery Info QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.battery_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 827, name: 'Charging Guide QR', description: 'Step-by-step EV charging guide', icon: '📖',
    categoryId: 13, filenamePrefix: 'charging-guide-qr', subcategory: 'EV Information',
    formFields: [
      { name: 'vehicle_model', label: 'EV Model', type: 'text', placeholder: 'Nissan Leaf', required: true },
      { name: 'guide_url', label: 'Guide URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Charging Guide QR', (d.vehicle_model ? 'EV Model: ' + d.vehicle_model : ''), (d.guide_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 828, name: 'EV Setup QR', description: 'EV initial setup and configuration', icon: '⚙️',
    categoryId: 13, filenamePrefix: 'ev-setup-qr', subcategory: 'EV Information',
    formFields: [
      { name: 'vehicle_model', label: 'EV Model', type: 'text', placeholder: 'Hyundai Ioniq 5', required: true },
      { name: 'setup_url', label: 'Setup URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['EV Setup QR', (d.vehicle_model ? 'EV Model: ' + d.vehicle_model : ''), (d.setup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 829, name: 'Charging Instructions QR', description: 'Charging station usage instructions', icon: '📋',
    categoryId: 13, filenamePrefix: 'charging-instructions-qr', subcategory: 'EV Information',
    formFields: [
      { name: 'station_id', label: 'Station ID', type: 'text', placeholder: 'STN-005', required: true },
      { name: 'instructions_url', label: 'Instructions URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Charging Instructions QR', (d.station_id ? 'Station ID: ' + d.station_id : ''), (d.instructions_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 830, name: 'Parking QR', description: 'Access parking facility information', icon: '🅿️',
    categoryId: 13, filenamePrefix: 'parking-qr', subcategory: 'Parking',
    formFields: [
      { name: 'location_code', label: 'Location Code', type: 'text', placeholder: 'PARK-A01', required: true },
      { name: 'parking_url', label: 'Parking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Parking QR', (d.location_code ? 'Location Code: ' + d.location_code : ''), (d.parking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 831, name: 'Smart Parking QR', description: 'Smart parking with real-time availability', icon: '🧠',
    categoryId: 13, filenamePrefix: 'smart-parking-qr', subcategory: 'Parking',
    formFields: [
      { name: 'zone_id', label: 'Zone ID', type: 'text', placeholder: 'ZONE-B2', required: true },
      { name: 'parking_url', label: 'Parking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Smart Parking QR', (d.zone_id ? 'Zone ID: ' + d.zone_id : ''), (d.parking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 832, name: 'Parking Entry QR', description: 'Scan to enter parking facility', icon: '🚗',
    categoryId: 13, filenamePrefix: 'parking-entry-qr', subcategory: 'Parking',
    formFields: [
      { name: 'location_code', label: 'Location Code', type: 'text', placeholder: 'ENT-GATE1', required: true },
      { name: 'entry_url', label: 'Entry URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Parking Entry QR', (d.location_code ? 'Location Code: ' + d.location_code : ''), (d.entry_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 833, name: 'Parking Exit QR', description: 'Scan to exit parking facility', icon: '🚙',
    categoryId: 13, filenamePrefix: 'parking-exit-qr', subcategory: 'Parking',
    formFields: [
      { name: 'location_code', label: 'Location Code', type: 'text', placeholder: 'EXIT-GATE2', required: true },
      { name: 'exit_url', label: 'Exit URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Parking Exit QR', (d.location_code ? 'Location Code: ' + d.location_code : ''), (d.exit_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 834, name: 'Parking Payment QR', description: 'Pay for parking fees', icon: '💰',
    categoryId: 13, filenamePrefix: 'parking-payment-qr', subcategory: 'Parking',
    formFields: [
      { name: 'location_code', label: 'Location Code', type: 'text', placeholder: 'PARK-C03', required: true },
      { name: 'amount', label: 'Amount', type: 'number', placeholder: '10.00', min: 0 },
      { name: 'payment_url', label: 'Payment URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Parking Payment QR', (d.location_code ? 'Location Code: ' + d.location_code : ''), (d.amount ? 'Amount: ' + d.amount : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 835, name: 'Vehicle Location QR', description: 'Locate your parked vehicle', icon: '📍',
    categoryId: 13, filenamePrefix: 'vehicle-location-qr', subcategory: 'Navigation',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'MY-CAR-01', required: true },
      { name: 'location_url', label: 'Location URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Location QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.location_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 836, name: 'Parking Navigation QR', description: 'Navigate to parking destination', icon: '🗺️',
    categoryId: 13, filenamePrefix: 'parking-navigation-qr', subcategory: 'Navigation',
    formFields: [
      { name: 'destination', label: 'Destination', type: 'text', placeholder: 'Mall Parking Lot B', required: true },
      { name: 'navigation_url', label: 'Navigation URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Parking Navigation QR', (d.destination ? 'Destination: ' + d.destination : ''), (d.navigation_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 837, name: 'Garage Location QR', description: 'Find garage or service center location', icon: '🏠',
    categoryId: 13, filenamePrefix: 'garage-location-qr', subcategory: 'Navigation',
    formFields: [
      { name: 'garage_id', label: 'Garage ID', type: 'text', placeholder: 'GAR-005', required: true },
      { name: 'location_url', label: 'Location URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Garage Location QR', (d.garage_id ? 'Garage ID: ' + d.garage_id : ''), (d.location_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 838, name: 'Pickup Point QR', description: 'Navigate to vehicle pickup point', icon: '📌',
    categoryId: 13, filenamePrefix: 'pickup-point-qr', subcategory: 'Navigation',
    formFields: [
      { name: 'location_name', label: 'Location Name', type: 'text', placeholder: 'Terminal 2 Pickup', required: true },
      { name: 'pickup_url', label: 'Pickup URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Pickup Point QR', (d.location_name ? 'Location Name: ' + d.location_name : ''), (d.pickup_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 839, name: 'Fleet QR', description: 'Access fleet management portal', icon: '🚛',
    categoryId: 13, filenamePrefix: 'fleet-qr', subcategory: 'Fleet Management',
    formFields: [
      { name: 'fleet_id', label: 'Fleet ID', type: 'text', placeholder: 'FLT-001', required: true },
      { name: 'fleet_url', label: 'Fleet URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Fleet QR', (d.fleet_id ? 'Fleet ID: ' + d.fleet_id : ''), (d.fleet_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 840, name: 'Fleet Vehicle QR', description: 'Individual fleet vehicle information', icon: '🚐',
    categoryId: 13, filenamePrefix: 'fleet-vehicle-qr', subcategory: 'Fleet Management',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'FV-101', required: true },
      { name: 'fleet_id', label: 'Fleet ID', type: 'text', placeholder: 'FLT-001' },
      { name: 'vehicle_url', label: 'Vehicle URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Fleet Vehicle QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.fleet_id ? 'Fleet ID: ' + d.fleet_id : ''), (d.vehicle_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 841, name: 'Driver QR', description: 'Driver profile and assignment info', icon: '🧑‍✈️',
    categoryId: 13, filenamePrefix: 'driver-qr', subcategory: 'Fleet Management',
    formFields: [
      { name: 'driver_id', label: 'Driver ID', type: 'text', placeholder: 'DRV-202', required: true },
      { name: 'driver_url', label: 'Driver URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Driver QR', (d.driver_id ? 'Driver ID: ' + d.driver_id : ''), (d.driver_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 842, name: 'Route QR', description: 'Assigned route information', icon: '🗺️',
    categoryId: 13, filenamePrefix: 'route-qr', subcategory: 'Fleet Management',
    formFields: [
      { name: 'route_id', label: 'Route ID', type: 'text', placeholder: 'RTE-303', required: true },
      { name: 'route_url', label: 'Route URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Route QR', (d.route_id ? 'Route ID: ' + d.route_id : ''), (d.route_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 843, name: 'Dispatch QR', description: 'Dispatch order and assignment details', icon: '📤',
    categoryId: 13, filenamePrefix: 'dispatch-qr', subcategory: 'Fleet Management',
    formFields: [
      { name: 'dispatch_id', label: 'Dispatch ID', type: 'text', placeholder: 'DSP-404', required: true },
      { name: 'dispatch_url', label: 'Dispatch URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Dispatch QR', (d.dispatch_id ? 'Dispatch ID: ' + d.dispatch_id : ''), (d.dispatch_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 844, name: 'Delivery QR', description: 'Delivery order information', icon: '📦',
    categoryId: 13, filenamePrefix: 'delivery-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'delivery_id', label: 'Delivery ID', type: 'text', placeholder: 'DLV-501', required: true },
      { name: 'delivery_url', label: 'Delivery URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Delivery QR', (d.delivery_id ? 'Delivery ID: ' + d.delivery_id : ''), (d.delivery_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 845, name: 'Delivery Tracking QR', description: 'Track delivery in real-time', icon: '📍',
    categoryId: 13, filenamePrefix: 'delivery-tracking-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'tracking_number', label: 'Tracking Number', type: 'text', placeholder: 'TRK-602', required: true },
      { name: 'tracking_url', label: 'Tracking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Delivery Tracking QR', (d.tracking_number ? 'Tracking Number: ' + d.tracking_number : ''), (d.tracking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 846, name: 'Pickup QR', description: 'Schedule or confirm pickup', icon: '📥',
    categoryId: 13, filenamePrefix: 'pickup-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'pickup_id', label: 'Pickup ID', type: 'text', placeholder: 'PKP-703', required: true },
      { name: 'pickup_url', label: 'Pickup URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Pickup QR', (d.pickup_id ? 'Pickup ID: ' + d.pickup_id : ''), (d.pickup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 847, name: 'Parcel Delivery QR', description: 'Parcel delivery details and tracking', icon: '📫',
    categoryId: 13, filenamePrefix: 'parcel-delivery-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'parcel_id', label: 'Parcel ID', type: 'text', placeholder: 'PRC-804', required: true },
      { name: 'delivery_url', label: 'Delivery URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Parcel Delivery QR', (d.parcel_id ? 'Parcel ID: ' + d.parcel_id : ''), (d.delivery_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 848, name: 'Shipment QR', description: 'Shipment information and status', icon: '🚢',
    categoryId: 13, filenamePrefix: 'shipment-qr', subcategory: 'Delivery Operations',
    formFields: [
      { name: 'shipment_id', label: 'Shipment ID', type: 'text', placeholder: 'SHP-905', required: true },
      { name: 'shipment_url', label: 'Shipment URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Shipment QR', (d.shipment_id ? 'Shipment ID: ' + d.shipment_id : ''), (d.shipment_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 849, name: 'Delivery Confirmation QR', description: 'Confirm delivery receipt', icon: '✅',
    categoryId: 13, filenamePrefix: 'delivery-confirmation-qr', subcategory: 'Verification',
    formFields: [
      { name: 'delivery_id', label: 'Delivery ID', type: 'text', placeholder: 'DLV-501', required: true },
      { name: 'confirmation_url', label: 'Confirmation URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Delivery Confirmation QR', (d.delivery_id ? 'Delivery ID: ' + d.delivery_id : ''), (d.confirmation_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 850, name: 'Pickup Verification QR', description: 'Verify pickup identity and order', icon: '🔐',
    categoryId: 13, filenamePrefix: 'pickup-verification-qr', subcategory: 'Verification',
    formFields: [
      { name: 'pickup_id', label: 'Pickup ID', type: 'text', placeholder: 'PKP-703', required: true },
      { name: 'verification_url', label: 'Verification URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Pickup Verification QR', (d.pickup_id ? 'Pickup ID: ' + d.pickup_id : ''), (d.verification_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 851, name: 'Driver Verification QR', description: 'Verify driver identity and credentials', icon: '🪪',
    categoryId: 13, filenamePrefix: 'driver-verification-qr', subcategory: 'Verification',
    formFields: [
      { name: 'driver_id', label: 'Driver ID', type: 'text', placeholder: 'DRV-202', required: true },
      { name: 'verification_url', label: 'Verification URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Driver Verification QR', (d.driver_id ? 'Driver ID: ' + d.driver_id : ''), (d.verification_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 852, name: 'Service QR', description: 'Access vehicle service portal', icon: '🔧',
    categoryId: 13, filenamePrefix: 'service-qr', subcategory: 'Vehicle Service',
    formFields: [
      { name: 'service_type', label: 'Service Type', type: 'select', required: true, options: [{ label: 'Routine', value: 'routine' }, { label: 'Repair', value: 'repair' }, { label: 'Inspection', value: 'inspection' }, { label: 'Emergency', value: 'emergency' }] },
      { name: 'service_url', label: 'Service URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Service QR', (d.service_type ? 'Service Type: ' + d.service_type : ''), (d.service_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 853, name: 'Car Service QR', description: 'Car-specific service booking and info', icon: '🚗',
    categoryId: 13, filenamePrefix: 'car-service-qr', subcategory: 'Vehicle Service',
    formFields: [
      { name: 'car_model', label: 'Car Model', type: 'text', placeholder: 'Toyota Camry', required: true },
      { name: 'service_url', label: 'Service URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Car Service QR', (d.car_model ? 'Car Model: ' + d.car_model : ''), (d.service_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 854, name: 'Bike Service QR', description: 'Motorcycle service booking and info', icon: '🏍️',
    categoryId: 13, filenamePrefix: 'bike-service-qr', subcategory: 'Vehicle Service',
    formFields: [
      { name: 'bike_model', label: 'Bike Model', type: 'text', placeholder: 'Royal Enfield Classic', required: true },
      { name: 'service_url', label: 'Service URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Bike Service QR', (d.bike_model ? 'Bike Model: ' + d.bike_model : ''), (d.service_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 855, name: 'Repair QR', description: 'Vehicle repair request and tracking', icon: '🔨',
    categoryId: 13, filenamePrefix: 'repair-qr', subcategory: 'Vehicle Service',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-001', required: true },
      { name: 'repair_url', label: 'Repair URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Repair QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.repair_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 856, name: 'Maintenance QR', description: 'Vehicle maintenance schedule and records', icon: '🛠️',
    categoryId: 13, filenamePrefix: 'maintenance-qr', subcategory: 'Vehicle Service',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-002', required: true },
      { name: 'maintenance_url', label: 'Maintenance URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Maintenance QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.maintenance_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 857, name: 'Service History QR', description: 'View complete service history', icon: '📜',
    categoryId: 13, filenamePrefix: 'service-history-qr', subcategory: 'Maintenance Workflow',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-003', required: true },
      { name: 'history_url', label: 'History URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Service History QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.history_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 858, name: 'Maintenance Schedule QR', description: 'View upcoming maintenance schedule', icon: '📅',
    categoryId: 13, filenamePrefix: 'maintenance-schedule-qr', subcategory: 'Maintenance Workflow',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-004', required: true },
      { name: 'schedule_url', label: 'Schedule URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Maintenance Schedule QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.schedule_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 859, name: 'Inspection QR', description: 'Vehicle inspection details and reports', icon: '🔍',
    categoryId: 13, filenamePrefix: 'inspection-qr', subcategory: 'Maintenance Workflow',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-005', required: true },
      { name: 'inspection_url', label: 'Inspection URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Inspection QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.inspection_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 860, name: 'Oil Change QR', description: 'Oil change service tracking and booking', icon: '🛢️',
    categoryId: 13, filenamePrefix: 'oil-change-qr', subcategory: 'Maintenance Workflow',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-006', required: true },
      { name: 'oil_change_url', label: 'Oil Change URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Oil Change QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.oil_change_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 861, name: 'Tire Service QR', description: 'Tire service and replacement booking', icon: '⚙️',
    categoryId: 13, filenamePrefix: 'tire-service-qr', subcategory: 'Maintenance Workflow',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-007', required: true },
      { name: 'tire_service_url', label: 'Tire Service URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Tire Service QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.tire_service_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 862, name: 'Garage QR', description: 'Garage information and services', icon: '🏠',
    categoryId: 13, filenamePrefix: 'garage-qr', subcategory: 'Workshop',
    formFields: [
      { name: 'garage_id', label: 'Garage ID', type: 'text', placeholder: 'GAR-001', required: true },
      { name: 'garage_url', label: 'Garage URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Garage QR', (d.garage_id ? 'Garage ID: ' + d.garage_id : ''), (d.garage_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 863, name: 'Workshop QR', description: 'Workshop details and appointments', icon: '🏭',
    categoryId: 13, filenamePrefix: 'workshop-qr', subcategory: 'Workshop',
    formFields: [
      { name: 'workshop_id', label: 'Workshop ID', type: 'text', placeholder: 'WS-001', required: true },
      { name: 'workshop_url', label: 'Workshop URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Workshop QR', (d.workshop_id ? 'Workshop ID: ' + d.workshop_id : ''), (d.workshop_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 864, name: 'Mechanic QR', description: 'Mechanic profile and booking', icon: '👨‍🔧',
    categoryId: 13, filenamePrefix: 'mechanic-qr', subcategory: 'Workshop',
    formFields: [
      { name: 'mechanic_id', label: 'Mechanic ID', type: 'text', placeholder: 'MEC-001', required: true },
      { name: 'mechanic_url', label: 'Mechanic URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Mechanic QR', (d.mechanic_id ? 'Mechanic ID: ' + d.mechanic_id : ''), (d.mechanic_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 865, name: 'Service Booking QR', description: 'Book vehicle service appointment', icon: '📋',
    categoryId: 13, filenamePrefix: 'service-booking-qr', subcategory: 'Workshop',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Honda City', required: true },
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Service Booking QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.booking_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 866, name: 'Insurance QR', description: 'Access vehicle insurance details', icon: '🛡️',
    categoryId: 13, filenamePrefix: 'insurance-qr', subcategory: 'Insurance',
    formFields: [
      { name: 'policy_number', label: 'Policy Number', type: 'text', placeholder: 'POL-123456', required: true },
      { name: 'insurance_url', label: 'Insurance URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Insurance QR', (d.policy_number ? 'Policy Number: ' + d.policy_number : ''), (d.insurance_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 867, name: 'Policy QR', description: 'View insurance policy details', icon: '📄',
    categoryId: 13, filenamePrefix: 'policy-qr', subcategory: 'Insurance',
    formFields: [
      { name: 'policy_number', label: 'Policy Number', type: 'text', placeholder: 'POL-234567', required: true },
      { name: 'policy_url', label: 'Policy URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Policy QR', (d.policy_number ? 'Policy Number: ' + d.policy_number : ''), (d.policy_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 868, name: 'Claim QR', description: 'File or track insurance claim', icon: '📝',
    categoryId: 13, filenamePrefix: 'claim-qr', subcategory: 'Insurance',
    formFields: [
      { name: 'claim_number', label: 'Claim Number', type: 'text', placeholder: 'CLM-345678', required: true },
      { name: 'claim_url', label: 'Claim URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Claim QR', (d.claim_number ? 'Claim Number: ' + d.claim_number : ''), (d.claim_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 869, name: 'Renewal QR', description: 'Insurance policy renewal', icon: '🔄',
    categoryId: 13, filenamePrefix: 'renewal-qr', subcategory: 'Insurance',
    formFields: [
      { name: 'policy_number', label: 'Policy Number', type: 'text', placeholder: 'POL-456789', required: true },
      { name: 'renewal_url', label: 'Renewal URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Renewal QR', (d.policy_number ? 'Policy Number: ' + d.policy_number : ''), (d.renewal_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 870, name: 'Roadside Assistance QR', description: 'Request roadside help', icon: '🆘',
    categoryId: 13, filenamePrefix: 'roadside-assistance-qr', subcategory: 'Emergency & Safety',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-010', required: true },
      { name: 'assistance_url', label: 'Assistance URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Roadside Assistance QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.assistance_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 871, name: 'Accident Help QR', description: 'Accident reporting and assistance', icon: '🚨',
    categoryId: 13, filenamePrefix: 'accident-help-qr', subcategory: 'Emergency & Safety',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-011', required: true },
      { name: 'accident_url', label: 'Accident Help URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Accident Help QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.accident_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 872, name: 'Emergency Vehicle QR', description: 'Emergency vehicle identification and access', icon: '🚑',
    categoryId: 13, filenamePrefix: 'emergency-vehicle-qr', subcategory: 'Emergency & Safety',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'EMV-001', required: true },
      { name: 'emergency_url', label: 'Emergency URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Emergency Vehicle QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.emergency_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 873, name: 'Breakdown Support QR', description: 'Vehicle breakdown support and towing', icon: '🚜',
    categoryId: 13, filenamePrefix: 'breakdown-support-qr', subcategory: 'Emergency & Safety',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-012', required: true },
      { name: 'support_url', label: 'Support URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Breakdown Support QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.support_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 874, name: 'Logistics QR', description: 'Logistics operation portal', icon: '📦',
    categoryId: 13, filenamePrefix: 'logistics-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'logistics_id', label: 'Logistics ID', type: 'text', placeholder: 'LOG-001', required: true },
      { name: 'logistics_url', label: 'Logistics URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Logistics QR', (d.logistics_id ? 'Logistics ID: ' + d.logistics_id : ''), (d.logistics_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 875, name: 'Transport QR', description: 'Transport service information', icon: '🚛',
    categoryId: 13, filenamePrefix: 'transport-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'transport_id', label: 'Transport ID', type: 'text', placeholder: 'TRN-002', required: true },
      { name: 'transport_url', label: 'Transport URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Transport QR', (d.transport_id ? 'Transport ID: ' + d.transport_id : ''), (d.transport_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 876, name: 'Cargo QR', description: 'Cargo shipment details and tracking', icon: '📦',
    categoryId: 13, filenamePrefix: 'cargo-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'cargo_id', label: 'Cargo ID', type: 'text', placeholder: 'CGO-003', required: true },
      { name: 'cargo_url', label: 'Cargo URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Cargo QR', (d.cargo_id ? 'Cargo ID: ' + d.cargo_id : ''), (d.cargo_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 877, name: 'Freight QR', description: 'Freight shipment management', icon: '🚢',
    categoryId: 13, filenamePrefix: 'freight-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'freight_id', label: 'Freight ID', type: 'text', placeholder: 'FRT-004', required: true },
      { name: 'freight_url', label: 'Freight URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Freight QR', (d.freight_id ? 'Freight ID: ' + d.freight_id : ''), (d.freight_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 878, name: 'Tracking QR', description: 'General tracking portal', icon: '📍',
    categoryId: 13, filenamePrefix: 'tracking-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'tracking_number', label: 'Tracking Number', type: 'text', placeholder: 'TRK-001', required: true },
      { name: 'tracking_url', label: 'Tracking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Tracking QR', (d.tracking_number ? 'Tracking Number: ' + d.tracking_number : ''), (d.tracking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 879, name: 'Shipment Tracking QR', description: 'Track shipment status and location', icon: '🔍',
    categoryId: 13, filenamePrefix: 'shipment-tracking-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'shipment_id', label: 'Shipment ID', type: 'text', placeholder: 'SHP-002', required: true },
      { name: 'tracking_url', label: 'Tracking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Shipment Tracking QR', (d.shipment_id ? 'Shipment ID: ' + d.shipment_id : ''), (d.tracking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 880, name: 'Route Tracking QR', description: 'Track route progress in real-time', icon: '🗺️',
    categoryId: 13, filenamePrefix: 'route-tracking-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'route_id', label: 'Route ID', type: 'text', placeholder: 'RTE-003', required: true },
      { name: 'tracking_url', label: 'Tracking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Route Tracking QR', (d.route_id ? 'Route ID: ' + d.route_id : ''), (d.tracking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 881, name: 'Vehicle Tracking QR', description: 'Track vehicle location and status', icon: '📡',
    categoryId: 13, filenamePrefix: 'vehicle-tracking-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'VH-020', required: true },
      { name: 'tracking_url', label: 'Tracking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Tracking QR', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.tracking_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 882, name: 'Warehouse QR', description: 'Warehouse management and access', icon: '🏭',
    categoryId: 13, filenamePrefix: 'warehouse-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'warehouse_id', label: 'Warehouse ID', type: 'text', placeholder: 'WH-001', required: true },
      { name: 'warehouse_url', label: 'Warehouse URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Warehouse QR', (d.warehouse_id ? 'Warehouse ID: ' + d.warehouse_id : ''), (d.warehouse_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 883, name: 'Loading QR', description: 'Loading dock and operations tracking', icon: '🏗️',
    categoryId: 13, filenamePrefix: 'loading-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'loading_id', label: 'Loading ID', type: 'text', placeholder: 'LD-001', required: true },
      { name: 'loading_url', label: 'Loading URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Loading QR', (d.loading_id ? 'Loading ID: ' + d.loading_id : ''), (d.loading_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 884, name: 'Dispatch Center QR', description: 'Dispatch center operations and info', icon: '🏢',
    categoryId: 13, filenamePrefix: 'dispatch-center-qr', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'center_id', label: 'Center ID', type: 'text', placeholder: 'DC-001', required: true },
      { name: 'dispatch_url', label: 'Dispatch URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Dispatch Center QR', (d.center_id ? 'Center ID: ' + d.center_id : ''), (d.dispatch_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 885, name: 'Car Showroom QR', description: 'Car showroom information and inventory', icon: '🏪',
    categoryId: 13, filenamePrefix: 'car-showroom-qr', subcategory: 'Dealership',
    formFields: [
      { name: 'showroom_id', label: 'Showroom ID', type: 'text', placeholder: 'SHR-001', required: true },
      { name: 'showroom_url', label: 'Showroom URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Car Showroom QR', (d.showroom_id ? 'Showroom ID: ' + d.showroom_id : ''), (d.showroom_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 886, name: 'Bike Showroom QR', description: 'Bike showroom information and inventory', icon: '🏍️',
    categoryId: 13, filenamePrefix: 'bike-showroom-qr', subcategory: 'Dealership',
    formFields: [
      { name: 'showroom_id', label: 'Showroom ID', type: 'text', placeholder: 'BSR-001', required: true },
      { name: 'showroom_url', label: 'Showroom URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Bike Showroom QR', (d.showroom_id ? 'Showroom ID: ' + d.showroom_id : ''), (d.showroom_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 887, name: 'Dealer QR', description: 'Dealership contact and services', icon: '🤝',
    categoryId: 13, filenamePrefix: 'dealer-qr', subcategory: 'Dealership',
    formFields: [
      { name: 'dealer_id', label: 'Dealer ID', type: 'text', placeholder: 'DLR-001', required: true },
      { name: 'dealer_url', label: 'Dealer URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Dealer QR', (d.dealer_id ? 'Dealer ID: ' + d.dealer_id : ''), (d.dealer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 888, name: 'Vehicle Offer QR', description: 'Special vehicle offers and deals', icon: '🏷️',
    categoryId: 13, filenamePrefix: 'vehicle-offer-qr', subcategory: 'Dealership',
    formFields: [
      { name: 'offer_id', label: 'Offer ID', type: 'text', placeholder: 'OFR-001', required: true },
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Maruti Swift' },
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Offer QR', (d.offer_id ? 'Offer ID: ' + d.offer_id : ''), (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 889, name: 'Test Drive QR', description: 'Book a test drive instantly', icon: '🏎️',
    categoryId: 13, filenamePrefix: 'test-drive-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Hyundai Creta', required: true },
      { name: 'test_drive_url', label: 'Test Drive URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Test Drive QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.test_drive_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 890, name: 'Vehicle Review QR', description: 'Read and submit vehicle reviews', icon: '⭐',
    categoryId: 13, filenamePrefix: 'vehicle-review-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'vehicle_model', label: 'Vehicle Model', type: 'text', placeholder: 'Mahindra Thar', required: true },
      { name: 'review_url', label: 'Review URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Review QR', (d.vehicle_model ? 'Vehicle Model: ' + d.vehicle_model : ''), (d.review_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 891, name: 'Customer Feedback QR', description: 'Submit automotive service feedback', icon: '💬',
    categoryId: 13, filenamePrefix: 'customer-feedback-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'dealer_id', label: 'Dealer ID', type: 'text', placeholder: 'DLR-001', required: true },
      { name: 'feedback_url', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Customer Feedback QR', (d.dealer_id ? 'Dealer ID: ' + d.dealer_id : ''), (d.feedback_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 892, name: 'Booking QR', description: 'Book automotive service or appointment', icon: '📅',
    categoryId: 13, filenamePrefix: 'booking-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'booking_type', label: 'Booking Type', type: 'select', required: true, options: [{ label: 'Test Drive', value: 'test_drive' }, { label: 'Service', value: 'service' }, { label: 'Consultation', value: 'consultation' }, { label: 'Purchase', value: 'purchase' }] },
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Booking QR', (d.booking_type ? 'Booking Type: ' + d.booking_type : ''), (d.booking_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 893, name: 'Automotive Offer QR', description: 'Automotive promotional offers', icon: '🎉',
    categoryId: 13, filenamePrefix: 'automotive-offer-qr', subcategory: 'Marketing',
    formFields: [
      { name: 'offer_id', label: 'Offer ID', type: 'text', placeholder: 'AOF-001', required: true },
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Automotive Offer QR', (d.offer_id ? 'Offer ID: ' + d.offer_id : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 894, name: 'Discount QR', description: 'Automotive discount code and details', icon: '🏷️',
    categoryId: 13, filenamePrefix: 'discount-qr', subcategory: 'Marketing',
    formFields: [
      { name: 'discount_code', label: 'Discount Code', type: 'text', placeholder: 'AUTO20', required: true },
      { name: 'discount_url', label: 'Discount URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Discount QR', (d.discount_code ? 'Discount Code: ' + d.discount_code : ''), (d.discount_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 895, name: 'Festival Offer QR', description: 'Seasonal and festival automotive offers', icon: '🎊',
    categoryId: 13, filenamePrefix: 'festival-offer-qr', subcategory: 'Marketing',
    formFields: [
      { name: 'festival_name', label: 'Festival/Occasion', type: 'text', placeholder: 'Diwali Sale', required: true },
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Festival Offer QR', (d.festival_name ? 'Festival/Occasion: ' + d.festival_name : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 896, name: 'Promo QR', description: 'Automotive promotional campaign', icon: '📣',
    categoryId: 13, filenamePrefix: 'promo-qr', subcategory: 'Marketing',
    formFields: [
      { name: 'promo_code', label: 'Promo Code', type: 'text', placeholder: 'PROMO2024', required: true },
      { name: 'promo_url', label: 'Promo URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Promo QR', (d.promo_code ? 'Promo Code: ' + d.promo_code : ''), (d.promo_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 167, name: 'Legal Document', description: 'Link to a legal document', icon: '📄',
    categoryId: 14, filenamePrefix: 'legal-document',
    formFields: [
      { name: 'document_url', label: 'Document URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.document_url,
  },
{
    id: 168, name: 'NDA', description: 'Non-disclosure agreement link', icon: '🤫',
    categoryId: 14, filenamePrefix: 'nda',
    formFields: [
      { name: 'nda_url', label: 'NDA URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.nda_url,
  },
{
    id: 169, name: 'Contract', description: 'Contract document link', icon: '📝',
    categoryId: 14, filenamePrefix: 'contract',
    formFields: [
      { name: 'contract_url', label: 'Contract URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.contract_url,
  },
{
    id: 170, name: 'Power of Attorney', description: 'POA document link', icon: '⚖️',
    categoryId: 14, filenamePrefix: 'power-of-attorney',
    formFields: [
      { name: 'document_url', label: 'Document URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.document_url,
  },
{
    id: 171, name: 'Terms of Service', description: 'Terms of service page', icon: '📋',
    categoryId: 14, filenamePrefix: 'terms-of-service',
    formFields: [
      { name: 'tos_url', label: 'ToS URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.tos_url,
  },
{
    id: 172, name: 'Privacy Policy', description: 'Privacy policy page', icon: '🔒',
    categoryId: 14, filenamePrefix: 'privacy-policy',
    formFields: [
      { name: 'policy_url', label: 'Policy URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.policy_url,
  },

{
    id: 173, name: 'Carbon Footprint', description: 'Carbon footprint calculator', icon: '🌍',
    categoryId: 15, filenamePrefix: 'carbon-footprint',
    formFields: [
      { name: 'calculator_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 174, name: 'Recycling Guide', description: 'Local recycling information', icon: '♻️',
    categoryId: 15, filenamePrefix: 'recycling-guide',
    formFields: [
      { name: 'guide_url', label: 'Guide URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.guide_url,
  },
{
    id: 175, name: 'Energy Usage', description: 'Energy usage tracker', icon: '⚡',
    categoryId: 15, filenamePrefix: 'energy-usage',
    formFields: [
      { name: 'usage_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.usage_url,
  },
{
    id: 176, name: 'Water Conservation', description: 'Water saving tips', icon: '💧',
    categoryId: 15, filenamePrefix: 'water-conservation',
    formFields: [
      { name: 'tips_url', label: 'Tips URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.tips_url,
  },
{
    id: 177, name: 'Tree Planting', description: 'Tree planting initiative', icon: '🌳',
    categoryId: 15, filenamePrefix: 'tree-planting',
    formFields: [
      { name: 'planting_url', label: 'URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.planting_url,
  },
{
    id: 178, name: 'Green Certificate', description: 'Green/eco certification', icon: '🌿',
    categoryId: 15, filenamePrefix: 'green-certificate',
    formFields: [
      { name: 'certificate_id', label: 'Certificate ID', type: 'text', required: true },
    ],
    encodeData: (d) => 'Green Cert | ' + d.certificate_id,
  },

{
    id: 179, name: 'Software Activation QR', description: 'Software license key or verification', icon: '🔑',
    categoryId: 16, filenamePrefix: 'software-license',
    formFields: [
      { name: 'license_key', label: 'License Key', type: 'text', required: true },
      { name: 'product', label: 'Product Name', type: 'text', required: true },
      { name: 'expiry', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => 'License | ' + d.product + ' | ' + d.license_key + ' | ' + (d.expiry || ''),
  },
{
    id: 180, name: 'Developer API Reference QR', description: 'API endpoint documentation link', icon: '🔗',
    categoryId: 16, filenamePrefix: 'api-endpoint',
    formFields: [
      { name: 'api_url', label: 'API URL', type: 'url', required: true },
      { name: 'method', label: 'HTTP Method', type: 'select', defaultValue: 'GET', options: [{ label: 'GET', value: 'GET' }, { label: 'POST', value: 'POST' }, { label: 'PUT', value: 'PUT' }, { label: 'DELETE', value: 'DELETE' }] },
    ],
    encodeData: (d) => d.method + ' ' + d.api_url,
  },
{
    id: 181, name: 'DevOps Dashboard QR', description: 'CI/CD pipeline status link', icon: '🔄',
    categoryId: 16, filenamePrefix: 'devops-pipeline',
    formFields: [
      { name: 'pipeline_url', label: 'Pipeline URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.pipeline_url,
  },
{
    id: 182, name: 'Cloud Dashboard QR', description: 'Cloud service dashboard link', icon: '☁️',
    categoryId: 16, filenamePrefix: 'cloud-service',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', required: true },
      { name: 'provider', label: 'Provider', type: 'select', defaultValue: 'aws', options: [{ label: 'AWS', value: 'aws' }, { label: 'Azure', value: 'azure' }, { label: 'GCP', value: 'gcp' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Cloud Dashboard QR', (d.provider ? 'Provider: ' + d.provider : ''), (d.dashboard_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 183, name: 'Database Status Page QR', description: 'Database connection reference', icon: '🗄️',
    categoryId: 16, filenamePrefix: 'database-connection',
    formFields: [
      { name: 'db_name', label: 'Database Name', type: 'text', required: true },
      { name: 'db_type', label: 'Database Type', type: 'select', defaultValue: 'postgresql', options: [{ label: 'PostgreSQL', value: 'postgresql' }, { label: 'MySQL', value: 'mysql' }, { label: 'MongoDB', value: 'mongodb' }, { label: 'Redis', value: 'redis' }] },
    ],
    encodeData: (d) => 'DB | ' + d.db_type + ' | ' + d.db_name,
  },
{
    id: 184, name: 'Server Status Dashboard QR', description: 'Server or service health check link', icon: '🖥️',
    categoryId: 16, filenamePrefix: 'server-status',
    formFields: [
      { name: 'status_url', label: 'Status Page URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.status_url,
  },

{
    id: 188, name: 'Podcast', description: 'Podcast link', icon: '🎙️',
    categoryId: 16, filenamePrefix: 'podcast',
    formFields: [
      { name: 'podcast_url', label: 'Podcast URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.podcast_url,
  },

{
    id: 190, name: 'Gallery', description: 'Photo/design gallery', icon: '🖼️',
    categoryId: 16, filenamePrefix: 'gallery',
    formFields: [
      { name: 'gallery_url', label: 'Gallery URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.gallery_url,
  },
{
    id: 191, name: 'Personal Bio', description: 'Personal bio or about page', icon: '👤',
    categoryId: 16, filenamePrefix: 'personal-bio',
    formFields: [
      { name: 'bio_text', label: 'Bio', type: 'textarea', placeholder: 'Write a short bio...', required: true, maxLength: 500 },
    ],
    encodeData: (d) => d.bio_text,
  },
{
    id: 193, name: 'Wish List', description: 'Gift wish list link', icon: '💝',
    categoryId: 16, filenamePrefix: 'wish-list',
    formFields: [
      { name: 'wishlist_url', label: 'Wish List URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.wishlist_url,
  },
{
    id: 194, name: 'Bucket List', description: 'Personal goals and bucket list', icon: '🎯',
    categoryId: 16, filenamePrefix: 'bucket-list',
    formFields: [
      { name: 'list_text', label: 'Bucket List', type: 'textarea', placeholder: '1. Travel to Japan\\n2. Learn guitar\\n3. Run a marathon', required: true },
    ],
    encodeData: (d) => d.list_text,
  },

{
    id: 195, name: 'Artwork', description: 'Digital artwork or gallery', icon: '🎨',
    categoryId: 17, subcategory: 'Creative Platforms', filenamePrefix: 'artwork',
    formFields: [
      { name: 'artwork_url', label: 'Artwork URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.artwork_url,
  },
{
    id: 196, name: 'Music Track', description: 'Music track or album link', icon: '🎵',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'music-track',
    formFields: [
      { name: 'music_url', label: 'Music URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.music_url,
  },
{
    id: 197, name: 'Video Link', description: 'Video content link', icon: '🎬',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'video-link',
    formFields: [
      { name: 'video_url', label: 'Video URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.video_url,
  },
{
    id: 198, name: 'Design Portfolio', description: 'Design portfolio link', icon: '🖌️',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'design-portfolio',
    formFields: [
      { name: 'portfolio_url', label: 'Portfolio URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.portfolio_url,
  },
{
    id: 199, name: 'Photography', description: 'Photography portfolio', icon: '📷',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'photography',
    formFields: [
      { name: 'photo_url', label: 'Gallery URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.photo_url,
  },
{
    id: 200, name: 'Animation', description: 'Animation or motion design link', icon: '🎞️',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'animation',
    formFields: [
      { name: 'animation_url', label: 'Animation URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.animation_url,
  },
{
    id: 201, name: 'Ebook', description: 'Ebook or digital publication', icon: '📚',
    categoryId: 17, subcategory: 'File Sharing', filenamePrefix: 'ebook',
    formFields: [
      { name: 'ebook_url', label: 'Ebook URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.ebook_url,
  },


{
    id: 203, name: 'WiFi Network', description: 'Auto-connect to WiFi network', icon: '📶',
    categoryId: 18, popular: true, filenamePrefix: 'wifi-network',
    formFields: [
      { name: 'ssid', label: 'Network Name (SSID)', type: 'text', placeholder: 'MyWiFi', required: true },
      { name: 'password', label: 'Password', type: 'password', placeholder: 'Enter WiFi password' },
      { name: 'encryption', label: 'Encryption', type: 'select', defaultValue: 'WPA', options: [{ label: 'WPA/WPA2', value: 'WPA' }, { label: 'WEP', value: 'WEP' }, { label: 'None', value: 'nopass' }] },
      { name: 'hidden', label: 'Hidden Network', type: 'checkbox' },
    ],
    encodeData: (d) => 'WIFI:T:' + (d.encryption || 'WPA') + ';S:' + d.ssid + ';P:' + (d.password || '') + ';H:' + (d.hidden ? 'true' : '') + ';;',
  },
{
    id: 204, name: '2FA / TOTP', description: 'Two-factor authentication setup', icon: '🔑',
    categoryId: 18, filenamePrefix: '2fa-totp',
    formFields: [
      { name: 'secret_key', label: 'Secret Key', type: 'text', placeholder: 'JBSWY3DPEHPK3PXP', required: true },
      { name: 'issuer', label: 'Issuer', type: 'text', placeholder: 'QREndless' },
      { name: 'account', label: 'Account', type: 'text', placeholder: 'user@example.com' },
    ],
    encodeData: (d) => buildUrl('otpauth://totp/' + encodeURIComponent(d.account || 'account'), { secret: d.secret_key, issuer: d.issuer }),
  },
{
    id: 207, name: 'In Case of Emergency Card', description: 'In Case of Emergency medical card', icon: '🏥',
    categoryId: 18, filenamePrefix: 'ice-card',
    formFields: [
      { name: 'name', label: 'Your Name', type: 'text', required: true },
      { name: 'phone', label: 'Emergency Phone', type: 'tel', required: true },
      { name: 'blood_group', label: 'Blood Group', type: 'text', placeholder: 'O+' },
      { name: 'allergies', label: 'Allergies', type: 'text' },
      { name: 'medications', label: 'Medications', type: 'text' },
    ],
    encodeData: (d) => 'ICE | ' + d.name + ' | ' + d.phone + ' | Blood: ' + (d.blood_group||'?') + ' | Allergies: ' + (d.allergies||'None') + ' | Meds: ' + (d.medications||'None'),
  },
{
    id: 208, name: 'Meeting Point Location QR', description: 'Share a safe meeting location', icon: '📍',
    categoryId: 18, filenamePrefix: 'safe-location',
    formFields: [
      { name: 'location_url', label: 'Location URL', type: 'url', placeholder: 'https://maps.google.com/...', required: true },
      { name: 'location_name', label: 'Location Name', type: 'text' },
    ],
    encodeData: (d) => ['Meeting Point Location QR', (d.location_name ? 'Location Name: ' + d.location_name : ''), (d.location_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 210, name: 'AR Experience', description: 'Augmented reality experience', icon: '🥽',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'ar-experience',
    formFields: [
      { name: 'ar_url', label: 'AR URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.ar_url,
  },
{
    id: 211, name: 'VR Experience Link', description: 'Virtual reality world link', icon: '🎮',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'vr-world',
    formFields: [
      { name: 'vr_url', label: 'VR URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.vr_url,
  },
{
    id: 216, name: 'Smart Device Setup QR', description: 'IoT device control link', icon: '📡',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'iot-device',
    formFields: [
      { name: 'device_url', label: 'Device URL', type: 'url', required: true },
    ],
    encodeData: (d) => d.device_url,
  },
{
    id: 220, name: 'Plain Text Message', description: 'Encode a simple text message', icon: '📝',
    categoryId: 1, filenamePrefix: 'plain-text-message',
    formFields: [
      { name: 'message', label: 'Message', type: 'textarea', required: true },
    ],
    encodeData: (d) => d.message,
  },
{
    id: 221, name: 'WhatsApp Business', description: 'Start a WhatsApp Business chat with catalog', icon: '💼',
    categoryId: 1, filenamePrefix: 'whatsapp-business',
    formFields: [
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+91 98765 43210', required: true, helperText: 'Include country code' },
      { name: 'catalog_url', label: 'Catalog URL', type: 'url', placeholder: 'https://wa.me/c/...' },
      { name: 'message', label: 'Pre-filled Message', type: 'textarea', placeholder: 'Hello! I am interested in...' },
    ],
    encodeData: (d) => buildUrl('https://wa.me/' + d.phone?.replace(/[^0-9]/g, ''), { text: d.message }),
  },
{
    id: 222, name: 'Line', description: 'Add a Line contact', icon: '💚',
    categoryId: 1, filenamePrefix: 'line',
    formFields: [
      { name: 'line_id', label: 'Line ID', type: 'text', placeholder: '@username', required: true },
    ],
    encodeData: (d) => 'https://line.me/ti/p/' + d.line_id,
  },
{
    id: 223, name: 'WeChat', description: 'Add a WeChat contact', icon: '🟢',
    categoryId: 1, filenamePrefix: 'wechat',
    formFields: [
      { name: 'wechat_id', label: 'WeChat ID', type: 'text', placeholder: 'wechat_id', required: true },
    ],
    encodeData: (d) => 'https://weixin.qq.com/q/' + d.wechat_id,
  },
{
    id: 598, name: 'Contact QR', description: 'Share basic contact information', icon: '👤',
    categoryId: 1, filenamePrefix: 'contact-qr',
    formFields: [
      { name: 'name', label: 'Full Name', type: 'text', placeholder: 'John Smith', required: true },
      { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+1 555 123 4567' },
      { name: 'email', label: 'Email Address', type: 'email', placeholder: 'john@example.com' },
      { name: 'organization', label: 'Company', type: 'text', placeholder: 'Acme Corp' },
    ],
    encodeData: (d) => { const p = []; p.push(d.name); if (d.phone) p.push('Tel: ' + d.phone); if (d.email) p.push('Email: ' + d.email); if (d.organization) p.push('Org: ' + d.organization); return p.join('\n'); },
  },
{
    id: 599, name: 'Multi Contact QR', description: 'Share multiple contacts in one QR code', icon: '👥',
    categoryId: 1, filenamePrefix: 'multi-contact-qr',
    formFields: [
      { name: 'contacts', label: 'Contact Details', type: 'textarea', placeholder: 'Name, Phone, Email (one contact per line)', required: true, helperText: 'Enter one contact per line: Name | Phone | Email' },
    ],
    encodeData: (d) => d.contacts,
  },
{
    id: 600, name: 'Messenger QR', description: 'Start a Facebook Messenger chat', icon: '💬',
    categoryId: 1, filenamePrefix: 'messenger-qr',
    formFields: [
      { name: 'username', label: 'Messenger Username', type: 'text', placeholder: 'username', required: true, helperText: 'Facebook Messenger username' },
    ],
    encodeData: (d) => 'https://m.me/' + d.username,
  },
{
    id: 601, name: 'Webex Meeting', description: 'Join a Cisco Webex meeting', icon: '🟢',
    categoryId: 1, filenamePrefix: 'webex-meeting',
    formFields: [
      { name: 'meeting_url', label: 'Webex Meeting URL', type: 'url', placeholder: 'https://webex.com/meet/...', required: true, helperText: 'Paste the full Webex meeting link' },
    ],
    encodeData: (d) => d.meeting_url,
  },
{
    id: 602, name: 'Calendly Link', description: 'Book a meeting via Calendly', icon: '📅',
    categoryId: 1, filenamePrefix: 'calendly-link',
    formFields: [
      { name: 'calendly_url', label: 'Calendly URL', type: 'url', placeholder: 'https://calendly.com/username', required: true },
    ],
    encodeData: (d) => d.calendly_url,
  },
{
    id: 603, name: 'Meeting Invite QR', description: 'Scan to join a scheduled meeting with details', icon: '📋',
    categoryId: 1, filenamePrefix: 'meeting-invite-qr',
    formFields: [
      { name: 'title', label: 'Meeting Title', type: 'text', placeholder: 'Team Standup', required: true },
      { name: 'date', label: 'Date & Time', type: 'datetime-local', required: true },
      { name: 'meeting_url', label: 'Meeting Link', type: 'url', placeholder: 'https://zoom.us/j/...' },
      { name: 'agenda', label: 'Agenda', type: 'textarea', placeholder: 'Meeting agenda items...' },
    ],
    encodeData: (d) => { const p = ['Meeting: ' + d.title]; if (d.date) p.push('When: ' + d.date); if (d.meeting_url) p.push('Join: ' + d.meeting_url); if (d.agenda) p.push('Agenda: ' + d.agenda); return p.join('\n'); },
  },

{
    id: 224, name: 'GitHub Profile', description: 'Link to a GitHub profile', icon: '💻',
    categoryId: 2, filenamePrefix: 'github-profile',
    formFields: [
      { name: 'username', label: 'GitHub Username', type: 'text', placeholder: 'username', required: true, prefix: '@' },
    ],
    encodeData: (d) => 'https://github.com/' + d.username?.replace('@', ''),
  },
{
    id: 225, name: 'Apple Music', description: 'Link to an Apple Music song or album', icon: '🎵',
    categoryId: 2, filenamePrefix: 'apple-music',
    formFields: [
      { name: 'music_url', label: 'Apple Music URL', type: 'url', placeholder: 'https://music.apple.com/...', required: true },
    ],
    encodeData: (d) => d.music_url,
  },
{
    id: 226, name: 'Behance', description: 'Link to a Behance portfolio', icon: '🎨',
    categoryId: 2, filenamePrefix: 'behance',
    formFields: [
      { name: 'portfolio_url', label: 'Behance Portfolio URL', type: 'url', placeholder: 'https://behance.net/username', required: true },
    ],
    encodeData: (d) => d.portfolio_url,
  },
{
    id: 227, name: 'Dribbble', description: 'Link to a Dribbble profile', icon: '🏀',
    categoryId: 2, filenamePrefix: 'dribbble',
    formFields: [
      { name: 'profile_url', label: 'Dribbble Profile URL', type: 'url', placeholder: 'https://dribbble.com/username', required: true },
    ],
    encodeData: (d) => d.profile_url,
  },

{
    id: 228, name: 'Razorpay', description: 'Razorpay payment link', icon: '💜',
    categoryId: 3, filenamePrefix: 'razorpay',
    formFields: [
      { name: 'payment_url', label: 'Razorpay Payment URL', type: 'url', placeholder: 'https://rzp.io/...', required: true },
    ],
    encodeData: (d) => d.payment_url,
  },

{
    id: 229, name: 'Google Maps Location', description: 'Link to a Google Maps location', icon: '📍',
    categoryId: 4, filenamePrefix: 'google-maps-location',
    formFields: [
      { name: 'location_url', label: 'Google Maps URL', type: 'url', placeholder: 'https://maps.google.com/...', required: true },
    ],
    encodeData: (d) => d.location_url,
  },
{
    id: 230, name: 'Google Review', description: 'Leave a Google review', icon: '⭐',
    categoryId: 4, filenamePrefix: 'google-review',
    formFields: [
      { name: 'review_url', label: 'Google Review URL', type: 'url', placeholder: 'https://search.google.com/local/writereview/...', required: true },
    ],
    encodeData: (d) => d.review_url,
  },
{
    id: 231, name: 'Trustpilot Review', description: 'Leave a Trustpilot review', icon: '✅',
    categoryId: 4, filenamePrefix: 'trustpilot-review',
    formFields: [
      { name: 'review_url', label: 'Trustpilot Review URL', type: 'url', placeholder: 'https://trustpilot.com/evaluate/...', required: true },
    ],
    encodeData: (d) => d.review_url,
  },
{
    id: 232, name: 'Huawei AppGallery', description: 'Link to Huawei AppGallery app', icon: '📱',
    categoryId: 4, filenamePrefix: 'huawei-appgallery',
    formFields: [
      { name: 'app_url', label: 'AppGallery URL', type: 'url', placeholder: 'https://appgallery.huawei.com/...', required: true },
    ],
    encodeData: (d) => d.app_url,
  },
{
    id: 233, name: 'App Deep Link', description: 'Link to a specific screen in an app', icon: '🔗',
    categoryId: 4, filenamePrefix: 'app-deep-link',
    formFields: [
      { name: 'deep_link_url', label: 'Deep Link URL', type: 'url', placeholder: 'myapp://screen/...', required: true, helperText: 'Link to specific app screen' },
    ],
    encodeData: (d) => d.deep_link_url,
  },
{
    id: 234, name: 'Shopify Store', description: 'Link to a Shopify store', icon: '🛒',
    categoryId: 4, filenamePrefix: 'shopify-store',
    formFields: [
      { name: 'store_url', label: 'Shopify Store URL', type: 'url', placeholder: 'https://yourstore.myshopify.com', required: true },
    ],
    encodeData: (d) => d.store_url,
  },
{
    id: 235, name: 'Etsy Shop', description: 'Link to an Etsy shop', icon: '🧶',
    categoryId: 4, filenamePrefix: 'etsy-shop',
    formFields: [
      { name: 'shop_url', label: 'Etsy Shop URL', type: 'url', placeholder: 'https://etsy.com/shop/...', required: true },
    ],
    encodeData: (d) => d.shop_url,
  },
{
    id: 236, name: 'eBay Listing', description: 'Link to an eBay listing', icon: '🏷️',
    categoryId: 4, filenamePrefix: 'ebay-listing',
    formFields: [
      { name: 'listing_url', label: 'eBay Listing URL', type: 'url', placeholder: 'https://ebay.com/itm/...', required: true },
    ],
    encodeData: (d) => d.listing_url,
  },
{
    id: 237, name: 'Appointment Booking', description: 'Book an appointment or service', icon: '📅',
    categoryId: 4, filenamePrefix: 'appointment-booking',
    formFields: [
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://calendly.com/...', required: true },
    ],
    encodeData: (d) => d.booking_url,
  },
{
    id: 238, name: 'Job Application', description: 'Link to a job application page', icon: '💼',
    categoryId: 4, filenamePrefix: 'job-application',
    formFields: [
      { name: 'careers_url', label: 'Careers Page URL', type: 'url', placeholder: 'https://company.com/careers/...', required: true },
    ],
    encodeData: (d) => d.careers_url,
  },
{
    id: 239, name: 'Charity Donation QR', description: 'Accept donations via popular platforms', icon: '❤️',
    categoryId: 4, filenamePrefix: 'donation-link',
    formFields: [
      { name: 'donation_url', label: 'Donation URL', type: 'url', placeholder: 'https://ko-fi.com/username', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Ko-fi', value: 'kofi' }, { label: 'Buy Me a Coffee', value: 'buymeacoffee' }, { label: 'Patreon', value: 'patreon' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Charity Donation QR', (d.platform ? 'Platform: ' + d.platform : ''), (d.donation_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 241, name: 'LinkedIn Connection', description: 'Quick connect on LinkedIn', icon: '💼',
    categoryId: 5, filenamePrefix: 'linkedin-connection',
    formFields: [
      { name: 'profile_url', label: 'LinkedIn Profile URL', type: 'url', placeholder: 'https://linkedin.com/in/username', required: true },
    ],
    encodeData: (d) => d.profile_url,
  },
{
    id: 242, name: 'Email Signature Contact', description: 'Contact info for email signatures', icon: '📧',
    categoryId: 5, filenamePrefix: 'email-signature-contact',
    formFields: [
      { name: 'name', label: 'Full Name', type: 'text', placeholder: 'Jane Smith', required: true },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'jane@company.com', required: true },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 555 0100' },
      { name: 'company', label: 'Company', type: 'text', placeholder: 'Acme Corp' },
    ],
    encodeData: (d) => { const l = ['BEGIN:VCARD','VERSION:3.0','FN:'+escapeVCard(d.name),'EMAIL:'+escapeVCard(d.email)]; if(d.phone) l.push('TEL;TYPE=CELL:'+escapeVCard(d.phone)); if(d.company) l.push('ORG:'+escapeVCard(d.company)); l.push('END:VCARD'); return l.join('\n'); },
  },
{
    id: 243, name: 'Digital Business Card', description: 'Modern digital business card with bio link', icon: '🪪',
    categoryId: 5, filenamePrefix: 'digital-business-card',
    formFields: [
      { name: 'name', label: 'Full Name', type: 'text', placeholder: 'Jane Smith', required: true },
      { name: 'title', label: 'Job Title', type: 'text', placeholder: 'CEO' },
      { name: 'company', label: 'Company', type: 'text', placeholder: 'Acme Corp' },
      { name: 'bio_url', label: 'Bio Page URL', type: 'url', placeholder: 'Link to your micro page', required: true },
    ],
    encodeData: (d) => ['Digital Business Card', (d.name ? 'Full Name: ' + d.name : ''), (d.title ? 'Job Title: ' + d.title : ''), (d.company ? 'Company: ' + d.company : ''), (d.bio_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 244, name: 'Visitor Pass', description: 'Temporary visitor identification', icon: '🏢',
    categoryId: 5, filenamePrefix: 'visitor-pass',
    formFields: [
      { name: 'visitor_name', label: 'Visitor Name', type: 'text', placeholder: 'John Doe', required: true },
      { name: 'host_name', label: 'Host Name', type: 'text', placeholder: 'Jane Smith', required: true },
      { name: 'valid_date', label: 'Valid Date', type: 'date', required: true },
    ],
    encodeData: (d) => 'Visitor | ' + d.visitor_name + ' | Host: ' + d.host_name + ' | ' + d.valid_date,
  },
{
    id: 245, name: 'Teacher / Faculty ID', description: 'Teacher or faculty identification', icon: '👩‍🏫',
    categoryId: 5, filenamePrefix: 'teacher-faculty-id',
    formFields: [
      { name: 'name', label: 'Faculty Name', type: 'text', placeholder: 'Dr. Smith', required: true },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Mathematics', required: true },
      { name: 'room', label: 'Room', type: 'text', placeholder: 'Room 204' },
      { name: 'institution', label: 'Institution', type: 'text', placeholder: 'University of...', required: true },
    ],
    encodeData: (d) => 'Faculty | ' + d.name + ' | ' + d.subject + ' | Room: ' + d.room + ' | ' + d.institution,
  },
{
    id: 246, name: 'Pet ID', description: 'Pet identification and owner contact', icon: '🐾',
    categoryId: 5, filenamePrefix: 'pet-id',
    formFields: [
      { name: 'pet_name', label: 'Pet Name', type: 'text', placeholder: 'Buddy', required: true },
      { name: 'owner_name', label: 'Owner Name', type: 'text', placeholder: 'John Doe', required: true },
      { name: 'owner_phone', label: 'Owner Phone', type: 'tel', placeholder: '+1 555 0100', required: true },
      { name: 'vet_phone', label: 'Vet Phone', type: 'tel', placeholder: '+1 555 0200' },
    ],
    encodeData: (d) => 'Pet | ' + d.pet_name + ' | Owner: ' + d.owner_name + ' | ' + d.owner_phone,
  },
{
    id: 247, name: 'Vehicle ID', description: 'Vehicle identification and insurance info', icon: '🚗',
    categoryId: 5, filenamePrefix: 'vehicle-id',
    formFields: [
      { name: 'license_plate', label: 'License Plate', type: 'text', placeholder: 'ABC-1234', required: true },
      { name: 'owner_name', label: 'Owner Name', type: 'text', placeholder: 'John Doe', required: true },
      { name: 'insurance_id', label: 'Insurance ID', type: 'text', placeholder: 'INS-123456' },
    ],
    encodeData: (d) => 'Vehicle | ' + d.license_plate + ' | Owner: ' + d.owner_name + ' | Insurance: ' + d.insurance_id,
  },
{
    id: 248, name: 'Lost Item Tag', description: 'Tag for lost and found items', icon: '🏷️',
    categoryId: 5, filenamePrefix: 'lost-item-tag',
    formFields: [
      { name: 'item_description', label: 'Item Description', type: 'text', placeholder: 'Black leather wallet', required: true },
      { name: 'owner_name', label: 'Owner Name', type: 'text', placeholder: 'John Doe', required: true },
      { name: 'contact_phone', label: 'Contact Phone', type: 'tel', placeholder: '+1 555 0100', required: true },
    ],
    encodeData: (d) => 'Lost Item | ' + d.item_description + ' | Owner: ' + d.owner_name + ' | ' + d.contact_phone,
  },
{
    id: 249, name: 'Digital Loyalty Stamp', description: 'Digital loyalty card with stamp count', icon: '🎫',
    categoryId: 5, filenamePrefix: 'digital-loyalty-stamp',
    formFields: [
      { name: 'program_name', label: 'Program Name', type: 'text', placeholder: 'Coffee Rewards', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text', placeholder: 'LYL-12345', required: true },
      { name: 'stamps', label: 'Stamps', type: 'number', placeholder: '5' },
    ],
    encodeData: (d) => 'Loyalty | ' + d.program_name + ' | ' + d.member_id + ' | Stamps: ' + d.stamps,
  },
{
    id: 250, name: 'Link in Bio', description: 'Link-in-bio page (Linktree, etc.)', icon: '🔗',
    categoryId: 5, filenamePrefix: 'link-in-bio',
    formFields: [
      { name: 'bio_url', label: 'Bio Link URL', type: 'url', placeholder: 'https://linktr.ee/username', required: true },
    ],
    encodeData: (d) => d.bio_url,
  },

{
    id: 251, name: 'Outlook Calendar', description: 'Add event to Outlook calendar', icon: '📅',
    categoryId: 6, filenamePrefix: 'outlook-calendar',
    formFields: [
      { name: 'title', label: 'Event Title', type: 'text', placeholder: 'Team Meeting', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'start_time', label: 'Start Time', type: 'time', required: true },
      { name: 'end_date', label: 'End Date', type: 'date' },
      { name: 'end_time', label: 'End Time', type: 'time' },
      { name: 'location', label: 'Location', type: 'text', placeholder: 'Conference Room A' },
      { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Meeting details...' },
    ],
    encodeData: (d) => { const s = d.start_date?.replace(/-/g,'') + 'T' + (d.start_time?.replace(':','') + '00'); const e = (d.end_date || d.start_date)?.replace(/-/g,'') + 'T' + ((d.end_time || d.start_time)?.replace(':','') + '00'); const l = ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','SUMMARY:'+escapeVCard(d.title),'DTSTART:'+s,'DTEND:'+e]; if(d.location) l.push('LOCATION:'+escapeVCard(d.location)); if(d.description) l.push('DESCRIPTION:'+escapeVCard(d.description)); l.push('END:VEVENT','END:VCALENDAR'); return l.join('\n'); },
  },
{
    id: 252, name: 'Event Registration', description: 'Register for an event', icon: '🎟️',
    categoryId: 6, filenamePrefix: 'event-registration',
    formFields: [
      { name: 'event_name', label: 'Event Name', type: 'text', placeholder: 'Annual Conference 2025', required: true },
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'Eventbrite, Luma, or ticketing URL', required: true },
    ],
    encodeData: (d) => ['Event Registration', (d.event_name ? 'Event Name: ' + d.event_name : ''), (d.registration_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 253, name: 'Party RSVP', description: 'RSVP to a party or gathering', icon: '🎉',
    categoryId: 6, filenamePrefix: 'party-rsvp',
    formFields: [
      { name: 'party_name', label: 'Party Name', type: 'text', placeholder: 'Birthday Bash', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'rsvp_url', label: 'RSVP URL', type: 'url', placeholder: 'WhatsApp group or Google Form', required: true },
    ],
    encodeData: (d) => ['Party RSVP', (d.party_name ? 'Party Name: ' + d.party_name : ''), (d.date ? 'Date: ' + d.date : ''), (d.rsvp_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 254, name: 'Venue Floor Map', description: 'Interactive venue floor map', icon: '🗺️',
    categoryId: 6, filenamePrefix: 'venue-floor-map',
    formFields: [
      { name: 'map_url', label: 'Map URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.map_url,
  },
{
    id: 255, name: 'Museum / Gallery Exhibit', description: 'Link to museum or gallery exhibit info', icon: '🏛️',
    categoryId: 6, filenamePrefix: 'museum-gallery-exhibit',
    formFields: [
      { name: 'exhibit_url', label: 'Exhibit URL', type: 'url', placeholder: 'https://museum.org/exhibit/...', required: true },
    ],
    encodeData: (d) => d.exhibit_url,
  },

{
    id: 256, name: 'Assignment Submission', description: 'Submit an assignment online', icon: '📝',
    categoryId: 7, filenamePrefix: 'assignment-submission',
    formFields: [
      { name: 'assignment_name', label: 'Assignment Name', type: 'text', placeholder: 'Homework 3', required: true },
      { name: 'submission_url', label: 'Submission URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Assignment Submission', (d.assignment_name ? 'Assignment Name: ' + d.assignment_name : ''), (d.submission_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 257, name: 'Attendance Check-in', description: 'Check in for class or session attendance', icon: '✅',
    categoryId: 7, filenamePrefix: 'attendance-check-in',
    formFields: [
      { name: 'session_name', label: 'Session Name', type: 'text', placeholder: 'CS101 Lecture', required: true },
      { name: 'checkin_url', label: 'Check-in URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Attendance Check-in', (d.session_name ? 'Session Name: ' + d.session_name : ''), (d.checkin_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 258, name: 'School Event Registration', description: 'Register for a school event', icon: '🎪',
    categoryId: 7, filenamePrefix: 'school-event-registration',
    formFields: [
      { name: 'event_name', label: 'Event Name', type: 'text', placeholder: 'Science Fair 2025', required: true },
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['School Event Registration', (d.event_name ? 'Event Name: ' + d.event_name : ''), (d.registration_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 259, name: 'Teacher Contact vCard', description: 'Teacher contact information', icon: '👨‍🏫',
    categoryId: 7, filenamePrefix: 'teacher-contact-vcard',
    formFields: [
      { name: 'name', label: 'Teacher Name', type: 'text', placeholder: 'Dr. Smith', required: true },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'smith@school.edu', required: true },
      { name: 'office_hours', label: 'Office Hours', type: 'text', placeholder: 'Mon-Fri 9am-5pm' },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Mathematics' },
    ],
    encodeData: (d) => { const l = ['BEGIN:VCARD','VERSION:3.0','FN:'+escapeVCard(d.name),'EMAIL:'+escapeVCard(d.email)]; if(d.office_hours) l.push('NOTE:Office Hours: '+escapeVCard(d.office_hours)); if(d.subject) l.push('TITLE:'+escapeVCard(d.subject)); l.push('END:VCARD'); return l.join('\n'); },
  },
{
    id: 260, name: 'Student Project Showcase', description: 'Link to a student project portfolio', icon: '🌟',
    categoryId: 7, filenamePrefix: 'student-project-showcase',
    formFields: [
      { name: 'project_name', label: 'Project Name', type: 'text', placeholder: 'Final Year Project', required: true },
      { name: 'portfolio_url', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Student Project Showcase', (d.project_name ? 'Project Name: ' + d.project_name : ''), (d.portfolio_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 261, name: 'Patient Intake Form', description: 'Digital patient intake form', icon: '📋',
    categoryId: 8, filenamePrefix: 'patient-intake-form',
    formFields: [
      { name: 'form_url', label: 'Form URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.form_url,
  },
{
    id: 262, name: 'Pharmacy Product Info', description: 'Pharmacy product information', icon: '💊',
    categoryId: 8, filenamePrefix: 'pharmacy-product-info',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.product_url,
  },
{
    id: 263, name: 'Fitness Class Booking', description: 'Book a fitness or gym class', icon: '🏋️',
    categoryId: 8, filenamePrefix: 'fitness-class-booking',
    formFields: [
      { name: 'class_name', label: 'Class Name', type: 'text', placeholder: 'Yoga Flow', required: true },
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Fitness Class Booking', (d.class_name ? 'Class Name: ' + d.class_name : ''), (d.booking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 264, name: 'Organ Donor Registration', description: 'Register as an organ donor', icon: '🫀',
    categoryId: 8, filenamePrefix: 'organ-donor-registration',
    formFields: [
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.registration_url,
  },

{
    id: 265, name: 'Restaurant Menu', description: 'Digital restaurant menu', icon: '🍽️',
    categoryId: 9, filenamePrefix: 'restaurant-menu', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'menu_url', label: 'Menu URL', type: 'url', placeholder: 'PDF or web menu URL', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 266, name: 'Table Ordering', description: 'Order food from your table', icon: '📱',
    categoryId: 9, filenamePrefix: 'table-ordering', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'ordering_url', label: 'Ordering URL', type: 'url', placeholder: 'https://order.restaurant.com/...', required: true },
    ],
    encodeData: (d) => d.ordering_url,
  },
{
    id: 267, name: 'Hotel Room Service Menu', description: 'Hotel room service ordering', icon: '🛎️',
    categoryId: 9, filenamePrefix: 'hotel-room-service-menu', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'menu_url', label: 'Room Service Menu URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 268, name: 'Hotel Information', description: 'Hotel info, WiFi, checkout, amenities', icon: '🏨',
    categoryId: 9, filenamePrefix: 'hotel-information', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'info_url', label: 'Hotel Info URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'WiFi, checkout, amenities' },
    ],
    encodeData: (d) => d.info_url,
  },
{
    id: 269, name: 'Airbnb House Manual', description: 'Airbnb house rules and instructions', icon: '🏠',
    categoryId: 9, filenamePrefix: 'airbnb-house-manual', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'manual_url', label: 'House Manual URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'House rules and instructions' },
    ],
    encodeData: (d) => d.manual_url,
  },
{
    id: 270, name: 'Bar Drinks Menu', description: 'Digital bar drinks menu', icon: '🍸',
    categoryId: 9, filenamePrefix: 'bar-drinks-menu', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'menu_url', label: 'Drinks Menu URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.menu_url,
  },
{
    id: 271, name: 'Cafe Loyalty Stamp', description: 'Cafe loyalty stamp card', icon: '☕',
    categoryId: 9, filenamePrefix: 'cafe-loyalty-stamp', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'cafe_name', label: 'Cafe Name', type: 'text', placeholder: 'Brew & Bean', required: true },
      { name: 'member_id', label: 'Member ID', type: 'text', placeholder: 'CF-12345', required: true },
    ],
    encodeData: (d) => 'Cafe Loyalty | ' + d.cafe_name + ' | ' + d.member_id,
  },
{
    id: 272, name: 'Food Truck Menu', description: 'Food truck menu and location', icon: '🚚',
    categoryId: 9, filenamePrefix: 'food-truck-menu', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'menu_url', label: 'Menu URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'location_url', label: 'Location URL', type: 'url', placeholder: 'https://maps.google.com/...' },
    ],
    encodeData: (d) => ['Food Truck Menu', (d.menu_url || ''), (d.location_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 273, name: 'Catering Inquiry', description: 'Catering inquiry and booking', icon: '🍴',
    categoryId: 9, filenamePrefix: 'catering-inquiry', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'inquiry_url', label: 'Inquiry URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.inquiry_url,
  },
{
    id: 274, name: 'Recipe Link', description: 'Share a recipe link', icon: '🍳',
    categoryId: 9, filenamePrefix: 'recipe-link', subcategory: 'Menu & Dining',
    formFields: [
      { name: 'recipe_url', label: 'Recipe URL', type: 'url', placeholder: 'YouTube, blog, or PDF link', required: true },
    ],
    encodeData: (d) => d.recipe_url,
  },

{
    id: 275, name: 'Product Instruction Manual', description: 'Link to product instruction manual', icon: '📖',
    categoryId: 10, filenamePrefix: 'product-instruction-manual', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'manual_url', label: 'Manual URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.manual_url,
  },
{
    id: 276, name: 'GS1 Digital Link', description: 'GS1 Digital Link for product identification', icon: '🔗',
    categoryId: 10, filenamePrefix: 'gs1-digital-link', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'gtin', label: 'GTIN', type: 'text', placeholder: '01XXXXXXX', required: true },
    ],
    encodeData: (d) => 'https://id.gs1.org/' + d.gtin,
  },
{
    id: 277, name: 'EU Digital Product Passport', description: 'EU Digital Product Passport link', icon: '🇪🇺',
    categoryId: 10, filenamePrefix: 'eu-digital-product-passport', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'passport_url', label: 'Passport URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.passport_url,
  },
{
    id: 278, name: 'Product Recall Notice', description: 'Product recall information', icon: '⚠️',
    categoryId: 10, filenamePrefix: 'product-recall-notice', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'recall_url', label: 'Recall URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.recall_url,
  },
{
    id: 279, name: 'Reorder Link', description: 'Direct reorder / add-to-cart link', icon: '🛒',
    categoryId: 10, filenamePrefix: 'reorder-link', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'reorder_url', label: 'Reorder URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'Direct add-to-cart link' },
    ],
    encodeData: (d) => d.reorder_url,
  },
{
    id: 280, name: 'AR Product View', description: 'Augmented reality product preview', icon: '🥽',
    categoryId: 10, filenamePrefix: 'ar-product-view', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'ar_url', label: 'AR Experience URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.ar_url,
  },
{
    id: 281, name: 'Ingredient & Allergen Info', description: 'Product ingredient and allergen information', icon: '🥗',
    categoryId: 10, filenamePrefix: 'ingredient-allergen-info', subcategory: 'Compliance & Standards',
    formFields: [
      { name: 'info_url', label: 'Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.info_url,
  },

{
    id: 620, name: 'Mobile Box QR', description: 'QR code for mobile phone packaging', icon: '📱',
    categoryId: 10, filenamePrefix: 'mobile-box-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/phone/specs', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'Galaxy S25 Ultra' },
      { name: 'imei', label: 'IMEI', type: 'text', placeholder: '35XXXXXX' },
    ],
    encodeData: (d) => ['Mobile Box QR', (d.model ? 'Model: ' + d.model : ''), (d.imei ? 'IMEI: ' + d.imei : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 621, name: 'Laptop QR', description: 'QR code for laptop packaging', icon: '💻',
    categoryId: 10, filenamePrefix: 'laptop-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/laptop/specs', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'ThinkPad X1 Carbon' },
      { name: 'serial', label: 'Serial Number', type: 'text', placeholder: 'SN-XXXXXX' },
    ],
    encodeData: (d) => ['Laptop QR', (d.model ? 'Model: ' + d.model : ''), (d.serial ? 'Serial Number: ' + d.serial : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 622, name: 'Smart TV QR', description: 'QR code for smart TV packaging', icon: '📺',
    categoryId: 10, filenamePrefix: 'smart-tv-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/tv/setup', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: '55" OLED 4K' },
    ],
    encodeData: (d) => ['Smart TV QR', (d.model ? 'Model: ' + d.model : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 623, name: 'Router QR', description: 'QR code for router/network device packaging', icon: '📶',
    categoryId: 10, filenamePrefix: 'router-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'setup_url', label: 'Setup URL', type: 'url', placeholder: 'https://brand.com/router/setup', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'AX6000 Mesh Router' },
    ],
    encodeData: (d) => ['Router QR', (d.model ? 'Model: ' + d.model : ''), (d.setup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 624, name: 'Gaming Console QR', description: 'QR code for gaming console packaging', icon: '🎮',
    categoryId: 10, filenamePrefix: 'gaming-console-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/console/setup', required: true },
      { name: 'model', label: 'Console Model', type: 'text', placeholder: 'PS5 / Xbox Series X' },
    ],
    encodeData: (d) => ['Gaming Console QR', (d.model ? 'Console Model: ' + d.model : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 625, name: 'Smartwatch QR', description: 'QR code for smartwatch packaging', icon: '⌚',
    categoryId: 10, filenamePrefix: 'smartwatch-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/watch/setup', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'Apple Watch Ultra' },
    ],
    encodeData: (d) => ['Smartwatch QR', (d.model ? 'Model: ' + d.model : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 626, name: 'Earbuds QR', description: 'QR code for earbuds/headphones packaging', icon: '🎧',
    categoryId: 10, filenamePrefix: 'earbuds-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/earbuds/pairing', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'AirPods Pro 2' },
    ],
    encodeData: (d) => ['Earbuds QR', (d.model ? 'Model: ' + d.model : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 627, name: 'Printer QR', description: 'QR code for printer packaging', icon: '🖨️',
    categoryId: 10, filenamePrefix: 'printer-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'setup_url', label: 'Setup URL', type: 'url', placeholder: 'https://brand.com/printer/setup', required: true },
      { name: 'model', label: 'Model', type: 'text', placeholder: 'HP LaserJet Pro' },
    ],
    encodeData: (d) => ['Printer QR', (d.model ? 'Model: ' + d.model : ''), (d.setup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 628, name: 'Charger QR', description: 'QR code for charger/adapter packaging', icon: '🔌',
    categoryId: 10, filenamePrefix: 'charger-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/charger/specs', required: true },
      { name: 'wattage', label: 'Wattage', type: 'text', placeholder: '65W GaN' },
    ],
    encodeData: (d) => ['Charger QR', (d.wattage ? 'Wattage: ' + d.wattage : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 629, name: 'Cable QR', description: 'QR code for cable packaging', icon: '🔗',
    categoryId: 10, filenamePrefix: 'cable-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/cable/specs', required: true },
      { name: 'cable_type', label: 'Cable Type', type: 'text', placeholder: 'USB-C to Lightning 2m' },
    ],
    encodeData: (d) => ['Cable QR', (d.cable_type ? 'Cable Type: ' + d.cable_type : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 630, name: 'Adapter QR', description: 'QR code for adapter/converter packaging', icon: '🔄',
    categoryId: 10, filenamePrefix: 'adapter-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/adapter/specs', required: true },
      { name: 'adapter_type', label: 'Adapter Type', type: 'text', placeholder: 'HDMI to VGA' },
    ],
    encodeData: (d) => ['Adapter QR', (d.adapter_type ? 'Adapter Type: ' + d.adapter_type : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 631, name: 'Battery QR', description: 'QR code for battery packaging', icon: '🔋',
    categoryId: 10, filenamePrefix: 'battery-qr', subcategory: 'Electronics',
    formFields: [
      { name: 'product_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/battery/safety', required: true },
      { name: 'battery_type', label: 'Battery Type', type: 'text', placeholder: 'AA 3000mAh Li-Ion' },
    ],
    encodeData: (d) => ['Battery QR', (d.battery_type ? 'Battery Type: ' + d.battery_type : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 632, name: 'Warranty QR', description: 'Product warranty activation and info', icon: '🛡️',
    categoryId: 10, filenamePrefix: 'warranty-qr', subcategory: 'Product Lifecycle',
    formFields: [
      { name: 'warranty_url', label: 'Warranty URL', type: 'url', placeholder: 'https://brand.com/warranty', required: true },
      { name: 'duration', label: 'Warranty Period', type: 'text', placeholder: '2 Years' },
    ],
    encodeData: (d) => ['Warranty QR', (d.duration ? 'Warranty Period: ' + d.duration : ''), (d.warranty_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 633, name: 'Registration QR', description: 'Product registration link', icon: '📝',
    categoryId: 10, filenamePrefix: 'registration-qr', subcategory: 'Product Lifecycle',
    formFields: [
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://brand.com/register', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Smart Watch Pro' },
    ],
    encodeData: (d) => ['Registration QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.registration_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 634, name: 'Setup Guide QR', description: 'Quick setup guide link', icon: '🚀',
    categoryId: 10, filenamePrefix: 'setup-guide-qr', subcategory: 'Product Lifecycle',
    formFields: [
      { name: 'setup_url', label: 'Setup Guide URL', type: 'url', placeholder: 'https://brand.com/setup', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Wireless Speaker' },
    ],
    encodeData: (d) => ['Setup Guide QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.setup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 635, name: 'Driver Install QR', description: 'Driver download and installation link', icon: '💾',
    categoryId: 10, filenamePrefix: 'driver-install-qr', subcategory: 'Product Lifecycle',
    formFields: [
      { name: 'driver_url', label: 'Driver Download URL', type: 'url', placeholder: 'https://brand.com/drivers', required: true },
      { name: 'os', label: 'Operating System', type: 'select', options: [
        { label: 'Windows', value: 'windows' },
        { label: 'macOS', value: 'macos' },
        { label: 'Linux', value: 'linux' },
        { label: 'All Platforms', value: 'all' },
      ]},
    ],
    encodeData: (d) => ['Driver Install QR', (d.os ? 'Operating System: ' + d.os : ''), (d.driver_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 636, name: 'User Manual QR', description: 'Link to detailed user manual', icon: '📖',
    categoryId: 10, filenamePrefix: 'user-manual-qr', subcategory: 'Product Lifecycle',
    formFields: [
      { name: 'manual_url', label: 'Manual URL', type: 'url', placeholder: 'https://brand.com/manual', required: true },
      { name: 'language', label: 'Language', type: 'text', placeholder: 'English' },
    ],
    encodeData: (d) => ['User Manual QR', (d.language ? 'Language: ' + d.language : ''), (d.manual_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 637, name: 'Product Verification QR', description: 'Verify product authenticity and origin', icon: '🔐',
    categoryId: 10, filenamePrefix: 'product-verification-qr', subcategory: 'Product Lifecycle',
    formFields: [
      { name: 'verify_url', label: 'Verification URL', type: 'url', placeholder: 'https://brand.com/verify', required: true },
      { name: 'product_code', label: 'Product Code', type: 'text', placeholder: 'AUTH-XXXXXX' },
    ],
    encodeData: (d) => ['Product Verification QR', (d.product_code ? 'Product Code: ' + d.product_code : ''), (d.verify_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 638, name: 'Mini QR', description: 'Ultra-compact QR for small packaging', icon: '▪️',
    categoryId: 10, filenamePrefix: 'mini-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
      { name: 'product_sku', label: 'Product SKU', type: 'text', placeholder: 'SKU-12345' },
    ],
    encodeData: (d) => ['Mini QR', (d.product_sku ? 'Product SKU: ' + d.product_sku : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 639, name: 'Tiny QR', description: 'Extra-small QR for limited space packaging', icon: '•',
    categoryId: 10, filenamePrefix: 'tiny-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
    ],
    encodeData: (d) => d.url,
  },
{
    id: 640, name: 'Thermal QR', description: 'QR optimized for thermal-printed labels', icon: '🌡️',
    categoryId: 10, filenamePrefix: 'thermal-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
      { name: 'batch_id', label: 'Batch ID', type: 'text', placeholder: 'BATCH-2025-001' },
    ],
    encodeData: (d) => ['Thermal QR', (d.batch_id ? 'Batch ID: ' + d.batch_id : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 641, name: 'Sticker QR', description: 'QR for product sticker or decal', icon: '🏷️',
    categoryId: 10, filenamePrefix: 'sticker-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Organic Honey 500g' },
    ],
    encodeData: (d) => ['Sticker QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 642, name: 'Label QR', description: 'QR for product label or hang tag', icon: '🔖',
    categoryId: 10, filenamePrefix: 'label-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
      { name: 'label_type', label: 'Label Type', type: 'select', options: [
        { label: 'Hang Tag', value: 'hang-tag' },
        { label: 'Adhesive Label', value: 'adhesive' },
        { label: 'Sleeve', value: 'sleeve' },
        { label: 'Insert Card', value: 'insert' },
      ]},
    ],
    encodeData: (d) => ['Label QR', (d.label_type ? 'Label Type: ' + d.label_type : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 643, name: 'Tiny Sticker QR', description: 'Micro QR for tiny stickers and seals', icon: '📌',
    categoryId: 10, filenamePrefix: 'tiny-sticker-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
    ],
    encodeData: (d) => d.url,
  },
{
    id: 644, name: 'Barcode Replacement QR', description: 'QR replacing traditional barcode on packaging', icon: '█▀▄',
    categoryId: 10, filenamePrefix: 'barcode-replacement-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/p/...', required: true },
      { name: 'gtin', label: 'GTIN/UPC', type: 'text', placeholder: '001234567890' },
    ],
    encodeData: (d) => ['Barcode Replacement QR', (d.gtin ? 'GTIN/UPC: ' + d.gtin : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 646, name: 'Food Packet QR', description: 'QR for food packet packaging', icon: '🍿',
    categoryId: 10, filenamePrefix: 'food-packet-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/food/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Organic Chips' },
      { name: 'expiry', label: 'Best Before', type: 'date' },
    ],
    encodeData: (d) => ['Food Packet QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.expiry ? 'Best Before: ' + d.expiry : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 647, name: 'Beverage QR', description: 'QR for beverage bottle/can', icon: '🥤',
    categoryId: 10, filenamePrefix: 'beverage-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/drink/...', required: true },
      { name: 'flavor', label: 'Flavor/Variant', type: 'text', placeholder: 'Mango Passion' },
    ],
    encodeData: (d) => ['Beverage QR', (d.flavor ? 'Flavor/Variant: ' + d.flavor : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 648, name: 'Grocery QR', description: 'QR for grocery item packaging', icon: '🛒',
    categoryId: 10, filenamePrefix: 'grocery-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/grocery/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Basmati Rice 5kg' },
    ],
    encodeData: (d) => ['Grocery QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 649, name: 'Snack QR', description: 'QR for snack packaging', icon: '🍪',
    categoryId: 10, filenamePrefix: 'snack-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/snack/...', required: true },
      { name: 'flavor', label: 'Flavor', type: 'text', placeholder: 'Barbeque' },
    ],
    encodeData: (d) => ['Snack QR', (d.flavor ? 'Flavor: ' + d.flavor : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 650, name: 'Bottle QR', description: 'QR for bottle label', icon: '🍾',
    categoryId: 10, filenamePrefix: 'bottle-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/bottle/...', required: true },
      { name: 'volume', label: 'Volume', type: 'text', placeholder: '750ml' },
    ],
    encodeData: (d) => ['Bottle QR', (d.volume ? 'Volume: ' + d.volume : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 651, name: 'Cap QR', description: 'QR printed on bottle cap or lid', icon: '🔴',
    categoryId: 10, filenamePrefix: 'cap-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/promo', required: true },
      { name: 'promo_code', label: 'Promo Code (if any)', type: 'text', placeholder: 'CAP-WIN-2025' },
    ],
    encodeData: (d) => ['Cap QR', (d.promo_code ? 'Promo Code (if any): ' + d.promo_code : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 652, name: 'Wrapper QR', description: 'QR on product wrapper or foil', icon: '🍬',
    categoryId: 10, filenamePrefix: 'wrapper-qr', subcategory: 'FMCG',
    formFields: [
      { name: 'info_url', label: 'Target URL', type: 'url', placeholder: 'https://brand.com/wrapper/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Chocolate Bar' },
    ],
    encodeData: (d) => ['Wrapper QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 653, name: 'Clothing Tag QR', description: 'QR on clothing hang tag', icon: '👔',
    categoryId: 10, filenamePrefix: 'clothing-tag-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/clothing/...', required: true },
      { name: 'size', label: 'Size', type: 'text', placeholder: 'M / 32' },
      { name: 'material', label: 'Material', type: 'text', placeholder: '100% Cotton' },
    ],
    encodeData: (d) => ['Clothing Tag QR', (d.size ? 'Size: ' + d.size : ''), (d.material ? 'Material: ' + d.material : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 654, name: 'Clothing Label QR', description: 'QR woven into or printed on clothing label', icon: '🏷️',
    categoryId: 10, filenamePrefix: 'clothing-label-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'info_url', label: 'Care Info URL', type: 'url', placeholder: 'https://brand.com/care/...', required: true },
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'FashionCo' },
    ],
    encodeData: (d) => ['Clothing Label QR', (d.brand ? 'Brand: ' + d.brand : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 655, name: 'Wash Care QR', description: 'QR linking to wash care instructions', icon: '🧺',
    categoryId: 10, filenamePrefix: 'wash-care-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'care_url', label: 'Wash Care URL', type: 'url', placeholder: 'https://brand.com/wash-care/...', required: true },
      { name: 'fabric', label: 'Fabric Type', type: 'text', placeholder: 'Silk Blend' },
    ],
    encodeData: (d) => ['Wash Care QR', (d.fabric ? 'Fabric Type: ' + d.fabric : ''), (d.care_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 656, name: 'Fabric QR', description: 'QR for fabric composition and sourcing info', icon: '🧵',
    categoryId: 10, filenamePrefix: 'fabric-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'info_url', label: 'Fabric Info URL', type: 'url', placeholder: 'https://brand.com/fabric/...', required: true },
      { name: 'composition', label: 'Composition', type: 'text', placeholder: '80% Wool, 20% Polyester' },
    ],
    encodeData: (d) => ['Fabric QR', (d.composition ? 'Composition: ' + d.composition : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 657, name: 'Shoe QR', description: 'QR on shoe box or shoe label', icon: '👟',
    categoryId: 10, filenamePrefix: 'shoe-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/shoes/...', required: true },
      { name: 'size', label: 'Size', type: 'text', placeholder: 'US 10 / EU 43' },
      { name: 'color', label: 'Color', type: 'text', placeholder: 'Triple Black' },
    ],
    encodeData: (d) => ['Shoe QR', (d.size ? 'Size: ' + d.size : ''), (d.color ? 'Color: ' + d.color : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 658, name: 'Jewelry QR', description: 'QR for jewelry certificate or info', icon: '💎',
    categoryId: 10, filenamePrefix: 'jewelry-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'info_url', label: 'Certificate/Info URL', type: 'url', placeholder: 'https://brand.com/jewelry/...', required: true },
      { name: 'metal', label: 'Metal/Gemstone', type: 'text', placeholder: '18K Gold, 0.5ct Diamond' },
    ],
    encodeData: (d) => ['Jewelry QR', (d.metal ? 'Metal/Gemstone: ' + d.metal : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 659, name: 'Bag QR', description: 'QR on bag tag or authenticity card', icon: '👜',
    categoryId: 10, filenamePrefix: 'bag-qr', subcategory: 'Fashion',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/bag/...', required: true },
      { name: 'material', label: 'Material', type: 'text', placeholder: 'Genuine Leather' },
    ],
    encodeData: (d) => ['Bag QR', (d.material ? 'Material: ' + d.material : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 660, name: 'Beauty Product QR', description: 'QR for beauty/skincare product packaging', icon: '💄',
    categoryId: 10, filenamePrefix: 'beauty-product-qr', subcategory: 'Cosmetics',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/beauty/...', required: true },
      { name: 'shade', label: 'Shade/Variant', type: 'text', placeholder: 'Nude Beige' },
      { name: 'expiry', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => ['Beauty Product QR', (d.shade ? 'Shade/Variant: ' + d.shade : ''), (d.expiry ? 'Expiry Date: ' + d.expiry : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 661, name: 'Perfume QR', description: 'QR for perfume/fragrance packaging', icon: '🌸',
    categoryId: 10, filenamePrefix: 'perfume-qr', subcategory: 'Cosmetics',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/perfume/...', required: true },
      { name: 'fragrance', label: 'Fragrance Notes', type: 'text', placeholder: 'Top: Bergamot, Heart: Jasmine' },
      { name: 'volume', label: 'Volume', type: 'text', placeholder: '100ml EDP' },
    ],
    encodeData: (d) => ['Perfume QR', (d.fragrance ? 'Fragrance Notes: ' + d.fragrance : ''), (d.volume ? 'Volume: ' + d.volume : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 662, name: 'Skincare QR', description: 'QR for skincare product with ingredients', icon: '🧴',
    categoryId: 10, filenamePrefix: 'skincare-qr', subcategory: 'Cosmetics',
    formFields: [
      { name: 'info_url', label: 'Ingredients/Info URL', type: 'url', placeholder: 'https://brand.com/skincare/...', required: true },
      { name: 'skin_type', label: 'Skin Type', type: 'select', options: [
        { label: 'All Skin Types', value: 'all' },
        { label: 'Oily', value: 'oily' },
        { label: 'Dry', value: 'dry' },
        { label: 'Combination', value: 'combination' },
        { label: 'Sensitive', value: 'sensitive' },
      ]},
    ],
    encodeData: (d) => ['Skincare QR', (d.skin_type ? 'Skin Type: ' + d.skin_type : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 663, name: 'Makeup QR', description: 'QR for makeup/cosmetics product', icon: '💋',
    categoryId: 10, filenamePrefix: 'makeup-qr', subcategory: 'Cosmetics',
    formFields: [
      { name: 'info_url', label: 'Product Info URL', type: 'url', placeholder: 'https://brand.com/makeup/...', required: true },
      { name: 'shade', label: 'Shade', type: 'text', placeholder: 'Ruby Red #42' },
      { name: 'finish', label: 'Finish', type: 'select', options: [
        { label: 'Matte', value: 'matte' },
        { label: 'Glossy', value: 'glossy' },
        { label: 'Satin', value: 'satin' },
        { label: 'Metallic', value: 'metallic' },
      ]},
    ],
    encodeData: (d) => ['Makeup QR', (d.shade ? 'Shade: ' + d.shade : ''), (d.finish ? 'Finish: ' + d.finish : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 282, name: 'Emergency Services', description: 'Emergency services information', icon: '🆘',
    categoryId: 11, filenamePrefix: 'emergency-services',
    formFields: [
      { name: 'region', label: 'Region', type: 'text', placeholder: 'California, US', required: true },
      { name: 'info_url', label: 'Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Emergency Services', (d.region ? 'Region: ' + d.region : ''), (d.info_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 284, name: 'Public Planning Notice', description: 'Public planning or zoning notice', icon: '📋',
    categoryId: 11, filenamePrefix: 'public-planning-notice',
    formFields: [
      { name: 'notice_url', label: 'Notice URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.notice_url,
  },
{
    id: 286, name: 'Recycling Schedule', description: 'Local recycling pickup schedule', icon: '♻️',
    categoryId: 11, filenamePrefix: 'recycling-schedule',
    formFields: [
      { name: 'schedule_url', label: 'Schedule URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.schedule_url,
  },
{
    id: 287, name: 'Community Center', description: 'Community center programs and info', icon: '🏘️',
    categoryId: 11, filenamePrefix: 'community-center',
    formFields: [
      { name: 'programs_url', label: 'Programs URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.programs_url,
  },

{
    id: 288, name: 'Rental Application', description: 'Apply for a rental property', icon: '📝',
    categoryId: 12, filenamePrefix: 'rental-application', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'application_url', label: 'Application URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.application_url,
  },
{
    id: 289, name: 'Lease Agreement', description: 'Digital lease agreement document', icon: '📄',
    categoryId: 12, filenamePrefix: 'lease-agreement', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'document_url', label: 'Document URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.document_url,
  },
{
    id: 290, name: 'Maintenance Request', description: 'Submit a maintenance request', icon: '🔧',
    categoryId: 12, filenamePrefix: 'maintenance-request', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'request_url', label: 'Request URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.request_url,
  },
{
    id: 291, name: 'Neighborhood Guide', description: 'Guide to local area amenities', icon: '🗺️',
    categoryId: 12, filenamePrefix: 'neighborhood-guide', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'guide_url', label: 'Guide URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'Schools, transport, shops' },
    ],
    encodeData: (d) => d.guide_url,
  },

{
    id: 897, name: 'Property QR', description: 'Link to a property listing or details page', icon: '🏠',
    categoryId: 12, filenamePrefix: 'property-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'property_url', label: 'Property URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'property_type', label: 'Property Type', type: 'select', options: [{ label: 'Apartment', value: 'apartment' }, { label: 'House', value: 'house' }, { label: 'Villa', value: 'villa' }, { label: 'Commercial', value: 'commercial' }, { label: 'Land', value: 'land' }] },
      { name: 'address', label: 'Address', type: 'text', placeholder: '123 Main St, City' },
    ],
    encodeData: (d) => ['Property QR', (d.property_type ? 'Property Type: ' + d.property_type : ''), (d.address ? 'Address: ' + d.address : ''), (d.property_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 898, name: 'Real Estate QR', description: 'General real estate information link', icon: '🏗️',
    categoryId: 12, filenamePrefix: 'real-estate-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'url', label: 'Real Estate Page URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'company_name', label: 'Company Name', type: 'text', placeholder: 'ABC Realty' },
    ],
    encodeData: (d) => ['Real Estate QR', (d.company_name ? 'Company Name: ' + d.company_name : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 899, name: 'Apartment QR', description: 'Apartment listing and details', icon: '🏢',
    categoryId: 12, filenamePrefix: 'apartment-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'unit_number', label: 'Unit Number', type: 'text', placeholder: 'A-101' },
      { name: 'bedrooms', label: 'Bedrooms', type: 'select', options: [{ label: 'Studio', value: 'studio' }, { label: '1 BHK', value: '1bhk' }, { label: '2 BHK', value: '2bhk' }, { label: '3 BHK', value: '3bhk' }, { label: '4+ BHK', value: '4bhk' }] },
    ],
    encodeData: (d) => ['Apartment QR', (d.unit_number ? 'Unit Number: ' + d.unit_number : ''), (d.bedrooms ? 'Bedrooms: ' + d.bedrooms : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 900, name: 'House QR', description: 'House property listing and details', icon: '🏡',
    categoryId: 12, filenamePrefix: 'house-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'address', label: 'Address', type: 'text', placeholder: '123 Oak Lane' },
      { name: 'area_sqft', label: 'Area (sq ft)', type: 'number', placeholder: '2000' },
    ],
    encodeData: (d) => ['House QR', (d.address ? 'Address: ' + d.address : ''), (d.area_sqft ? 'Area (sq ft): ' + d.area_sqft : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 901, name: 'Villa QR', description: 'Villa property listing and details', icon: '🏛️',
    categoryId: 12, filenamePrefix: 'villa-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'address', label: 'Address', type: 'text', placeholder: '1 Villa Drive' },
      { name: 'area_sqft', label: 'Area (sq ft)', type: 'number', placeholder: '5000' },
    ],
    encodeData: (d) => ['Villa QR', (d.address ? 'Address: ' + d.address : ''), (d.area_sqft ? 'Area (sq ft): ' + d.area_sqft : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 902, name: 'Commercial Property QR', description: 'Commercial property listing and details', icon: '🏬',
    categoryId: 12, filenamePrefix: 'commercial-property-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'property_type', label: 'Type', type: 'select', options: [{ label: 'Office', value: 'office' }, { label: 'Retail', value: 'retail' }, { label: 'Warehouse', value: 'warehouse' }, { label: 'Industrial', value: 'industrial' }, { label: 'Co-working', value: 'coworking' }] },
      { name: 'area_sqft', label: 'Area (sq ft)', type: 'number', placeholder: '3000' },
    ],
    encodeData: (d) => ['Commercial Property QR', (d.property_type ? 'Type: ' + d.property_type : ''), (d.area_sqft ? 'Area (sq ft): ' + d.area_sqft : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 903, name: 'Property Listing QR', description: 'Detailed property listing page', icon: '📋',
    categoryId: 12, filenamePrefix: 'property-listing-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'price', label: 'Price', type: 'text', placeholder: '$500,000' },
    ],
    encodeData: (d) => ['Property Listing QR', (d.price ? 'Price: ' + d.price : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 904, name: 'Property Details QR', description: 'In-depth property specifications', icon: '🔍',
    categoryId: 12, filenamePrefix: 'property-details-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'details_url', label: 'Details URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'property_id', label: 'Property ID', type: 'text', placeholder: 'PROP-12345' },
    ],
    encodeData: (d) => ['Property Details QR', (d.property_id ? 'Property ID: ' + d.property_id : ''), (d.details_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 905, name: 'Property Brochure QR', description: 'Digital property brochure', icon: '📖',
    categoryId: 12, filenamePrefix: 'property-brochure-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'brochure_url', label: 'Brochure URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.brochure_url,
  },
{
    id: 906, name: 'Property Gallery QR', description: 'Photo and video gallery of a property', icon: '🖼️',
    categoryId: 12, filenamePrefix: 'property-gallery-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'gallery_url', label: 'Gallery URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.gallery_url,
  },
{
    id: 907, name: 'Floor Plan QR', description: 'Interactive floor plan viewer', icon: '📐',
    categoryId: 12, filenamePrefix: 'floor-plan-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'plan_url', label: 'Floor Plan URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'floor_number', label: 'Floor', type: 'text', placeholder: '3rd Floor' },
    ],
    encodeData: (d) => ['Floor Plan QR', (d.floor_number ? 'Floor: ' + d.floor_number : ''), (d.plan_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 908, name: 'Virtual Tour QR', description: 'Immersive 360° virtual property tour', icon: '👀',
    categoryId: 12, filenamePrefix: 'virtual-tour-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'tour_url', label: 'Virtual Tour URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tour_url,
  },
{
    id: 909, name: '3D Tour QR', description: '3D walkthrough of a property', icon: '🧊',
    categoryId: 12, filenamePrefix: '3d-tour-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'tour_url', label: '3D Tour URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tour_url,
  },
{
    id: 910, name: 'Property Video QR', description: 'Property video tour or walkthrough', icon: '🎬',
    categoryId: 12, filenamePrefix: 'property-video-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'video_url', label: 'Video URL', type: 'url', placeholder: 'https://youtube.com/...', required: true },
    ],
    encodeData: (d) => d.video_url,
  },
{
    id: 911, name: 'Interactive Property QR', description: 'Interactive property exploration experience', icon: '✨',
    categoryId: 12, filenamePrefix: 'interactive-property-qr', subcategory: 'Property & Listing',
    formFields: [
      { name: 'experience_url', label: 'Experience URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.experience_url,
  },

{
    id: 912, name: 'Rental QR', description: 'General rental property listing', icon: '🔑',
    categoryId: 12, filenamePrefix: 'rental-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'rental_url', label: 'Rental URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rent_amount', label: 'Rent Amount', type: 'text', placeholder: '$1,500/month' },
    ],
    encodeData: (d) => ['Rental QR', (d.rent_amount ? 'Rent Amount: ' + d.rent_amount : ''), (d.rental_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 913, name: 'Apartment Rental QR', description: 'Apartment for rent listing', icon: '🏢',
    categoryId: 12, filenamePrefix: 'apartment-rental-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rent_amount', label: 'Monthly Rent', type: 'text', placeholder: '$1,200/month' },
      { name: 'bedrooms', label: 'Bedrooms', type: 'select', options: [{ label: 'Studio', value: 'studio' }, { label: '1 BHK', value: '1bhk' }, { label: '2 BHK', value: '2bhk' }, { label: '3 BHK', value: '3bhk' }] },
    ],
    encodeData: (d) => ['Apartment Rental QR', (d.rent_amount ? 'Monthly Rent: ' + d.rent_amount : ''), (d.bedrooms ? 'Bedrooms: ' + d.bedrooms : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 914, name: 'Office Rental QR', description: 'Office space for rent listing', icon: '🏢',
    categoryId: 12, filenamePrefix: 'office-rental-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rent_amount', label: 'Monthly Rent', type: 'text', placeholder: '$3,000/month' },
      { name: 'area_sqft', label: 'Area (sq ft)', type: 'number', placeholder: '1500' },
    ],
    encodeData: (d) => ['Office Rental QR', (d.rent_amount ? 'Monthly Rent: ' + d.rent_amount : ''), (d.area_sqft ? 'Area (sq ft): ' + d.area_sqft : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 915, name: 'PG Rental QR', description: 'Paying guest accommodation listing', icon: '🛏️',
    categoryId: 12, filenamePrefix: 'pg-rental-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rent_amount', label: 'Monthly Rent', type: 'text', placeholder: '$500/month' },
      { name: 'sharing_type', label: 'Sharing', type: 'select', options: [{ label: 'Single', value: 'single' }, { label: 'Double', value: 'double' }, { label: 'Triple', value: 'triple' }] },
    ],
    encodeData: (d) => ['PG Rental QR', (d.rent_amount ? 'Monthly Rent: ' + d.rent_amount : ''), (d.sharing_type ? 'Sharing: ' + d.sharing_type : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 916, name: 'Vacation Rental QR', description: 'Vacation rental property listing', icon: '🏖️',
    categoryId: 12, filenamePrefix: 'vacation-rental-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'listing_url', label: 'Listing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'price_per_night', label: 'Price/Night', type: 'text', placeholder: '$150/night' },
      { name: 'check_in', label: 'Check-in Date', type: 'date' },
    ],
    encodeData: (d) => ['Vacation Rental QR', (d.price_per_night ? 'Price/Night: ' + d.price_per_night : ''), (d.check_in ? 'Check-in Date: ' + d.check_in : ''), (d.listing_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 917, name: 'Tenant QR', description: 'Tenant information and portal access', icon: '👤',
    categoryId: 12, filenamePrefix: 'tenant-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'portal_url', label: 'Tenant Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'unit_number', label: 'Unit Number', type: 'text', placeholder: 'A-101' },
    ],
    encodeData: (d) => ['Tenant QR', (d.unit_number ? 'Unit Number: ' + d.unit_number : ''), (d.portal_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 918, name: 'Rental Agreement QR', description: 'Digital rental agreement document', icon: '📝',
    categoryId: 12, filenamePrefix: 'rental-agreement-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'agreement_url', label: 'Agreement URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'lease_start', label: 'Lease Start', type: 'date' },
      { name: 'lease_end', label: 'Lease End', type: 'date' },
    ],
    encodeData: (d) => ['Rental Agreement QR', (d.lease_start ? 'Lease Start: ' + d.lease_start : ''), (d.lease_end ? 'Lease End: ' + d.lease_end : ''), (d.agreement_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 919, name: 'Rent Payment QR', description: 'Pay rent online via QR code', icon: '💳',
    categoryId: 12, filenamePrefix: 'rent-payment-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'payment_url', label: 'Payment URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'amount', label: 'Amount', type: 'number', placeholder: '1500', min: 0 },
      { name: 'due_date', label: 'Due Date', type: 'date' },
    ],
    encodeData: (d) => ['Rent Payment QR', (d.amount ? 'Amount: ' + d.amount : ''), (d.due_date ? 'Due Date: ' + d.due_date : ''), (d.payment_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 920, name: 'Maintenance Request QR', description: 'Submit a maintenance or repair request', icon: '🔧',
    categoryId: 12, filenamePrefix: 'maintenance-request-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'request_url', label: 'Request Form URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'category', label: 'Category', type: 'select', options: [{ label: 'Plumbing', value: 'plumbing' }, { label: 'Electrical', value: 'electrical' }, { label: 'HVAC', value: 'hvac' }, { label: 'Appliance', value: 'appliance' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Maintenance Request QR', (d.category ? 'Category: ' + d.category : ''), (d.request_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 921, name: 'Move-In Guide QR', description: 'Digital move-in guide for new tenants', icon: '📦',
    categoryId: 12, filenamePrefix: 'move-in-guide-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'guide_url', label: 'Guide URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'unit_number', label: 'Unit Number', type: 'text', placeholder: 'A-101' },
    ],
    encodeData: (d) => ['Move-In Guide QR', (d.unit_number ? 'Unit Number: ' + d.unit_number : ''), (d.guide_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 922, name: 'Property Booking QR', description: 'Book a property viewing or rental', icon: '📅',
    categoryId: 12, filenamePrefix: 'property-booking-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'preferred_date', label: 'Preferred Date', type: 'date' },
    ],
    encodeData: (d) => ['Property Booking QR', (d.preferred_date ? 'Preferred Date: ' + d.preferred_date : ''), (d.booking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 923, name: 'Visit Scheduling QR', description: 'Schedule a property visit', icon: '📆',
    categoryId: 12, filenamePrefix: 'visit-scheduling-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'scheduling_url', label: 'Scheduling URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'preferred_time', label: 'Preferred Time', type: 'time' },
    ],
    encodeData: (d) => ['Visit Scheduling QR', (d.preferred_time ? 'Preferred Time: ' + d.preferred_time : ''), (d.scheduling_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 924, name: 'Viewing Appointment QR', description: 'Book a property viewing appointment', icon: '🕐',
    categoryId: 12, filenamePrefix: 'viewing-appointment-qr', subcategory: 'Rental & Leasing',
    formFields: [
      { name: 'appointment_url', label: 'Appointment URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'date', label: 'Date', type: 'date' },
      { name: 'time', label: 'Time', type: 'time' },
    ],
    encodeData: (d) => ['Viewing Appointment QR', (d.date ? 'Date: ' + d.date : ''), (d.time ? 'Time: ' + d.time : ''), (d.appointment_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 925, name: 'Smart Home QR', description: 'Smart home control and dashboard', icon: '🏠',
    categoryId: 12, filenamePrefix: 'smart-home-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'device_type', label: 'Platform', type: 'select', options: [{ label: 'Google Home', value: 'google' }, { label: 'Amazon Alexa', value: 'alexa' }, { label: 'Apple HomeKit', value: 'homekit' }, { label: 'Samsung SmartThings', value: 'smartthings' }] },
    ],
    encodeData: (d) => ['Smart Home QR', (d.device_type ? 'Platform: ' + d.device_type : ''), (d.dashboard_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 926, name: 'Smart Device QR', description: 'Connect and configure a smart device', icon: '🔌',
    categoryId: 12, filenamePrefix: 'smart-device-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'device_url', label: 'Device URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'device_type', label: 'Device Type', type: 'select', options: [{ label: 'Smart Light', value: 'light' }, { label: 'Smart Lock', value: 'lock' }, { label: 'Thermostat', value: 'thermostat' }, { label: 'Camera', value: 'camera' }, { label: 'Speaker', value: 'speaker' }] },
    ],
    encodeData: (d) => ['Smart Device QR', (d.device_type ? 'Device Type: ' + d.device_type : ''), (d.device_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 927, name: 'Home WiFi QR', description: 'Connect to home WiFi network', icon: '📶',
    categoryId: 12, filenamePrefix: 'home-wifi-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'ssid', label: 'WiFi Network Name (SSID)', type: 'text', placeholder: 'MyHomeWiFi', required: true },
      { name: 'password', label: 'WiFi Password', type: 'password', placeholder: 'Enter password', required: true },
      { name: 'encryption', label: 'Encryption', type: 'select', defaultValue: 'WPA', options: [{ label: 'WPA/WPA2', value: 'WPA' }, { label: 'WEP', value: 'WEP' }, { label: 'None', value: 'nopass' }] },
    ],
    encodeData: (d) => 'WIFI:T:' + (d.encryption || 'WPA') + ';S:' + d.ssid + ';P:' + d.password + ';;',
  },
{
    id: 928, name: 'Device Setup QR', description: 'Quick setup for a new smart device', icon: '⚙️',
    categoryId: 12, filenamePrefix: 'device-setup-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'setup_url', label: 'Setup URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'device_name', label: 'Device Name', type: 'text', placeholder: 'Living Room Light' },
    ],
    encodeData: (d) => ['Device Setup QR', (d.device_name ? 'Device Name: ' + d.device_name : ''), (d.setup_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 929, name: 'Smart Appliance QR', description: 'Control and monitor smart appliances', icon: '🧊',
    categoryId: 12, filenamePrefix: 'smart-appliance-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'appliance_url', label: 'Appliance URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'appliance_type', label: 'Appliance', type: 'select', options: [{ label: 'Refrigerator', value: 'fridge' }, { label: 'Washing Machine', value: 'washer' }, { label: 'Oven', value: 'oven' }, { label: 'Dishwasher', value: 'dishwasher' }, { label: 'AC', value: 'ac' }] },
    ],
    encodeData: (d) => ['Smart Appliance QR', (d.appliance_type ? 'Appliance: ' + d.appliance_type : ''), (d.appliance_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 930, name: 'Building Access QR', description: 'Authorized building entry for visitors and guests', icon: '🏢',
    categoryId: 12, filenamePrefix: 'building-access-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'access_url', label: 'Access URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'access_type', label: 'Access Type', type: 'select', options: [{ label: 'Office Visitor', value: 'office_visitor' }, { label: 'Apartment Guest', value: 'apartment_guest' }, { label: 'Gated Community', value: 'gated_community' }, { label: 'Hotel', value: 'hotel' }, { label: 'Coworking', value: 'coworking' }] },
      { name: 'visitor_name', label: 'Visitor Name', type: 'text', placeholder: 'John Smith' },
    ],
    encodeData: (d) => ['Building Access QR', (d.access_type ? 'Access Type: ' + d.access_type : ''), (d.visitor_name ? 'Visitor Name: ' + d.visitor_name : ''), (d.access_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 931, name: 'Visitor Entry QR', description: 'Pre-authorized visitor entry pass', icon: '🎟️',
    categoryId: 12, filenamePrefix: 'visitor-entry-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'entry_url', label: 'Entry URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'valid_date', label: 'Valid Date', type: 'date' },
      { name: 'valid_time', label: 'Valid Time', type: 'time' },
    ],
    encodeData: (d) => ['Visitor Entry QR', (d.valid_date ? 'Valid Date: ' + d.valid_date : ''), (d.valid_time ? 'Valid Time: ' + d.valid_time : ''), (d.entry_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 932, name: 'Guest Access QR', description: 'Guest access credentials for a property', icon: '🤝',
    categoryId: 12, filenamePrefix: 'guest-access-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'guest_url', label: 'Guest Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'guest_name', label: 'Guest Name', type: 'text', placeholder: 'Jane Doe' },
    ],
    encodeData: (d) => ['Guest Access QR', (d.guest_name ? 'Guest Name: ' + d.guest_name : ''), (d.guest_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 933, name: 'Reception QR', description: 'Digital reception check-in', icon: '🛎️',
    categoryId: 12, filenamePrefix: 'reception-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'reception_url', label: 'Reception URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'building_name', label: 'Building Name', type: 'text', placeholder: 'Tower A' },
    ],
    encodeData: (d) => ['Reception QR', (d.building_name ? 'Building Name: ' + d.building_name : ''), (d.reception_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 934, name: 'Lobby Check-In QR', description: 'Quick lobby check-in for visitors', icon: '🚪',
    categoryId: 12, filenamePrefix: 'lobby-check-in-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'checkin_url', label: 'Check-In URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'host_name', label: 'Host Name', type: 'text', placeholder: 'John Smith' },
    ],
    encodeData: (d) => ['Lobby Check-In QR', (d.host_name ? 'Host Name: ' + d.host_name : ''), (d.checkin_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 935, name: 'Maintenance QR', description: 'Property maintenance portal', icon: '🔧',
    categoryId: 12, filenamePrefix: 'maintenance-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'maintenance_url', label: 'Maintenance URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'priority', label: 'Priority', type: 'select', options: [{ label: 'Low', value: 'low' }, { label: 'Medium', value: 'medium' }, { label: 'High', value: 'high' }, { label: 'Emergency', value: 'emergency' }] },
    ],
    encodeData: (d) => ['Maintenance QR', (d.priority ? 'Priority: ' + d.priority : ''), (d.maintenance_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 936, name: 'Cleaning QR', description: 'Schedule or request cleaning services', icon: '🧹',
    categoryId: 12, filenamePrefix: 'cleaning-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'cleaning_url', label: 'Cleaning Service URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'service_type', label: 'Service', type: 'select', options: [{ label: 'Deep Clean', value: 'deep' }, { label: 'Regular Clean', value: 'regular' }, { label: 'Move-Out Clean', value: 'moveout' }] },
    ],
    encodeData: (d) => ['Cleaning QR', (d.service_type ? 'Service: ' + d.service_type : ''), (d.cleaning_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 937, name: 'Utility QR', description: 'Utility account and payment portal', icon: '💡',
    categoryId: 12, filenamePrefix: 'utility-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'utility_url', label: 'Utility Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'utility_type', label: 'Utility', type: 'select', options: [{ label: 'Electricity', value: 'electricity' }, { label: 'Water', value: 'water' }, { label: 'Gas', value: 'gas' }, { label: 'Internet', value: 'internet' }] },
    ],
    encodeData: (d) => ['Utility QR', (d.utility_type ? 'Utility: ' + d.utility_type : ''), (d.utility_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 938, name: 'Emergency Contact QR', description: 'Emergency contact information', icon: '🆘',
    categoryId: 12, filenamePrefix: 'emergency-contact-qr', subcategory: 'Smart Home & Building',
    formFields: [
      { name: 'emergency_url', label: 'Emergency Info URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'emergency_phone', label: 'Emergency Phone', type: 'tel', placeholder: '+1 555 911' },
    ],
    encodeData: (d) => ['Emergency Contact QR', (d.emergency_phone ? 'Emergency Phone: ' + d.emergency_phone : ''), (d.emergency_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 939, name: 'Property Location QR', description: 'Property location on a map', icon: '📍',
    categoryId: 12, filenamePrefix: 'property-location-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'map_url', label: 'Map URL', type: 'url', placeholder: 'https://maps.google.com/...', required: true },
      { name: 'address', label: 'Address', type: 'text', placeholder: '123 Main St, City' },
    ],
    encodeData: (d) => ['Property Location QR', (d.address ? 'Address: ' + d.address : ''), (d.map_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 940, name: 'Google Maps QR', description: 'Google Maps directions to a property', icon: '🗺️',
    categoryId: 12, filenamePrefix: 'google-maps-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'maps_url', label: 'Google Maps URL', type: 'url', placeholder: 'https://maps.google.com/...', required: true },
    ],
    encodeData: (d) => d.maps_url,
  },
{
    id: 941, name: 'Navigation QR', description: 'Turn-by-turn navigation to a destination', icon: '🧭',
    categoryId: 12, filenamePrefix: 'navigation-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'nav_url', label: 'Navigation URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'destination', label: 'Destination', type: 'text', placeholder: '123 Main St' },
    ],
    encodeData: (d) => ['Navigation QR', (d.destination ? 'Destination: ' + d.destination : ''), (d.nav_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 942, name: 'Parking QR', description: 'Parking location and information', icon: '🅿️',
    categoryId: 12, filenamePrefix: 'parking-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'parking_url', label: 'Parking Info URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'spot_number', label: 'Spot Number', type: 'text', placeholder: 'P2-42' },
    ],
    encodeData: (d) => ['Parking QR', (d.spot_number ? 'Spot Number: ' + d.spot_number : ''), (d.parking_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 943, name: 'Site Visit QR', description: 'Directions and info for a site visit', icon: '🏗️',
    categoryId: 12, filenamePrefix: 'site-visit-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'visit_url', label: 'Visit Info URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'visit_date', label: 'Visit Date', type: 'date' },
    ],
    encodeData: (d) => ['Site Visit QR', (d.visit_date ? 'Visit Date: ' + d.visit_date : ''), (d.visit_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 944, name: 'Nearby Services QR', description: 'Nearby services and amenities map', icon: '🏪',
    categoryId: 12, filenamePrefix: 'nearby-services-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'services_url', label: 'Services URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.services_url,
  },
{
    id: 945, name: 'School Info QR', description: 'Nearby schools and education info', icon: '🏫',
    categoryId: 12, filenamePrefix: 'school-info-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'school_url', label: 'School Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.school_url,
  },
{
    id: 946, name: 'Hospital Info QR', description: 'Nearby hospitals and healthcare info', icon: '🏥',
    categoryId: 12, filenamePrefix: 'hospital-info-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'hospital_url', label: 'Hospital Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.hospital_url,
  },
{
    id: 947, name: 'Local Area Guide QR', description: 'Comprehensive local area guide', icon: '📍',
    categoryId: 12, filenamePrefix: 'local-area-guide-qr', subcategory: 'Location & Navigation',
    formFields: [
      { name: 'guide_url', label: 'Guide URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.guide_url,
  },

{
    id: 948, name: 'Property Management QR', description: 'Property management dashboard', icon: '📊',
    categoryId: 12, filenamePrefix: 'property-management-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'property_name', label: 'Property Name', type: 'text', placeholder: 'Sunset Towers' },
    ],
    encodeData: (d) => ['Property Management QR', (d.property_name ? 'Property Name: ' + d.property_name : ''), (d.dashboard_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 949, name: 'Building Maintenance QR', description: 'Building maintenance tracking', icon: '🔨',
    categoryId: 12, filenamePrefix: 'building-maintenance-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'maintenance_url', label: 'Maintenance URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'building_name', label: 'Building', type: 'text', placeholder: 'Tower A' },
    ],
    encodeData: (d) => ['Building Maintenance QR', (d.building_name ? 'Building: ' + d.building_name : ''), (d.maintenance_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 950, name: 'Asset QR', description: 'Property asset tracking and info', icon: '🏷️',
    categoryId: 12, filenamePrefix: 'asset-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'asset_url', label: 'Asset URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'asset_id', label: 'Asset ID', type: 'text', placeholder: 'AST-001' },
    ],
    encodeData: (d) => ['Asset QR', (d.asset_id ? 'Asset ID: ' + d.asset_id : ''), (d.asset_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 951, name: 'Inspection QR', description: 'Property inspection checklist and report', icon: '🔍',
    categoryId: 12, filenamePrefix: 'inspection-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'inspection_url', label: 'Inspection URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'inspection_type', label: 'Type', type: 'select', options: [{ label: 'Move-In', value: 'movein' }, { label: 'Move-Out', value: 'moveout' }, { label: 'Annual', value: 'annual' }, { label: 'Compliance', value: 'compliance' }] },
    ],
    encodeData: (d) => ['Inspection QR', (d.inspection_type ? 'Type: ' + d.inspection_type : ''), (d.inspection_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 952, name: 'Inventory QR', description: 'Property inventory checklist', icon: '📦',
    categoryId: 12, filenamePrefix: 'inventory-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'inventory_url', label: 'Inventory URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'unit_number', label: 'Unit Number', type: 'text', placeholder: 'A-101' },
    ],
    encodeData: (d) => ['Inventory QR', (d.unit_number ? 'Unit Number: ' + d.unit_number : ''), (d.inventory_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 953, name: 'Staff QR', description: 'Property staff identification and access', icon: '👷',
    categoryId: 12, filenamePrefix: 'staff-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'staff_url', label: 'Staff Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'staff_name', label: 'Staff Name', type: 'text', placeholder: 'John Smith' },
    ],
    encodeData: (d) => ['Staff QR', (d.staff_name ? 'Staff Name: ' + d.staff_name : ''), (d.staff_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 954, name: 'Security Staff QR', description: 'Security personnel identification', icon: '🛡️',
    categoryId: 12, filenamePrefix: 'security-staff-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'security_url', label: 'Security Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'shift', label: 'Shift', type: 'select', options: [{ label: 'Day', value: 'day' }, { label: 'Night', value: 'night' }, { label: 'Rotational', value: 'rotational' }] },
    ],
    encodeData: (d) => ['Security Staff QR', (d.shift ? 'Shift: ' + d.shift : ''), (d.security_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 955, name: 'Contractor QR', description: 'Contractor check-in and work order', icon: '🪖',
    categoryId: 12, filenamePrefix: 'contractor-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'contractor_url', label: 'Contractor Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'work_order', label: 'Work Order #', type: 'text', placeholder: 'WO-12345' },
    ],
    encodeData: (d) => ['Contractor QR', (d.work_order ? 'Work Order #: ' + d.work_order : ''), (d.contractor_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 956, name: 'Cleaning Staff QR', description: 'Cleaning staff assignment and schedule', icon: '🧹',
    categoryId: 12, filenamePrefix: 'cleaning-staff-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'cleaning_url', label: 'Cleaning Portal URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'floor', label: 'Floor/Area', type: 'text', placeholder: '3rd Floor' },
    ],
    encodeData: (d) => ['Cleaning Staff QR', (d.floor ? 'Floor/Area: ' + d.floor : ''), (d.cleaning_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 957, name: 'SOP QR', description: 'Standard operating procedures for the property', icon: '📋',
    categoryId: 12, filenamePrefix: 'sop-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'sop_url', label: 'SOP Document URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'department', label: 'Department', type: 'text', placeholder: 'Maintenance' },
    ],
    encodeData: (d) => ['SOP QR', (d.department ? 'Department: ' + d.department : ''), (d.sop_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 958, name: 'Safety QR', description: 'Safety guidelines and protocols', icon: '⚠️',
    categoryId: 12, filenamePrefix: 'safety-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'safety_url', label: 'Safety Document URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.safety_url,
  },
{
    id: 959, name: 'Emergency Procedure QR', description: 'Emergency evacuation and procedures', icon: '🚨',
    categoryId: 12, filenamePrefix: 'emergency-procedure-qr', subcategory: 'Property Management',
    formFields: [
      { name: 'procedure_url', label: 'Procedure URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'building_name', label: 'Building', type: 'text', placeholder: 'Tower A' },
    ],
    encodeData: (d) => ['Emergency Procedure QR', (d.building_name ? 'Building: ' + d.building_name : ''), (d.procedure_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 960, name: 'Property Offer QR', description: 'Special property offer or deal', icon: '🏷️',
    categoryId: 12, filenamePrefix: 'property-offer-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'offer_details', label: 'Offer Details', type: 'text', placeholder: '10% off booking amount' },
      { name: 'valid_until', label: 'Valid Until', type: 'date' },
    ],
    encodeData: (d) => ['Property Offer QR', (d.offer_details ? 'Offer Details: ' + d.offer_details : ''), (d.valid_until ? 'Valid Until: ' + d.valid_until : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 961, name: 'Launch Campaign QR', description: 'New property launch campaign', icon: '🚀',
    categoryId: 12, filenamePrefix: 'launch-campaign-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'campaign_url', label: 'Campaign URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'project_name', label: 'Project Name', type: 'text', placeholder: 'Sunrise Residency' },
    ],
    encodeData: (d) => ['Launch Campaign QR', (d.project_name ? 'Project Name: ' + d.project_name : ''), (d.campaign_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 962, name: 'Open House QR', description: 'Open house event registration', icon: '🏡',
    categoryId: 12, filenamePrefix: 'open-house-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'event_url', label: 'Event URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Time', type: 'time' },
    ],
    encodeData: (d) => ['Open House QR', (d.date ? 'Date: ' + d.date : ''), (d.time ? 'Time: ' + d.time : ''), (d.event_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 963, name: 'Festival Offer QR', description: 'Festival-season property discount', icon: '🎉',
    categoryId: 12, filenamePrefix: 'festival-offer-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'festival', label: 'Festival', type: 'text', placeholder: 'Diwali Special' },
      { name: 'valid_until', label: 'Valid Until', type: 'date' },
    ],
    encodeData: (d) => ['Festival Offer QR', (d.festival ? 'Festival: ' + d.festival : ''), (d.valid_until ? 'Valid Until: ' + d.valid_until : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 964, name: 'Discount QR', description: 'Property discount coupon or code', icon: '💸',
    categoryId: 12, filenamePrefix: 'discount-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'discount_url', label: 'Discount URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'discount_code', label: 'Discount Code', type: 'text', placeholder: 'SAVE20' },
    ],
    encodeData: (d) => ['Discount QR', (d.discount_code ? 'Discount Code: ' + d.discount_code : ''), (d.discount_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 965, name: 'Lead Capture QR', description: 'Capture buyer/tenant leads', icon: '🎯',
    categoryId: 12, filenamePrefix: 'lead-capture-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'form_url', label: 'Lead Form URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'source', label: 'Lead Source', type: 'text', placeholder: 'Billboard / Newspaper / Online' },
    ],
    encodeData: (d) => ['Lead Capture QR', (d.source ? 'Lead Source: ' + d.source : ''), (d.form_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 966, name: 'Inquiry QR', description: 'Property inquiry form', icon: '❓',
    categoryId: 12, filenamePrefix: 'inquiry-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'inquiry_url', label: 'Inquiry Form URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.inquiry_url,
  },
{
    id: 967, name: 'WhatsApp QR', description: 'WhatsApp chat for property inquiries', icon: '💬',
    categoryId: 12, filenamePrefix: 'whatsapp-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'phone', label: 'WhatsApp Number', type: 'tel', placeholder: '+91 98765 43210', required: true },
      { name: 'message', label: 'Pre-filled Message', type: 'textarea', placeholder: 'Hi, I am interested in your property...' },
    ],
    encodeData: (d) => { const p = d.phone?.replace(/[^0-9]/g, ''); return buildUrl('https://wa.me/' + p, { text: d.message }); },
  },
{
    id: 968, name: 'Contact Agent QR', description: 'Direct contact to real estate agent', icon: '🤝',
    categoryId: 12, filenamePrefix: 'contact-agent-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'contact_url', label: 'Contact URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'agent_name', label: 'Agent Name', type: 'text', placeholder: 'Jane Smith' },
      { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+1 555 123 4567' },
    ],
    encodeData: (d) => ['Contact Agent QR', (d.agent_name ? 'Agent Name: ' + d.agent_name : ''), (d.phone ? 'Phone: ' + d.phone : ''), (d.contact_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 969, name: 'Realtor QR', description: 'Realtor profile and listings', icon: '👔',
    categoryId: 12, filenamePrefix: 'realtor-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'profile_url', label: 'Realtor Profile URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'realtor_name', label: 'Realtor Name', type: 'text', placeholder: 'Jane Smith' },
    ],
    encodeData: (d) => ['Realtor QR', (d.realtor_name ? 'Realtor Name: ' + d.realtor_name : ''), (d.profile_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 970, name: 'Agency QR', description: 'Real estate agency profile and listings', icon: '🏢',
    categoryId: 12, filenamePrefix: 'agency-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'agency_url', label: 'Agency URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'agency_name', label: 'Agency Name', type: 'text', placeholder: 'ABC Realty' },
    ],
    encodeData: (d) => ['Agency QR', (d.agency_name ? 'Agency Name: ' + d.agency_name : ''), (d.agency_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 971, name: 'Builder QR', description: 'Builder profile and projects', icon: '🏗️',
    categoryId: 12, filenamePrefix: 'builder-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'builder_url', label: 'Builder URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'builder_name', label: 'Builder Name', type: 'text', placeholder: 'XYZ Constructions' },
    ],
    encodeData: (d) => ['Builder QR', (d.builder_name ? 'Builder Name: ' + d.builder_name : ''), (d.builder_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 972, name: 'Developer QR', description: 'Real estate developer profile and portfolio', icon: '🌆',
    categoryId: 12, filenamePrefix: 'developer-qr', subcategory: 'Real Estate Marketing',
    formFields: [
      { name: 'developer_url', label: 'Developer URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'developer_name', label: 'Developer Name', type: 'text', placeholder: 'PQR Developers' },
    ],
    encodeData: (d) => ['Developer QR', (d.developer_name ? 'Developer Name: ' + d.developer_name : ''), (d.developer_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 973, name: 'Property Document QR', description: 'Access property documents online', icon: '📄',
    categoryId: 12, filenamePrefix: 'property-document-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'document_url', label: 'Document URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'document_type', label: 'Type', type: 'select', options: [{ label: 'Title Deed', value: 'title' }, { label: 'Tax Receipt', value: 'tax' }, { label: 'Survey', value: 'survey' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Property Document QR', (d.document_type ? 'Type: ' + d.document_type : ''), (d.document_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 974, name: 'Agreement QR', description: 'Property agreement document', icon: '📝',
    categoryId: 12, filenamePrefix: 'agreement-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'agreement_url', label: 'Agreement URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.agreement_url,
  },
{
    id: 975, name: 'Lease QR', description: 'Lease document and terms', icon: '📃',
    categoryId: 12, filenamePrefix: 'lease-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'lease_url', label: 'Lease URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'lease_start', label: 'Lease Start', type: 'date' },
      { name: 'lease_end', label: 'Lease End', type: 'date' },
    ],
    encodeData: (d) => ['Lease QR', (d.lease_start ? 'Lease Start: ' + d.lease_start : ''), (d.lease_end ? 'Lease End: ' + d.lease_end : ''), (d.lease_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 976, name: 'Ownership QR', description: 'Property ownership verification', icon: '🏛️',
    categoryId: 12, filenamePrefix: 'ownership-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'ownership_url', label: 'Ownership URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'owner_name', label: 'Owner Name', type: 'text', placeholder: 'John Smith' },
    ],
    encodeData: (d) => ['Ownership QR', (d.owner_name ? 'Owner Name: ' + d.owner_name : ''), (d.ownership_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 977, name: 'Registration QR', description: 'Property registration details', icon: '📑',
    categoryId: 12, filenamePrefix: 'registration-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'registration_number', label: 'Registration #', type: 'text', placeholder: 'REG-12345' },
    ],
    encodeData: (d) => ['Registration QR', (d.registration_number ? 'Registration #: ' + d.registration_number : ''), (d.registration_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 978, name: 'Verification QR', description: 'Property verification status', icon: '✅',
    categoryId: 12, filenamePrefix: 'verification-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'verification_url', label: 'Verification URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.verification_url,
  },
{
    id: 979, name: 'Certificate QR', description: 'Property certificate and compliance', icon: '📜',
    categoryId: 12, filenamePrefix: 'certificate-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'certificate_url', label: 'Certificate URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'certificate_type', label: 'Type', type: 'select', options: [{ label: 'Occupancy', value: 'occupancy' }, { label: 'Completion', value: 'completion' }, { label: 'Fire Safety', value: 'fire' }, { label: 'Environmental', value: 'environmental' }] },
    ],
    encodeData: (d) => ['Certificate QR', (d.certificate_type ? 'Type: ' + d.certificate_type : ''), (d.certificate_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 980, name: 'Property Approval QR', description: 'Property approval and regulatory status', icon: '✔️',
    categoryId: 12, filenamePrefix: 'property-approval-qr', subcategory: 'Document & Legal',
    formFields: [
      { name: 'approval_url', label: 'Approval URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'authority', label: 'Approving Authority', type: 'text', placeholder: 'City Planning Dept' },
    ],
    encodeData: (d) => ['Property Approval QR', (d.authority ? 'Approving Authority: ' + d.authority : ''), (d.approval_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 292, name: 'Shipment Manifest', description: 'Shipment manifest document', icon: '📋',
    categoryId: 13, filenamePrefix: 'shipment-manifest', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'manifest_id', label: 'Manifest ID', type: 'text', placeholder: 'MFT-12345', required: true },
      { name: 'manifest_url', label: 'Manifest URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Shipment Manifest', d.manifest_id ? 'Manifest ID: ' + d.manifest_id : '', d.manifest_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 293, name: 'Asset Tag', description: 'Equipment asset tag', icon: '🏷️',
    categoryId: 13, filenamePrefix: 'asset-tag', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'equipment_id', label: 'Equipment ID', type: 'text', placeholder: 'EQ-12345', required: true },
      { name: 'description', label: 'Description', type: 'text', placeholder: 'Dell Laptop' },
      { name: 'maintenance_url', label: 'Maintenance URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => 'Asset | ' + d.equipment_id + ' | ' + d.description,
  },
{
    id: 294, name: 'Vehicle Maintenance Log', description: 'Vehicle maintenance tracking', icon: '🔧',
    categoryId: 13, filenamePrefix: 'vehicle-maintenance-log', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'vehicle_id', label: 'Vehicle ID', type: 'text', placeholder: 'TRK-001', required: true },
      { name: 'log_url', label: 'Log URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Vehicle Maintenance Log', (d.vehicle_id ? 'Vehicle ID: ' + d.vehicle_id : ''), (d.log_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 295, name: 'Cold Chain Temperature Log', description: 'Temperature log for cold chain shipments', icon: '❄️',
    categoryId: 13, filenamePrefix: 'cold-chain-temperature-log', subcategory: 'Logistics & Transport',
    formFields: [
      { name: 'log_url', label: 'Log URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.log_url,
  },

{
    id: 296, name: 'Compliance Certificate', description: 'Compliance or certification document', icon: '✅',
    categoryId: 14, filenamePrefix: 'compliance-certificate',
    formFields: [
      { name: 'certificate_type', label: 'Certificate Type', type: 'select', required: true, options: [{ label: 'ISO', value: 'iso' }, { label: 'CE', value: 'ce' }, { label: 'FDA', value: 'fda' }, { label: 'Other', value: 'other' }] },
      { name: 'certificate_id', label: 'Certificate ID', type: 'text', placeholder: 'CERT-12345', required: true },
      { name: 'verify_url', label: 'Verification URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => d.verify_url || 'Compliance | ' + d.certificate_type + ' | ' + d.certificate_id,
  },
{
    id: 297, name: 'Copyright Notice', description: 'Copyright notice and claim', icon: '©️',
    categoryId: 14, filenamePrefix: 'copyright-notice',
    formFields: [
      { name: 'work_title', label: 'Work Title', type: 'text', placeholder: 'My Creative Work', required: true },
      { name: 'owner_name', label: 'Copyright Owner', type: 'text', placeholder: 'John Doe', required: true },
      { name: 'contact_url', label: 'Contact URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Copyright Notice', d.work_title ? 'Work Title: ' + d.work_title : '', d.owner_name ? 'Owner: ' + d.owner_name : '', d.contact_url || ''].filter(Boolean).join(' | '),
  },

{
    id: 298, name: 'Sustainability Report', description: 'Sustainability or ESG report', icon: '📊',
    categoryId: 15, filenamePrefix: 'sustainability-report',
    formFields: [
      { name: 'report_url', label: 'Report URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.report_url,
  },
{
    id: 299, name: 'EV Charging Station', description: 'Electric vehicle charging station info', icon: '⚡',
    categoryId: 15, filenamePrefix: 'ev-charging-station',
    formFields: [
      { name: 'station_url', label: 'Station URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.station_url,
  },
{
    id: 300, name: 'Solar Panel Dashboard', description: 'Solar panel monitoring dashboard', icon: '☀️',
    categoryId: 15, filenamePrefix: 'solar-panel-dashboard',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.dashboard_url,
  },
{
    id: 301, name: 'Water Usage Dashboard', description: 'Water consumption monitoring', icon: '💧',
    categoryId: 15, filenamePrefix: 'water-usage-dashboard',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.dashboard_url,
  },

{
    id: 302, name: 'Gift Registry', description: 'Gift registry for special occasions', icon: '🎁',
    categoryId: 16, filenamePrefix: 'gift-registry',
    formFields: [
      { name: 'registry_url', label: 'Registry URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'occasion', label: 'Occasion', type: 'select', options: [{ label: 'Wedding', value: 'wedding' }, { label: 'Baby Shower', value: 'baby-shower' }, { label: 'Birthday', value: 'birthday' }, { label: 'Other', value: 'other' }] },
    ],
    encodeData: (d) => ['Gift Registry', (d.occasion ? 'Occasion: ' + d.occasion : ''), (d.registry_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 303, name: 'Shared Photo Album', description: 'Shared photo album link', icon: '📸',
    categoryId: 16, filenamePrefix: 'shared-photo-album',
    formFields: [
      { name: 'album_url', label: 'Album URL', type: 'url', placeholder: 'Google Photos, iCloud link', required: true },
    ],
    encodeData: (d) => d.album_url,
  },
{
    id: 304, name: 'Playlist Share', description: 'Share a music playlist', icon: '🎵',
    categoryId: 16, filenamePrefix: 'playlist-share',
    formFields: [
      { name: 'playlist_url', label: 'Playlist URL', type: 'url', placeholder: 'Spotify, Apple Music, YouTube', required: true },
    ],
    encodeData: (d) => d.playlist_url,
  },
{
    id: 305, name: 'Book Recommendation', description: 'Share a book recommendation', icon: '📚',
    categoryId: 16, filenamePrefix: 'book-recommendation',
    formFields: [
      { name: 'book_url', label: 'Book URL', type: 'url', placeholder: 'Goodreads or Amazon link', required: true },
    ],
    encodeData: (d) => d.book_url,
  },
{
    id: 306, name: 'Home Automation', description: 'Smart home dashboard link', icon: '🏠',
    categoryId: 16, filenamePrefix: 'home-automation',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.dashboard_url,
  },
{
    id: 307, name: 'Personal Finance Tracker', description: 'Personal finance tracking link', icon: '💰',
    categoryId: 16, filenamePrefix: 'personal-finance-tracker',
    formFields: [
      { name: 'tracker_url', label: 'Tracker URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tracker_url,
  },

{
    id: 309, name: 'Print on Demand', description: 'Link to print-on-demand product', icon: '👕',
    categoryId: 17, subcategory: 'Promotion', filenamePrefix: 'print-on-demand',
    formFields: [
      { name: 'product_url', label: 'Product URL', type: 'url', placeholder: 'Redbubble, Merch link', required: true },
    ],
    encodeData: (d) => d.product_url,
  },
{
    id: 312, name: 'Crowdfunding Campaign', description: 'Support a crowdfunding campaign', icon: '🚀',
    categoryId: 17, subcategory: 'Promotion', filenamePrefix: 'crowdfunding-campaign',
    formFields: [
      { name: 'campaign_url', label: 'Campaign URL', type: 'url', placeholder: 'Kickstarter, Indiegogo', required: true },
    ],
    encodeData: (d) => d.campaign_url,
  },
{
    id: 313, name: 'Press Kit', description: 'Media and press kit download', icon: '📰',
    categoryId: 17, subcategory: 'Assets', filenamePrefix: 'press-kit',
    formFields: [
      { name: 'presskit_url', label: 'Press Kit URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.presskit_url,
  },

{
    id: 1055, name: 'Canva QR', description: 'Link to Canva design or template', icon: '🎨',
    categoryId: 17, subcategory: 'Creative Platforms', filenamePrefix: 'canva-qr',
    formFields: [
      { name: 'designUrl', label: 'Design URL', type: 'url', placeholder: 'https://canva.com/...', required: true },
      { name: 'designTitle', label: 'Design Title', type: 'text', placeholder: 'My Design' },
    ],
    encodeData: (d) => ['Canva QR', (d.designTitle ? 'Design Title: ' + d.designTitle : ''), (d.designUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1056, name: 'Figma QR', description: 'Link to Figma design file', icon: '🖊️',
    categoryId: 17, subcategory: 'Creative Platforms', filenamePrefix: 'figma-qr',
    formFields: [
      { name: 'figmaUrl', label: 'Figma URL', type: 'url', placeholder: 'https://figma.com/file/...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'My Figma Project' },
    ],
    encodeData: (d) => ['Figma QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.figmaUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1057, name: 'Behance QR', description: 'Link to Behance portfolio project', icon: '🅱️',
    categoryId: 17, subcategory: 'Creative Platforms', filenamePrefix: 'behance-qr',
    formFields: [
      { name: 'behanceUrl', label: 'Behance URL', type: 'url', placeholder: 'https://behance.net/...', required: true },
      { name: 'projectTitle', label: 'Project Title', type: 'text', placeholder: 'My Project' },
    ],
    encodeData: (d) => ['Behance QR', (d.projectTitle ? 'Project Title: ' + d.projectTitle : ''), (d.behanceUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1058, name: 'Dribbble QR', description: 'Link to Dribbble design shot', icon: '🏀',
    categoryId: 17, subcategory: 'Creative Platforms', filenamePrefix: 'dribbble-qr',
    formFields: [
      { name: 'dribbbleUrl', label: 'Dribbble URL', type: 'url', placeholder: 'https://dribbble.com/shots/...', required: true },
      { name: 'shotTitle', label: 'Shot Title', type: 'text', placeholder: 'My Design Shot' },
    ],
    encodeData: (d) => ['Dribbble QR', (d.shotTitle ? 'Shot Title: ' + d.shotTitle : ''), (d.dribbbleUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1059, name: 'Adobe Portfolio QR', description: 'Link to Adobe Portfolio site', icon: '🅰️',
    categoryId: 17, subcategory: 'Creative Platforms', filenamePrefix: 'adobe-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://myportfolio.com/...', required: true },
      { name: 'artistName', label: 'Artist Name', type: 'text', placeholder: 'Jane Doe' },
    ],
    encodeData: (d) => ['Adobe Portfolio QR', (d.artistName ? 'Artist Name: ' + d.artistName : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1060, name: 'Design File QR', description: 'Share a design file link', icon: '📐',
    categoryId: 17, subcategory: 'Design Workspace', filenamePrefix: 'design-file-qr',
    formFields: [
      { name: 'fileUrl', label: 'File URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fileName', label: 'File Name', type: 'text', placeholder: 'design-file.fig' },
      { name: 'fileType', label: 'File Type', type: 'select', options: [{ label: 'Figma', value: 'Figma' }, { label: 'Sketch', value: 'Sketch' }, { label: 'XD', value: 'XD' }, { label: 'Canva', value: 'Canva' }, { label: 'Illustrator', value: 'Illustrator' }] },
    ],
    encodeData: (d) => ['Design File QR', (d.fileName ? 'File Name: ' + d.fileName : ''), (d.fileType ? 'File Type: ' + d.fileType : ''), (d.fileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1061, name: 'Design Project QR', description: 'Link to design project workspace', icon: '🗂️',
    categoryId: 17, subcategory: 'Design Workspace', filenamePrefix: 'design-project-qr',
    formFields: [
      { name: 'projectUrl', label: 'Project URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'My Design Project' },
      { name: 'projectStatus', label: 'Project Status', type: 'select', options: [{ label: 'In Progress', value: 'In Progress' }, { label: 'Review', value: 'Review' }, { label: 'Complete', value: 'Complete' }, { label: 'Archived', value: 'Archived' }] },
    ],
    encodeData: (d) => ['Design Project QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.projectStatus ? 'Project Status: ' + d.projectStatus : ''), (d.projectUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1062, name: 'Shared Design QR', description: 'Share design collaboration link', icon: '🔗',
    categoryId: 17, subcategory: 'Design Workspace', filenamePrefix: 'shared-design-qr',
    formFields: [
      { name: 'shareUrl', label: 'Share URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'accessType', label: 'Access Type', type: 'select', options: [{ label: 'View Only', value: 'View Only' }, { label: 'Comment', value: 'Comment' }, { label: 'Edit', value: 'Edit' }] },
      { name: 'designName', label: 'Design Name', type: 'text', placeholder: 'My Shared Design' },
    ],
    encodeData: (d) => ['Shared Design QR', (d.accessType ? 'Access Type: ' + d.accessType : ''), (d.designName ? 'Design Name: ' + d.designName : ''), (d.shareUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1063, name: 'Team Design QR', description: 'Team design workspace access', icon: '👥',
    categoryId: 17, subcategory: 'Design Workspace', filenamePrefix: 'team-design-qr',
    formFields: [
      { name: 'workspaceUrl', label: 'Workspace URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Design Team' },
      { name: 'permissionLevel', label: 'Permission Level', type: 'select', options: [{ label: 'Viewer', value: 'Viewer' }, { label: 'Editor', value: 'Editor' }, { label: 'Admin', value: 'Admin' }] },
    ],
    encodeData: (d) => ['Team Design QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.permissionLevel ? 'Permission Level: ' + d.permissionLevel : ''), (d.workspaceUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1064, name: 'Creative Workspace QR', description: 'Access creative workspace dashboard', icon: '🏠',
    categoryId: 17, subcategory: 'Design Workspace', filenamePrefix: 'creative-workspace-qr',
    formFields: [
      { name: 'workspaceUrl', label: 'Workspace URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'workspaceName', label: 'Workspace Name', type: 'text', placeholder: 'My Workspace' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Figma', value: 'Figma' }, { label: 'Canva', value: 'Canva' }, { label: 'Adobe', value: 'Adobe' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['Creative Workspace QR', (d.workspaceName ? 'Workspace Name: ' + d.workspaceName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.workspaceUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1065, name: 'Portfolio QR', description: 'Link to creative portfolio', icon: '💼',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'portfolioName', label: 'Portfolio Name', type: 'text', placeholder: 'My Portfolio' },
      { name: 'specialty', label: 'Specialty', type: 'select', options: [{ label: 'Design', value: 'Design' }, { label: 'Photography', value: 'Photography' }, { label: 'Illustration', value: 'Illustration' }, { label: 'Motion', value: 'Motion' }, { label: 'Mixed', value: 'Mixed' }] },
    ],
    encodeData: (d) => ['Portfolio QR', (d.portfolioName ? 'Portfolio Name: ' + d.portfolioName : ''), (d.specialty ? 'Specialty: ' + d.specialty : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1066, name: 'Designer Portfolio QR', description: 'Professional design portfolio link', icon: '🎨',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'designer-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'designerName', label: 'Designer Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'designFocus', label: 'Design Focus', type: 'select', options: [{ label: 'UI/UX', value: 'UI/UX' }, { label: 'Graphic', value: 'Graphic' }, { label: 'Brand', value: 'Brand' }, { label: 'Product', value: 'Product' }, { label: 'Web', value: 'Web' }] },
    ],
    encodeData: (d) => ['Designer Portfolio QR', (d.designerName ? 'Designer Name: ' + d.designerName : ''), (d.designFocus ? 'Design Focus: ' + d.designFocus : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1067, name: 'Creative Portfolio QR', description: 'Multi-discipline creative portfolio', icon: '🌟',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'creative-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'creatorName', label: 'Creator Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'creativeField', label: 'Creative Field', type: 'select', options: [{ label: 'Visual Art', value: 'Visual Art' }, { label: 'Design', value: 'Design' }, { label: 'Photography', value: 'Photography' }, { label: 'Film', value: 'Film' }, { label: 'Writing', value: 'Writing' }] },
    ],
    encodeData: (d) => ['Creative Portfolio QR', (d.creatorName ? 'Creator Name: ' + d.creatorName : ''), (d.creativeField ? 'Creative Field: ' + d.creativeField : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1068, name: 'Freelancer Portfolio QR', description: 'Freelance creative portfolio link', icon: '💻',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'freelancer-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'freelancerName', label: 'Freelancer Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'serviceType', label: 'Service Type', type: 'select', options: [{ label: 'Design', value: 'Design' }, { label: 'Development', value: 'Development' }, { label: 'Writing', value: 'Writing' }, { label: 'Consulting', value: 'Consulting' }] },
    ],
    encodeData: (d) => ['Freelancer Portfolio QR', (d.freelancerName ? 'Freelancer Name: ' + d.freelancerName : ''), (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1069, name: 'Agency Portfolio QR', description: 'Creative agency portfolio link', icon: '🏢',
    categoryId: 17, subcategory: 'Portfolio', filenamePrefix: 'agency-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'agencyName', label: 'Agency Name', type: 'text', placeholder: 'Creative Agency' },
      { name: 'agencySpecialty', label: 'Agency Specialty', type: 'select', options: [{ label: 'Branding', value: 'Branding' }, { label: 'Digital', value: 'Digital' }, { label: 'Advertising', value: 'Advertising' }, { label: 'UX', value: 'UX' }, { label: 'Full Service', value: 'Full Service' }] },
    ],
    encodeData: (d) => ['Agency Portfolio QR', (d.agencyName ? 'Agency Name: ' + d.agencyName : ''), (d.agencySpecialty ? 'Agency Specialty: ' + d.agencySpecialty : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1070, name: 'Project Showcase QR', description: 'Showcase a creative project', icon: '🖼️',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'project-showcase-qr',
    formFields: [
      { name: 'showcaseUrl', label: 'Showcase URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectTitle', label: 'Project Title', type: 'text', placeholder: 'My Project' },
      { name: 'projectType', label: 'Project Type', type: 'select', options: [{ label: 'Website', value: 'Website' }, { label: 'App', value: 'App' }, { label: 'Brand', value: 'Brand' }, { label: 'Campaign', value: 'Campaign' }, { label: 'Product', value: 'Product' }] },
    ],
    encodeData: (d) => ['Project Showcase QR', (d.projectTitle ? 'Project Title: ' + d.projectTitle : ''), (d.projectType ? 'Project Type: ' + d.projectType : ''), (d.showcaseUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1071, name: 'Case Study QR', description: 'Design case study presentation', icon: '📋',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'case-study-qr',
    formFields: [
      { name: 'caseStudyUrl', label: 'Case Study URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'clientName', label: 'Client Name', type: 'text', placeholder: 'Client Name' },
      { name: 'projectOutcome', label: 'Project Outcome', type: 'textarea', placeholder: 'Describe the project outcome...' },
    ],
    encodeData: (d) => ['Case Study QR', (d.clientName ? 'Client Name: ' + d.clientName : ''), (d.projectOutcome ? 'Project Outcome: ' + d.projectOutcome : ''), (d.caseStudyUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1072, name: 'Design Presentation QR', description: 'Interactive design presentation link', icon: '📊',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'design-presentation-qr',
    formFields: [
      { name: 'presentationUrl', label: 'Presentation URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'presentationTitle', label: 'Presentation Title', type: 'text', placeholder: 'My Presentation' },
      { name: 'format', label: 'Format', type: 'select', options: [{ label: 'Slides', value: 'Slides' }, { label: 'Video', value: 'Video' }, { label: 'Interactive', value: 'Interactive' }, { label: 'PDF', value: 'PDF' }] },
    ],
    encodeData: (d) => ['Design Presentation QR', (d.presentationTitle ? 'Presentation Title: ' + d.presentationTitle : ''), (d.format ? 'Format: ' + d.format : ''), (d.presentationUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1073, name: 'Brand Showcase QR', description: 'Brand identity showcase', icon: '✨',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'brand-showcase-qr',
    formFields: [
      { name: 'showcaseUrl', label: 'Showcase URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand Name' },
      { name: 'showcaseType', label: 'Showcase Type', type: 'select', options: [{ label: 'Identity', value: 'Identity' }, { label: 'Guidelines', value: 'Guidelines' }, { label: 'Collateral', value: 'Collateral' }, { label: 'Packaging', value: 'Packaging' }] },
    ],
    encodeData: (d) => ['Brand Showcase QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.showcaseType ? 'Showcase Type: ' + d.showcaseType : ''), (d.showcaseUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1074, name: 'Mockup QR', description: 'Design mockup presentation link', icon: '📱',
    categoryId: 17, subcategory: 'Showcase', filenamePrefix: 'mockup-qr',
    formFields: [
      { name: 'mockupUrl', label: 'Mockup URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'mockupTitle', label: 'Mockup Title', type: 'text', placeholder: 'My Mockup' },
      { name: 'mockupType', label: 'Mockup Type', type: 'select', options: [{ label: 'Device', value: 'Device' }, { label: 'Print', value: 'Print' }, { label: 'Packaging', value: 'Packaging' }, { label: 'Apparel', value: 'Apparel' }, { label: 'Signage', value: 'Signage' }] },
    ],
    encodeData: (d) => ['Mockup QR', (d.mockupTitle ? 'Mockup Title: ' + d.mockupTitle : ''), (d.mockupType ? 'Mockup Type: ' + d.mockupType : ''), (d.mockupUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1075, name: 'Creative Resume QR', description: 'Interactive creative resume link', icon: '📄',
    categoryId: 17, subcategory: 'Resume & Identity', filenamePrefix: 'creative-resume-qr',
    formFields: [
      { name: 'resumeUrl', label: 'Resume URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fullName', label: 'Full Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'role', label: 'Role', type: 'select', options: [{ label: 'Designer', value: 'Designer' }, { label: 'Developer', value: 'Developer' }, { label: 'Creative Director', value: 'Creative Director' }, { label: 'Art Director', value: 'Art Director' }, { label: 'Illustrator', value: 'Illustrator' }] },
    ],
    encodeData: (d) => ['Creative Resume QR', (d.fullName ? 'Full Name: ' + d.fullName : ''), (d.role ? 'Role: ' + d.role : ''), (d.resumeUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1076, name: 'Digital Business Card QR', description: 'Creative professional business card', icon: '💳',
    categoryId: 17, subcategory: 'Resume & Identity', filenamePrefix: 'digital-business-card-qr',
    formFields: [
      { name: 'cardUrl', label: 'Card URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'title', label: 'Title', type: 'text', placeholder: 'Senior Designer' },
      { name: 'email', label: 'Email', type: 'email', placeholder: 'jane@example.com' },
    ],
    encodeData: (d) => ['Digital Business Card QR', (d.name ? 'Name: ' + d.name : ''), (d.title ? 'Title: ' + d.title : ''), (d.email ? 'Email: ' + d.email : ''), (d.cardUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1077, name: 'Contact QR', description: 'Creative contact information QR', icon: '📞',
    categoryId: 17, subcategory: 'Resume & Identity', filenamePrefix: 'contact-qr',
    formFields: [
      { name: 'contactUrl', label: 'Contact URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'preferredContact', label: 'Preferred Contact', type: 'select', options: [{ label: 'Email', value: 'Email' }, { label: 'Phone', value: 'Phone' }, { label: 'WhatsApp', value: 'WhatsApp' }, { label: 'Calendly', value: 'Calendly' }] },
    ],
    encodeData: (d) => ['Contact QR', (d.name ? 'Name: ' + d.name : ''), (d.preferredContact ? 'Preferred Contact: ' + d.preferredContact : ''), (d.contactUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1078, name: 'LinkedIn QR', description: 'LinkedIn professional profile QR', icon: '💼',
    categoryId: 17, subcategory: 'Resume & Identity', filenamePrefix: 'linkedin-qr',
    formFields: [
      { name: 'linkedinUrl', label: 'LinkedIn URL', type: 'url', placeholder: 'https://linkedin.com/in/...', required: true },
      { name: 'name', label: 'Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'headline', label: 'Headline', type: 'text', placeholder: 'Senior UX Designer' },
    ],
    encodeData: (d) => ['LinkedIn QR', (d.name ? 'Name: ' + d.name : ''), (d.headline ? 'Headline: ' + d.headline : ''), (d.linkedinUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1079, name: 'Client Review QR', description: 'Client design review link', icon: '👁️',
    categoryId: 17, subcategory: 'Collaboration', filenamePrefix: 'client-review-qr',
    formFields: [
      { name: 'reviewUrl', label: 'Review URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'My Project' },
      { name: 'reviewStage', label: 'Review Stage', type: 'select', options: [{ label: 'Concept', value: 'Concept' }, { label: 'Draft', value: 'Draft' }, { label: 'Final', value: 'Final' }, { label: 'Revision', value: 'Revision' }] },
    ],
    encodeData: (d) => ['Client Review QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.reviewStage ? 'Review Stage: ' + d.reviewStage : ''), (d.reviewUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1080, name: 'Feedback QR', description: 'Design feedback collection link', icon: '💬',
    categoryId: 17, subcategory: 'Collaboration', filenamePrefix: 'feedback-qr',
    formFields: [
      { name: 'feedbackUrl', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'My Project' },
      { name: 'feedbackType', label: 'Feedback Type', type: 'select', options: [{ label: 'General', value: 'General' }, { label: 'Specific', value: 'Specific' }, { label: 'Annotation', value: 'Annotation' }, { label: 'Rating', value: 'Rating' }] },
    ],
    encodeData: (d) => ['Feedback QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.feedbackType ? 'Feedback Type: ' + d.feedbackType : ''), (d.feedbackUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1081, name: 'Approval QR', description: 'Design approval workflow link', icon: '✅',
    categoryId: 17, subcategory: 'Collaboration', filenamePrefix: 'approval-qr',
    formFields: [
      { name: 'approvalUrl', label: 'Approval URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'My Project' },
      { name: 'approvalStage', label: 'Approval Stage', type: 'select', options: [{ label: 'Initial', value: 'Initial' }, { label: 'Mid-Review', value: 'Mid-Review' }, { label: 'Final', value: 'Final' }, { label: 'Post-Revision', value: 'Post-Revision' }] },
    ],
    encodeData: (d) => ['Approval QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.approvalStage ? 'Approval Stage: ' + d.approvalStage : ''), (d.approvalUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1082, name: 'Revision QR', description: 'Design revision request link', icon: '🔄',
    categoryId: 17, subcategory: 'Collaboration', filenamePrefix: 'revision-qr',
    formFields: [
      { name: 'revisionUrl', label: 'Revision URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'My Project' },
      { name: 'revisionNotes', label: 'Revision Notes', type: 'textarea', placeholder: 'Describe revision requirements...' },
    ],
    encodeData: (d) => ['Revision QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.revisionNotes ? 'Revision Notes: ' + d.revisionNotes : ''), (d.revisionUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1083, name: 'Design Comment QR', description: 'Design commenting and annotation link', icon: '💭',
    categoryId: 17, subcategory: 'Collaboration', filenamePrefix: 'design-comment-qr',
    formFields: [
      { name: 'commentUrl', label: 'Comment URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'designName', label: 'Design Name', type: 'text', placeholder: 'My Design' },
      { name: 'context', label: 'Context', type: 'select', options: [{ label: 'General Feedback', value: 'General Feedback' }, { label: 'Specific Element', value: 'Specific Element' }, { label: 'Layout', value: 'Layout' }, { label: 'Color', value: 'Color' }, { label: 'Typography', value: 'Typography' }] },
    ],
    encodeData: (d) => ['Design Comment QR', (d.designName ? 'Design Name: ' + d.designName : ''), (d.context ? 'Context: ' + d.context : ''), (d.commentUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1084, name: 'Team Access QR', description: 'Team workspace access link', icon: '🔑',
    categoryId: 17, subcategory: 'Team Workflow', filenamePrefix: 'team-access-qr',
    formFields: [
      { name: 'accessUrl', label: 'Access URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Design Team' },
      { name: 'role', label: 'Role', type: 'select', options: [{ label: 'Viewer', value: 'Viewer' }, { label: 'Editor', value: 'Editor' }, { label: 'Admin', value: 'Admin' }, { label: 'Owner', value: 'Owner' }] },
    ],
    encodeData: (d) => ['Team Access QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.role ? 'Role: ' + d.role : ''), (d.accessUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1085, name: 'Shared Workspace QR', description: 'Shared creative workspace link', icon: '🌐',
    categoryId: 17, subcategory: 'Team Workflow', filenamePrefix: 'shared-workspace-qr',
    formFields: [
      { name: 'workspaceUrl', label: 'Workspace URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'workspaceName', label: 'Workspace Name', type: 'text', placeholder: 'Creative Workspace' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Figma', value: 'Figma' }, { label: 'Miro', value: 'Miro' }, { label: 'Notion', value: 'Notion' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['Shared Workspace QR', (d.workspaceName ? 'Workspace Name: ' + d.workspaceName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.workspaceUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1086, name: 'Creative SOP QR', description: 'Creative standard operating procedure link', icon: '📖',
    categoryId: 17, subcategory: 'Team Workflow', filenamePrefix: 'creative-sop-qr',
    formFields: [
      { name: 'sopUrl', label: 'SOP URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'sopTitle', label: 'SOP Title', type: 'text', placeholder: 'Design Process SOP' },
      { name: 'department', label: 'Department', type: 'select', options: [{ label: 'Design', value: 'Design' }, { label: 'Marketing', value: 'Marketing' }, { label: 'Brand', value: 'Brand' }, { label: 'Production', value: 'Production' }] },
    ],
    encodeData: (d) => ['Creative SOP QR', (d.sopTitle ? 'SOP Title: ' + d.sopTitle : ''), (d.department ? 'Department: ' + d.department : ''), (d.sopUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1087, name: 'Asset Sharing QR', description: 'Design asset sharing link', icon: '📦',
    categoryId: 17, subcategory: 'Team Workflow', filenamePrefix: 'asset-sharing-qr',
    formFields: [
      { name: 'assetUrl', label: 'Asset URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'assetType', label: 'Asset Type', type: 'select', options: [{ label: 'Icons', value: 'Icons' }, { label: 'Illustrations', value: 'Illustrations' }, { label: 'Photos', value: 'Photos' }, { label: 'Templates', value: 'Templates' }, { label: 'Fonts', value: 'Fonts' }] },
      { name: 'assetName', label: 'Asset Name', type: 'text', placeholder: 'Icon Pack' },
    ],
    encodeData: (d) => ['Asset Sharing QR', (d.assetType ? 'Asset Type: ' + d.assetType : ''), (d.assetName ? 'Asset Name: ' + d.assetName : ''), (d.assetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1088, name: 'PDF Design QR', description: 'Share PDF design file', icon: '📑',
    categoryId: 17, subcategory: 'File Sharing', filenamePrefix: 'pdf-design-qr',
    formFields: [
      { name: 'fileUrl', label: 'File URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fileName', label: 'File Name', type: 'text', placeholder: 'design.pdf' },
      { name: 'description', label: 'Description', type: 'text', placeholder: 'Design specification document' },
    ],
    encodeData: (d) => ['PDF Design QR', (d.fileName ? 'File Name: ' + d.fileName : ''), (d.description ? 'Description: ' + d.description : ''), (d.fileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1089, name: 'PSD QR', description: 'Share Photoshop PSD file link', icon: '🖼️',
    categoryId: 17, subcategory: 'File Sharing', filenamePrefix: 'psd-qr',
    formFields: [
      { name: 'fileUrl', label: 'File URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fileName', label: 'File Name', type: 'text', placeholder: 'design.psd' },
      { name: 'layerInfo', label: 'Layer Info', type: 'text', placeholder: 'Number of layers or group names' },
    ],
    encodeData: (d) => ['PSD QR', (d.fileName ? 'File Name: ' + d.fileName : ''), (d.layerInfo ? 'Layer Info: ' + d.layerInfo : ''), (d.fileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1090, name: 'AI File QR', description: 'Share Adobe Illustrator file link', icon: '✏️',
    categoryId: 17, subcategory: 'File Sharing', filenamePrefix: 'ai-file-qr',
    formFields: [
      { name: 'fileUrl', label: 'File URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fileName', label: 'File Name', type: 'text', placeholder: 'illustration.ai' },
      { name: 'artboardCount', label: 'Artboard Count', type: 'text', placeholder: '3' },
    ],
    encodeData: (d) => ['AI File QR', (d.fileName ? 'File Name: ' + d.fileName : ''), (d.artboardCount ? 'Artboard Count: ' + d.artboardCount : ''), (d.fileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1091, name: 'ZIP File QR', description: 'Share design ZIP archive link', icon: '📦',
    categoryId: 17, subcategory: 'File Sharing', filenamePrefix: 'zip-file-qr',
    formFields: [
      { name: 'fileUrl', label: 'File URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'archiveName', label: 'Archive Name', type: 'text', placeholder: 'design-assets.zip' },
      { name: 'contents', label: 'Contents', type: 'textarea', placeholder: 'List archive contents...' },
    ],
    encodeData: (d) => ['ZIP File QR', (d.archiveName ? 'Archive Name: ' + d.archiveName : ''), (d.contents ? 'Contents: ' + d.contents : ''), (d.fileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1092, name: 'Cloud Design QR', description: 'Cloud-stored design file link', icon: '☁️',
    categoryId: 17, subcategory: 'File Sharing', filenamePrefix: 'cloud-design-qr',
    formFields: [
      { name: 'fileUrl', label: 'File URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fileName', label: 'File Name', type: 'text', placeholder: 'design-file' },
      { name: 'cloudPlatform', label: 'Cloud Platform', type: 'select', options: [{ label: 'Google Drive', value: 'Google Drive' }, { label: 'Dropbox', value: 'Dropbox' }, { label: 'OneDrive', value: 'OneDrive' }, { label: 'Creative Cloud', value: 'Creative Cloud' }, { label: 'iCloud', value: 'iCloud' }] },
    ],
    encodeData: (d) => ['Cloud Design QR', (d.fileName ? 'File Name: ' + d.fileName : ''), (d.cloudPlatform ? 'Cloud Platform: ' + d.cloudPlatform : ''), (d.fileUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1093, name: 'Brand Asset QR', description: 'Brand asset library access link', icon: '🏷️',
    categoryId: 17, subcategory: 'Assets', filenamePrefix: 'brand-asset-qr',
    formFields: [
      { name: 'assetUrl', label: 'Asset URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand Name' },
      { name: 'assetCategory', label: 'Asset Category', type: 'select', options: [{ label: 'Logo', value: 'Logo' }, { label: 'Color', value: 'Color' }, { label: 'Typography', value: 'Typography' }, { label: 'Icon', value: 'Icon' }, { label: 'Template', value: 'Template' }] },
    ],
    encodeData: (d) => ['Brand Asset QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.assetCategory ? 'Asset Category: ' + d.assetCategory : ''), (d.assetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1094, name: 'Logo File QR', description: 'Logo file download link', icon: '🖼️',
    categoryId: 17, subcategory: 'Assets', filenamePrefix: 'logo-file-qr',
    formFields: [
      { name: 'logoUrl', label: 'Logo URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand Name' },
      { name: 'fileFormat', label: 'File Format', type: 'select', options: [{ label: 'SVG', value: 'SVG' }, { label: 'PNG', value: 'PNG' }, { label: 'EPS', value: 'EPS' }, { label: 'AI', value: 'AI' }, { label: 'PDF', value: 'PDF' }] },
    ],
    encodeData: (d) => ['Logo File QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.fileFormat ? 'File Format: ' + d.fileFormat : ''), (d.logoUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1095, name: 'Font QR', description: 'Font file or typography resource link', icon: '🔤',
    categoryId: 17, subcategory: 'Assets', filenamePrefix: 'font-qr',
    formFields: [
      { name: 'fontUrl', label: 'Font URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fontName', label: 'Font Name', type: 'text', placeholder: 'Inter' },
      { name: 'fontType', label: 'Font Type', type: 'select', options: [{ label: 'Sans Serif', value: 'Sans Serif' }, { label: 'Serif', value: 'Serif' }, { label: 'Display', value: 'Display' }, { label: 'Monospace', value: 'Monospace' }, { label: 'Script', value: 'Script' }] },
    ],
    encodeData: (d) => ['Font QR', (d.fontName ? 'Font Name: ' + d.fontName : ''), (d.fontType ? 'Font Type: ' + d.fontType : ''), (d.fontUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1096, name: 'Media Kit QR', description: 'Media kit and brand resources link', icon: '📋',
    categoryId: 17, subcategory: 'Assets', filenamePrefix: 'media-kit-qr',
    formFields: [
      { name: 'mediaKitUrl', label: 'Media Kit URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand Name' },
      { name: 'kitType', label: 'Kit Type', type: 'select', options: [{ label: 'Full Kit', value: 'Full Kit' }, { label: 'Press Only', value: 'Press Only' }, { label: 'Social Only', value: 'Social Only' }, { label: 'Logo Only', value: 'Logo Only' }] },
    ],
    encodeData: (d) => ['Media Kit QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.kitType ? 'Kit Type: ' + d.kitType : ''), (d.mediaKitUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1097, name: 'Style Guide QR', description: 'Brand style guide access link', icon: '📐',
    categoryId: 17, subcategory: 'Assets', filenamePrefix: 'style-guide-qr',
    formFields: [
      { name: 'guideUrl', label: 'Guide URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand Name' },
      { name: 'guideType', label: 'Guide Type', type: 'select', options: [{ label: 'Brand Guidelines', value: 'Brand Guidelines' }, { label: 'Design System', value: 'Design System' }, { label: 'UI Kit', value: 'UI Kit' }, { label: 'Component Library', value: 'Component Library' }] },
    ],
    encodeData: (d) => ['Style Guide QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.guideType ? 'Guide Type: ' + d.guideType : ''), (d.guideUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1098, name: 'Creative Campaign QR', description: 'Creative marketing campaign link', icon: '📢',
    categoryId: 17, subcategory: 'Promotion', filenamePrefix: 'creative-campaign-qr',
    formFields: [
      { name: 'campaignUrl', label: 'Campaign URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Summer Launch' },
      { name: 'campaignType', label: 'Campaign Type', type: 'select', options: [{ label: 'Launch', value: 'Launch' }, { label: 'Seasonal', value: 'Seasonal' }, { label: 'Rebrand', value: 'Rebrand' }, { label: 'Awareness', value: 'Awareness' }] },
    ],
    encodeData: (d) => ['Creative Campaign QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.campaignType ? 'Campaign Type: ' + d.campaignType : ''), (d.campaignUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1099, name: 'Launch QR', description: 'Creative product or service launch', icon: '🚀',
    categoryId: 17, subcategory: 'Promotion', filenamePrefix: 'launch-qr',
    formFields: [
      { name: 'launchUrl', label: 'Launch URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'launchName', label: 'Launch Name', type: 'text', placeholder: 'Product Launch' },
      { name: 'launchDate', label: 'Launch Date', type: 'date' },
    ],
    encodeData: (d) => ['Launch QR', (d.launchName ? 'Launch Name: ' + d.launchName : ''), (d.launchDate ? 'Launch Date: ' + d.launchDate : ''), (d.launchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1100, name: 'Event QR', description: 'Creative event or exhibition link', icon: '🎪',
    categoryId: 17, subcategory: 'Promotion', filenamePrefix: 'event-qr',
    formFields: [
      { name: 'eventUrl', label: 'Event URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Design Exhibition' },
      { name: 'eventType', label: 'Event Type', type: 'select', options: [{ label: 'Exhibition', value: 'Exhibition' }, { label: 'Workshop', value: 'Workshop' }, { label: 'Webinar', value: 'Webinar' }, { label: 'Conference', value: 'Conference' }, { label: 'Meetup', value: 'Meetup' }] },
    ],
    encodeData: (d) => ['Event QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.eventType ? 'Event Type: ' + d.eventType : ''), (d.eventUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1101, name: 'Portfolio Promotion QR', description: 'Portfolio promotional landing page', icon: '📈',
    categoryId: 17, subcategory: 'Promotion', filenamePrefix: 'portfolio-promotion-qr',
    formFields: [
      { name: 'promoUrl', label: 'Promo URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'portfolioName', label: 'Portfolio Name', type: 'text', placeholder: 'My Portfolio' },
      { name: 'promoGoal', label: 'Promo Goal', type: 'select', options: [{ label: 'Hire Me', value: 'Hire Me' }, { label: 'Commission', value: 'Commission' }, { label: 'Collaboration', value: 'Collaboration' }, { label: 'Sales', value: 'Sales' }] },
    ],
    encodeData: (d) => ['Portfolio Promotion QR', (d.portfolioName ? 'Portfolio Name: ' + d.portfolioName : ''), (d.promoGoal ? 'Promo Goal: ' + d.promoGoal : ''), (d.promoUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1102, name: 'Instagram QR', description: 'Instagram creative profile link', icon: '📸',
    categoryId: 17, subcategory: 'Social Media', filenamePrefix: 'instagram-qr',
    formFields: [
      { name: 'profileUrl', label: 'Profile URL', type: 'url', placeholder: 'https://instagram.com/...', required: true },
      { name: 'username', label: 'Username', type: 'text', placeholder: '@creative' },
      { name: 'contentFocus', label: 'Content Focus', type: 'select', options: [{ label: 'Design', value: 'Design' }, { label: 'Art', value: 'Art' }, { label: 'Photography', value: 'Photography' }, { label: 'Illustration', value: 'Illustration' }, { label: 'Mixed', value: 'Mixed' }] },
    ],
    encodeData: (d) => ['Instagram QR', (d.username ? 'Username: ' + d.username : ''), (d.contentFocus ? 'Content Focus: ' + d.contentFocus : ''), (d.profileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1103, name: 'Pinterest QR', description: 'Pinterest design board link', icon: '📌',
    categoryId: 17, subcategory: 'Social Media', filenamePrefix: 'pinterest-qr',
    formFields: [
      { name: 'boardUrl', label: 'Board URL', type: 'url', placeholder: 'https://pinterest.com/...', required: true },
      { name: 'boardName', label: 'Board Name', type: 'text', placeholder: 'Design Inspiration' },
      { name: 'boardType', label: 'Board Type', type: 'select', options: [{ label: 'Moodboard', value: 'Moodboard' }, { label: 'Inspiration', value: 'Inspiration' }, { label: 'Portfolio', value: 'Portfolio' }, { label: 'Tutorial', value: 'Tutorial' }] },
    ],
    encodeData: (d) => ['Pinterest QR', (d.boardName ? 'Board Name: ' + d.boardName : ''), (d.boardType ? 'Board Type: ' + d.boardType : ''), (d.boardUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1104, name: 'YouTube QR', description: 'YouTube creative channel link', icon: '▶️',
    categoryId: 17, subcategory: 'Social Media', filenamePrefix: 'youtube-qr',
    formFields: [
      { name: 'channelUrl', label: 'Channel URL', type: 'url', placeholder: 'https://youtube.com/...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Design Channel' },
      { name: 'contentType', label: 'Content Type', type: 'select', options: [{ label: 'Tutorial', value: 'Tutorial' }, { label: 'Vlog', value: 'Vlog' }, { label: 'Speed Art', value: 'Speed Art' }, { label: 'Review', value: 'Review' }, { label: 'Process', value: 'Process' }] },
    ],
    encodeData: (d) => ['YouTube QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.contentType ? 'Content Type: ' + d.contentType : ''), (d.channelUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1105, name: 'TikTok QR', description: 'TikTok creative content link', icon: '🎵',
    categoryId: 17, subcategory: 'Social Media', filenamePrefix: 'tiktok-qr',
    formFields: [
      { name: 'profileUrl', label: 'Profile URL', type: 'url', placeholder: 'https://tiktok.com/...', required: true },
      { name: 'username', label: 'Username', type: 'text', placeholder: '@creative' },
      { name: 'contentStyle', label: 'Content Style', type: 'select', options: [{ label: 'Tutorial', value: 'Tutorial' }, { label: 'Process', value: 'Process' }, { label: 'Timelapse', value: 'Timelapse' }, { label: 'Tips', value: 'Tips' }, { label: 'Behind the Scenes', value: 'Behind the Scenes' }] },
    ],
    encodeData: (d) => ['TikTok QR', (d.username ? 'Username: ' + d.username : ''), (d.contentStyle ? 'Content Style: ' + d.contentStyle : ''), (d.profileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1106, name: 'Creator Link QR', description: 'Creator link-in-bio page', icon: '🔗',
    categoryId: 17, subcategory: 'Social Media', filenamePrefix: 'creator-link-qr',
    formFields: [
      { name: 'bioUrl', label: 'Bio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'creatorName', label: 'Creator Name', type: 'text', placeholder: 'Jane Doe' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Linktree', value: 'Linktree' }, { label: 'Beacons', value: 'Beacons' }, { label: 'Carrd', value: 'Carrd' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['Creator Link QR', (d.creatorName ? 'Creator Name: ' + d.creatorName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.bioUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1107, name: 'AI Design QR', description: 'AI-powered design tool link', icon: '🤖',
    categoryId: 17, subcategory: 'AI Creative', filenamePrefix: 'ai-design-qr',
    formFields: [
      { name: 'toolUrl', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'toolName', label: 'Tool Name', type: 'text', placeholder: 'AI Design Tool' },
      { name: 'designType', label: 'Design Type', type: 'select', options: [{ label: 'Graphic', value: 'Graphic' }, { label: 'UI', value: 'UI' }, { label: 'Illustration', value: 'Illustration' }, { label: 'Layout', value: 'Layout' }, { label: 'Brand', value: 'Brand' }] },
    ],
    encodeData: (d) => ['AI Design QR', (d.toolName ? 'Tool Name: ' + d.toolName : ''), (d.designType ? 'Design Type: ' + d.designType : ''), (d.toolUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1108, name: 'AI Artwork QR', description: 'AI-generated artwork showcase link', icon: '🎨',
    categoryId: 17, subcategory: 'AI Creative', filenamePrefix: 'ai-artwork-qr',
    formFields: [
      { name: 'artworkUrl', label: 'Artwork URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'artworkTitle', label: 'Artwork Title', type: 'text', placeholder: 'AI Generated Art' },
      { name: 'aiTool', label: 'AI Tool', type: 'select', options: [{ label: 'Midjourney', value: 'Midjourney' }, { label: 'DALL-E', value: 'DALL-E' }, { label: 'Stable Diffusion', value: 'Stable Diffusion' }, { label: 'Firefly', value: 'Firefly' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['AI Artwork QR', (d.artworkTitle ? 'Artwork Title: ' + d.artworkTitle : ''), (d.aiTool ? 'AI Tool: ' + d.aiTool : ''), (d.artworkUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1109, name: 'AI Mockup QR', description: 'AI-generated mockup presentation', icon: '📱',
    categoryId: 17, subcategory: 'AI Creative', filenamePrefix: 'ai-mockup-qr',
    formFields: [
      { name: 'mockupUrl', label: 'Mockup URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'mockupTitle', label: 'Mockup Title', type: 'text', placeholder: 'AI Mockup' },
      { name: 'mockupStyle', label: 'Mockup Style', type: 'select', options: [{ label: 'Realistic', value: 'Realistic' }, { label: 'Artistic', value: 'Artistic' }, { label: 'Minimal', value: 'Minimal' }, { label: 'Bold', value: 'Bold' }] },
    ],
    encodeData: (d) => ['AI Mockup QR', (d.mockupTitle ? 'Mockup Title: ' + d.mockupTitle : ''), (d.mockupStyle ? 'Mockup Style: ' + d.mockupStyle : ''), (d.mockupUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1110, name: 'AI Portfolio QR', description: 'AI-curated portfolio presentation', icon: '🧠',
    categoryId: 17, subcategory: 'AI Creative', filenamePrefix: 'ai-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'portfolioName', label: 'Portfolio Name', type: 'text', placeholder: 'AI-Curated Portfolio' },
      { name: 'curationType', label: 'Curation Type', type: 'select', options: [{ label: 'Best Work', value: 'Best Work' }, { label: 'Timeline', value: 'Timeline' }, { label: 'Category', value: 'Category' }, { label: 'Client', value: 'Client' }] },
    ],
    encodeData: (d) => ['AI Portfolio QR', (d.portfolioName ? 'Portfolio Name: ' + d.portfolioName : ''), (d.curationType ? 'Curation Type: ' + d.curationType : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1111, name: 'Design Workflow QR', description: 'Automated design workflow link', icon: '⚙️',
    categoryId: 17, subcategory: 'Creative Automation', filenamePrefix: 'design-workflow-qr',
    formFields: [
      { name: 'workflowUrl', label: 'Workflow URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'workflowName', label: 'Workflow Name', type: 'text', placeholder: 'Design Pipeline' },
      { name: 'triggerType', label: 'Trigger Type', type: 'select', options: [{ label: 'Schedule', value: 'Schedule' }, { label: 'Event', value: 'Event' }, { label: 'Manual', value: 'Manual' }, { label: 'Approval', value: 'Approval' }] },
    ],
    encodeData: (d) => ['Design Workflow QR', (d.workflowName ? 'Workflow Name: ' + d.workflowName : ''), (d.triggerType ? 'Trigger Type: ' + d.triggerType : ''), (d.workflowUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1112, name: 'Creative Automation QR', description: 'Creative process automation link', icon: '🔄',
    categoryId: 17, subcategory: 'Creative Automation', filenamePrefix: 'creative-automation-qr',
    formFields: [
      { name: 'automationUrl', label: 'Automation URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'processName', label: 'Process Name', type: 'text', placeholder: 'Asset Generation' },
      { name: 'automationType', label: 'Automation Type', type: 'select', options: [{ label: 'File Processing', value: 'File Processing' }, { label: 'Asset Generation', value: 'Asset Generation' }, { label: 'Notification', value: 'Notification' }, { label: 'Backup', value: 'Backup' }] },
    ],
    encodeData: (d) => ['Creative Automation QR', (d.processName ? 'Process Name: ' + d.processName : ''), (d.automationType ? 'Automation Type: ' + d.automationType : ''), (d.automationUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1113, name: 'Template QR', description: 'Design template access link', icon: '📄',
    categoryId: 17, subcategory: 'Creative Automation', filenamePrefix: 'template-qr',
    formFields: [
      { name: 'templateUrl', label: 'Template URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'templateName', label: 'Template Name', type: 'text', placeholder: 'Social Media Template' },
      { name: 'templateType', label: 'Template Type', type: 'select', options: [{ label: 'Social Media', value: 'Social Media' }, { label: 'Presentation', value: 'Presentation' }, { label: 'Brand', value: 'Brand' }, { label: 'Print', value: 'Print' }, { label: 'Email', value: 'Email' }] },
    ],
    encodeData: (d) => ['Template QR', (d.templateName ? 'Template Name: ' + d.templateName : ''), (d.templateType ? 'Template Type: ' + d.templateType : ''), (d.templateUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 314, name: 'Digital Signature', description: 'Digitally signed document link', icon: '✍️',
    categoryId: 18, filenamePrefix: 'digital-signature',
    formFields: [
      { name: 'document_url', label: 'Document URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.document_url,
  },
{
    id: 316, name: 'Document Reference', description: 'Reference link to a document', icon: '📄',
    categoryId: 18, filenamePrefix: 'document-reference',
    formFields: [
      { name: 'document_url', label: 'Document URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reference_id', label: 'Reference ID', type: 'text', placeholder: 'REF-12345' },
    ],
    encodeData: (d) => ['Document Reference', (d.reference_id ? 'Reference ID: ' + d.reference_id : ''), (d.document_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 317, name: 'Access Control', description: 'Smart lock access control link', icon: '🔐',
    categoryId: 18, filenamePrefix: 'access-control',
    formFields: [
      { name: 'access_url', label: 'Access URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'Smart lock authorized URL' },
    ],
    encodeData: (d) => d.access_url,
  },
{
    id: 318, name: 'Visitor Pre-registration', description: 'Pre-register as a visitor', icon: '🏢',
    categoryId: 18, filenamePrefix: 'visitor-pre-registration',
    formFields: [
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.registration_url,
  },

{
    id: 319, name: 'NFC Companion', description: 'NFC tag companion URL', icon: '📱',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'nfc-companion',
    formFields: [
      { name: 'fallback_url', label: 'Fallback URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'URL for non-NFC devices' },
    ],
    encodeData: (d) => d.fallback_url,
  },
{
    id: 321, name: 'Geofenced QR', description: 'Location-dependent QR content', icon: '🌍',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'geofenced-qr',
    formFields: [
      { name: 'default_url', label: 'Default URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'region_url', label: 'Region-Specific URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Geofenced QR', (d.default_url || ''), (d.region_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 322, name: 'Dynamic QR', description: 'Editable redirect QR code', icon: '🔄',
    categoryId: 19, subcategory: 'Analytics', filenamePrefix: 'dynamic-qr',
    formFields: [
      { name: 'redirect_url', label: 'Redirect URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'Editable via Cloudflare Worker' },
    ],
    encodeData: (d) => d.redirect_url,
  },
{
    id: 323, name: 'Scan Counter', description: 'QR code with scan tracking', icon: '📊',
    categoryId: 19, subcategory: 'Analytics', filenamePrefix: 'scan-counter',
    formFields: [
      { name: 'counter_url', label: 'Counter URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.counter_url,
  },
{
    id: 324, name: 'Time-Limited QR', description: 'QR code active only during a time window', icon: '⏰',
    categoryId: 19, subcategory: 'Event Workflow', filenamePrefix: 'time-limited-qr',
    formFields: [
      { name: 'content_url', label: 'Content URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'active_from', label: 'Active From', type: 'datetime-local', required: true },
      { name: 'active_until', label: 'Active Until', type: 'datetime-local', required: true },
    ],
    encodeData: (d) => ['Time-Limited QR', (d.active_from ? 'Active From: ' + d.active_from : ''), (d.active_until ? 'Active Until: ' + d.active_until : ''), (d.content_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 326, name: 'Multi-Destination QR', description: 'QR code linking to multiple URLs', icon: '🎯',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'multi-destination-qr',
    formFields: [
      { name: 'url_1', label: 'URL 1', type: 'url', placeholder: 'https://...', required: true },
      { name: 'url_2', label: 'URL 2', type: 'url', placeholder: 'https://...' },
      { name: 'url_3', label: 'URL 3', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Multi-Destination QR', (d.url_1 || ''), (d.url_2 || ''), (d.url_3 || '')].filter(Boolean).join(' | '),
  },

{
    id: 328, name: 'AI Business Card', description: 'AI-personalized business card on scan', icon: '🤖',
    categoryId: 19, subcategory: 'Creator Economy', filenamePrefix: 'ai-business-card',
    formFields: [
      { name: 'intro_url', label: 'Intro URL', type: 'url', placeholder: 'https://...', required: true, helperText: 'AI-personalized introduction on scan' },
    ],
    encodeData: (d) => d.intro_url,
  },

{
    id: 1124, name: 'Steam QR', description: 'Link to Steam profile or game', icon: '🎮',
    categoryId: 19, subcategory: 'Gaming Platforms', filenamePrefix: 'steam-qr',
    formFields: [
      { name: 'steamUrl', label: 'Steam URL', type: 'url', placeholder: 'https://steamcommunity.com/...', required: true },
      { name: 'profileName', label: 'Profile Name', type: 'text', placeholder: 'Steam username' },
    ],
    encodeData: (d) => ['Steam QR', (d.profileName ? 'Profile Name: ' + d.profileName : ''), (d.steamUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1125, name: 'Xbox QR', description: 'Link to Xbox profile or game', icon: '🟢',
    categoryId: 19, subcategory: 'Gaming Platforms', filenamePrefix: 'xbox-qr',
    formFields: [
      { name: 'xboxUrl', label: 'Xbox URL', type: 'url', placeholder: 'https://xbox.com/...', required: true },
      { name: 'gamertag', label: 'Gamertag', type: 'text', placeholder: 'Xbox gamertag' },
    ],
    encodeData: (d) => ['Xbox QR', (d.gamertag ? 'Gamertag: ' + d.gamertag : ''), (d.xboxUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1126, name: 'PlayStation QR', description: 'Link to PlayStation profile or game', icon: '🔵',
    categoryId: 19, subcategory: 'Gaming Platforms', filenamePrefix: 'playstation-qr',
    formFields: [
      { name: 'psUrl', label: 'PlayStation URL', type: 'url', placeholder: 'https://playstation.com/...', required: true },
      { name: 'psnId', label: 'PSN ID', type: 'text', placeholder: 'PSN online ID' },
    ],
    encodeData: (d) => ['PlayStation QR', (d.psnId ? 'PSN ID: ' + d.psnId : ''), (d.psUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1127, name: 'Nintendo QR', description: 'Link to Nintendo profile or game', icon: '🔴',
    categoryId: 19, subcategory: 'Gaming Platforms', filenamePrefix: 'nintendo-qr',
    formFields: [
      { name: 'nintendoUrl', label: 'Nintendo URL', type: 'url', placeholder: 'https://nintendo.com/...', required: true },
      { name: 'nickname', label: 'Nickname', type: 'text', placeholder: 'Nintendo nickname' },
    ],
    encodeData: (d) => ['Nintendo QR', (d.nickname ? 'Nickname: ' + d.nickname : ''), (d.nintendoUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1128, name: 'Epic Games QR', description: 'Link to Epic Games profile or game', icon: '🟣',
    categoryId: 19, subcategory: 'Gaming Platforms', filenamePrefix: 'epic-games-qr',
    formFields: [
      { name: 'epicUrl', label: 'Epic Games URL', type: 'url', placeholder: 'https://epicgames.com/...', required: true },
      { name: 'displayName', label: 'Display Name', type: 'text', placeholder: 'Epic display name' },
    ],
    encodeData: (d) => ['Epic Games QR', (d.displayName ? 'Display Name: ' + d.displayName : ''), (d.epicUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1129, name: 'Gamer Profile QR', description: 'Gaming profile and stats link', icon: '🏆',
    categoryId: 19, subcategory: 'Gamer Identity', filenamePrefix: 'gamer-profile-qr',
    formFields: [
      { name: 'profileUrl', label: 'Profile URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gamertag', label: 'Gamertag', type: 'text', placeholder: 'Your gamertag' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'PC', value: 'PC' }, { label: 'PlayStation', value: 'PlayStation' }, { label: 'Xbox', value: 'Xbox' }, { label: 'Nintendo', value: 'Nintendo' }, { label: 'Mobile', value: 'Mobile' }] },
    ],
    encodeData: (d) => ['Gamer Profile QR', (d.gamertag ? 'Gamertag: ' + d.gamertag : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.profileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1130, name: 'Gaming ID QR', description: 'Gaming identity and username QR', icon: '🆔',
    categoryId: 19, subcategory: 'Gamer Identity', filenamePrefix: 'gaming-id-qr',
    formFields: [
      { name: 'profileUrl', label: 'Profile URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'username', label: 'Username', type: 'text', placeholder: 'Gaming username' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Gaming ID QR', (d.username ? 'Username: ' + d.username : ''), (d.game ? 'Game: ' + d.game : ''), (d.profileUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1131, name: 'Player Card QR', description: 'Gaming player card link', icon: '💳',
    categoryId: 19, subcategory: 'Gamer Identity', filenamePrefix: 'player-card-qr',
    formFields: [
      { name: 'cardUrl', label: 'Card URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'playerName', label: 'Player Name', type: 'text', placeholder: 'Player name' },
      { name: 'rank', label: 'Rank', type: 'text', placeholder: 'Current rank' },
    ],
    encodeData: (d) => ['Player Card QR', (d.playerName ? 'Player Name: ' + d.playerName : ''), (d.rank ? 'Rank: ' + d.rank : ''), (d.cardUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1132, name: 'Gamer Portfolio QR', description: 'Gaming achievements portfolio link', icon: '📊',
    categoryId: 19, subcategory: 'Gamer Identity', filenamePrefix: 'gamer-portfolio-qr',
    formFields: [
      { name: 'portfolioUrl', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'playerName', label: 'Player Name', type: 'text', placeholder: 'Player name' },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Primary game' },
    ],
    encodeData: (d) => ['Gamer Portfolio QR', (d.playerName ? 'Player Name: ' + d.playerName : ''), (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.portfolioUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1133, name: 'Gaming Username QR', description: 'Share gaming username QR', icon: '✏️',
    categoryId: 19, subcategory: 'Gamer Identity', filenamePrefix: 'gaming-username-qr',
    formFields: [
      { name: 'username', label: 'Username', type: 'text', placeholder: 'Gaming username', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Steam', value: 'Steam' }, { label: 'Xbox', value: 'Xbox' }, { label: 'PlayStation', value: 'PlayStation' }, { label: 'Nintendo', value: 'Nintendo' }, { label: 'Epic', value: 'Epic' }, { label: 'Discord', value: 'Discord' }] },
      { name: 'profileUrl', label: 'Profile URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => d.profileUrl || d.username,
  },

{
    id: 1134, name: 'Tournament QR', description: 'Esports tournament link', icon: '🏆',
    categoryId: 19, subcategory: 'Competitive Gaming', filenamePrefix: 'tournament-qr',
    formFields: [
      { name: 'tournamentUrl', label: 'Tournament URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tournamentName', label: 'Tournament Name', type: 'text', placeholder: 'Tournament name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Tournament QR', (d.tournamentName ? 'Tournament Name: ' + d.tournamentName : ''), (d.game ? 'Game: ' + d.game : ''), (d.tournamentUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1135, name: 'Esports QR', description: 'Esports event or team link', icon: '🎯',
    categoryId: 19, subcategory: 'Competitive Gaming', filenamePrefix: 'esports-qr',
    formFields: [
      { name: 'esportsUrl', label: 'Esports URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Esports QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.game ? 'Game: ' + d.game : ''), (d.esportsUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1136, name: 'Match QR', description: 'Match details and scoreboard link', icon: '⚔️',
    categoryId: 19, subcategory: 'Competitive Gaming', filenamePrefix: 'match-qr',
    formFields: [
      { name: 'matchUrl', label: 'Match URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'matchId', label: 'Match ID', type: 'text', placeholder: 'Match identifier' },
      { name: 'teams', label: 'Teams', type: 'text', placeholder: 'Team A vs Team B' },
    ],
    encodeData: (d) => ['Match QR', (d.matchId ? 'Match ID: ' + d.matchId : ''), (d.teams ? 'Teams: ' + d.teams : ''), (d.matchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1137, name: 'Team QR', description: 'Esports team profile link', icon: '👥',
    categoryId: 19, subcategory: 'Competitive Gaming', filenamePrefix: 'esports-team-qr',
    formFields: [
      { name: 'teamUrl', label: 'Team URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Team name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Team QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.game ? 'Game: ' + d.game : ''), (d.teamUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1138, name: 'League QR', description: 'Gaming league and standings link', icon: '🏅',
    categoryId: 19, subcategory: 'Competitive Gaming', filenamePrefix: 'league-qr',
    formFields: [
      { name: 'leagueUrl', label: 'League URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'leagueName', label: 'League Name', type: 'text', placeholder: 'League name' },
      { name: 'season', label: 'Season', type: 'text', placeholder: 'Season name' },
    ],
    encodeData: (d) => ['League QR', (d.leagueName ? 'League Name: ' + d.leagueName : ''), (d.season ? 'Season: ' + d.season : ''), (d.leagueUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1139, name: 'Tournament Registration QR', description: 'Tournament sign-up QR code', icon: '📝',
    categoryId: 19, subcategory: 'Event Workflow', filenamePrefix: 'tournament-registration-qr',
    formFields: [
      { name: 'registrationUrl', label: 'Registration URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tournamentName', label: 'Tournament Name', type: 'text', placeholder: 'Tournament name' },
      { name: 'registrationType', label: 'Registration Type', type: 'select', options: [{ label: 'Solo', value: 'Solo' }, { label: 'Team', value: 'Team' }, { label: 'Open', value: 'Open' }, { label: 'Invite', value: 'Invite' }] },
    ],
    encodeData: (d) => ['Tournament Registration QR', (d.tournamentName ? 'Tournament Name: ' + d.tournamentName : ''), (d.registrationType ? 'Registration Type: ' + d.registrationType : ''), (d.registrationUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1140, name: 'Match Schedule QR', description: 'Match schedule and bracket link', icon: '📅',
    categoryId: 19, subcategory: 'Event Workflow', filenamePrefix: 'match-schedule-qr',
    formFields: [
      { name: 'scheduleUrl', label: 'Schedule URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tournamentName', label: 'Tournament Name', type: 'text', placeholder: 'Tournament name' },
      { name: 'format', label: 'Format', type: 'select', options: [{ label: 'Single Elim', value: 'Single Elim' }, { label: 'Double Elim', value: 'Double Elim' }, { label: 'Round Robin', value: 'Round Robin' }, { label: 'Swiss', value: 'Swiss' }] },
    ],
    encodeData: (d) => ['Match Schedule QR', (d.tournamentName ? 'Tournament Name: ' + d.tournamentName : ''), (d.format ? 'Format: ' + d.format : ''), (d.scheduleUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1141, name: 'Event Ticket QR', description: 'Gaming event ticket QR code', icon: '🎫',
    categoryId: 19, subcategory: 'Event Workflow', filenamePrefix: 'event-ticket-qr',
    formFields: [
      { name: 'ticketUrl', label: 'Ticket URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'seatInfo', label: 'Seat Info', type: 'text', placeholder: 'Seat or section info' },
    ],
    encodeData: (d) => ['Event Ticket QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.seatInfo ? 'Seat Info: ' + d.seatInfo : ''), (d.ticketUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1142, name: 'Livestream QR', description: 'Live gaming stream link', icon: '📺',
    categoryId: 19, subcategory: 'Event Workflow', filenamePrefix: 'livestream-qr',
    formFields: [
      { name: 'streamUrl', label: 'Stream URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'streamTitle', label: 'Stream Title', type: 'text', placeholder: 'Stream title' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Twitch', value: 'Twitch' }, { label: 'YouTube', value: 'YouTube' }, { label: 'Kick', value: 'Kick' }, { label: 'Facebook', value: 'Facebook' }] },
    ],
    encodeData: (d) => ['Livestream QR', (d.streamTitle ? 'Stream Title: ' + d.streamTitle : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.streamUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1143, name: 'Arena Entry QR', description: 'Gaming arena entry pass QR', icon: '🏟️',
    categoryId: 19, subcategory: 'Event Workflow', filenamePrefix: 'arena-entry-qr',
    formFields: [
      { name: 'entryUrl', label: 'Entry URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'venueName', label: 'Venue Name', type: 'text', placeholder: 'Arena or venue name' },
      { name: 'eventDate', label: 'Event Date', type: 'date' },
    ],
    encodeData: (d) => ['Arena Entry QR', (d.venueName ? 'Venue Name: ' + d.venueName : ''), (d.eventDate ? 'Event Date: ' + d.eventDate : ''), (d.entryUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1144, name: 'Clan QR', description: 'Gaming clan profile and recruitment', icon: '🛡️',
    categoryId: 19, subcategory: 'Team Systems', filenamePrefix: 'clan-qr',
    formFields: [
      { name: 'clanUrl', label: 'Clan URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'clanName', label: 'Clan Name', type: 'text', placeholder: 'Clan name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Clan QR', (d.clanName ? 'Clan Name: ' + d.clanName : ''), (d.game ? 'Game: ' + d.game : ''), (d.clanUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1145, name: 'Guild QR', description: 'Gaming guild community link', icon: '⚔️',
    categoryId: 19, subcategory: 'Team Systems', filenamePrefix: 'guild-qr',
    formFields: [
      { name: 'guildUrl', label: 'Guild URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'guildName', label: 'Guild Name', type: 'text', placeholder: 'Guild name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Guild QR', (d.guildName ? 'Guild Name: ' + d.guildName : ''), (d.game ? 'Game: ' + d.game : ''), (d.guildUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1146, name: 'Squad QR', description: 'Gaming squad team link', icon: '🎖️',
    categoryId: 19, subcategory: 'Team Systems', filenamePrefix: 'squad-qr',
    formFields: [
      { name: 'squadUrl', label: 'Squad URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'squadName', label: 'Squad Name', type: 'text', placeholder: 'Squad name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Squad QR', (d.squadName ? 'Squad Name: ' + d.squadName : ''), (d.game ? 'Game: ' + d.game : ''), (d.squadUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1147, name: 'Team Invite QR', description: 'Team invitation QR code', icon: '✉️',
    categoryId: 19, subcategory: 'Team Systems', filenamePrefix: 'team-invite-qr',
    formFields: [
      { name: 'inviteUrl', label: 'Invite URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Team name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
      { name: 'role', label: 'Role', type: 'select', options: [{ label: 'Player', value: 'Player' }, { label: 'Sub', value: 'Sub' }, { label: 'Coach', value: 'Coach' }, { label: 'Manager', value: 'Manager' }] },
    ],
    encodeData: (d) => ['Team Invite QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.game ? 'Game: ' + d.game : ''), (d.role ? 'Role: ' + d.role : ''), (d.inviteUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1148, name: 'Team Management QR', description: 'Team management dashboard link', icon: '📋',
    categoryId: 19, subcategory: 'Team Systems', filenamePrefix: 'team-management-qr',
    formFields: [
      { name: 'managementUrl', label: 'Management URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Team name' },
      { name: 'accessLevel', label: 'Access Level', type: 'select', options: [{ label: 'Member', value: 'Member' }, { label: 'Captain', value: 'Captain' }, { label: 'Manager', value: 'Manager' }, { label: 'Owner', value: 'Owner' }] },
    ],
    encodeData: (d) => ['Team Management QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.accessLevel ? 'Access Level: ' + d.accessLevel : ''), (d.managementUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1149, name: 'Game Download QR', description: 'Game download page link', icon: '📥',
    categoryId: 19, subcategory: 'Downloads', filenamePrefix: 'game-download-qr',
    formFields: [
      { name: 'downloadUrl', label: 'Download URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'PC', value: 'PC' }, { label: 'PlayStation', value: 'PlayStation' }, { label: 'Xbox', value: 'Xbox' }, { label: 'Nintendo', value: 'Nintendo' }, { label: 'Mobile', value: 'Mobile' }] },
    ],
    encodeData: (d) => ['Game Download QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.downloadUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1150, name: 'Mobile Game QR', description: 'Mobile game download link', icon: '📱',
    categoryId: 19, subcategory: 'Downloads', filenamePrefix: 'mobile-game-qr',
    formFields: [
      { name: 'gameUrl', label: 'Game URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'store', label: 'Store', type: 'select', options: [{ label: 'Google Play', value: 'Google Play' }, { label: 'App Store', value: 'App Store' }, { label: 'Both', value: 'Both' }] },
    ],
    encodeData: (d) => ['Mobile Game QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.store ? 'Store: ' + d.store : ''), (d.gameUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1151, name: 'PC Game QR', description: 'PC game download link', icon: '💻',
    categoryId: 19, subcategory: 'Downloads', filenamePrefix: 'pc-game-qr',
    formFields: [
      { name: 'gameUrl', label: 'Game URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'store', label: 'Store', type: 'select', options: [{ label: 'Steam', value: 'Steam' }, { label: 'Epic', value: 'Epic' }, { label: 'GOG', value: 'GOG' }, { label: 'Microsoft Store', value: 'Microsoft Store' }] },
    ],
    encodeData: (d) => ['PC Game QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.store ? 'Store: ' + d.store : ''), (d.gameUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1152, name: 'Console Game QR', description: 'Console game download link', icon: '🎮',
    categoryId: 19, subcategory: 'Downloads', filenamePrefix: 'console-game-qr',
    formFields: [
      { name: 'gameUrl', label: 'Game URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'console', label: 'Console', type: 'select', options: [{ label: 'PlayStation', value: 'PlayStation' }, { label: 'Xbox', value: 'Xbox' }, { label: 'Nintendo', value: 'Nintendo' }] },
    ],
    encodeData: (d) => ['Console Game QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.console ? 'Console: ' + d.console : ''), (d.gameUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1153, name: 'Beta Access QR', description: 'Game beta access and invite link', icon: '🔑',
    categoryId: 19, subcategory: 'Downloads', filenamePrefix: 'beta-access-qr',
    formFields: [
      { name: 'betaUrl', label: 'Beta URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'accessType', label: 'Access Type', type: 'select', options: [{ label: 'Closed Beta', value: 'Closed Beta' }, { label: 'Open Beta', value: 'Open Beta' }, { label: 'Early Access', value: 'Early Access' }, { label: 'Alpha', value: 'Alpha' }] },
    ],
    encodeData: (d) => ['Beta Access QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.accessType ? 'Access Type: ' + d.accessType : ''), (d.betaUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1154, name: 'Google Play Game QR', description: 'Google Play game link', icon: '🤖',
    categoryId: 19, subcategory: 'App Stores', filenamePrefix: 'google-play-game-qr',
    formFields: [
      { name: 'gameUrl', label: 'Game URL', type: 'url', placeholder: 'https://play.google.com/...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Google Play Game QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.gameUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1155, name: 'App Store Game QR', description: 'iOS App Store game link', icon: '🍎',
    categoryId: 19, subcategory: 'App Stores', filenamePrefix: 'app-store-game-qr',
    formFields: [
      { name: 'gameUrl', label: 'Game URL', type: 'url', placeholder: 'https://apps.apple.com/...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['App Store Game QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.gameUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1157, name: 'Game Install QR', description: 'Game installation guide link', icon: '💿',
    categoryId: 19, subcategory: 'Installation', filenamePrefix: 'game-install-qr',
    formFields: [
      { name: 'installUrl', label: 'Install URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'PC', value: 'PC' }, { label: 'Mac', value: 'Mac' }, { label: 'Linux', value: 'Linux' }, { label: 'Console', value: 'Console' }] },
    ],
    encodeData: (d) => ['Game Install QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.installUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1158, name: 'Launcher QR', description: 'Game launcher download link', icon: '🚀',
    categoryId: 19, subcategory: 'Installation', filenamePrefix: 'launcher-qr',
    formFields: [
      { name: 'launcherUrl', label: 'Launcher URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'launcherName', label: 'Launcher Name', type: 'text', placeholder: 'Launcher name' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Steam', value: 'Steam' }, { label: 'Epic', value: 'Epic' }, { label: 'Battle.net', value: 'Battle.net' }, { label: 'Origin', value: 'Origin' }, { label: 'GOG', value: 'GOG' }] },
    ],
    encodeData: (d) => ['Launcher QR', (d.launcherName ? 'Launcher Name: ' + d.launcherName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.launcherUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1159, name: 'Update QR', description: 'Game update and patch notes link', icon: '🔄',
    categoryId: 19, subcategory: 'Installation', filenamePrefix: 'game-update-qr',
    formFields: [
      { name: 'updateUrl', label: 'Update URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'version', label: 'Version', type: 'text', placeholder: 'e.g. 2.1.0' },
    ],
    encodeData: (d) => ['Update QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.version ? 'Version: ' + d.version : ''), (d.updateUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1160, name: 'Twitch QR', description: 'Twitch channel link', icon: '💜',
    categoryId: 19, subcategory: 'Streaming', filenamePrefix: 'twitch-qr',
    formFields: [
      { name: 'twitchUrl', label: 'Twitch URL', type: 'url', placeholder: 'https://twitch.tv/...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel name' },
      { name: 'streamType', label: 'Stream Type', type: 'select', options: [{ label: 'Gaming', value: 'Gaming' }, { label: 'Just Chatting', value: 'Just Chatting' }, { label: 'Music', value: 'Music' }, { label: 'Art', value: 'Art' }] },
    ],
    encodeData: (d) => ['Twitch QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.streamType ? 'Stream Type: ' + d.streamType : ''), (d.twitchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1161, name: 'YouTube Gaming QR', description: 'YouTube Gaming channel link', icon: '▶️',
    categoryId: 19, subcategory: 'Streaming', filenamePrefix: 'youtube-gaming-qr',
    formFields: [
      { name: 'youtubeUrl', label: 'YouTube URL', type: 'url', placeholder: 'https://youtube.com/...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel name' },
    ],
    encodeData: (d) => ['YouTube Gaming QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.youtubeUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1162, name: 'Kick QR', description: 'Kick streaming channel link', icon: '🟢',
    categoryId: 19, subcategory: 'Streaming', filenamePrefix: 'kick-qr',
    formFields: [
      { name: 'kickUrl', label: 'Kick URL', type: 'url', placeholder: 'https://kick.com/...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel name' },
    ],
    encodeData: (d) => ['Kick QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.kickUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1163, name: 'Livestream Event QR', description: 'Live gaming event stream link', icon: '📡',
    categoryId: 19, subcategory: 'Streaming', filenamePrefix: 'livestream-event-qr',
    formFields: [
      { name: 'streamUrl', label: 'Stream URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'streamTitle', label: 'Stream Title', type: 'text', placeholder: 'Stream title' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Twitch', value: 'Twitch' }, { label: 'YouTube', value: 'YouTube' }, { label: 'Kick', value: 'Kick' }, { label: 'Facebook', value: 'Facebook' }] },
    ],
    encodeData: (d) => ['Livestream Event QR', (d.streamTitle ? 'Stream Title: ' + d.streamTitle : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.streamUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1164, name: 'Stream Schedule QR', description: 'Streaming schedule link', icon: '📅',
    categoryId: 19, subcategory: 'Streaming', filenamePrefix: 'stream-schedule-qr',
    formFields: [
      { name: 'scheduleUrl', label: 'Schedule URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel name' },
      { name: 'timezone', label: 'Timezone', type: 'text', placeholder: 'e.g. EST, PST' },
    ],
    encodeData: (d) => ['Stream Schedule QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.timezone ? 'Timezone: ' + d.timezone : ''), (d.scheduleUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1165, name: 'Creator QR', description: 'Gaming content creator profile link', icon: '🎬',
    categoryId: 19, subcategory: 'Creator Economy', filenamePrefix: 'creator-qr',
    formFields: [
      { name: 'creatorUrl', label: 'Creator URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'creatorName', label: 'Creator Name', type: 'text', placeholder: 'Creator name' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'YouTube', value: 'YouTube' }, { label: 'Twitch', value: 'Twitch' }, { label: 'Kick', value: 'Kick' }, { label: 'TikTok', value: 'TikTok' }, { label: 'Multi', value: 'Multi' }] },
    ],
    encodeData: (d) => ['Creator QR', (d.creatorName ? 'Creator Name: ' + d.creatorName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.creatorUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1166, name: 'Gaming Channel QR', description: 'Gaming channel subscription link', icon: '📺',
    categoryId: 19, subcategory: 'Creator Economy', filenamePrefix: 'gaming-channel-qr',
    formFields: [
      { name: 'channelUrl', label: 'Channel URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel name' },
      { name: 'contentType', label: 'Content Type', type: 'select', options: [{ label: 'Gameplay', value: 'Gameplay' }, { label: 'Tutorial', value: 'Tutorial' }, { label: 'Review', value: 'Review' }, { label: 'Highlights', value: 'Highlights' }, { label: 'News', value: 'News' }] },
    ],
    encodeData: (d) => ['Gaming Channel QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.contentType ? 'Content Type: ' + d.contentType : ''), (d.channelUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1167, name: 'Fan Club QR', description: 'Gaming fan community link', icon: '💚',
    categoryId: 19, subcategory: 'Creator Economy', filenamePrefix: 'fan-club-qr',
    formFields: [
      { name: 'fanClubUrl', label: 'Fan Club URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'creatorName', label: 'Creator Name', type: 'text', placeholder: 'Creator name' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Discord', value: 'Discord' }, { label: 'Reddit', value: 'Reddit' }, { label: 'Patreon', value: 'Patreon' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['Fan Club QR', (d.creatorName ? 'Creator Name: ' + d.creatorName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.fanClubUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1168, name: 'Donation QR', description: 'Support a gaming creator link', icon: '💝',
    categoryId: 19, subcategory: 'Creator Economy', filenamePrefix: 'donation-qr',
    formFields: [
      { name: 'donationUrl', label: 'Donation URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'creatorName', label: 'Creator Name', type: 'text', placeholder: 'Creator name' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'PayPal', value: 'PayPal' }, { label: 'Ko-fi', value: 'Ko-fi' }, { label: 'Buy Me a Coffee', value: 'Buy Me a Coffee' }, { label: 'Patreon', value: 'Patreon' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['Donation QR', (d.creatorName ? 'Creator Name: ' + d.creatorName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.donationUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1169, name: 'Membership QR', description: 'Gaming membership and subscription link', icon: '⭐',
    categoryId: 19, subcategory: 'Creator Economy', filenamePrefix: 'membership-qr',
    formFields: [
      { name: 'membershipUrl', label: 'Membership URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tier', label: 'Tier', type: 'text', placeholder: 'Membership tier' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'YouTube Members', value: 'YouTube Members' }, { label: 'Twitch Sub', value: 'Twitch Sub' }, { label: 'Patreon', value: 'Patreon' }, { label: 'Custom', value: 'Custom' }] },
    ],
    encodeData: (d) => ['Membership QR', (d.tier ? 'Tier: ' + d.tier : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.membershipUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1170, name: 'Discord QR', description: 'Discord server invite link', icon: '💬',
    categoryId: 19, subcategory: 'Community', filenamePrefix: 'discord-qr',
    formFields: [
      { name: 'discordUrl', label: 'Discord URL', type: 'url', placeholder: 'https://discord.gg/...', required: true },
      { name: 'serverName', label: 'Server Name', type: 'text', placeholder: 'Server name' },
      { name: 'channelType', label: 'Channel Type', type: 'select', options: [{ label: 'General', value: 'General' }, { label: 'Gaming', value: 'Gaming' }, { label: 'Voice', value: 'Voice' }, { label: 'LFG', value: 'LFG' }] },
    ],
    encodeData: (d) => ['Discord QR', (d.serverName ? 'Server Name: ' + d.serverName : ''), (d.channelType ? 'Channel Type: ' + d.channelType : ''), (d.discordUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1171, name: 'Community Server QR', description: 'Gaming community server link', icon: '🌐',
    categoryId: 19, subcategory: 'Community', filenamePrefix: 'community-server-qr',
    formFields: [
      { name: 'serverUrl', label: 'Server URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'communityName', label: 'Community Name', type: 'text', placeholder: 'Community name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Community Server QR', (d.communityName ? 'Community Name: ' + d.communityName : ''), (d.game ? 'Game: ' + d.game : ''), (d.serverUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1172, name: 'Voice Chat QR', description: 'Voice chat room access link', icon: '🎙️',
    categoryId: 19, subcategory: 'Community', filenamePrefix: 'voice-chat-qr',
    formFields: [
      { name: 'voiceUrl', label: 'Voice Chat URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'roomName', label: 'Room Name', type: 'text', placeholder: 'Room name' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Discord', value: 'Discord' }, { label: 'TeamSpeak', value: 'TeamSpeak' }, { label: 'Steam Voice', value: 'Steam Voice' }, { label: 'In-Game', value: 'In-Game' }] },
    ],
    encodeData: (d) => ['Voice Chat QR', (d.roomName ? 'Room Name: ' + d.roomName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.voiceUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1173, name: 'Gaming Group QR', description: 'Gaming group and clan link', icon: '👥',
    categoryId: 19, subcategory: 'Community', filenamePrefix: 'gaming-group-qr',
    formFields: [
      { name: 'groupUrl', label: 'Group URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'groupName', label: 'Group Name', type: 'text', placeholder: 'Group name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
      { name: 'groupType', label: 'Group Type', type: 'select', options: [{ label: 'Casual', value: 'Casual' }, { label: 'Competitive', value: 'Competitive' }, { label: 'Social', value: 'Social' }, { label: 'Raid', value: 'Raid' }] },
    ],
    encodeData: (d) => ['Gaming Group QR', (d.groupName ? 'Group Name: ' + d.groupName : ''), (d.game ? 'Game: ' + d.game : ''), (d.groupType ? 'Group Type: ' + d.groupType : ''), (d.groupUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1174, name: 'Friend Invite QR', description: 'Gaming friend request link', icon: '🤝',
    categoryId: 19, subcategory: 'Social Gaming', filenamePrefix: 'friend-invite-qr',
    formFields: [
      { name: 'friendUrl', label: 'Friend URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'username', label: 'Username', type: 'text', placeholder: 'Gaming username' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Steam', value: 'Steam' }, { label: 'Xbox', value: 'Xbox' }, { label: 'PlayStation', value: 'PlayStation' }, { label: 'Nintendo', value: 'Nintendo' }, { label: 'Epic', value: 'Epic' }] },
    ],
    encodeData: (d) => ['Friend Invite QR', (d.username ? 'Username: ' + d.username : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.friendUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1175, name: 'Team Join QR', description: 'Join a gaming team link', icon: '➕',
    categoryId: 19, subcategory: 'Social Gaming', filenamePrefix: 'team-join-qr',
    formFields: [
      { name: 'joinUrl', label: 'Join URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Team name' },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['Team Join QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.game ? 'Game: ' + d.game : ''), (d.joinUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1176, name: 'Event Invite QR', description: 'Gaming event invitation link', icon: '📩',
    categoryId: 19, subcategory: 'Social Gaming', filenamePrefix: 'event-invite-qr',
    formFields: [
      { name: 'inviteUrl', label: 'Invite URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'eventDate', label: 'Event Date', type: 'date' },
    ],
    encodeData: (d) => ['Event Invite QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.eventDate ? 'Event Date: ' + d.eventDate : ''), (d.inviteUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1177, name: 'Community Feedback QR', description: 'Gaming community survey link', icon: '💬',
    categoryId: 19, subcategory: 'Social Gaming', filenamePrefix: 'community-feedback-qr',
    formFields: [
      { name: 'feedbackUrl', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'topic', label: 'Topic', type: 'text', placeholder: 'Feedback topic' },
      { name: 'feedbackType', label: 'Feedback Type', type: 'select', options: [{ label: 'Bug Report', value: 'Bug Report' }, { label: 'Feature Request', value: 'Feature Request' }, { label: 'General', value: 'General' }, { label: 'Balance', value: 'Balance' }] },
    ],
    encodeData: (d) => ['Community Feedback QR', (d.topic ? 'Topic: ' + d.topic : ''), (d.feedbackType ? 'Feedback Type: ' + d.feedbackType : ''), (d.feedbackUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1178, name: 'Game Launch QR', description: 'Game launch and release link', icon: '🚀',
    categoryId: 19, subcategory: 'Promotion', filenamePrefix: 'game-launch-qr',
    formFields: [
      { name: 'launchUrl', label: 'Launch URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'launchDate', label: 'Launch Date', type: 'date' },
    ],
    encodeData: (d) => ['Game Launch QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.launchDate ? 'Launch Date: ' + d.launchDate : ''), (d.launchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1179, name: 'DLC QR', description: 'Game DLC and expansion link', icon: '📦',
    categoryId: 19, subcategory: 'Promotion', filenamePrefix: 'dlc-qr',
    formFields: [
      { name: 'dlcUrl', label: 'DLC URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'dlcName', label: 'DLC Name', type: 'text', placeholder: 'DLC name' },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
    ],
    encodeData: (d) => ['DLC QR', (d.dlcName ? 'DLC Name: ' + d.dlcName : ''), (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.dlcUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1180, name: 'Event Promotion QR', description: 'Gaming event promotion link', icon: '📢',
    categoryId: 19, subcategory: 'Promotion', filenamePrefix: 'event-promotion-qr',
    formFields: [
      { name: 'promoUrl', label: 'Promotion URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'eventType', label: 'Event Type', type: 'select', options: [{ label: 'Tournament', value: 'Tournament' }, { label: 'Convention', value: 'Convention' }, { label: 'Launch', value: 'Launch' }, { label: 'Stream', value: 'Stream' }, { label: 'Meetup', value: 'Meetup' }] },
    ],
    encodeData: (d) => ['Event Promotion QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.eventType ? 'Event Type: ' + d.eventType : ''), (d.promoUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1181, name: 'Gaming Offer QR', description: 'Gaming discount and deal link', icon: '💰',
    categoryId: 19, subcategory: 'Promotion', filenamePrefix: 'gaming-offer-qr',
    formFields: [
      { name: 'offerUrl', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameTitle', label: 'Game Title', type: 'text', placeholder: 'Game title' },
      { name: 'offerType', label: 'Offer Type', type: 'select', options: [{ label: 'Discount', value: 'Discount' }, { label: 'Bundle', value: 'Bundle' }, { label: 'Free', value: 'Free' }, { label: 'Seasonal', value: 'Seasonal' }] },
    ],
    encodeData: (d) => ['Gaming Offer QR', (d.gameTitle ? 'Game Title: ' + d.gameTitle : ''), (d.offerType ? 'Offer Type: ' + d.offerType : ''), (d.offerUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1182, name: 'Reward QR', description: 'Gaming reward and incentive link', icon: '🎁',
    categoryId: 19, subcategory: 'Promotion', filenamePrefix: 'reward-qr',
    formFields: [
      { name: 'rewardUrl', label: 'Reward URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rewardType', label: 'Reward Type', type: 'select', options: [{ label: 'In-Game Item', value: 'In-Game Item' }, { label: 'Currency', value: 'Currency' }, { label: 'Skin', value: 'Skin' }, { label: 'Battle Pass', value: 'Battle Pass' }, { label: 'Loot', value: 'Loot' }] },
    ],
    encodeData: (d) => ['Reward QR', (d.rewardType ? 'Reward Type: ' + d.rewardType : ''), (d.rewardUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1183, name: 'Gaming Store QR', description: 'Gaming store and shop link', icon: '🛒',
    categoryId: 19, subcategory: 'Merchandise', filenamePrefix: 'gaming-store-qr',
    formFields: [
      { name: 'storeUrl', label: 'Store URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'storeName', label: 'Store Name', type: 'text', placeholder: 'Store name' },
      { name: 'storeType', label: 'Store Type', type: 'select', options: [{ label: 'Official', value: 'Official' }, { label: 'Merch', value: 'Merch' }, { label: 'Digital', value: 'Digital' }, { label: 'Key Shop', value: 'Key Shop' }] },
    ],
    encodeData: (d) => ['Gaming Store QR', (d.storeName ? 'Store Name: ' + d.storeName : ''), (d.storeType ? 'Store Type: ' + d.storeType : ''), (d.storeUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1184, name: 'Merchandise QR', description: 'Gaming merchandise link', icon: '👕',
    categoryId: 19, subcategory: 'Merchandise', filenamePrefix: 'merchandise-qr',
    formFields: [
      { name: 'merchUrl', label: 'Merch URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brand', label: 'Brand', type: 'text', placeholder: 'Brand name' },
      { name: 'merchType', label: 'Merch Type', type: 'select', options: [{ label: 'Apparel', value: 'Apparel' }, { label: 'Collectibles', value: 'Collectibles' }, { label: 'Accessories', value: 'Accessories' }, { label: 'Art', value: 'Art' }] },
    ],
    encodeData: (d) => ['Merchandise QR', (d.brand ? 'Brand: ' + d.brand : ''), (d.merchType ? 'Merch Type: ' + d.merchType : ''), (d.merchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1185, name: 'Collectible QR', description: 'Gaming collectible item link', icon: '🏆',
    categoryId: 19, subcategory: 'Merchandise', filenamePrefix: 'collectible-qr',
    formFields: [
      { name: 'collectibleUrl', label: 'Collectible URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'itemName', label: 'Item Name', type: 'text', placeholder: 'Item name' },
      { name: 'itemType', label: 'Item Type', type: 'select', options: [{ label: 'Figure', value: 'Figure' }, { label: 'Card', value: 'Card' }, { label: 'Pin', value: 'Pin' }, { label: 'Limited Edition', value: 'Limited Edition' }, { label: 'NFT', value: 'NFT' }] },
    ],
    encodeData: (d) => ['Collectible QR', (d.itemName ? 'Item Name: ' + d.itemName : ''), (d.itemType ? 'Item Type: ' + d.itemType : ''), (d.collectibleUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1186, name: 'Tournament Analytics QR', description: 'Tournament performance analytics link', icon: '📊',
    categoryId: 19, subcategory: 'Analytics', filenamePrefix: 'tournament-analytics-qr',
    formFields: [
      { name: 'analyticsUrl', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tournamentName', label: 'Tournament Name', type: 'text', placeholder: 'Tournament name' },
      { name: 'metricType', label: 'Metric Type', type: 'select', options: [{ label: 'Viewership', value: 'Viewership' }, { label: 'Performance', value: 'Performance' }, { label: 'Engagement', value: 'Engagement' }, { label: 'Revenue', value: 'Revenue' }] },
    ],
    encodeData: (d) => ['Tournament Analytics QR', (d.tournamentName ? 'Tournament Name: ' + d.tournamentName : ''), (d.metricType ? 'Metric Type: ' + d.metricType : ''), (d.analyticsUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1187, name: 'Scan Analytics QR', description: 'QR scan analytics for gaming events', icon: '📈',
    categoryId: 19, subcategory: 'Analytics', filenamePrefix: 'scan-analytics-qr',
    formFields: [
      { name: 'analyticsUrl', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'dateRange', label: 'Date Range', type: 'select', options: [{ label: '7 Days', value: '7 Days' }, { label: '30 Days', value: '30 Days' }, { label: '90 Days', value: '90 Days' }] },
    ],
    encodeData: (d) => ['Scan Analytics QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.dateRange ? 'Date Range: ' + d.dateRange : ''), (d.analyticsUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1188, name: 'Event Engagement QR', description: 'Gaming event engagement reporting', icon: '💡',
    categoryId: 19, subcategory: 'Analytics', filenamePrefix: 'event-engagement-qr',
    formFields: [
      { name: 'engagementUrl', label: 'Engagement URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'metricType', label: 'Metric Type', type: 'select', options: [{ label: 'Attendance', value: 'Attendance' }, { label: 'Interaction', value: 'Interaction' }, { label: 'Social Shares', value: 'Social Shares' }, { label: 'Feedback', value: 'Feedback' }] },
    ],
    encodeData: (d) => ['Event Engagement QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.metricType ? 'Metric Type: ' + d.metricType : ''), (d.engagementUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1189, name: 'Dynamic Tournament QR', description: 'Dynamic editable tournament QR', icon: '🔄',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'dynamic-tournament-qr',
    formFields: [
      { name: 'tournamentUrl', label: 'Tournament URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tournamentName', label: 'Tournament Name', type: 'text', placeholder: 'Tournament name' },
      { name: 'updateType', label: 'Update Type', type: 'select', options: [{ label: 'Schedule', value: 'Schedule' }, { label: 'Results', value: 'Results' }, { label: 'Brackets', value: 'Brackets' }, { label: 'Live', value: 'Live' }] },
    ],
    encodeData: (d) => ['Dynamic Tournament QR', (d.tournamentName ? 'Tournament Name: ' + d.tournamentName : ''), (d.updateType ? 'Update Type: ' + d.updateType : ''), (d.tournamentUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1190, name: 'Smart Match QR', description: 'Smart matchmaking QR code', icon: '🧠',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'smart-match-qr',
    formFields: [
      { name: 'matchUrl', label: 'Match URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'game', label: 'Game', type: 'text', placeholder: 'Game title' },
      { name: 'matchType', label: 'Match Type', type: 'select', options: [{ label: 'Ranked', value: 'Ranked' }, { label: 'Casual', value: 'Casual' }, { label: 'Custom', value: 'Custom' }, { label: 'Tournament', value: 'Tournament' }] },
    ],
    encodeData: (d) => ['Smart Match QR', (d.game ? 'Game: ' + d.game : ''), (d.matchType ? 'Match Type: ' + d.matchType : ''), (d.matchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1191, name: 'Interactive Event QR', description: 'Interactive gaming event QR code', icon: '🎪',
    categoryId: 19, subcategory: 'Smart Gaming', filenamePrefix: 'interactive-event-qr',
    formFields: [
      { name: 'eventUrl', label: 'Event URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event name' },
      { name: 'interactionType', label: 'Interaction Type', type: 'select', options: [{ label: 'Poll', value: 'Poll' }, { label: 'Vote', value: 'Vote' }, { label: 'Prediction', value: 'Prediction' }, { label: 'Quiz', value: 'Quiz' }, { label: 'Check-in', value: 'Check-in' }] },
    ],
    encodeData: (d) => ['Interactive Event QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.interactionType ? 'Interaction Type: ' + d.interactionType : ''), (d.eventUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 329, name: 'Tourist Audio Guide', description: 'Audio guide for tourists', icon: '🎧',
    categoryId: 20, filenamePrefix: 'tourist-audio-guide',
    formFields: [
      { name: 'guide_url', label: 'Audio Guide URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.guide_url,
  },
{
    id: 330, name: 'City Walking Tour', description: 'Self-guided city walking tour', icon: '🚶',
    categoryId: 20, filenamePrefix: 'city-walking-tour',
    formFields: [
      { name: 'tour_url', label: 'Tour URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tour_url,
  },
{
    id: 331, name: 'Travel Insurance', description: 'Travel insurance policy link', icon: '🛡️',
    categoryId: 20, filenamePrefix: 'travel-insurance',
    formFields: [
      { name: 'policy_url', label: 'Policy URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.policy_url,
  },
{
    id: 332, name: 'Local Emergency Numbers', description: 'Local emergency contact numbers', icon: '🆘',
    categoryId: 20, filenamePrefix: 'local-emergency-numbers',
    formFields: [
      { name: 'info_url', label: 'Info URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.info_url,
  },
{
    id: 333, name: 'Language Phrasebook', description: 'Travel language phrasebook', icon: '🗣️',
    categoryId: 20, filenamePrefix: 'language-phrasebook',
    formFields: [
      { name: 'phrasebook_url', label: 'Phrasebook URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.phrasebook_url,
  },
{
    id: 334, name: 'Tour / Activity Booking', description: 'Book a tour or activity', icon: '🎯',
    categoryId: 20, filenamePrefix: 'tour-activity-booking',
    formFields: [
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.booking_url,
  },
{
    id: 335, name: 'Airport Terminal Map', description: 'Airport terminal map and info', icon: '✈️',
    categoryId: 20, filenamePrefix: 'airport-terminal-map',
    formFields: [
      { name: 'map_url', label: 'Map URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.map_url,
  },
{
    id: 336, name: 'Train / Bus Ticket', description: 'Train or bus ticket link', icon: '🚂',
    categoryId: 20, filenamePrefix: 'train-bus-ticket',
    formFields: [
      { name: 'ticket_url', label: 'Ticket URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.ticket_url,
  },

{
    id: 337, name: 'Amazon QR', description: 'Link to Amazon product or storefront', icon: '📦',
    categoryId: 21, filenamePrefix: 'amazon-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'amazon_url', label: 'Amazon URL', type: 'url', placeholder: 'https://amazon.com/dp/B0XXXXXXXX', required: true },
      { name: 'product_name', label: 'Product/Store Name', type: 'text', placeholder: 'My Product' },
    ],
    encodeData: (d) => ['Amazon QR', (d.product_name ? 'Product/Store Name: ' + d.product_name : ''), (d.amazon_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 338, name: 'Shopify QR', description: 'Link to Shopify store or product page', icon: '🟢',
    categoryId: 21, filenamePrefix: 'shopify-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'shopify_url', label: 'Shopify URL', type: 'url', placeholder: 'https://mystore.shopify.com/products/...', required: true },
      { name: 'store_name', label: 'Store Name', type: 'text', placeholder: 'My Shopify Store' },
    ],
    encodeData: (d) => ['Shopify QR', (d.store_name ? 'Store Name: ' + d.store_name : ''), (d.shopify_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 339, name: 'WooCommerce QR', description: 'Link to WooCommerce store or product', icon: '🟣',
    categoryId: 21, filenamePrefix: 'woocommerce-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'woo_url', label: 'WooCommerce URL', type: 'url', placeholder: 'https://mystore.com/product/...', required: true },
      { name: 'store_name', label: 'Store Name', type: 'text', placeholder: 'My Woo Store' },
    ],
    encodeData: (d) => ['WooCommerce QR', (d.store_name ? 'Store Name: ' + d.store_name : ''), (d.woo_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 340, name: 'Etsy QR', description: 'Link to Etsy shop or listing', icon: '🎨',
    categoryId: 21, filenamePrefix: 'etsy-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'etsy_url', label: 'Etsy URL', type: 'url', placeholder: 'https://etsy.com/listing/...', required: true },
      { name: 'shop_name', label: 'Shop Name', type: 'text', placeholder: 'My Etsy Shop' },
    ],
    encodeData: (d) => ['Etsy QR', (d.shop_name ? 'Shop Name: ' + d.shop_name : ''), (d.etsy_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 341, name: 'eBay QR', description: 'Link to eBay listing or store', icon: '🏷️',
    categoryId: 21, filenamePrefix: 'ebay-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'ebay_url', label: 'eBay URL', type: 'url', placeholder: 'https://ebay.com/itm/...', required: true },
      { name: 'item_name', label: 'Item Name', type: 'text', placeholder: 'Vintage Watch' },
    ],
    encodeData: (d) => ['eBay QR', (d.item_name ? 'Item Name: ' + d.item_name : ''), (d.ebay_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 342, name: 'Flipkart QR', description: 'Link to Flipkart product page', icon: '🛍️',
    categoryId: 21, filenamePrefix: 'flipkart-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'flipkart_url', label: 'Flipkart URL', type: 'url', placeholder: 'https://flipkart.com/p/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Smartphone' },
    ],
    encodeData: (d) => ['Flipkart QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.flipkart_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 343, name: 'Meesho QR', description: 'Link to Meesho product or supplier', icon: '📲',
    categoryId: 21, filenamePrefix: 'meesho-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'meesho_url', label: 'Meesho URL', type: 'url', placeholder: 'https://meesho.com/p/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Kurti Collection' },
    ],
    encodeData: (d) => ['Meesho QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.meesho_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 344, name: 'Alibaba QR', description: 'Link to Alibaba product or supplier page', icon: '🏭',
    categoryId: 21, filenamePrefix: 'alibaba-qr', subcategory: 'QR Platforms',
    formFields: [
      { name: 'alibaba_url', label: 'Alibaba URL', type: 'url', placeholder: 'https://alibaba.com/product/...', required: true },
      { name: 'supplier_name', label: 'Supplier Name', type: 'text', placeholder: 'Guangzhou Trading Co.' },
    ],
    encodeData: (d) => ['Alibaba QR', (d.supplier_name ? 'Supplier Name: ' + d.supplier_name : ''), (d.alibaba_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 345, name: 'Product QR', description: 'Link to a product details page', icon: '📦',
    categoryId: 21, filenamePrefix: 'product-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'product_url', label: 'Product URL', type: 'url', placeholder: 'https://mystore.com/product/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Wireless Headphones' },
      { name: 'price', label: 'Price', type: 'text', placeholder: '$49.99' },
    ],
    encodeData: (d) => ['Product QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.price ? 'Price: ' + d.price : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 346, name: 'Checkout QR', description: 'Direct link to checkout page', icon: '💳',
    categoryId: 21, filenamePrefix: 'checkout-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'checkout_url', label: 'Checkout URL', type: 'url', placeholder: 'https://mystore.com/checkout', required: true },
      { name: 'order_total', label: 'Order Total', type: 'text', placeholder: '$99.99' },
    ],
    encodeData: (d) => ['Checkout QR', (d.order_total ? 'Order Total: ' + d.order_total : ''), (d.checkout_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 347, name: 'Cart QR', description: 'Share a pre-filled shopping cart', icon: '🛒',
    categoryId: 21, filenamePrefix: 'cart-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'cart_url', label: 'Cart URL', type: 'url', placeholder: 'https://mystore.com/cart/...', required: true },
      { name: 'item_count', label: 'Items in Cart', type: 'text', placeholder: '3 items' },
    ],
    encodeData: (d) => ['Cart QR', (d.item_count ? 'Items in Cart: ' + d.item_count : ''), (d.cart_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 348, name: 'Affiliate QR', description: 'Affiliate or referral product link', icon: '🔗',
    categoryId: 21, filenamePrefix: 'affiliate-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'affiliate_url', label: 'Affiliate URL', type: 'url', placeholder: 'https://mystore.com/ref/abc123', required: true },
      { name: 'ref_code', label: 'Referral Code', type: 'text', placeholder: 'ABC123' },
    ],
    encodeData: (d) => ['Affiliate QR', (d.ref_code ? 'Referral Code: ' + d.ref_code : ''), (d.affiliate_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 349, name: 'Store QR', description: 'Link to online store homepage', icon: '🏪',
    categoryId: 21, filenamePrefix: 'store-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'store_url', label: 'Store URL', type: 'url', placeholder: 'https://mystore.com', required: true },
      { name: 'store_name', label: 'Store Name', type: 'text', placeholder: 'My Online Store' },
    ],
    encodeData: (d) => ['Store QR', (d.store_name ? 'Store Name: ' + d.store_name : ''), (d.store_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 350, name: 'Flash Sale QR', description: 'Link to time-limited flash sale', icon: '⚡',
    categoryId: 21, filenamePrefix: 'flash-sale-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'sale_url', label: 'Sale URL', type: 'url', placeholder: 'https://mystore.com/flash-sale', required: true },
      { name: 'ends', label: 'Sale Ends', type: 'datetime-local' },
      { name: 'discount', label: 'Discount', type: 'text', placeholder: 'Up to 60% off' },
    ],
    encodeData: (d) => ['Flash Sale QR', (d.ends ? 'Sale Ends: ' + d.ends : ''), (d.discount ? 'Discount: ' + d.discount : ''), (d.sale_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 351, name: 'Coupon QR', description: 'Redeem a coupon or promo code', icon: '🎟️',
    categoryId: 21, filenamePrefix: 'coupon-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'coupon_url', label: 'Coupon URL', type: 'url', placeholder: 'https://mystore.com/coupon', required: true },
      { name: 'promo_code', label: 'Promo Code', type: 'text', placeholder: 'SAVE20' },
      { name: 'expiry', label: 'Expires', type: 'date' },
    ],
    encodeData: (d) => ['Coupon QR', (d.promo_code ? 'Promo Code: ' + d.promo_code : ''), (d.expiry ? 'Expires: ' + d.expiry : ''), (d.coupon_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 352, name: 'Discount QR', description: 'Link to a discount or special offer', icon: '💰',
    categoryId: 21, filenamePrefix: 'discount-qr', subcategory: 'Shopping',
    formFields: [
      { name: 'discount_url', label: 'Discount URL', type: 'url', placeholder: 'https://mystore.com/discount', required: true },
      { name: 'offer_details', label: 'Offer Details', type: 'text', placeholder: 'Buy 1 Get 1 Free' },
    ],
    encodeData: (d) => ['Discount QR', (d.offer_details ? 'Offer Details: ' + d.offer_details : ''), (d.discount_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 353, name: 'Seller Profile QR', description: 'Link to seller profile or storefront', icon: '👤',
    categoryId: 21, filenamePrefix: 'seller-profile-qr', subcategory: 'Seller',
    formFields: [
      { name: 'profile_url', label: 'Seller Profile URL', type: 'url', placeholder: 'https://mystore.com/seller/profile', required: true },
      { name: 'seller_name', label: 'Seller Name', type: 'text', placeholder: 'John\'s Electronics' },
      { name: 'rating', label: 'Rating', type: 'text', placeholder: '4.8 ★' },
    ],
    encodeData: (d) => ['Seller Profile QR', (d.seller_name ? 'Seller Name: ' + d.seller_name : ''), (d.rating ? 'Rating: ' + d.rating : ''), (d.profile_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 354, name: 'Product Manual QR', description: 'Link to product manual or guide', icon: '📖',
    categoryId: 21, filenamePrefix: 'product-manual-qr', subcategory: 'Seller',
    formFields: [
      { name: 'manual_url', label: 'Manual URL', type: 'url', placeholder: 'https://mystore.com/manual/...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Smart Watch Pro' },
    ],
    encodeData: (d) => ['Product Manual QR', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.manual_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 355, name: 'Return QR', description: 'Initiate a product return or exchange', icon: '↩️',
    categoryId: 21, filenamePrefix: 'return-qr', subcategory: 'Seller',
    formFields: [
      { name: 'return_url', label: 'Return URL', type: 'url', placeholder: 'https://mystore.com/return', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
      { name: 'reason', label: 'Return Reason', type: 'select', options: [
        { label: 'Defective Product', value: 'defective' },
        { label: 'Wrong Item', value: 'wrong-item' },
        { label: 'Not as Described', value: 'not-as-described' },
        { label: 'Changed Mind', value: 'changed-mind' },
        { label: 'Other', value: 'other' },
      ]},
    ],
    encodeData: (d) => ['Return QR', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.reason ? 'Return Reason: ' + d.reason : ''), (d.return_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1202, name: 'Product Catalog', description: 'Link to product catalog or collection', icon: '📖',
    categoryId: 21, filenamePrefix: 'product-catalog', subcategory: 'Catalog & Pre-order',
    formFields: [
      { name: 'catalog_url', label: 'Catalog URL', type: 'url', placeholder: 'https://mystore.com/catalog', required: true },
      { name: 'collection_name', label: 'Collection Name', type: 'text', placeholder: 'Summer 2025 Collection' },
    ],
    encodeData: (d) => ['Product Catalog', (d.collection_name ? 'Collection Name: ' + d.collection_name : ''), (d.catalog_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1203, name: 'Pre-order Page', description: 'Link to product pre-order page', icon: '📦',
    categoryId: 21, filenamePrefix: 'pre-order', subcategory: 'Catalog & Pre-order',
    formFields: [
      { name: 'preorder_url', label: 'Pre-order URL', type: 'url', placeholder: 'https://mystore.com/preorder', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'New Arrival' },
    ],
    encodeData: (d) => ['Pre-order Page', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.preorder_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1204, name: 'Product Launch Page', description: 'New product launch announcement', icon: '🚀',
    categoryId: 21, filenamePrefix: 'product-launch', subcategory: 'Catalog & Pre-order',
    formFields: [
      { name: 'launch_url', label: 'Launch URL', type: 'url', placeholder: 'https://mystore.com/launch', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text' },
    ],
    encodeData: (d) => ['Product Launch Page', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.launch_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1205, name: 'Waitlist Signup', description: 'Join product waitlist', icon: '📋',
    categoryId: 21, filenamePrefix: 'waitlist-signup', subcategory: 'Catalog & Pre-order',
    formFields: [
      { name: 'waitlist_url', label: 'Waitlist URL', type: 'url', placeholder: 'https://mystore.com/waitlist', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Limited Edition Item' },
    ],
    encodeData: (d) => ['Waitlist Signup', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.waitlist_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1206, name: 'Deal of the Day', description: 'Link to daily deal offer', icon: '🔥',
    categoryId: 21, filenamePrefix: 'deal-of-day', subcategory: 'Deals & Offers',
    formFields: [
      { name: 'deal_url', label: 'Deal URL', type: 'url', placeholder: 'https://mystore.com/deal', required: true },
      { name: 'deal_details', label: 'Deal Details', type: 'text', placeholder: '50% off today only' },
    ],
    encodeData: (d) => ['Deal of the Day', (d.deal_details ? 'Deal Details: ' + d.deal_details : ''), (d.deal_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1207, name: 'Clearance Sale', description: 'Link to clearance sale page', icon: '🏷️',
    categoryId: 21, filenamePrefix: 'clearance-sale', subcategory: 'Deals & Offers',
    formFields: [
      { name: 'sale_url', label: 'Sale URL', type: 'url', placeholder: 'https://mystore.com/clearance', required: true },
      { name: 'discount', label: 'Discount', type: 'text', placeholder: 'Up to 70% off' },
    ],
    encodeData: (d) => ['Clearance Sale', (d.discount ? 'Discount: ' + d.discount : ''), (d.sale_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 604, name: 'BOGO Offer', description: 'Buy One Get One free deal link', icon: '🎁',
    categoryId: 21, filenamePrefix: 'bogo-offer', subcategory: 'Deals & Offers',
    formFields: [
      { name: 'offer_url', label: 'Offer URL', type: 'url', placeholder: 'https://mystore.com/bogo', required: true },
      { name: 'offer_details', label: 'Offer Details', type: 'text', placeholder: 'Buy 1 Get 1 Free' },
    ],
    encodeData: (d) => ['BOGO Offer', (d.offer_details ? 'Offer Details: ' + d.offer_details : ''), (d.offer_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 605, name: 'Bundle Deal', description: 'Product bundle or combo offer', icon: '📦',
    categoryId: 21, filenamePrefix: 'bundle-deal', subcategory: 'Deals & Offers',
    formFields: [
      { name: 'bundle_url', label: 'Bundle URL', type: 'url', placeholder: 'https://mystore.com/bundle', required: true },
      { name: 'bundle_items', label: 'Bundle Items', type: 'text', placeholder: 'Shirt + Pants + Belt' },
    ],
    encodeData: (d) => ['Bundle Deal', (d.bundle_items ? 'Bundle Items: ' + d.bundle_items : ''), (d.bundle_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 606, name: 'Group Buy Deal', description: 'Group purchase for discount', icon: '👥',
    categoryId: 21, filenamePrefix: 'group-buy', subcategory: 'Deals & Offers',
    formFields: [
      { name: 'group_url', label: 'Group Buy URL', type: 'url', placeholder: 'https://mystore.com/group-buy', required: true },
      { name: 'min_buyers', label: 'Min. Buyers', type: 'text', placeholder: '5 buyers needed' },
    ],
    encodeData: (d) => ['Group Buy Deal', (d.min_buyers ? 'Min. Buyers: ' + d.min_buyers : ''), (d.group_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 607, name: 'Subscription Signup', description: 'Subscribe to product or service', icon: '🔄',
    categoryId: 21, filenamePrefix: 'subscription-signup', subcategory: 'Deals & Offers',
    formFields: [
      { name: 'signup_url', label: 'Signup URL', type: 'url', placeholder: 'https://mystore.com/subscribe', required: true },
      { name: 'plan_name', label: 'Plan Name', type: 'text', placeholder: 'Monthly Box' },
    ],
    encodeData: (d) => ['Subscription Signup', (d.plan_name ? 'Plan Name: ' + d.plan_name : ''), (d.signup_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 608, name: 'Order Invoice', description: 'Link to order invoice', icon: '🧾',
    categoryId: 21, filenamePrefix: 'order-invoice', subcategory: 'Orders & Delivery',
    formFields: [
      { name: 'invoice_url', label: 'Invoice URL', type: 'url', placeholder: 'https://mystore.com/invoice', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
    ],
    encodeData: (d) => ['Order Invoice', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.invoice_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 609, name: 'Digital Receipt', description: 'Digital purchase receipt link', icon: '🧾',
    categoryId: 21, filenamePrefix: 'digital-receipt', subcategory: 'Orders & Delivery',
    formFields: [
      { name: 'receipt_url', label: 'Receipt URL', type: 'url', placeholder: 'https://mystore.com/receipt', required: true },
      { name: 'order_id', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
    ],
    encodeData: (d) => ['Digital Receipt', (d.order_id ? 'Order ID: ' + d.order_id : ''), (d.receipt_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 610, name: 'Shipping Calculator', description: 'Calculate shipping costs', icon: '🚚',
    categoryId: 21, filenamePrefix: 'shipping-calculator', subcategory: 'Orders & Delivery',
    formFields: [
      { name: 'calculator_url', label: 'Calculator URL', type: 'url', placeholder: 'https://mystore.com/shipping', required: true },
      { name: 'destination', label: 'Destination', type: 'text', placeholder: 'New York, NY' },
    ],
    encodeData: (d) => ['Shipping Calculator', (d.destination ? 'Destination: ' + d.destination : ''), (d.calculator_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 611, name: 'Gift Wrapping Service', description: 'Add gift wrapping to order', icon: '🎁',
    categoryId: 21, filenamePrefix: 'gift-wrapping', subcategory: 'Orders & Delivery',
    formFields: [
      { name: 'service_url', label: 'Service URL', type: 'url', placeholder: 'https://mystore.com/gift-wrap', required: true },
    ],
    encodeData: (d) => d.service_url,
  },
{
    id: 612, name: 'Digital Product Download', description: 'Download digital product', icon: '💾',
    categoryId: 21, filenamePrefix: 'digital-download', subcategory: 'Orders & Delivery',
    formFields: [
      { name: 'download_url', label: 'Download URL', type: 'url', placeholder: 'https://mystore.com/download', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'E-Book PDF' },
    ],
    encodeData: (d) => ['Digital Product Download', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.download_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 613, name: 'Product Registration', description: 'Register purchased product', icon: '✅',
    categoryId: 21, filenamePrefix: 'product-registration', subcategory: 'Orders & Delivery',
    formFields: [
      { name: 'registration_url', label: 'Registration URL', type: 'url', placeholder: 'https://mystore.com/register', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Smart Watch Pro' },
      { name: 'serial_number', label: 'Serial Number', type: 'text', placeholder: 'SN-XXXXXX' },
    ],
    encodeData: (d) => ['Product Registration', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.serial_number ? 'Serial Number: ' + d.serial_number : ''), (d.registration_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 614, name: 'Back in Stock Alert', description: 'Get notified when product is back', icon: '🔔',
    categoryId: 21, filenamePrefix: 'back-in-stock', subcategory: 'Alerts',
    formFields: [
      { name: 'product_url', label: 'Product URL', type: 'url', placeholder: 'https://mystore.com/product', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text', placeholder: 'Sold-out Sneakers' },
    ],
    encodeData: (d) => ['Back in Stock Alert', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 615, name: 'Price Drop Alert', description: 'Get notified on price drop', icon: '📉',
    categoryId: 21, filenamePrefix: 'price-drop-alert', subcategory: 'Alerts',
    formFields: [
      { name: 'product_url', label: 'Product URL', type: 'url', placeholder: 'https://mystore.com/product', required: true },
      { name: 'current_price', label: 'Current Price', type: 'text', placeholder: '$49.99' },
      { name: 'target_price', label: 'Target Price', type: 'text', placeholder: '$29.99' },
    ],
    encodeData: (d) => ['Price Drop Alert', (d.current_price ? 'Current Price: ' + d.current_price : ''), (d.target_price ? 'Target Price: ' + d.target_price : ''), (d.product_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 616, name: 'Store Credit', description: 'Store credit or gift balance link', icon: '💰',
    categoryId: 21, filenamePrefix: 'store-credit', subcategory: 'Store & Live',
    formFields: [
      { name: 'credit_url', label: 'Credit URL', type: 'url', placeholder: 'https://mystore.com/credit', required: true },
      { name: 'amount', label: 'Amount', type: 'text', placeholder: '$25.00' },
    ],
    encodeData: (d) => ['Store Credit', (d.amount ? 'Amount: ' + d.amount : ''), (d.credit_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 617, name: 'Store App Download', description: 'Download store mobile app', icon: '📱',
    categoryId: 21, filenamePrefix: 'store-app', subcategory: 'Store & Live',
    formFields: [
      { name: 'app_url', label: 'App Download URL', type: 'url', placeholder: 'https://mystore.com/app', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: [
        { label: 'iOS App Store', value: 'ios' },
        { label: 'Google Play', value: 'android' },
        { label: 'Both', value: 'both' },
      ]},
    ],
    encodeData: (d) => ['Store App Download', (d.platform ? 'Platform: ' + d.platform : ''), (d.app_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 618, name: 'Live Shopping Event', description: 'Join live shopping stream', icon: '📺',
    categoryId: 21, filenamePrefix: 'live-shopping', subcategory: 'Store & Live',
    formFields: [
      { name: 'live_url', label: 'Live Stream URL', type: 'url', placeholder: 'https://mystore.com/live', required: true },
      { name: 'event_name', label: 'Event Name', type: 'text', placeholder: 'Flash Sale Live!' },
      { name: 'event_time', label: 'Event Time', type: 'datetime-local' },
    ],
    encodeData: (d) => ['Live Shopping Event', (d.event_name ? 'Event Name: ' + d.event_name : ''), (d.event_time ? 'Event Time: ' + d.event_time : ''), (d.live_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 619, name: 'Wholesale Inquiry', description: 'Wholesale or bulk purchase inquiry', icon: '🏭',
    categoryId: 21, filenamePrefix: 'wholesale-inquiry', subcategory: 'Seller',
    formFields: [
      { name: 'inquiry_url', label: 'Inquiry URL', type: 'url', placeholder: 'https://mystore.com/wholesale', required: true },
      { name: 'min_order', label: 'Min. Order Qty', type: 'text', placeholder: '50 units' },
    ],
    encodeData: (d) => ['Wholesale Inquiry', (d.min_order ? 'Min. Order Qty: ' + d.min_order : ''), (d.inquiry_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 362, name: 'Apple Calendar', description: 'Add event to Apple Calendar (iCal)', icon: '🍎',
    categoryId: 22, filenamePrefix: 'apple-calendar',
    formFields: [
      { name: 'title', label: 'Event Title', type: 'text', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'start_time', label: 'Start Time', type: 'time', required: true },
      { name: 'end_date', label: 'End Date', type: 'date' },
      { name: 'end_time', label: 'End Time', type: 'time' },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
    encodeData: (d) => { const ds = d.start_date?.replace(/-/g,'')+'T'+(d.start_time?.replace(':','')||'0000')+'00'; const de = (d.end_date?.replace(/-/g,'')||d.start_date?.replace(/-/g,''))+'T'+(d.end_time?.replace(':','')||d.start_time?.replace(':','')||'0100')+'00'; return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//QREndless//EN','BEGIN:VEVENT','SUMMARY:'+d.title,'DTSTART:'+ds,'DTEND:'+de,d.location?'LOCATION:'+d.location:'',d.description?'DESCRIPTION:'+d.description.replace(/\n/g,'\\n'):'','END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\n'); },
  },
{
    id: 363, name: 'Yahoo Calendar', description: 'Add event to Yahoo Calendar', icon: '🟣',
    categoryId: 22, filenamePrefix: 'yahoo-calendar',
    formFields: [
      { name: 'title', label: 'Event Title', type: 'text', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'start_time', label: 'Start Time', type: 'time', required: true },
      { name: 'duration', label: 'Duration (hours)', type: 'number', defaultValue: '1', min: 1, max: 24 },
      { name: 'location', label: 'Location', type: 'text' },
      { name: 'description', label: 'Details', type: 'textarea' },
    ],
    encodeData: (d) => { const ds = d.start_date?.replace(/-/g,'')+'T'+(d.start_time?.replace(':','')||'0000')+'00'; return buildUrl('https://calendar.yahoo.com/', { title: d.title, st: ds, dur: d.duration || '0100', location: d.location, desc: d.description }); },
  },
{
    id: 364, name: 'Meeting Scheduler', description: 'Link to meeting scheduling tool', icon: '🤝',
    categoryId: 22, filenamePrefix: 'meeting-scheduler',
    formFields: [
      { name: 'scheduler_url', label: 'Scheduler URL', type: 'url', placeholder: 'https://calendly.com/...', required: true },
    ],
    encodeData: (d) => d.scheduler_url,
  },
{
    id: 365, name: 'Appointment Reminder', description: 'QR for appointment reminder', icon: '⏰',
    categoryId: 22, filenamePrefix: 'appointment-reminder',
    formFields: [
      { name: 'title', label: 'Appointment', type: 'text', placeholder: 'Dentist Checkup', required: true },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'time', label: 'Time', type: 'time', required: true },
      { name: 'location', label: 'Location', type: 'text' },
    ],
    encodeData: (d) => 'Reminder: ' + d.title + ' on ' + d.date + ' at ' + d.time + (d.location ? ' | ' + d.location : ''),
  },
{
    id: 366, name: 'Recurring Event', description: 'Set up a recurring event', icon: '🔁',
    categoryId: 22, filenamePrefix: 'recurring-event',
    formFields: [
      { name: 'title', label: 'Event Title', type: 'text', required: true },
      { name: 'start_date', label: 'Start Date', type: 'date', required: true },
      { name: 'start_time', label: 'Time', type: 'time', required: true },
      { name: 'frequency', label: 'Frequency', type: 'select', defaultValue: 'weekly', options: [{ label: 'Daily', value: 'daily' }, { label: 'Weekly', value: 'weekly' }, { label: 'Monthly', value: 'monthly' }, { label: 'Yearly', value: 'yearly' }] },
      { name: 'location', label: 'Location', type: 'text' },
    ],
    encodeData: (d) => { const ds = d.start_date?.replace(/-/g,'')+'T'+(d.start_time?.replace(':','')||'0000')+'00'; const rr = { daily:'FREQ=DAILY',weekly:'FREQ=WEEKLY',monthly:'FREQ=MONTHLY',yearly:'FREQ=YEARLY' }[d.frequency]||'FREQ=WEEKLY'; return ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','SUMMARY:'+d.title,'DTSTART:'+ds,'RRULE:'+rr,d.location?'LOCATION:'+d.location:'','END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\n'); },
  },
{
    id: 367, name: 'Availability Share', description: 'Share your free/busy availability', icon: '📅',
    categoryId: 22, filenamePrefix: 'availability-share',
    formFields: [
      { name: 'availability_url', label: 'Availability URL', type: 'url', placeholder: 'https://calendly.com/...', required: true },
    ],
    encodeData: (d) => d.availability_url,
  },
{
    id: 368, name: 'Booking Page', description: 'Link to online booking page', icon: '📋',
    categoryId: 22, filenamePrefix: 'booking-page',
    formFields: [
      { name: 'booking_url', label: 'Booking URL', type: 'url', placeholder: 'https://book.app/...', required: true },
    ],
    encodeData: (d) => d.booking_url,
  },
{
    id: 369, name: 'Class Schedule', description: 'Link to class or course schedule', icon: '📚',
    categoryId: 22, filenamePrefix: 'class-schedule',
    formFields: [
      { name: 'schedule_url', label: 'Schedule URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'class_name', label: 'Class Name', type: 'text' },
    ],
    encodeData: (d) => ['Class Schedule', (d.class_name ? 'Class Name: ' + d.class_name : ''), (d.schedule_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 370, name: 'Shift Roster', description: 'Work shift schedule link', icon: '👷',
    categoryId: 22, filenamePrefix: 'shift-roster',
    formFields: [
      { name: 'roster_url', label: 'Roster URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.roster_url,
  },
{
    id: 371, name: 'Holiday Calendar', description: 'Public holiday calendar link', icon: '🎄',
    categoryId: 22, filenamePrefix: 'holiday-calendar',
    formFields: [
      { name: 'calendar_url', label: 'Calendar URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'year', label: 'Year', type: 'text', placeholder: '2025' },
    ],
    encodeData: (d) => ['Holiday Calendar', (d.year ? 'Year: ' + d.year : ''), (d.calendar_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 372, name: 'Event Countdown', description: 'Countdown to an upcoming event', icon: '⏳',
    categoryId: 22, filenamePrefix: 'event-countdown',
    formFields: [
      { name: 'event_name', label: 'Event Name', type: 'text', required: true },
      { name: 'target_date', label: 'Target Date', type: 'date', required: true },
      { name: 'countdown_url', label: 'Countdown Page URL', type: 'url' },
    ],
    encodeData: (d) => ['Event Countdown', d.event_name ? 'Event: ' + d.event_name : '', d.target_date ? 'Date: ' + d.target_date : '', d.countdown_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 373, name: 'Deadline Tracker', description: 'Track important deadlines', icon: '🎯',
    categoryId: 22, filenamePrefix: 'deadline-tracker',
    formFields: [
      { name: 'deadline_name', label: 'Deadline', type: 'text', required: true },
      { name: 'due_date', label: 'Due Date', type: 'date', required: true },
      { name: 'tracker_url', label: 'Tracker URL', type: 'url' },
    ],
    encodeData: (d) => ['Deadline Tracker', d.deadline_name ? 'Deadline: ' + d.deadline_name : '', d.due_date ? 'Due Date: ' + d.due_date : '', d.tracker_url || ''].filter(Boolean).join(' | '),
  },
{
    id: 374, name: 'Sprint Planner', description: 'Link to sprint or iteration plan', icon: '🏃',
    categoryId: 22, filenamePrefix: 'sprint-planner',
    formFields: [
      { name: 'sprint_url', label: 'Sprint Board URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'sprint_name', label: 'Sprint Name', type: 'text', placeholder: 'Sprint 12' },
    ],
    encodeData: (d) => ['Sprint Planner', (d.sprint_name ? 'Sprint Name: ' + d.sprint_name : ''), (d.sprint_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 375, name: 'Daily Planner', description: 'Link to daily planner or schedule', icon: '📝',
    categoryId: 22, filenamePrefix: 'daily-planner',
    formFields: [
      { name: 'planner_url', label: 'Planner URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.planner_url,
  },
{
    id: 376, name: 'Weekly Schedule', description: 'Link to weekly schedule view', icon: '🗓️',
    categoryId: 22, filenamePrefix: 'weekly-schedule',
    formFields: [
      { name: 'schedule_url', label: 'Schedule URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.schedule_url,
  },
{
    id: 377, name: 'Time Zone Converter', description: 'Link to time zone converter', icon: '🌍',
    categoryId: 22, filenamePrefix: 'timezone-converter',
    formFields: [
      { name: 'converter_url', label: 'Converter URL', type: 'url', placeholder: 'https://timeanddate.com/worldclock/converter.html', required: true },
    ],
    encodeData: (d) => d.converter_url,
  },
{
    id: 378, name: 'Calendar Subscribe', description: 'Subscribe to a shared calendar', icon: '📅',
    categoryId: 22, filenamePrefix: 'calendar-subscribe',
    formFields: [
      { name: 'ics_url', label: 'ICS Calendar URL', type: 'url', placeholder: 'https://calendar.google.com/calendar/ical/...', required: true },
    ],
    encodeData: (d) => d.ics_url,
  },
{
    id: 379, name: 'Conference Schedule', description: 'Link to conference agenda', icon: '🎤',
    categoryId: 22, filenamePrefix: 'conference-schedule',
    formFields: [
      { name: 'agenda_url', label: 'Agenda URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'conference_name', label: 'Conference', type: 'text' },
    ],
    encodeData: (d) => ['Conference Schedule', (d.conference_name ? 'Conference: ' + d.conference_name : ''), (d.agenda_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 380, name: 'Google Sheets', description: 'Link to Google Sheets spreadsheet', icon: '📊',
    categoryId: 23, filenamePrefix: 'google-sheets',
    formFields: [
      { name: 'sheet_url', label: 'Sheets URL', type: 'url', placeholder: 'https://docs.google.com/spreadsheets/d/...', required: true },
    ],
    encodeData: (d) => d.sheet_url,
  },
{
    id: 381, name: 'Google Docs', description: 'Link to Google Docs document', icon: '📄',
    categoryId: 23, filenamePrefix: 'google-docs',
    formFields: [
      { name: 'doc_url', label: 'Doc URL', type: 'url', placeholder: 'https://docs.google.com/document/d/...', required: true },
    ],
    encodeData: (d) => d.doc_url,
  },
{
    id: 382, name: 'Google Slides', description: 'Link to Google Slides presentation', icon: '📽️',
    categoryId: 23, filenamePrefix: 'google-slides',
    formFields: [
      { name: 'slides_url', label: 'Slides URL', type: 'url', placeholder: 'https://docs.google.com/presentation/d/...', required: true },
    ],
    encodeData: (d) => d.slides_url,
  },
{
    id: 383, name: 'Microsoft Excel Online', description: 'Link to Excel Online workbook', icon: '📊',
    categoryId: 23, filenamePrefix: 'excel-online',
    formFields: [
      { name: 'excel_url', label: 'Excel URL', type: 'url', placeholder: 'https://onedrive.live.com/...', required: true },
    ],
    encodeData: (d) => d.excel_url,
  },
{
    id: 384, name: 'Microsoft Word Online', description: 'Link to Word Online document', icon: '📝',
    categoryId: 23, filenamePrefix: 'word-online',
    formFields: [
      { name: 'word_url', label: 'Word URL', type: 'url', placeholder: 'https://onedrive.live.com/...', required: true },
    ],
    encodeData: (d) => d.word_url,
  },
{
    id: 385, name: 'Microsoft PowerPoint', description: 'Link to PowerPoint Online', icon: '📽️',
    categoryId: 23, filenamePrefix: 'powerpoint-online',
    formFields: [
      { name: 'ppt_url', label: 'PowerPoint URL', type: 'url', placeholder: 'https://onedrive.live.com/...', required: true },
    ],
    encodeData: (d) => d.ppt_url,
  },
{
    id: 386, name: 'Microsoft Forms', description: 'Link to Microsoft Forms survey', icon: '📋',
    categoryId: 23, filenamePrefix: 'microsoft-forms',
    formFields: [
      { name: 'form_url', label: 'Forms URL', type: 'url', placeholder: 'https://forms.office.com/...', required: true },
    ],
    encodeData: (d) => d.form_url,
  },
{
    id: 387, name: 'OneDrive Share', description: 'Link to OneDrive shared file', icon: '☁️',
    categoryId: 23, filenamePrefix: 'onedrive-share',
    formFields: [
      { name: 'share_url', label: 'OneDrive URL', type: 'url', placeholder: 'https://onedrive.live.com/...', required: true },
    ],
    encodeData: (d) => d.share_url,
  },
{
    id: 388, name: 'Google Drive Share', description: 'Link to Google Drive file or folder', icon: '📁',
    categoryId: 23, filenamePrefix: 'google-drive-share',
    formFields: [
      { name: 'drive_url', label: 'Drive URL', type: 'url', placeholder: 'https://drive.google.com/...', required: true },
    ],
    encodeData: (d) => d.drive_url,
  },
{
    id: 389, name: 'Dropbox Share', description: 'Link to Dropbox shared file', icon: '📦',
    categoryId: 23, filenamePrefix: 'dropbox-share',
    formFields: [
      { name: 'dropbox_url', label: 'Dropbox URL', type: 'url', placeholder: 'https://dropbox.com/s/...', required: true },
    ],
    encodeData: (d) => d.dropbox_url,
  },
{
    id: 390, name: 'Notion Page', description: 'Link to Notion page or database', icon: '📝',
    categoryId: 23, filenamePrefix: 'notion-page',
    formFields: [
      { name: 'notion_url', label: 'Notion URL', type: 'url', placeholder: 'https://notion.so/...', required: true },
    ],
    encodeData: (d) => d.notion_url,
  },
{
    id: 391, name: 'Trello Board', description: 'Link to Trello board or card', icon: '📋',
    categoryId: 23, filenamePrefix: 'trello-board',
    formFields: [
      { name: 'trello_url', label: 'Trello URL', type: 'url', placeholder: 'https://trello.com/b/...', required: true },
    ],
    encodeData: (d) => d.trello_url,
  },
{
    id: 392, name: 'Asana Project', description: 'Link to Asana project or task', icon: '✅',
    categoryId: 23, filenamePrefix: 'asana-project',
    formFields: [
      { name: 'asana_url', label: 'Asana URL', type: 'url', placeholder: 'https://app.asana.com/...', required: true },
    ],
    encodeData: (d) => d.asana_url,
  },
{
    id: 393, name: 'Monday.com Board', description: 'Link to Monday.com board', icon: '📊',
    categoryId: 23, filenamePrefix: 'monday-board',
    formFields: [
      { name: 'monday_url', label: 'Monday.com URL', type: 'url', placeholder: 'https://monday.com/...', required: true },
    ],
    encodeData: (d) => d.monday_url,
  },
{
    id: 394, name: 'ClickUp Task', description: 'Link to ClickUp task or project', icon: '🎯',
    categoryId: 23, filenamePrefix: 'clickup-task',
    formFields: [
      { name: 'clickup_url', label: 'ClickUp URL', type: 'url', placeholder: 'https://app.clickup.com/...', required: true },
    ],
    encodeData: (d) => d.clickup_url,
  },
{
    id: 395, name: 'Airtable Base', description: 'Link to Airtable base or view', icon: '🗃️',
    categoryId: 23, filenamePrefix: 'airtable-base',
    formFields: [
      { name: 'airtable_url', label: 'Airtable URL', type: 'url', placeholder: 'https://airtable.com/...', required: true },
    ],
    encodeData: (d) => d.airtable_url,
  },
{
    id: 396, name: 'Jira Ticket', description: 'Link to Jira issue or board', icon: '🐞',
    categoryId: 23, filenamePrefix: 'jira-ticket',
    formFields: [
      { name: 'jira_url', label: 'Jira URL', type: 'url', placeholder: 'https://yourcompany.atlassian.net/...', required: true },
    ],
    encodeData: (d) => d.jira_url,
  },
{
    id: 397, name: 'Confluence Page', description: 'Link to Confluence wiki page', icon: '📖',
    categoryId: 23, filenamePrefix: 'confluence-page',
    formFields: [
      { name: 'confluence_url', label: 'Confluence URL', type: 'url', placeholder: 'https://yourcompany.atlassian.net/wiki/...', required: true },
    ],
    encodeData: (d) => d.confluence_url,
  },
{
    id: 398, name: 'SharePoint Link', description: 'Link to SharePoint site or doc', icon: '🏢',
    categoryId: 23, filenamePrefix: 'sharepoint-link',
    formFields: [
      { name: 'sharepoint_url', label: 'SharePoint URL', type: 'url', placeholder: 'https://yourcompany.sharepoint.com/...', required: true },
    ],
    encodeData: (d) => d.sharepoint_url,
  },
{
    id: 399, name: 'Coda Document', description: 'Link to Coda document', icon: '📄',
    categoryId: 23, filenamePrefix: 'coda-document',
    formFields: [
      { name: 'coda_url', label: 'Coda URL', type: 'url', placeholder: 'https://coda.io/d/...', required: true },
    ],
    encodeData: (d) => d.coda_url,
  },
{
    id: 400, name: 'Figma Design', description: 'Link to Figma design file', icon: '🎨',
    categoryId: 23, filenamePrefix: 'figma-design',
    formFields: [
      { name: 'figma_url', label: 'Figma URL', type: 'url', placeholder: 'https://figma.com/file/...', required: true },
    ],
    encodeData: (d) => d.figma_url,
  },
{
    id: 401, name: 'Canva Design Link', description: 'Link to Canva design or template', icon: '🖌️',
    categoryId: 23, filenamePrefix: 'canva-design',
    formFields: [
      { name: 'canva_url', label: 'Canva URL', type: 'url', placeholder: 'https://canva.com/design/...', required: true },
    ],
    encodeData: (d) => d.canva_url,
  },
{
    id: 402, name: 'Miro Board', description: 'Link to Miro collaborative board', icon: '🔷',
    categoryId: 23, filenamePrefix: 'miro-board',
    formFields: [
      { name: 'miro_url', label: 'Miro URL', type: 'url', placeholder: 'https://miro.com/...', required: true },
    ],
    encodeData: (d) => d.miro_url,
  },
{
    id: 403, name: 'Zapier Workflow', description: 'Link to Zapier automation', icon: '⚡',
    categoryId: 23, filenamePrefix: 'zapier-workflow',
    formFields: [
      { name: 'zapier_url', label: 'Zapier URL', type: 'url', placeholder: 'https://zapier.com/...', required: true },
    ],
    encodeData: (d) => d.zapier_url,
  },
{
    id: 404, name: 'Template Gallery', description: 'Link to document template gallery', icon: '📑',
    categoryId: 23, filenamePrefix: 'template-gallery',
    formFields: [
      { name: 'gallery_url', label: 'Gallery URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.gallery_url,
  },

{
    id: 405, name: 'Brand Guidelines', description: 'Link to brand guidelines page', icon: '📖',
    categoryId: 24, filenamePrefix: 'brand-guidelines',
    formFields: [
      { name: 'guidelines_url', label: 'Guidelines URL', type: 'url', placeholder: 'https://brand.example.com', required: true },
    ],
    encodeData: (d) => d.guidelines_url,
  },
{
    id: 406, name: 'Logo Download', description: 'Download brand logo files', icon: '🖼️',
    categoryId: 24, filenamePrefix: 'logo-download',
    formFields: [
      { name: 'logo_url', label: 'Logo Download URL', type: 'url', placeholder: 'https://brand.example.com/logo', required: true },
    ],
    encodeData: (d) => d.logo_url,
  },
{
    id: 408, name: 'Brand Color Palette', description: 'Official brand colors reference', icon: '🎨',
    categoryId: 24, filenamePrefix: 'brand-color-palette',
    formFields: [
      { name: 'palette_url', label: 'Color Palette URL', type: 'url', placeholder: 'https://brand.example.com/colors', required: true },
      { name: 'primary_color', label: 'Primary Color', type: 'color' },
      { name: 'secondary_color', label: 'Secondary Color', type: 'color' },
    ],
    encodeData: (d) => ['Brand Color Palette', (d.primary_color ? 'Primary Color: ' + d.primary_color : ''), (d.secondary_color ? 'Secondary Color: ' + d.secondary_color : ''), (d.palette_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 409, name: 'Brand Typography', description: 'Brand font and typography guide', icon: '🔤',
    categoryId: 24, filenamePrefix: 'brand-typography',
    formFields: [
      { name: 'typo_url', label: 'Typography Guide URL', type: 'url', placeholder: 'https://brand.example.com/fonts', required: true },
    ],
    encodeData: (d) => d.typo_url,
  },
{
    id: 410, name: 'Brand Assets Kit', description: 'Download complete brand assets', icon: '📁',
    categoryId: 24, filenamePrefix: 'brand-assets-kit',
    formFields: [
      { name: 'kit_url', label: 'Assets Kit URL', type: 'url', placeholder: 'https://brand.example.com/assets', required: true },
    ],
    encodeData: (d) => d.kit_url,
  },
{
    id: 411, name: 'Favicon & App Icon', description: 'Download favicon and app icons', icon: '⭐',
    categoryId: 24, filenamePrefix: 'favicon-app-icon',
    formFields: [
      { name: 'icon_url', label: 'Icon Download URL', type: 'url', placeholder: 'https://brand.example.com/icons', required: true },
    ],
    encodeData: (d) => d.icon_url,
  },
{
    id: 412, name: 'Brand Voice Guide', description: 'Brand tone and voice reference', icon: '🗣️',
    categoryId: 24, filenamePrefix: 'brand-voice-guide',
    formFields: [
      { name: 'voice_url', label: 'Voice Guide URL', type: 'url', placeholder: 'https://brand.example.com/voice', required: true },
    ],
    encodeData: (d) => d.voice_url,
  },
{
    id: 413, name: 'Brand Story', description: 'Brand story and mission page', icon: '📖',
    categoryId: 24, filenamePrefix: 'brand-story',
    formFields: [
      { name: 'story_url', label: 'Story URL', type: 'url', placeholder: 'https://brand.example.com/story', required: true },
    ],
    encodeData: (d) => d.story_url,
  },
{
    id: 414, name: 'Brand Video', description: 'Brand intro or promo video link', icon: '🎬',
    categoryId: 24, filenamePrefix: 'brand-video',
    formFields: [
      { name: 'video_url', label: 'Video URL', type: 'url', placeholder: 'https://youtube.com/watch?v=...', required: true },
    ],
    encodeData: (d) => d.video_url,
  },
{
    id: 415, name: 'Brand Social Kit', description: 'Social media templates and assets', icon: '📱',
    categoryId: 24, filenamePrefix: 'brand-social-kit',
    formFields: [
      { name: 'social_url', label: 'Social Kit URL', type: 'url', placeholder: 'https://brand.example.com/social', required: true },
    ],
    encodeData: (d) => d.social_url,
  },
{
    id: 416, name: 'Logo Usage Rules', description: 'Logo usage and placement rules', icon: '📐',
    categoryId: 24, filenamePrefix: 'logo-usage-rules',
    formFields: [
      { name: 'rules_url', label: 'Usage Rules URL', type: 'url', placeholder: 'https://brand.example.com/logo-rules', required: true },
    ],
    encodeData: (d) => d.rules_url,
  },
{
    id: 417, name: 'Brand Template', description: 'Download branded templates', icon: '📑',
    categoryId: 24, filenamePrefix: 'brand-template',
    formFields: [
      { name: 'template_url', label: 'Template URL', type: 'url', placeholder: 'https://brand.example.com/templates', required: true },
    ],
    encodeData: (d) => d.template_url,
  },
{
    id: 418, name: 'Co-branding Guide', description: 'Co-branding partnership guidelines', icon: '🤝',
    categoryId: 24, filenamePrefix: 'co-branding-guide',
    formFields: [
      { name: 'cobrand_url', label: 'Co-branding URL', type: 'url', placeholder: 'https://brand.example.com/co-branding', required: true },
    ],
    encodeData: (d) => d.cobrand_url,
  },
{
    id: 419, name: 'Brand Merch Store', description: 'Brand merchandise store link', icon: '👕',
    categoryId: 24, filenamePrefix: 'brand-merch-store',
    formFields: [
      { name: 'merch_url', label: 'Merch Store URL', type: 'url', placeholder: 'https://store.brand.com', required: true },
    ],
    encodeData: (d) => d.merch_url,
  },

{
    id: 420, name: 'YouTube Music', description: 'Link to YouTube Music track or artist', icon: '🎵',
    categoryId: 25, filenamePrefix: 'youtube-music',
    formFields: [
      { name: 'music_url', label: 'YouTube Music URL', type: 'url', placeholder: 'https://music.youtube.com/watch?v=...', required: true },
    ],
    encodeData: (d) => d.music_url,
  },
{
    id: 421, name: 'Amazon Music', description: 'Link to Amazon Music track', icon: '🎵',
    categoryId: 25, filenamePrefix: 'amazon-music',
    formFields: [
      { name: 'music_url', label: 'Amazon Music URL', type: 'url', placeholder: 'https://music.amazon.com/...', required: true },
    ],
    encodeData: (d) => d.music_url,
  },
{
    id: 422, name: 'Tidal', description: 'Link to Tidal track or album', icon: '🌊',
    categoryId: 25, filenamePrefix: 'tidal',
    formFields: [
      { name: 'tidal_url', label: 'Tidal URL', type: 'url', placeholder: 'https://tidal.com/track/...', required: true },
    ],
    encodeData: (d) => d.tidal_url,
  },
{
    id: 423, name: 'Deezer', description: 'Link to Deezer track or playlist', icon: '🎶',
    categoryId: 25, filenamePrefix: 'deezer',
    formFields: [
      { name: 'deezer_url', label: 'Deezer URL', type: 'url', placeholder: 'https://deezer.com/track/...', required: true },
    ],
    encodeData: (d) => d.deezer_url,
  },
{
    id: 424, name: 'Pandora Station', description: 'Link to Pandora station', icon: '📻',
    categoryId: 25, filenamePrefix: 'pandora-station',
    formFields: [
      { name: 'pandora_url', label: 'Pandora URL', type: 'url', placeholder: 'https://pandora.com/station/...', required: true },
    ],
    encodeData: (d) => d.pandora_url,
  },
{
    id: 425, name: 'Bandcamp', description: 'Link to Bandcamp artist or track', icon: '🎸',
    categoryId: 25, filenamePrefix: 'bandcamp',
    formFields: [
      { name: 'bandcamp_url', label: 'Bandcamp URL', type: 'url', placeholder: 'https://artist.bandcamp.com/...', required: true },
    ],
    encodeData: (d) => d.bandcamp_url,
  },
{
    id: 426, name: 'Music Sheet', description: 'Link to sheet music or score', icon: '🎼',
    categoryId: 25, filenamePrefix: 'music-sheet',
    formFields: [
      { name: 'sheet_url', label: 'Sheet Music URL', type: 'url', placeholder: 'https://musescore.com/...', required: true },
      { name: 'song_title', label: 'Song Title', type: 'text' },
    ],
    encodeData: (d) => ['Music Sheet', (d.song_title ? 'Song Title: ' + d.song_title : ''), (d.sheet_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 427, name: 'Chord Chart', description: 'Link to guitar chord chart', icon: '🎸',
    categoryId: 25, filenamePrefix: 'chord-chart',
    formFields: [
      { name: 'chord_url', label: 'Chord Chart URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'song_title', label: 'Song Title', type: 'text' },
    ],
    encodeData: (d) => ['Chord Chart', (d.song_title ? 'Song Title: ' + d.song_title : ''), (d.chord_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 428, name: 'Lyric Sheet', description: 'Link to song lyrics', icon: '🎤',
    categoryId: 25, filenamePrefix: 'lyric-sheet',
    formFields: [
      { name: 'lyrics_url', label: 'Lyrics URL', type: 'url', placeholder: 'https://genius.com/...', required: true },
      { name: 'song_title', label: 'Song Title', type: 'text' },
    ],
    encodeData: (d) => ['Lyric Sheet', (d.song_title ? 'Song Title: ' + d.song_title : ''), (d.lyrics_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 429, name: 'Karaoke Track', description: 'Link to karaoke version', icon: '🎤',
    categoryId: 25, filenamePrefix: 'karaoke-track',
    formFields: [
      { name: 'karaoke_url', label: 'Karaoke URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'song_title', label: 'Song Title', type: 'text' },
    ],
    encodeData: (d) => ['Karaoke Track', (d.song_title ? 'Song Title: ' + d.song_title : ''), (d.karaoke_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 430, name: 'DJ Mix / Set', description: 'Link to DJ mix or set recording', icon: '🎧',
    categoryId: 25, filenamePrefix: 'dj-mix',
    formFields: [
      { name: 'mix_url', label: 'Mix URL', type: 'url', placeholder: 'https://mixcloud.com/...', required: true },
    ],
    encodeData: (d) => d.mix_url,
  },
{
    id: 431, name: 'Audio Sample / Loop', description: 'Link to audio sample or loop', icon: '🔉',
    categoryId: 25, filenamePrefix: 'audio-sample',
    formFields: [
      { name: 'sample_url', label: 'Sample URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.sample_url,
  },
{
    id: 432, name: 'Audiobook', description: 'Link to audiobook on any platform', icon: '📚',
    categoryId: 25, filenamePrefix: 'audiobook',
    formFields: [
      { name: 'audiobook_url', label: 'Audiobook URL', type: 'url', placeholder: 'https://audible.com/...', required: true },
      { name: 'title', label: 'Book Title', type: 'text' },
    ],
    encodeData: (d) => ['Audiobook', (d.title ? 'Book Title: ' + d.title : ''), (d.audiobook_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 433, name: 'Radio Station', description: 'Link to online radio station stream', icon: '📻',
    categoryId: 25, filenamePrefix: 'radio-station',
    formFields: [
      { name: 'station_url', label: 'Station URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'station_name', label: 'Station Name', type: 'text' },
    ],
    encodeData: (d) => ['Radio Station', (d.station_name ? 'Station Name: ' + d.station_name : ''), (d.station_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 434, name: 'Album Release Page', description: 'Link to new album release', icon: '💿',
    categoryId: 25, filenamePrefix: 'album-release',
    formFields: [
      { name: 'album_url', label: 'Album URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'artist', label: 'Artist', type: 'text' },
      { name: 'album', label: 'Album Title', type: 'text' },
    ],
    encodeData: (d) => ['Album Release Page', (d.artist ? 'Artist: ' + d.artist : ''), (d.album ? 'Album Title: ' + d.album : ''), (d.album_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 435, name: 'Music Lesson', description: 'Link to online music lesson', icon: '🎹',
    categoryId: 25, filenamePrefix: 'music-lesson',
    formFields: [
      { name: 'lesson_url', label: 'Lesson URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'instrument', label: 'Instrument', type: 'text', placeholder: 'Guitar, Piano...' },
    ],
    encodeData: (d) => ['Music Lesson', (d.instrument ? 'Instrument: ' + d.instrument : ''), (d.lesson_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 436, name: 'Instrument Tuner', description: 'Link to online instrument tuner', icon: '🎸',
    categoryId: 25, filenamePrefix: 'instrument-tuner',
    formFields: [
      { name: 'tuner_url', label: 'Tuner URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tuner_url,
  },

{
    id: 437, name: 'PDF Brochure', description: 'Link to PDF brochure', icon: '📄',
    categoryId: 26, filenamePrefix: 'pdf-brochure',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/brochure.pdf', required: true },
      { name: 'title', label: 'Brochure Title', type: 'text' },
    ],
    encodeData: (d) => ['PDF Brochure', (d.title ? 'Brochure Title: ' + d.title : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 438, name: 'PDF Whitepaper', description: 'Link to PDF whitepaper', icon: '📄',
    categoryId: 26, filenamePrefix: 'pdf-whitepaper',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/whitepaper.pdf', required: true },
      { name: 'title', label: 'Whitepaper Title', type: 'text' },
    ],
    encodeData: (d) => ['PDF Whitepaper', (d.title ? 'Whitepaper Title: ' + d.title : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 439, name: 'PDF Case Study', description: 'Link to PDF case study', icon: '📄',
    categoryId: 26, filenamePrefix: 'pdf-case-study',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/case-study.pdf', required: true },
      { name: 'title', label: 'Case Study Title', type: 'text' },
    ],
    encodeData: (d) => ['PDF Case Study', (d.title ? 'Case Study Title: ' + d.title : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 442, name: 'PDF Report', description: 'Link to PDF report', icon: '📊',
    categoryId: 26, filenamePrefix: 'pdf-report',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/report.pdf', required: true },
      { name: 'title', label: 'Report Title', type: 'text' },
    ],
    encodeData: (d) => ['PDF Report', (d.title ? 'Report Title: ' + d.title : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 443, name: 'PDF Price List', description: 'Link to PDF price list', icon: '💲',
    categoryId: 26, filenamePrefix: 'pdf-price-list',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/prices.pdf', required: true },
    ],
    encodeData: (d) => d.pdf_url,
  },
{
    id: 445, name: 'PDF Form', description: 'Link to fillable PDF form', icon: '📝',
    categoryId: 26, filenamePrefix: 'pdf-form',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/form.pdf', required: true },
      { name: 'form_name', label: 'Form Name', type: 'text' },
    ],
    encodeData: (d) => ['PDF Form', (d.form_name ? 'Form Name: ' + d.form_name : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 446, name: 'PDF Newsletter', description: 'Link to PDF newsletter edition', icon: '📬',
    categoryId: 26, filenamePrefix: 'pdf-newsletter',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/newsletter.pdf', required: true },
      { name: 'edition', label: 'Edition', type: 'text', placeholder: 'March 2025' },
    ],
    encodeData: (d) => ['PDF Newsletter', (d.edition ? 'Edition: ' + d.edition : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 447, name: 'PDF Presentation', description: 'Link to PDF slide deck', icon: '📽️',
    categoryId: 26, filenamePrefix: 'pdf-presentation',
    formFields: [
      { name: 'pdf_url', label: 'PDF URL', type: 'url', placeholder: 'https://example.com/slides.pdf', required: true },
      { name: 'title', label: 'Presentation Title', type: 'text' },
    ],
    encodeData: (d) => ['PDF Presentation', (d.title ? 'Presentation Title: ' + d.title : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 448, name: 'Digital Magazine', description: 'Link to digital magazine edition', icon: '📰',
    categoryId: 26, filenamePrefix: 'digital-magazine',
    formFields: [
      { name: 'magazine_url', label: 'Magazine URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'edition', label: 'Edition', type: 'text' },
    ],
    encodeData: (d) => ['Digital Magazine', (d.edition ? 'Edition: ' + d.edition : ''), (d.magazine_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 449, name: 'ePaper Link', description: 'Link to digital newspaper edition', icon: '📰',
    categoryId: 26, filenamePrefix: 'epaper-link',
    formFields: [
      { name: 'epaper_url', label: 'ePaper URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.epaper_url,
  },
{
    id: 451, name: 'Safety Data Sheet', description: 'Link to SDS / MSDS document', icon: '⚠️',
    categoryId: 26, filenamePrefix: 'safety-data-sheet',
    formFields: [
      { name: 'sds_url', label: 'SDS URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text' },
    ],
    encodeData: (d) => ['Safety Data Sheet', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.sds_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 452, name: 'Technical Specification', description: 'Link to tech spec document', icon: '⚙️',
    categoryId: 26, filenamePrefix: 'tech-specification',
    formFields: [
      { name: 'spec_url', label: 'Spec URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'product_name', label: 'Product Name', type: 'text' },
    ],
    encodeData: (d) => ['Technical Specification', (d.product_name ? 'Product Name: ' + d.product_name : ''), (d.spec_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 453, name: 'Document Preview', description: 'Link to document preview page', icon: '👁️',
    categoryId: 26, filenamePrefix: 'document-preview',
    formFields: [
      { name: 'preview_url', label: 'Preview URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.preview_url,
  },
{
    id: 455, name: 'Interactive Resume', description: 'Link to interactive online resume', icon: '📄',
    categoryId: 27, filenamePrefix: 'interactive-resume',
    formFields: [
      { name: 'resume_url', label: 'Resume URL', type: 'url', placeholder: 'https://myresume.com', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Interactive Resume', (d.name ? 'Full Name: ' + d.name : ''), (d.resume_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 456, name: 'Video Resume', description: 'Link to video resume', icon: '🎬',
    categoryId: 27, filenamePrefix: 'video-resume',
    formFields: [
      { name: 'video_url', label: 'Video URL', type: 'url', placeholder: 'https://youtube.com/watch?v=...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Video Resume', (d.name ? 'Full Name: ' + d.name : ''), (d.video_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 457, name: 'Cover Letter', description: 'Link to online cover letter', icon: '✉️',
    categoryId: 27, filenamePrefix: 'cover-letter',
    formFields: [
      { name: 'letter_url', label: 'Cover Letter URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.letter_url,
  },
{
    id: 458, name: 'Skills Matrix', description: 'Link to skills overview page', icon: '🎯',
    categoryId: 27, filenamePrefix: 'skills-matrix',
    formFields: [
      { name: 'skills_url', label: 'Skills URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Skills Matrix', (d.name ? 'Full Name: ' + d.name : ''), (d.skills_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 459, name: 'Project Portfolio', description: 'Link to project showcase', icon: '📂',
    categoryId: 27, filenamePrefix: 'project-portfolio',
    formFields: [
      { name: 'portfolio_url', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Project Portfolio', (d.name ? 'Full Name: ' + d.name : ''), (d.portfolio_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 460, name: 'Certification Showcase', description: 'Link to certifications page', icon: '🏆',
    categoryId: 27, filenamePrefix: 'certification-showcase',
    formFields: [
      { name: 'cert_url', label: 'Certifications URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Certification Showcase', (d.name ? 'Full Name: ' + d.name : ''), (d.cert_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 461, name: 'Work Timeline', description: 'Link to career timeline', icon: '📈',
    categoryId: 27, filenamePrefix: 'work-timeline',
    formFields: [
      { name: 'timeline_url', label: 'Timeline URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.timeline_url,
  },
{
    id: 462, name: 'Professional Summary', description: 'Link to professional bio summary', icon: '👤',
    categoryId: 27, filenamePrefix: 'professional-summary',
    formFields: [
      { name: 'summary_url', label: 'Summary URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Professional Summary', (d.name ? 'Full Name: ' + d.name : ''), (d.summary_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 463, name: 'Reference List', description: 'Link to professional references', icon: '📋',
    categoryId: 27, filenamePrefix: 'reference-list',
    formFields: [
      { name: 'reference_url', label: 'References URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.reference_url,
  },
{
    id: 464, name: 'Achievement Portfolio', description: 'Link to achievements and awards', icon: '🥇',
    categoryId: 27, filenamePrefix: 'achievement-portfolio',
    formFields: [
      { name: 'achievement_url', label: 'Achievements URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.achievement_url,
  },
{
    id: 465, name: 'Volunteer Profile', description: 'Link to volunteer experience page', icon: '❤️',
    categoryId: 27, filenamePrefix: 'volunteer-profile',
    formFields: [
      { name: 'volunteer_url', label: 'Volunteer URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.volunteer_url,
  },
{
    id: 466, name: 'Career Timeline', description: 'Link to full career journey page', icon: '🗺️',
    categoryId: 27, filenamePrefix: 'career-timeline',
    formFields: [
      { name: 'career_url', label: 'Career URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.career_url,
  },
{
    id: 467, name: 'Resume PDF Download', description: 'Direct download link for resume PDF', icon: '📥',
    categoryId: 27, filenamePrefix: 'resume-pdf-download',
    formFields: [
      { name: 'pdf_url', label: 'Resume PDF URL', type: 'url', placeholder: 'https://example.com/resume.pdf', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Resume PDF Download', (d.name ? 'Full Name: ' + d.name : ''), (d.pdf_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 468, name: 'Interview Portfolio', description: 'Link to interview presentation', icon: '💼',
    categoryId: 27, filenamePrefix: 'interview-portfolio',
    formFields: [
      { name: 'interview_url', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'position', label: 'Position', type: 'text' },
    ],
    encodeData: (d) => ['Interview Portfolio', (d.position ? 'Position: ' + d.position : ''), (d.interview_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 469, name: 'Freelancer Profile', description: 'Link to freelancer profile page', icon: '💻',
    categoryId: 27, filenamePrefix: 'freelancer-profile',
    formFields: [
      { name: 'profile_url', label: 'Freelancer URL', type: 'url', placeholder: 'https://upwork.com/freelancers/...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Freelancer Profile', (d.name ? 'Full Name: ' + d.name : ''), (d.profile_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 470, name: 'Testimonial Collection', description: 'Link to testimonials and reviews', icon: '💬',
    categoryId: 27, filenamePrefix: 'testimonial-collection',
    formFields: [
      { name: 'testimonial_url', label: 'Testimonials URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.testimonial_url,
  },
{
    id: 471, name: 'Gig Portfolio', description: 'Link to gig or service portfolio', icon: '🛠️',
    categoryId: 27, filenamePrefix: 'gig-portfolio',
    formFields: [
      { name: 'gig_url', label: 'Gig Portfolio URL', type: 'url', placeholder: 'https://fiverr.com/...', required: true },
      { name: 'name', label: 'Full Name', type: 'text' },
    ],
    encodeData: (d) => ['Gig Portfolio', (d.name ? 'Full Name: ' + d.name : ''), (d.gig_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 472, name: 'AI Chatbot Link', description: 'Link to AI chatbot or assistant', icon: '🤖',
    categoryId: 28, subcategory: 'AI Chatbots', filenamePrefix: 'ai-chatbot',
    formFields: [
      { name: 'chatbot_url', label: 'Chatbot URL', type: 'url', placeholder: 'https://chat.openai.com/...', required: true },
      { name: 'bot_name', label: 'Chatbot Name', type: 'text' },
    ],
    encodeData: (d) => ['AI Chatbot Link', (d.bot_name ? 'Chatbot Name: ' + d.bot_name : ''), (d.chatbot_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 473, name: 'AI Agent Link', description: 'Link to autonomous AI agent', icon: '🤖',
    categoryId: 28, subcategory: 'AI Development', filenamePrefix: 'ai-agent',
    formFields: [
      { name: 'agent_url', label: 'Agent URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'agent_name', label: 'Agent Name', type: 'text' },
    ],
    encodeData: (d) => ['AI Agent Link', (d.agent_name ? 'Agent Name: ' + d.agent_name : ''), (d.agent_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 474, name: 'AI Tool Directory', description: 'Link to AI tools directory', icon: '📂',
    categoryId: 28, subcategory: 'AI Resources', filenamePrefix: 'ai-tool-directory',
    formFields: [
      { name: 'directory_url', label: 'Directory URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.directory_url,
  },
{
    id: 475, name: 'ChatGPT Conversation', description: 'Share a ChatGPT conversation link', icon: '💬',
    categoryId: 28, subcategory: 'AI Chatbots', filenamePrefix: 'chatgpt-conversation',
    formFields: [
      { name: 'conversation_url', label: 'Conversation URL', type: 'url', placeholder: 'https://chat.openai.com/share/...', required: true },
    ],
    encodeData: (d) => d.conversation_url,
  },
{
    id: 476, name: 'AI Image Generator', description: 'Link to AI image creation tool', icon: '🎨',
    categoryId: 28, subcategory: 'AI Creative Tools', filenamePrefix: 'ai-image-generator',
    formFields: [
      { name: 'tool_url', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tool_name', label: 'Tool Name', type: 'text', placeholder: 'Midjourney, DALL-E...' },
    ],
    encodeData: (d) => ['AI Image Generator', (d.tool_name ? 'Tool Name: ' + d.tool_name : ''), (d.tool_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 477, name: 'AI Writing Assistant', description: 'Link to AI writing tool', icon: '✍️',
    categoryId: 28, subcategory: 'AI Creative Tools', filenamePrefix: 'ai-writing',
    formFields: [
      { name: 'tool_url', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tool_name', label: 'Tool Name', type: 'text' },
    ],
    encodeData: (d) => ['AI Writing Assistant', (d.tool_name ? 'Tool Name: ' + d.tool_name : ''), (d.tool_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 478, name: 'AI Code Assistant', description: 'Link to AI coding tool', icon: '💻',
    categoryId: 28, subcategory: 'AI Development', filenamePrefix: 'ai-code-assistant',
    formFields: [
      { name: 'tool_url', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tool_url,
  },
{
    id: 479, name: 'AI Video Generator', description: 'Link to AI video creation tool', icon: '🎬',
    categoryId: 28, subcategory: 'AI Creative Tools', filenamePrefix: 'ai-video-generator',
    formFields: [
      { name: 'tool_url', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tool_url,
  },
{
    id: 480, name: 'AI Voice Generator', description: 'Link to AI voice/TTS tool', icon: '🎙️',
    categoryId: 28, subcategory: 'AI Creative Tools', filenamePrefix: 'ai-voice-generator',
    formFields: [
      { name: 'tool_url', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tool_url,
  },
{
    id: 481, name: 'AI Presentation Maker', description: 'Link to AI slide/presentation tool', icon: '📊',
    categoryId: 28, subcategory: 'AI Creative Tools', filenamePrefix: 'ai-presentation',
    formFields: [
      { name: 'tool_url', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tool_url,
  },
{
    id: 482, name: 'Prompt Library Share', description: 'Share a prompt template or library', icon: '📝',
    categoryId: 28, subcategory: 'AI Resources', filenamePrefix: 'prompt-library',
    formFields: [
      { name: 'prompt_url', label: 'Prompt URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'prompt_name', label: 'Prompt Name', type: 'text' },
    ],
    encodeData: (d) => ['Prompt Library Share', (d.prompt_name ? 'Prompt Name: ' + d.prompt_name : ''), (d.prompt_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 483, name: 'AI Workflow Link', description: 'Link to AI workflow or pipeline', icon: '🔄',
    categoryId: 28, subcategory: 'AI Automation', filenamePrefix: 'ai-workflow',
    formFields: [
      { name: 'workflow_url', label: 'Workflow URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.workflow_url,
  },
{
    id: 484, name: 'AI Automation Link', description: 'Link to AI automation recipe', icon: '⚙️',
    categoryId: 28, subcategory: 'AI Automation', filenamePrefix: 'ai-automation',
    formFields: [
      { name: 'automation_url', label: 'Automation URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.automation_url,
  },
{
    id: 486, name: 'AI Model Demo', description: 'Link to AI model demo or playground', icon: '🧪',
    categoryId: 28, subcategory: 'AI Development', filenamePrefix: 'ai-model-demo',
    formFields: [
      { name: 'demo_url', label: 'Demo URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'model_name', label: 'Model Name', type: 'text' },
    ],
    encodeData: (d) => ['AI Model Demo', (d.model_name ? 'Model Name: ' + d.model_name : ''), (d.demo_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 487, name: 'AI API Reference', description: 'Link to AI API documentation', icon: '🔗',
    categoryId: 28, subcategory: 'AI Development', filenamePrefix: 'ai-api-reference',
    formFields: [
      { name: 'api_url', label: 'API Docs URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.api_url,
  },
{
    id: 488, name: 'AI Marketplace', description: 'Link to AI model/plugin marketplace', icon: '🛒',
    categoryId: 28, subcategory: 'AI Resources', filenamePrefix: 'ai-marketplace',
    formFields: [
      { name: 'marketplace_url', label: 'Marketplace URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.marketplace_url,
  },
{
    id: 489, name: 'AI Community Forum', description: 'Link to AI community or forum', icon: '👥',
    categoryId: 28, subcategory: 'AI Resources', filenamePrefix: 'ai-community',
    formFields: [
      { name: 'community_url', label: 'Community URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.community_url,
  },
{
    id: 490, name: 'AI Newsletter', description: 'Link to AI newsletter subscription', icon: '📬',
    categoryId: 28, subcategory: 'AI Resources', filenamePrefix: 'ai-newsletter',
    formFields: [
      { name: 'newsletter_url', label: 'Newsletter URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.newsletter_url,
  },
{
    id: 491, name: 'AI Training Course', description: 'Link to AI/ML training course', icon: '🎓',
    categoryId: 28, subcategory: 'AI Resources', filenamePrefix: 'ai-training-course',
    formFields: [
      { name: 'course_url', label: 'Course URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'course_name', label: 'Course Name', type: 'text' },
    ],
    encodeData: (d) => ['AI Training Course', (d.course_name ? 'Course Name: ' + d.course_name : ''), (d.course_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 492, name: 'AI Plugin Link', description: 'Link to AI plugin or extension', icon: '🧩',
    categoryId: 28, subcategory: 'AI Development', filenamePrefix: 'ai-plugin',
    formFields: [
      { name: 'plugin_url', label: 'Plugin URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.plugin_url,
  },
{
    id: 493, name: 'GPT Store Link', description: 'Link to custom GPT or AI assistant', icon: '🏪',
    categoryId: 28, subcategory: 'AI Chatbots', filenamePrefix: 'gpt-store',
    formFields: [
      { name: 'gpt_url', label: 'GPT URL', type: 'url', placeholder: 'https://chat.openai.com/g/...', required: true },
      { name: 'gpt_name', label: 'GPT Name', type: 'text' },
    ],
    encodeData: (d) => ['GPT Store Link', (d.gpt_name ? 'GPT Name: ' + d.gpt_name : ''), (d.gpt_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 494, name: 'Google Analytics Dashboard', description: 'Link to Google Analytics report', icon: '📊',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'google-analytics',
    formFields: [
      { name: 'analytics_url', label: 'Analytics URL', type: 'url', placeholder: 'https://analytics.google.com/...', required: true },
    ],
    encodeData: (d) => d.analytics_url,
  },

{
    id: 495, name: 'SEO Audit Report', description: 'Link to SEO audit or score', icon: '🔍',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'seo-audit',
    formFields: [
      { name: 'audit_url', label: 'Audit URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'domain', label: 'Domain', type: 'text' },
    ],
    encodeData: (d) => ['SEO Audit Report', (d.domain ? 'Domain: ' + d.domain : ''), (d.audit_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 496, name: 'Meta Ads Campaign', description: 'Link to Meta/Facebook ad campaign', icon: '📘',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'meta-ads',
    formFields: [
      { name: 'ads_url', label: 'Ads Manager URL', type: 'url', placeholder: 'https://facebook.com/adsmanager/...', required: true },
      { name: 'campaign_name', label: 'Campaign Name', type: 'text' },
    ],
    encodeData: (d) => ['Meta Ads Campaign', (d.campaign_name ? 'Campaign Name: ' + d.campaign_name : ''), (d.ads_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 497, name: 'Google Ads Campaign', description: 'Link to Google Ads campaign', icon: '🔍',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'google-ads',
    formFields: [
      { name: 'ads_url', label: 'Google Ads URL', type: 'url', placeholder: 'https://ads.google.com/...', required: true },
    ],
    encodeData: (d) => d.ads_url,
  },

{
    id: 498, name: 'Email Campaign Preview', description: 'Preview email marketing campaign', icon: '📧',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'email-campaign',
    formFields: [
      { name: 'campaign_url', label: 'Campaign URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaign_name', label: 'Campaign Name', type: 'text' },
    ],
    encodeData: (d) => ['Email Campaign Preview', (d.campaign_name ? 'Campaign Name: ' + d.campaign_name : ''), (d.campaign_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 499, name: 'A/B Test Results', description: 'Link to A/B test report', icon: '🔬',
    categoryId: 29, subcategory: 'Optimization', filenamePrefix: 'ab-test-results',
    formFields: [
      { name: 'results_url', label: 'Results URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'test_name', label: 'Test Name', type: 'text' },
    ],
    encodeData: (d) => ['A/B Test Results', (d.test_name ? 'Test Name: ' + d.test_name : ''), (d.results_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 500, name: 'Landing Page Preview', description: 'Preview marketing landing page', icon: '🎯',
    categoryId: 29, subcategory: 'Website Marketing', filenamePrefix: 'landing-page-preview',
    formFields: [
      { name: 'page_url', label: 'Landing Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.page_url,
  },

{
    id: 501, name: 'Conversion Funnel', description: 'Link to conversion funnel analytics', icon: '🔻',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'conversion-funnel',
    formFields: [
      { name: 'funnel_url', label: 'Funnel URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.funnel_url,
  },

{
    id: 502, name: 'Social Media Report', description: 'Link to social media analytics', icon: '📱',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'social-media-report',
    formFields: [
      { name: 'report_url', label: 'Report URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.report_url,
  },

{
    id: 503, name: 'Keyword Research', description: 'Link to keyword research tool', icon: '🔑',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'keyword-research',
    formFields: [
      { name: 'research_url', label: 'Research URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'keyword', label: 'Target Keyword', type: 'text' },
    ],
    encodeData: (d) => ['Keyword Research', (d.keyword ? 'Target Keyword: ' + d.keyword : ''), (d.research_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 504, name: 'Backlink Profile', description: 'Link to backlink analysis report', icon: '🔗',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'backlink-profile',
    formFields: [
      { name: 'backlink_url', label: 'Backlink Report URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.backlink_url,
  },
{
    id: 505, name: 'Competitor Analysis', description: 'Link to competitor analysis report', icon: '🔎',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'competitor-analysis',
    formFields: [
      { name: 'analysis_url', label: 'Analysis URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.analysis_url,
  },

{
    id: 506, name: 'Marketing Calendar', description: 'Link to content marketing calendar', icon: '📅',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'marketing-calendar',
    formFields: [
      { name: 'calendar_url', label: 'Calendar URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calendar_url,
  },

{
    id: 507, name: 'Campaign Tracker', description: 'Link to campaign engagement dashboard', icon: '📊',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'campaign-tracker',
    formFields: [
      { name: 'tracker_url', label: 'Tracker URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tracker_url,
  },
{
    id: 508, name: 'QR Campaign Analytics', description: 'Link to QR scan analytics', icon: '📈',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'qr-campaign-analytics',
    formFields: [
      { name: 'analytics_url', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.analytics_url,
  },
{
    id: 509, name: 'Engagement Heatmap', description: 'Link to page engagement heatmap insights', icon: '🗺️',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'engagement-heatmap',
    formFields: [
      { name: 'heatmap_url', label: 'Heatmap URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.heatmap_url,
  },
{
    id: 510, name: 'Customer Journey Map', description: 'Link to customer journey visualization', icon: '🗺️',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'customer-journey',
    formFields: [
      { name: 'journey_url', label: 'Journey Map URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.journey_url,
  },

{
    id: 511, name: 'Lead Magnet Page', description: 'Link to lead magnet or free resource', icon: '🧲',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'lead-magnet',
    formFields: [
      { name: 'magnet_url', label: 'Lead Magnet URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'resource_name', label: 'Resource Name', type: 'text' },
    ],
    encodeData: (d) => ['Lead Magnet Page', (d.resource_name ? 'Resource Name: ' + d.resource_name : ''), (d.magnet_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 512, name: 'Squeeze Page', description: 'Link to email capture squeeze page', icon: '📩',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'squeeze-page',
    formFields: [
      { name: 'squeeze_url', label: 'Squeeze Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.squeeze_url,
  },

{
    id: 513, name: 'Thank You Page', description: 'Link to post-conversion thank you page', icon: '🙏',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'thank-you-page',
    formFields: [
      { name: 'thankyou_url', label: 'Thank You Page URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.thankyou_url,
  },

{
    id: 514, name: 'Webinar Replay', description: 'Link to recorded webinar replay', icon: '📺',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'webinar-replay',
    formFields: [
      { name: 'replay_url', label: 'Replay URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'webinar_title', label: 'Webinar Title', type: 'text' },
    ],
    encodeData: (d) => ['Webinar Replay', (d.webinar_title ? 'Webinar Title: ' + d.webinar_title : ''), (d.replay_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 515, name: 'Marketing Automation', description: 'Link to marketing automation workflow', icon: '⚙️',
    categoryId: 29, subcategory: 'Automation', filenamePrefix: 'marketing-automation',
    formFields: [
      { name: 'automation_url', label: 'Automation URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.automation_url,
  },

{
    id: 981, name: 'Campaign QR', description: 'Create QR codes for marketing campaigns', icon: '📢',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'campaign-qr',
    formFields: [
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Summer Sale 2025', required: true },
      { name: 'campaignType', label: 'Campaign Type', type: 'select', options: [{ label: 'Product', value: 'Product' }, { label: 'Service', value: 'Service' }, { label: 'Event', value: 'Event' }, { label: 'Brand', value: 'Brand' }] },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Campaign QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.campaignType ? 'Campaign Type: ' + d.campaignType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 982, name: 'Marketing QR', description: 'General marketing QR code for promotions', icon: '📈',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'marketing-qr',
    formFields: [
      { name: 'marketingTitle', label: 'Marketing Title', type: 'text', placeholder: 'Promo Campaign', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignSource', label: 'Campaign Source', type: 'text', placeholder: 'newsletter' },
    ],
    encodeData: (d) => buildUrl(d.targetUrl, { utm_source: d.campaignSource }),
  },
{
    id: 983, name: 'Promotion QR', description: 'QR code for promotional offers', icon: '🎁',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'promotion-qr',
    formFields: [
      { name: 'promotionName', label: 'Promotion Name', type: 'text', placeholder: 'Holiday Sale', required: true },
      { name: 'offerDetails', label: 'Offer Details', type: 'textarea', placeholder: 'Buy 1 Get 1 Free...' },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => ['Promotion QR', (d.promotionName ? 'Promotion Name: ' + d.promotionName : ''), (d.offerDetails ? 'Offer Details: ' + d.offerDetails : ''), (d.expiryDate ? 'Expiry Date: ' + d.expiryDate : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 984, name: 'Launch QR', description: 'Product or service launch QR code', icon: '🚀',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'launch-qr',
    formFields: [
      { name: 'launchName', label: 'Launch Name', type: 'text', placeholder: 'Product X Launch', required: true },
      { name: 'launchDate', label: 'Launch Date', type: 'date' },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Describe the launch...' },
    ],
    encodeData: (d) => ['Launch QR', (d.launchName ? 'Launch Name: ' + d.launchName : ''), (d.launchDate ? 'Launch Date: ' + d.launchDate : ''), (d.description ? 'Description: ' + d.description : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 985, name: 'Seasonal Campaign QR', description: 'Seasonal marketing campaign QR', icon: '🎄',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'seasonal-campaign-qr',
    formFields: [
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Winter Holiday Sale', required: true },
      { name: 'season', label: 'Season', type: 'select', options: [{ label: 'Spring', value: 'Spring' }, { label: 'Summer', value: 'Summer' }, { label: 'Fall', value: 'Fall' }, { label: 'Winter', value: 'Winter' }, { label: 'Holiday', value: 'Holiday' }, { label: 'New Year', value: 'New Year' }] },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Seasonal Campaign QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.season ? 'Season: ' + d.season : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 986, name: 'Product Campaign QR', description: 'Product-specific campaign QR code', icon: '📦',
    categoryId: 29, subcategory: 'Campaigns', filenamePrefix: 'product-campaign-qr',
    formFields: [
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Widget Pro', required: true },
      { name: 'campaignGoal', label: 'Campaign Goal', type: 'select', options: [{ label: 'Awareness', value: 'Awareness' }, { label: 'Conversion', value: 'Conversion' }, { label: 'Retention', value: 'Retention' }] },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => ['Product Campaign QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.campaignGoal ? 'Campaign Goal: ' + d.campaignGoal : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 987, name: 'Lead QR', description: 'Generate leads with QR code', icon: '🎯',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'lead-qr',
    formFields: [
      { name: 'leadSource', label: 'Lead Source', type: 'text', placeholder: 'Trade Show', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'leadType', label: 'Lead Type', type: 'select', options: [{ label: 'Contact', value: 'Contact' }, { label: 'Inquiry', value: 'Inquiry' }, { label: 'Demo', value: 'Demo' }, { label: 'Quote', value: 'Quote' }] },
    ],
    encodeData: (d) => ['Lead QR', (d.leadSource ? 'Lead Source: ' + d.leadSource : ''), (d.leadType ? 'Lead Type: ' + d.leadType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 988, name: 'Lead Capture QR', description: 'Capture lead information via QR', icon: '📝',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'lead-capture-qr',
    formFields: [
      { name: 'formTitle', label: 'Form Title', type: 'text', placeholder: 'Get Your Free Guide', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'captureType', label: 'Capture Type', type: 'select', options: [{ label: 'Email', value: 'Email' }, { label: 'Phone', value: 'Phone' }, { label: 'Full Form', value: 'Full Form' }] },
    ],
    encodeData: (d) => ['Lead Capture QR', (d.formTitle ? 'Form Title: ' + d.formTitle : ''), (d.captureType ? 'Capture Type: ' + d.captureType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 989, name: 'Inquiry QR', description: 'Customer inquiry QR code', icon: '❓',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'inquiry-qr',
    formFields: [
      { name: 'inquiryType', label: 'Inquiry Type', type: 'select', options: [{ label: 'General', value: 'General' }, { label: 'Product', value: 'Product' }, { label: 'Service', value: 'Service' }, { label: 'Pricing', value: 'Pricing' }] },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'Acme Corp' },
    ],
    encodeData: (d) => ['Inquiry QR', (d.inquiryType ? 'Inquiry Type: ' + d.inquiryType : ''), (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 990, name: 'Signup QR', description: 'Signup and registration QR code', icon: '✍️',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'signup-qr',
    formFields: [
      { name: 'signupTitle', label: 'Signup Title', type: 'text', placeholder: 'Join Our Newsletter', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'signupType', label: 'Signup Type', type: 'select', options: [{ label: 'Newsletter', value: 'Newsletter' }, { label: 'Account', value: 'Account' }, { label: 'Beta', value: 'Beta' }, { label: 'Waitlist', value: 'Waitlist' }] },
    ],
    encodeData: (d) => ['Signup QR', (d.signupTitle ? 'Signup Title: ' + d.signupTitle : ''), (d.signupType ? 'Signup Type: ' + d.signupType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 991, name: 'Registration QR', description: 'Event or service registration QR', icon: '📋',
    categoryId: 29, subcategory: 'Customer Acquisition', filenamePrefix: 'registration-qr',
    formFields: [
      { name: 'registrationTitle', label: 'Registration Title', type: 'text', placeholder: 'Annual Conference 2025', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'registrationType', label: 'Registration Type', type: 'select', options: [{ label: 'Event', value: 'Event' }, { label: 'Webinar', value: 'Webinar' }, { label: 'Course', value: 'Course' }, { label: 'Membership', value: 'Membership' }] },
    ],
    encodeData: (d) => ['Registration QR', (d.registrationTitle ? 'Registration Title: ' + d.registrationTitle : ''), (d.registrationType ? 'Registration Type: ' + d.registrationType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 992, name: 'Smart CTA QR', description: 'Smart call-to-action QR code', icon: '👆',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'smart-cta-qr',
    formFields: [
      { name: 'ctaText', label: 'CTA Text', type: 'text', placeholder: 'Shop Now', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'ctaType', label: 'CTA Type', type: 'select', options: [{ label: 'Shop Now', value: 'Shop Now' }, { label: 'Learn More', value: 'Learn More' }, { label: 'Get Started', value: 'Get Started' }, { label: 'Subscribe', value: 'Subscribe' }, { label: 'Book Now', value: 'Book Now' }] },
    ],
    encodeData: (d) => ['Smart CTA QR', (d.ctaText ? 'CTA Text: ' + d.ctaText : ''), (d.ctaType ? 'CTA Type: ' + d.ctaType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 993, name: 'Offer QR', description: 'Special offer QR code', icon: '💰',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'offer-qr',
    formFields: [
      { name: 'offerTitle', label: 'Offer Title', type: 'text', placeholder: 'Flash Deal', required: true },
      { name: 'offerDescription', label: 'Offer Description', type: 'textarea', placeholder: 'Describe the offer...' },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'validUntil', label: 'Valid Until', type: 'date' },
    ],
    encodeData: (d) => ['Offer QR', (d.offerTitle ? 'Offer Title: ' + d.offerTitle : ''), (d.offerDescription ? 'Offer Description: ' + d.offerDescription : ''), (d.validUntil ? 'Valid Until: ' + d.validUntil : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 994, name: 'Discount QR', description: 'Discount code QR code', icon: '🏷️',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'discount-qr',
    formFields: [
      { name: 'discountCode', label: 'Discount Code', type: 'text', placeholder: 'SAVE20', required: true },
      { name: 'discountPercent', label: 'Discount Percent', type: 'text', placeholder: '20%' },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'minPurchase', label: 'Min Purchase', type: 'text', placeholder: '$50' },
    ],
    encodeData: (d) => ['Discount QR', (d.discountCode ? 'Discount Code: ' + d.discountCode : ''), (d.discountPercent ? 'Discount Percent: ' + d.discountPercent : ''), (d.minPurchase ? 'Min Purchase: ' + d.minPurchase : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 995, name: 'Coupon QR', description: 'Digital coupon QR code', icon: '🎟️',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'coupon-qr',
    formFields: [
      { name: 'couponCode', label: 'Coupon Code', type: 'text', placeholder: 'COUPON25', required: true },
      { name: 'couponValue', label: 'Coupon Value', type: 'text', placeholder: '$10 off' },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => ['Coupon QR', (d.couponCode ? 'Coupon Code: ' + d.couponCode : ''), (d.couponValue ? 'Coupon Value: ' + d.couponValue : ''), (d.expiryDate ? 'Expiry Date: ' + d.expiryDate : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 996, name: 'Checkout QR', description: 'Direct checkout QR code', icon: '🛒',
    categoryId: 29, subcategory: 'Conversion', filenamePrefix: 'checkout-qr',
    formFields: [
      { name: 'checkoutUrl', label: 'Checkout URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Widget Pro' },
      { name: 'price', label: 'Price', type: 'text', placeholder: '$29.99' },
    ],
    encodeData: (d) => ['Checkout QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.price ? 'Price: ' + d.price : ''), (d.checkoutUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 997, name: 'Poster QR', description: 'Print poster with embedded QR', icon: '📰',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'poster-qr',
    formFields: [
      { name: 'posterTitle', label: 'Poster Title', type: 'text', placeholder: 'Grand Opening Sale', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Store Launch' },
    ],
    encodeData: (d) => ['Poster QR', (d.posterTitle ? 'Poster Title: ' + d.posterTitle : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 998, name: 'Flyer QR', description: 'Marketing flyer QR code', icon: '📄',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'flyer-qr',
    formFields: [
      { name: 'flyerTitle', label: 'Flyer Title', type: 'text', placeholder: 'Weekly Specials', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'callToAction', label: 'Call to Action', type: 'text', placeholder: 'Scan for deals!' },
    ],
    encodeData: (d) => ['Flyer QR', (d.flyerTitle ? 'Flyer Title: ' + d.flyerTitle : ''), (d.callToAction ? 'Call to Action: ' + d.callToAction : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 999, name: 'Banner QR', description: 'Digital or print banner QR', icon: '🏴',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'banner-qr',
    formFields: [
      { name: 'bannerTitle', label: 'Banner Title', type: 'text', placeholder: 'Summer Sale', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'bannerSize', label: 'Banner Size', type: 'select', options: [{ label: 'Small', value: 'Small' }, { label: 'Medium', value: 'Medium' }, { label: 'Large', value: 'Large' }, { label: 'Billboard', value: 'Billboard' }] },
    ],
    encodeData: (d) => ['Banner QR', (d.bannerTitle ? 'Banner Title: ' + d.bannerTitle : ''), (d.bannerSize ? 'Banner Size: ' + d.bannerSize : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1000, name: 'Print Ad QR', description: 'Print advertisement QR code', icon: '🖨️',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'print-ad-qr',
    formFields: [
      { name: 'adTitle', label: 'Ad Title', type: 'text', placeholder: 'Magazine Feature', required: true },
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'publication', label: 'Publication', type: 'text', placeholder: 'Forbes' },
      { name: 'adSize', label: 'Ad Size', type: 'text', placeholder: 'Full page' },
    ],
    encodeData: (d) => ['Print Ad QR', (d.adTitle ? 'Ad Title: ' + d.adTitle : ''), (d.publication ? 'Publication: ' + d.publication : ''), (d.adSize ? 'Ad Size: ' + d.adSize : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1001, name: 'Social Media QR', description: 'Social media campaign QR code', icon: '📱',
    categoryId: 29, subcategory: 'Advertising', filenamePrefix: 'social-media-qr',
    formFields: [
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Facebook', value: 'Facebook' }, { label: 'Instagram', value: 'Instagram' }, { label: 'Twitter', value: 'Twitter' }, { label: 'LinkedIn', value: 'LinkedIn' }, { label: 'TikTok', value: 'TikTok' }, { label: 'YouTube', value: 'YouTube' }] },
      { name: 'profileUrl', label: 'Profile URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Brand Awareness' },
    ],
    encodeData: (d) => ['Social Media QR', (d.platform ? 'Platform: ' + d.platform : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.profileUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1002, name: 'Dynamic QR', description: 'Create editable dynamic QR code', icon: '🔄',
    categoryId: 29, subcategory: 'Dynamic Systems', filenamePrefix: 'dynamic-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Main Campaign' },
      { name: 'redirectType', label: 'Redirect Type', type: 'select', options: [{ label: '301', value: '301' }, { label: '302', value: '302' }, { label: 'JavaScript', value: 'JavaScript' }] },
    ],
    encodeData: (d) => ['Dynamic QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.redirectType ? 'Redirect Type: ' + d.redirectType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1003, name: 'Editable QR', description: 'QR code with editable destination', icon: '✏️',
    categoryId: 29, subcategory: 'Dynamic Systems', filenamePrefix: 'editable-qr',
    formFields: [
      { name: 'currentUrl', label: 'Current URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'label', label: 'Label', type: 'text', placeholder: 'Campaign Link' },
      { name: 'editPassword', label: 'Edit Password', type: 'password', placeholder: '••••••••' },
    ],
    encodeData: (d) => ['Editable QR', (d.label ? 'Label: ' + d.label : ''), (d.editPassword ? 'Edit Password: ' + d.editPassword : ''), (d.currentUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1004, name: 'Smart Redirect QR', description: 'Smart redirect based on conditions', icon: '🔀',
    categoryId: 29, subcategory: 'Dynamic Systems', filenamePrefix: 'smart-redirect-qr',
    formFields: [
      { name: 'defaultUrl', label: 'Default URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'deviceUrl', label: 'Device URL', type: 'url', placeholder: 'https://m...' },
      { name: 'timeUrl', label: 'Time-based URL', type: 'url', placeholder: 'https://...' },
      { name: 'locationUrl', label: 'Location URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Smart Redirect QR', (d.defaultUrl || ''), (d.deviceUrl || ''), (d.timeUrl || ''), (d.locationUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1005, name: 'Scan Tracking QR', description: 'Track scan engagement and performance', icon: '📊',
    categoryId: 29, subcategory: 'Dynamic Systems', filenamePrefix: 'scan-tracking-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Spring Campaign' },
      { name: 'trackingId', label: 'Tracking ID', type: 'text', placeholder: 'TRK-001' },
    ],
    encodeData: (d) => ['Scan Tracking QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.trackingId ? 'Tracking ID: ' + d.trackingId : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1006, name: 'Scan Analytics QR', description: 'Monitor scan engagement and insights', icon: '📈',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'scan-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Q1 Campaign' },
      { name: 'reportType', label: 'Report Type', type: 'select', options: [{ label: 'Daily', value: 'Daily' }, { label: 'Weekly', value: 'Weekly' }, { label: 'Monthly', value: 'Monthly' }] },
    ],
    encodeData: (d) => ['Scan Analytics QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1007, name: 'Traffic Analytics QR', description: 'Traffic source and flow analytics', icon: '🚦',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'traffic-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'trafficType', label: 'Traffic Type', type: 'select', options: [{ label: 'Organic', value: 'Organic' }, { label: 'Paid', value: 'Paid' }, { label: 'Social', value: 'Social' }, { label: 'Direct', value: 'Direct' }, { label: 'Referral', value: 'Referral' }] },
      { name: 'dateRange', label: 'Date Range', type: 'select', options: [{ label: '7 Days', value: '7 Days' }, { label: '30 Days', value: '30 Days' }, { label: '90 Days', value: '90 Days' }] },
    ],
    encodeData: (d) => ['Traffic Analytics QR', (d.trafficType ? 'Traffic Type: ' + d.trafficType : ''), (d.dateRange ? 'Date Range: ' + d.dateRange : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1008, name: 'QR Performance QR', description: 'QR code performance metrics', icon: '⚡',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'qr-performance-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'metricType', label: 'Metric Type', type: 'select', options: [{ label: 'Scans', value: 'Scans' }, { label: 'Conversions', value: 'Conversions' }, { label: 'CTR', value: 'CTR' }, { label: 'Bounce Rate', value: 'Bounce Rate' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Main Campaign' },
    ],
    encodeData: (d) => ['QR Performance QR', (d.metricType ? 'Metric Type: ' + d.metricType : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1009, name: 'Engagement Analytics QR', description: 'User engagement reporting dashboard', icon: '💡',
    categoryId: 29, subcategory: 'Analytics', filenamePrefix: 'engagement-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'engagementType', label: 'Engagement Type', type: 'select', options: [{ label: 'Page Views', value: 'Page Views' }, { label: 'Time on Page', value: 'Time on Page' }, { label: 'Interactions', value: 'Interactions' }, { label: 'Scroll Depth', value: 'Scroll Depth' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Content Campaign' },
    ],
    encodeData: (d) => ['Engagement Analytics QR', (d.engagementType ? 'Engagement Type: ' + d.engagementType : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1010, name: 'Device Analytics QR', description: 'Platform and device scan insights', icon: '💻',
    categoryId: 29, subcategory: 'Device & Location Insights', filenamePrefix: 'device-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'deviceType', label: 'Device Type', type: 'select', options: [{ label: 'All', value: 'All' }, { label: 'Mobile', value: 'Mobile' }, { label: 'Desktop', value: 'Desktop' }, { label: 'Tablet', value: 'Tablet' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Multi-device Campaign' },
    ],
    encodeData: (d) => ['Device Analytics QR', (d.deviceType ? 'Device Type: ' + d.deviceType : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1011, name: 'Geo Analytics QR', description: 'Regional scan distribution insights', icon: '🌍',
    categoryId: 29, subcategory: 'Device & Location Insights', filenamePrefix: 'geo-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'region', label: 'Region', type: 'select', options: [{ label: 'Global', value: 'Global' }, { label: 'Country', value: 'Country' }, { label: 'State', value: 'State' }, { label: 'City', value: 'City' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Regional Campaign' },
    ],
    encodeData: (d) => ['Geo Analytics QR', (d.region ? 'Region: ' + d.region : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1012, name: 'Regional Analytics QR', description: 'Geographic campaign performance', icon: '🗺️',
    categoryId: 29, subcategory: 'Device & Location Insights', filenamePrefix: 'regional-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'regionName', label: 'Region Name', type: 'text', placeholder: 'North America' },
      { name: 'dateRange', label: 'Date Range', type: 'select', options: [{ label: '7 Days', value: '7 Days' }, { label: '30 Days', value: '30 Days' }, { label: '90 Days', value: '90 Days' }] },
    ],
    encodeData: (d) => ['Regional Analytics QR', (d.regionName ? 'Region Name: ' + d.regionName : ''), (d.dateRange ? 'Date Range: ' + d.dateRange : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1013, name: 'Platform Analytics QR', description: 'Cross-platform campaign insights', icon: '📲',
    categoryId: 29, subcategory: 'Device & Location Insights', filenamePrefix: 'platform-analytics-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'All', value: 'All' }, { label: 'iOS', value: 'iOS' }, { label: 'Android', value: 'Android' }, { label: 'Web', value: 'Web' }, { label: 'Email', value: 'Email' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Cross-platform Campaign' },
    ],
    encodeData: (d) => ['Platform Analytics QR', (d.platform ? 'Platform: ' + d.platform : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1014, name: 'Smart Routing QR', description: 'Smart traffic routing optimization', icon: '🧭',
    categoryId: 29, subcategory: 'Optimization', filenamePrefix: 'smart-routing-qr',
    formFields: [
      { name: 'primaryUrl', label: 'Primary URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fallbackUrl', label: 'Fallback URL', type: 'url', placeholder: 'https://...' },
      { name: 'routingRule', label: 'Routing Rule', type: 'select', options: [{ label: 'Location', value: 'Location' }, { label: 'Device', value: 'Device' }, { label: 'Time', value: 'Time' }, { label: 'Random', value: 'Random' }] },
    ],
    encodeData: (d) => ['Smart Routing QR', (d.routingRule ? 'Routing Rule: ' + d.routingRule : ''), (d.primaryUrl || ''), (d.fallbackUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1015, name: 'Conversion Tracking QR', description: 'Track conversion campaign performance', icon: '🎯',
    categoryId: 29, subcategory: 'Optimization', filenamePrefix: 'conversion-tracking-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'conversionEvent', label: 'Conversion Event', type: 'select', options: [{ label: 'Purchase', value: 'Purchase' }, { label: 'Signup', value: 'Signup' }, { label: 'Download', value: 'Download' }, { label: 'Form Submit', value: 'Form Submit' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Conversion Campaign' },
    ],
    encodeData: (d) => ['Conversion Tracking QR', (d.conversionEvent ? 'Conversion Event: ' + d.conversionEvent : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1016, name: 'SEO QR', description: 'SEO-optimized landing page QR', icon: '🔍',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'seo-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'targetKeyword', label: 'Target Keyword', type: 'text', placeholder: 'best qr code generator' },
      { name: 'metaTitle', label: 'Meta Title', type: 'text', placeholder: 'Best QR Code Generator' },
    ],
    encodeData: (d) => ['SEO QR', (d.targetKeyword ? 'Target Keyword: ' + d.targetKeyword : ''), (d.metaTitle ? 'Meta Title: ' + d.metaTitle : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1017, name: 'UTM QR', description: 'UTM-tagged campaign QR code', icon: '🏷️',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'utm-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'utmSource', label: 'UTM Source', type: 'text', placeholder: 'newsletter' },
      { name: 'utmMedium', label: 'UTM Medium', type: 'text', placeholder: 'email' },
      { name: 'utmCampaign', label: 'UTM Campaign', type: 'text', placeholder: 'spring_sale' },
      { name: 'utmTerm', label: 'UTM Term', type: 'text', placeholder: 'qr+code' },
      { name: 'utmContent', label: 'UTM Content', type: 'text', placeholder: 'header_banner' },
    ],
    encodeData: (d) => buildUrl(d.targetUrl, { utm_source: d.utmSource, utm_medium: d.utmMedium, utm_campaign: d.utmCampaign, utm_term: d.utmTerm, utm_content: d.utmContent }),
  },
{
    id: 1018, name: 'Landing Page QR', description: 'Marketing landing page QR', icon: '🎯',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'landing-page-qr',
    formFields: [
      { name: 'pageUrl', label: 'Page URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'pageTitle', label: 'Page Title', type: 'text', placeholder: 'Special Offer Page' },
      { name: 'callToAction', label: 'Call to Action', type: 'text', placeholder: 'Get Started Today' },
    ],
    encodeData: (d) => ['Landing Page QR', (d.pageTitle ? 'Page Title: ' + d.pageTitle : ''), (d.callToAction ? 'Call to Action: ' + d.callToAction : ''), (d.pageUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1019, name: 'Traffic Source QR', description: 'Traffic source attribution QR', icon: '🔗',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'traffic-source-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'sourceType', label: 'Source Type', type: 'select', options: [{ label: 'Organic', value: 'Organic' }, { label: 'Paid', value: 'Paid' }, { label: 'Social', value: 'Social' }, { label: 'Email', value: 'Email' }, { label: 'Referral', value: 'Referral' }, { label: 'Direct', value: 'Direct' }] },
      { name: 'sourceName', label: 'Source Name', type: 'text', placeholder: 'Google Ads' },
    ],
    encodeData: (d) => ['Traffic Source QR', (d.sourceType ? 'Source Type: ' + d.sourceType : ''), (d.sourceName ? 'Source Name: ' + d.sourceName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1020, name: 'Search Campaign QR', description: 'Search engine campaign QR', icon: '🔎',
    categoryId: 29, subcategory: 'SEO', filenamePrefix: 'search-campaign-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'searchEngine', label: 'Search Engine', type: 'select', options: [{ label: 'Google', value: 'Google' }, { label: 'Bing', value: 'Bing' }, { label: 'Yahoo', value: 'Yahoo' }, { label: 'DuckDuckGo', value: 'DuckDuckGo' }] },
      { name: 'campaignKeyword', label: 'Campaign Keyword', type: 'text', placeholder: 'qr generator' },
    ],
    encodeData: (d) => ['Search Campaign QR', (d.searchEngine ? 'Search Engine: ' + d.searchEngine : ''), (d.campaignKeyword ? 'Campaign Keyword: ' + d.campaignKeyword : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1021, name: 'Website QR', description: 'Website or webpage QR code', icon: '🌐',
    categoryId: 29, subcategory: 'Website Marketing', filenamePrefix: 'website-qr',
    formFields: [
      { name: 'websiteUrl', label: 'Website URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'websiteName', label: 'Website Name', type: 'text', placeholder: 'My Website' },
      { name: 'callToAction', label: 'Call to Action', type: 'text', placeholder: 'Visit Us' },
    ],
    encodeData: (d) => ['Website QR', (d.websiteName ? 'Website Name: ' + d.websiteName : ''), (d.callToAction ? 'Call to Action: ' + d.callToAction : ''), (d.websiteUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1022, name: 'Bio Link QR', description: 'Link-in-bio style QR code', icon: '🔗',
    categoryId: 29, subcategory: 'Website Marketing', filenamePrefix: 'bio-link-qr',
    formFields: [
      { name: 'bioUrl', label: 'Bio URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'profileName', label: 'Profile Name', type: 'text', placeholder: 'Your Name' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Custom', value: 'Custom' }, { label: 'Linktree', value: 'Linktree' }, { label: 'Beacons', value: 'Beacons' }, { label: 'Carrd', value: 'Carrd' }] },
    ],
    encodeData: (d) => ['Bio Link QR', (d.profileName ? 'Profile Name: ' + d.profileName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.bioUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1023, name: 'Funnel QR', description: 'Marketing funnel entry QR code', icon: '🔻',
    categoryId: 29, subcategory: 'Website Marketing', filenamePrefix: 'funnel-qr',
    formFields: [
      { name: 'funnelUrl', label: 'Funnel URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'funnelStage', label: 'Funnel Stage', type: 'select', options: [{ label: 'Awareness', value: 'Awareness' }, { label: 'Interest', value: 'Interest' }, { label: 'Decision', value: 'Decision' }, { label: 'Action', value: 'Action' }] },
      { name: 'funnelName', label: 'Funnel Name', type: 'text', placeholder: 'Sales Funnel' },
    ],
    encodeData: (d) => ['Funnel QR', (d.funnelStage ? 'Funnel Stage: ' + d.funnelStage : ''), (d.funnelName ? 'Funnel Name: ' + d.funnelName : ''), (d.funnelUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1024, name: 'CTA Landing QR', description: 'Call-to-action landing page QR', icon: '👆',
    categoryId: 29, subcategory: 'Website Marketing', filenamePrefix: 'cta-landing-qr',
    formFields: [
      { name: 'landingUrl', label: 'Landing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'ctaText', label: 'CTA Text', type: 'text', placeholder: 'Sign Up Free' },
      { name: 'ctaType', label: 'CTA Type', type: 'select', options: [{ label: 'Shop Now', value: 'Shop Now' }, { label: 'Sign Up', value: 'Sign Up' }, { label: 'Learn More', value: 'Learn More' }, { label: 'Get Quote', value: 'Get Quote' }, { label: 'Book Demo', value: 'Book Demo' }] },
    ],
    encodeData: (d) => ['CTA Landing QR', (d.ctaText ? 'CTA Text: ' + d.ctaText : ''), (d.ctaType ? 'CTA Type: ' + d.ctaType : ''), (d.landingUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1025, name: 'Source Tracking QR', description: 'Campaign source attribution QR', icon: '📍',
    categoryId: 29, subcategory: 'Tracking', filenamePrefix: 'source-tracking-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'sourceChannel', label: 'Source Channel', type: 'select', options: [{ label: 'Email', value: 'Email' }, { label: 'Social', value: 'Social' }, { label: 'Print', value: 'Print' }, { label: 'TV', value: 'TV' }, { label: 'Radio', value: 'Radio' }, { label: 'Billboard', value: 'Billboard' }, { label: 'Event', value: 'Event' }] },
      { name: 'sourceLabel', label: 'Source Label', type: 'text', placeholder: 'NYC Billboard' },
    ],
    encodeData: (d) => ['Source Tracking QR', (d.sourceChannel ? 'Source Channel: ' + d.sourceChannel : ''), (d.sourceLabel ? 'Source Label: ' + d.sourceLabel : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1026, name: 'Referral QR', description: 'Referral program QR code', icon: '🤝',
    categoryId: 29, subcategory: 'Tracking', filenamePrefix: 'referral-qr',
    formFields: [
      { name: 'referralUrl', label: 'Referral URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'referrerName', label: 'Referrer Name', type: 'text', placeholder: 'John Doe' },
      { name: 'referralCode', label: 'Referral Code', type: 'text', placeholder: 'REF-123' },
    ],
    encodeData: (d) => ['Referral QR', (d.referrerName ? 'Referrer Name: ' + d.referrerName : ''), (d.referralCode ? 'Referral Code: ' + d.referralCode : ''), (d.referralUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1027, name: 'Attribution QR', description: 'Campaign attribution QR code', icon: '📊',
    categoryId: 29, subcategory: 'Tracking', filenamePrefix: 'attribution-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'attributionModel', label: 'Attribution Model', type: 'select', options: [{ label: 'First Touch', value: 'First Touch' }, { label: 'Last Touch', value: 'Last Touch' }, { label: 'Linear', value: 'Linear' }, { label: 'Time Decay', value: 'Time Decay' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Multi-channel Campaign' },
    ],
    encodeData: (d) => ['Attribution QR', (d.attributionModel ? 'Attribution Model: ' + d.attributionModel : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1028, name: 'Product Marketing QR', description: 'Product marketing campaign QR', icon: '📦',
    categoryId: 29, subcategory: 'Commerce', filenamePrefix: 'product-marketing-qr',
    formFields: [
      { name: 'productUrl', label: 'Product URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Widget Pro' },
      { name: 'marketingGoal', label: 'Marketing Goal', type: 'select', options: [{ label: 'Awareness', value: 'Awareness' }, { label: 'Conversion', value: 'Conversion' }, { label: 'Upsell', value: 'Upsell' }, { label: 'Cross-sell', value: 'Cross-sell' }] },
    ],
    encodeData: (d) => ['Product Marketing QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.marketingGoal ? 'Marketing Goal: ' + d.marketingGoal : ''), (d.productUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1029, name: 'Store Promotion QR', description: 'Online store promotional QR', icon: '🏪',
    categoryId: 29, subcategory: 'Commerce', filenamePrefix: 'store-promotion-qr',
    formFields: [
      { name: 'storeUrl', label: 'Store URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'promotionTitle', label: 'Promotion Title', type: 'text', placeholder: 'Mega Sale' },
      { name: 'discountType', label: 'Discount Type', type: 'select', options: [{ label: 'Percentage', value: 'Percentage' }, { label: 'Fixed', value: 'Fixed' }, { label: 'Free Shipping', value: 'Free Shipping' }, { label: 'BOGO', value: 'BOGO' }] },
    ],
    encodeData: (d) => ['Store Promotion QR', (d.promotionTitle ? 'Promotion Title: ' + d.promotionTitle : ''), (d.discountType ? 'Discount Type: ' + d.discountType : ''), (d.storeUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1030, name: 'Flash Sale QR', description: 'Limited-time flash sale QR', icon: '⚡',
    categoryId: 29, subcategory: 'Commerce', filenamePrefix: 'flash-sale-qr',
    formFields: [
      { name: 'saleUrl', label: 'Sale URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'saleTitle', label: 'Sale Title', type: 'text', placeholder: '24h Flash Sale' },
      { name: 'saleDuration', label: 'Sale Duration', type: 'text', placeholder: '24 hours' },
      { name: 'discountValue', label: 'Discount Value', type: 'text', placeholder: '50%' },
    ],
    encodeData: (d) => ['Flash Sale QR', (d.saleTitle ? 'Sale Title: ' + d.saleTitle : ''), (d.saleDuration ? 'Sale Duration: ' + d.saleDuration : ''), (d.discountValue ? 'Discount Value: ' + d.discountValue : ''), (d.saleUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1031, name: 'Product Launch QR', description: 'New product launch QR code', icon: '🆕',
    categoryId: 29, subcategory: 'Commerce', filenamePrefix: 'product-launch-qr',
    formFields: [
      { name: 'launchUrl', label: 'Launch URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'New Widget' },
      { name: 'launchDate', label: 'Launch Date', type: 'date' },
      { name: 'preOrderUrl', label: 'Pre-order URL', type: 'url', placeholder: 'https://...' },
    ],
    encodeData: (d) => ['Product Launch QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.launchDate ? 'Launch Date: ' + d.launchDate : ''), (d.launchUrl || ''), (d.preOrderUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1032, name: 'Loyalty QR', description: 'Customer loyalty program QR', icon: '⭐',
    categoryId: 29, subcategory: 'Customer Retention', filenamePrefix: 'loyalty-qr',
    formFields: [
      { name: 'loyaltyUrl', label: 'Loyalty URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'programName', label: 'Program Name', type: 'text', placeholder: 'Gold Rewards' },
      { name: 'pointsValue', label: 'Points Value', type: 'text', placeholder: '100 points = $1' },
    ],
    encodeData: (d) => ['Loyalty QR', (d.programName ? 'Program Name: ' + d.programName : ''), (d.pointsValue ? 'Points Value: ' + d.pointsValue : ''), (d.loyaltyUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1033, name: 'Membership QR', description: 'Membership program QR code', icon: '🏅',
    categoryId: 29, subcategory: 'Customer Retention', filenamePrefix: 'membership-qr',
    formFields: [
      { name: 'membershipUrl', label: 'Membership URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tierName', label: 'Tier Name', type: 'text', placeholder: 'Platinum' },
      { name: 'memberBenefits', label: 'Member Benefits', type: 'textarea', placeholder: 'Free shipping, exclusive deals...' },
    ],
    encodeData: (d) => ['Membership QR', (d.tierName ? 'Tier Name: ' + d.tierName : ''), (d.memberBenefits ? 'Member Benefits: ' + d.memberBenefits : ''), (d.membershipUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1034, name: 'Reward QR', description: 'Customer reward and incentive QR', icon: '🎁',
    categoryId: 29, subcategory: 'Customer Retention', filenamePrefix: 'reward-qr',
    formFields: [
      { name: 'rewardUrl', label: 'Reward URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rewardType', label: 'Reward Type', type: 'select', options: [{ label: 'Points', value: 'Points' }, { label: 'Cashback', value: 'Cashback' }, { label: 'Free Item', value: 'Free Item' }, { label: 'Discount', value: 'Discount' }] },
      { name: 'rewardValue', label: 'Reward Value', type: 'text', placeholder: '$10' },
    ],
    encodeData: (d) => ['Reward QR', (d.rewardType ? 'Reward Type: ' + d.rewardType : ''), (d.rewardValue ? 'Reward Value: ' + d.rewardValue : ''), (d.rewardUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1035, name: 'Repeat Customer QR', description: 'Repeat customer engagement QR', icon: '🔁',
    categoryId: 29, subcategory: 'Customer Retention', filenamePrefix: 'repeat-customer-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'incentiveType', label: 'Incentive Type', type: 'select', options: [{ label: 'Discount', value: 'Discount' }, { label: 'Free Shipping', value: 'Free Shipping' }, { label: 'Early Access', value: 'Early Access' }, { label: 'Exclusive', value: 'Exclusive' }] },
      { name: 'minOrders', label: 'Min Orders', type: 'text', placeholder: '3' },
    ],
    encodeData: (d) => ['Repeat Customer QR', (d.incentiveType ? 'Incentive Type: ' + d.incentiveType : ''), (d.minOrders ? 'Min Orders: ' + d.minOrders : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1036, name: 'Review QR', description: 'Customer review request QR', icon: '⭐',
    categoryId: 29, subcategory: 'Reviews & Reputation', filenamePrefix: 'review-qr',
    formFields: [
      { name: 'reviewUrl', label: 'Review URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Google', value: 'Google' }, { label: 'Yelp', value: 'Yelp' }, { label: 'Trustpilot', value: 'Trustpilot' }, { label: 'Amazon', value: 'Amazon' }, { label: 'Custom', value: 'Custom' }] },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'Acme Corp' },
    ],
    encodeData: (d) => ['Review QR', (d.platform ? 'Platform: ' + d.platform : ''), (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.reviewUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1037, name: 'Google Review QR', description: 'Google Business review QR code', icon: '🌟',
    categoryId: 29, subcategory: 'Reviews & Reputation', filenamePrefix: 'google-review-qr',
    formFields: [
      { name: 'googleBusinessUrl', label: 'Google Business URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'Acme Corp' },
      { name: 'reviewPrompt', label: 'Review Prompt', type: 'text', placeholder: 'Tell us about your experience!' },
    ],
    encodeData: (d) => ['Google Review QR', (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.reviewPrompt ? 'Review Prompt: ' + d.reviewPrompt : ''), (d.googleBusinessUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1038, name: 'Customer Feedback QR', description: 'Customer feedback collection QR', icon: '💬',
    categoryId: 29, subcategory: 'Reviews & Reputation', filenamePrefix: 'customer-feedback-qr',
    formFields: [
      { name: 'feedbackUrl', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'feedbackType', label: 'Feedback Type', type: 'select', options: [{ label: 'Survey', value: 'Survey' }, { label: 'Rating', value: 'Rating' }, { label: 'Open Comment', value: 'Open Comment' }, { label: 'NPS', value: 'NPS' }] },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'Acme Corp' },
    ],
    encodeData: (d) => ['Customer Feedback QR', (d.feedbackType ? 'Feedback Type: ' + d.feedbackType : ''), (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.feedbackUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1039, name: 'AI Campaign QR', description: 'AI-optimized campaign QR code', icon: '🤖',
    categoryId: 29, subcategory: 'AI Marketing', filenamePrefix: 'ai-campaign-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignGoal', label: 'Campaign Goal', type: 'select', options: [{ label: 'Awareness', value: 'Awareness' }, { label: 'Conversion', value: 'Conversion' }, { label: 'Retention', value: 'Retention' }, { label: 'Upsell', value: 'Upsell' }] },
      { name: 'aiOptimization', label: 'AI Optimization', type: 'select', options: [{ label: 'On', value: 'On' }, { label: 'Off', value: 'Off' }] },
    ],
    encodeData: (d) => ['AI Campaign QR', (d.campaignGoal ? 'Campaign Goal: ' + d.campaignGoal : ''), (d.aiOptimization ? 'AI Optimization: ' + d.aiOptimization : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1040, name: 'Personalized QR', description: 'Personalized content QR code', icon: '👤',
    categoryId: 29, subcategory: 'AI Marketing', filenamePrefix: 'personalized-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'personalizationType', label: 'Personalization Type', type: 'select', options: [{ label: 'Name', value: 'Name' }, { label: 'Location', value: 'Location' }, { label: 'Device', value: 'Device' }, { label: 'Behavior', value: 'Behavior' }] },
      { name: 'contentVariant', label: 'Content Variant', type: 'text', placeholder: 'Variant A' },
    ],
    encodeData: (d) => ['Personalized QR', (d.personalizationType ? 'Personalization Type: ' + d.personalizationType : ''), (d.contentVariant ? 'Content Variant: ' + d.contentVariant : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1041, name: 'Smart Recommendation QR', description: 'Smart product recommendation QR', icon: '💡',
    categoryId: 29, subcategory: 'AI Marketing', filenamePrefix: 'smart-recommendation-qr',
    formFields: [
      { name: 'targetUrl', label: 'Target URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'recommendationType', label: 'Recommendation Type', type: 'select', options: [{ label: 'Related', value: 'Related' }, { label: 'Trending', value: 'Trending' }, { label: 'Seasonal', value: 'Seasonal' }, { label: 'Personalized', value: 'Personalized' }] },
      { name: 'category', label: 'Category', type: 'text', placeholder: 'Electronics' },
    ],
    encodeData: (d) => ['Smart Recommendation QR', (d.recommendationType ? 'Recommendation Type: ' + d.recommendationType : ''), (d.category ? 'Category: ' + d.category : ''), (d.targetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1042, name: 'AI Landing Page QR', description: 'AI-powered landing page QR', icon: '🧠',
    categoryId: 29, subcategory: 'AI Marketing', filenamePrefix: 'ai-landing-page-qr',
    formFields: [
      { name: 'landingUrl', label: 'Landing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'optimizationGoal', label: 'Optimization Goal', type: 'select', options: [{ label: 'Conversions', value: 'Conversions' }, { label: 'Engagement', value: 'Engagement' }, { label: 'Retention', value: 'Retention' }, { label: 'Bounce Reduction', value: 'Bounce Reduction' }] },
      { name: 'pageVariant', label: 'Page Variant', type: 'text', placeholder: 'Variant B' },
    ],
    encodeData: (d) => ['AI Landing Page QR', (d.optimizationGoal ? 'Optimization Goal: ' + d.optimizationGoal : ''), (d.pageVariant ? 'Page Variant: ' + d.pageVariant : ''), (d.landingUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1043, name: 'Automated Campaign QR', description: 'Automated campaign workflow QR', icon: '⚙️',
    categoryId: 29, subcategory: 'Automation', filenamePrefix: 'automated-campaign-qr',
    formFields: [
      { name: 'workflowUrl', label: 'Workflow URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'automationType', label: 'Automation Type', type: 'select', options: [{ label: 'Drip', value: 'Drip' }, { label: 'Trigger', value: 'Trigger' }, { label: 'Scheduled', value: 'Scheduled' }, { label: 'Event-based', value: 'Event-based' }] },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Welcome Series' },
    ],
    encodeData: (d) => ['Automated Campaign QR', (d.automationType ? 'Automation Type: ' + d.automationType : ''), (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.workflowUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1044, name: 'Smart Workflow QR', description: 'Smart marketing workflow QR', icon: '🔄',
    categoryId: 29, subcategory: 'Automation', filenamePrefix: 'smart-workflow-qr',
    formFields: [
      { name: 'workflowUrl', label: 'Workflow URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'workflowType', label: 'Workflow Type', type: 'select', options: [{ label: 'Welcome', value: 'Welcome' }, { label: 'Nurture', value: 'Nurture' }, { label: 'Re-engagement', value: 'Re-engagement' }, { label: 'Post-purchase', value: 'Post-purchase' }] },
      { name: 'triggerEvent', label: 'Trigger Event', type: 'text', placeholder: 'form_submit' },
    ],
    encodeData: (d) => ['Smart Workflow QR', (d.workflowType ? 'Workflow Type: ' + d.workflowType : ''), (d.triggerEvent ? 'Trigger Event: ' + d.triggerEvent : ''), (d.workflowUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 516, name: 'Website Homepage', description: 'Link to website homepage', icon: '🏠',
    categoryId: 30, filenamePrefix: 'website-homepage',
    formFields: [
      { name: 'homepage_url', label: 'Homepage URL', type: 'url', placeholder: 'https://example.com', required: true },
    ],
    encodeData: (d) => d.homepage_url,
  },
{
    id: 517, name: 'Landing Page', description: 'Link to marketing landing page', icon: '🎯',
    categoryId: 30, filenamePrefix: 'landing-page',
    formFields: [
      { name: 'page_url', label: 'Landing Page URL', type: 'url', placeholder: 'https://example.com/offer', required: true },
      { name: 'page_title', label: 'Page Title', type: 'text' },
    ],
    encodeData: (d) => ['Landing Page', (d.page_title ? 'Page Title: ' + d.page_title : ''), (d.page_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 518, name: 'Coming Soon Page', description: 'Link to coming soon teaser', icon: '🔜',
    categoryId: 30, filenamePrefix: 'coming-soon',
    formFields: [
      { name: 'page_url', label: 'Page URL', type: 'url', placeholder: 'https://example.com/coming-soon', required: true },
      { name: 'launch_date', label: 'Launch Date', type: 'date' },
    ],
    encodeData: (d) => ['Coming Soon Page', (d.launch_date ? 'Launch Date: ' + d.launch_date : ''), (d.page_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 519, name: 'Under Construction Page', description: 'Link to under construction notice', icon: '🚧',
    categoryId: 30, filenamePrefix: 'under-construction',
    formFields: [
      { name: 'page_url', label: 'Page URL', type: 'url', placeholder: 'https://example.com/maintenance', required: true },
    ],
    encodeData: (d) => d.page_url,
  },
{
    id: 520, name: '404 Error Page', description: 'Custom 404 error page link', icon: '❌',
    categoryId: 30, filenamePrefix: '404-page',
    formFields: [
      { name: 'page_url', label: '404 Page URL', type: 'url', placeholder: 'https://example.com/404', required: true },
    ],
    encodeData: (d) => d.page_url,
  },
{
    id: 521, name: 'Maintenance Page', description: 'Scheduled maintenance notice page', icon: '🔧',
    categoryId: 30, filenamePrefix: 'maintenance-page',
    formFields: [
      { name: 'page_url', label: 'Page URL', type: 'url', placeholder: 'https://example.com/maintenance', required: true },
    ],
    encodeData: (d) => d.page_url,
  },
{
    id: 522, name: 'Blog Post', description: 'Link to a blog post or article', icon: '📝',
    categoryId: 30, filenamePrefix: 'blog-post',
    formFields: [
      { name: 'post_url', label: 'Blog Post URL', type: 'url', placeholder: 'https://blog.example.com/post', required: true },
      { name: 'title', label: 'Post Title', type: 'text' },
    ],
    encodeData: (d) => ['Blog Post', (d.title ? 'Post Title: ' + d.title : ''), (d.post_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 523, name: 'Contact Page', description: 'Link to contact us page', icon: '📧',
    categoryId: 30, filenamePrefix: 'contact-page',
    formFields: [
      { name: 'contact_url', label: 'Contact URL', type: 'url', placeholder: 'https://example.com/contact', required: true },
    ],
    encodeData: (d) => d.contact_url,
  },
{
    id: 524, name: 'About Page', description: 'Link to about us page', icon: 'ℹ️',
    categoryId: 30, filenamePrefix: 'about-page',
    formFields: [
      { name: 'about_url', label: 'About URL', type: 'url', placeholder: 'https://example.com/about', required: true },
    ],
    encodeData: (d) => d.about_url,
  },
{
    id: 525, name: 'FAQ Page', description: 'Link to frequently asked questions', icon: '❓',
    categoryId: 30, filenamePrefix: 'faq-page',
    formFields: [
      { name: 'faq_url', label: 'FAQ URL', type: 'url', placeholder: 'https://example.com/faq', required: true },
    ],
    encodeData: (d) => d.faq_url,
  },
{
    id: 526, name: 'Pricing Page', description: 'Link to pricing or plans page', icon: '💲',
    categoryId: 30, filenamePrefix: 'pricing-page',
    formFields: [
      { name: 'pricing_url', label: 'Pricing URL', type: 'url', placeholder: 'https://example.com/pricing', required: true },
    ],
    encodeData: (d) => d.pricing_url,
  },
{
    id: 527, name: 'Features Page', description: 'Link to product features page', icon: '⭐',
    categoryId: 30, filenamePrefix: 'features-page',
    formFields: [
      { name: 'features_url', label: 'Features URL', type: 'url', placeholder: 'https://example.com/features', required: true },
    ],
    encodeData: (d) => d.features_url,
  },
{
    id: 528, name: 'Testimonials Page', description: 'Link to customer testimonials', icon: '💬',
    categoryId: 30, filenamePrefix: 'testimonials-page',
    formFields: [
      { name: 'testimonials_url', label: 'Testimonials URL', type: 'url', placeholder: 'https://example.com/testimonials', required: true },
    ],
    encodeData: (d) => d.testimonials_url,
  },
{
    id: 530, name: 'Case Studies Page', description: 'Link to case studies section', icon: '📋',
    categoryId: 30, filenamePrefix: 'case-studies-page',
    formFields: [
      { name: 'cases_url', label: 'Case Studies URL', type: 'url', placeholder: 'https://example.com/cases', required: true },
    ],
    encodeData: (d) => d.cases_url,
  },
{
    id: 531, name: 'SaaS Dashboard', description: 'Link to SaaS app dashboard', icon: '🖥️',
    categoryId: 30, filenamePrefix: 'saas-dashboard',
    formFields: [
      { name: 'dashboard_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://app.example.com', required: true },
    ],
    encodeData: (d) => d.dashboard_url,
  },
{
    id: 532, name: 'Web App Login', description: 'Link to web application login', icon: '🔑',
    categoryId: 30, filenamePrefix: 'web-app-login',
    formFields: [
      { name: 'login_url', label: 'Login URL', type: 'url', placeholder: 'https://app.example.com/login', required: true },
    ],
    encodeData: (d) => d.login_url,
  },
{
    id: 533, name: 'Mobile Web App', description: 'Link to mobile web application', icon: '📱',
    categoryId: 30, filenamePrefix: 'mobile-web-app',
    formFields: [
      { name: 'app_url', label: 'Web App URL', type: 'url', placeholder: 'https://m.example.com', required: true },
    ],
    encodeData: (d) => d.app_url,
  },
{
    id: 534, name: 'PWA Install Link', description: 'Install progressive web app', icon: '📲',
    categoryId: 30, filenamePrefix: 'pwa-install',
    formFields: [
      { name: 'pwa_url', label: 'PWA URL', type: 'url', placeholder: 'https://app.example.com/install', required: true },
    ],
    encodeData: (d) => d.pwa_url,
  },
{
    id: 535, name: 'Website Feedback', description: 'Link to website feedback form', icon: '💭',
    categoryId: 30, filenamePrefix: 'website-feedback',
    formFields: [
      { name: 'feedback_url', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.feedback_url,
  },
{
    id: 536, name: 'Changelog Page', description: 'Link to product changelog', icon: '📋',
    categoryId: 30, filenamePrefix: 'changelog-page',
    formFields: [
      { name: 'changelog_url', label: 'Changelog URL', type: 'url', placeholder: 'https://example.com/changelog', required: true },
    ],
    encodeData: (d) => d.changelog_url,
  },
{
    id: 537, name: 'Status Page', description: 'Link to service status page', icon: '🟢',
    categoryId: 30, filenamePrefix: 'status-page',
    formFields: [
      { name: 'status_url', label: 'Status Page URL', type: 'url', placeholder: 'https://status.example.com', required: true },
    ],
    encodeData: (d) => d.status_url,
  },

{
    id: 538, name: 'YouTube Video', description: 'Link to YouTube video', icon: '▶️',
    categoryId: 31, filenamePrefix: 'youtube-video',
    formFields: [
      { name: 'video_url', label: 'YouTube URL', type: 'url', placeholder: 'https://youtube.com/watch?v=...', required: true },
    ],
    encodeData: (d) => d.video_url,
  },
{
    id: 539, name: 'YouTube Shorts', description: 'Link to YouTube Shorts video', icon: '📱',
    categoryId: 31, filenamePrefix: 'youtube-shorts',
    formFields: [
      { name: 'shorts_url', label: 'Shorts URL', type: 'url', placeholder: 'https://youtube.com/shorts/...', required: true },
    ],
    encodeData: (d) => d.shorts_url,
  },
{
    id: 540, name: 'TikTok Video', description: 'Link to TikTok video', icon: '🎵',
    categoryId: 31, filenamePrefix: 'tiktok-video',
    formFields: [
      { name: 'video_url', label: 'TikTok URL', type: 'url', placeholder: 'https://tiktok.com/@user/video/...', required: true },
    ],
    encodeData: (d) => d.video_url,
  },
{
    id: 541, name: 'Instagram Reels', description: 'Link to Instagram Reel', icon: '🎬',
    categoryId: 31, filenamePrefix: 'instagram-reels',
    formFields: [
      { name: 'reel_url', label: 'Reel URL', type: 'url', placeholder: 'https://instagram.com/reel/...', required: true },
    ],
    encodeData: (d) => d.reel_url,
  },
{
    id: 542, name: 'Facebook Reels', description: 'Link to Facebook Reel', icon: '🎬',
    categoryId: 31, filenamePrefix: 'facebook-reels',
    formFields: [
      { name: 'reel_url', label: 'Reel URL', type: 'url', placeholder: 'https://facebook.com/reel/...', required: true },
    ],
    encodeData: (d) => d.reel_url,
  },
{
    id: 543, name: 'Twitter / X Post', description: 'Link to X (Twitter) post', icon: '🐦',
    categoryId: 31, filenamePrefix: 'x-post',
    formFields: [
      { name: 'post_url', label: 'Post URL', type: 'url', placeholder: 'https://x.com/user/status/...', required: true },
    ],
    encodeData: (d) => d.post_url,
  },
{
    id: 544, name: 'LinkedIn Post', description: 'Link to LinkedIn post', icon: '💼',
    categoryId: 31, filenamePrefix: 'linkedin-post',
    formFields: [
      { name: 'post_url', label: 'Post URL', type: 'url', placeholder: 'https://linkedin.com/posts/...', required: true },
    ],
    encodeData: (d) => d.post_url,
  },
{
    id: 545, name: 'Pinterest Pin', description: 'Link to Pinterest pin', icon: '📌',
    categoryId: 31, filenamePrefix: 'pinterest-pin',
    formFields: [
      { name: 'pin_url', label: 'Pin URL', type: 'url', placeholder: 'https://pinterest.com/pin/...', required: true },
    ],
    encodeData: (d) => d.pin_url,
  },
{
    id: 546, name: 'Patreon Page', description: 'Link to Patreon creator page', icon: '🎨',
    categoryId: 31, filenamePrefix: 'patreon',
    formFields: [
      { name: 'patreon_url', label: 'Patreon URL', type: 'url', placeholder: 'https://patreon.com/creator', required: true },
    ],
    encodeData: (d) => d.patreon_url,
  },
{
    id: 547, name: 'Ko-fi Support', description: 'Support creator on Ko-fi', icon: '☕',
    categoryId: 31, filenamePrefix: 'ko-fi',
    formFields: [
      { name: 'kofi_url', label: 'Ko-fi URL', type: 'url', placeholder: 'https://ko-fi.com/creator', required: true },
    ],
    encodeData: (d) => d.kofi_url,
  },
{
    id: 548, name: 'Buy Me a Coffee', description: 'Support creator with a coffee', icon: '☕',
    categoryId: 31, filenamePrefix: 'buy-me-coffee',
    formFields: [
      { name: 'coffee_url', label: 'Buy Me a Coffee URL', type: 'url', placeholder: 'https://buymeacoffee.com/creator', required: true },
    ],
    encodeData: (d) => d.coffee_url,
  },
{
    id: 549, name: 'Substack Post', description: 'Link to Substack article', icon: '📬',
    categoryId: 31, filenamePrefix: 'substack-post',
    formFields: [
      { name: 'post_url', label: 'Post URL', type: 'url', placeholder: 'https://name.substack.com/p/...', required: true },
    ],
    encodeData: (d) => d.post_url,
  },
{
    id: 550, name: 'WordPress Blog', description: 'Link to WordPress blog post', icon: '📝',
    categoryId: 31, filenamePrefix: 'wordpress-blog',
    formFields: [
      { name: 'blog_url', label: 'Blog URL', type: 'url', placeholder: 'https://blog.wordpress.com/...', required: true },
    ],
    encodeData: (d) => d.blog_url,
  },
{
    id: 551, name: 'Twitch Stream', description: 'Link to Twitch live stream', icon: '🎮',
    categoryId: 31, filenamePrefix: 'twitch-stream',
    formFields: [
      { name: 'stream_url', label: 'Twitch URL', type: 'url', placeholder: 'https://twitch.tv/streamer', required: true },
    ],
    encodeData: (d) => d.stream_url,
  },
{
    id: 552, name: 'Kick Stream', description: 'Link to Kick live stream', icon: '🟢',
    categoryId: 31, filenamePrefix: 'kick-stream',
    formFields: [
      { name: 'stream_url', label: 'Kick URL', type: 'url', placeholder: 'https://kick.com/streamer', required: true },
    ],
    encodeData: (d) => d.stream_url,
  },
{
    id: 553, name: 'Content Calendar', description: 'Link to content publishing calendar', icon: '📅',
    categoryId: 31, filenamePrefix: 'content-calendar',
    formFields: [
      { name: 'calendar_url', label: 'Calendar URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calendar_url,
  },
{
    id: 554, name: 'Creator Toolkit', description: 'Link to creator tools and resources', icon: '🛠️',
    categoryId: 31, filenamePrefix: 'creator-toolkit',
    formFields: [
      { name: 'toolkit_url', label: 'Toolkit URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.toolkit_url,
  },
{
    id: 555, name: 'Fan Community', description: 'Link to fan community or Discord', icon: '👥',
    categoryId: 31, filenamePrefix: 'fan-community',
    formFields: [
      { name: 'community_url', label: 'Community URL', type: 'url', placeholder: 'https://discord.gg/...', required: true },
    ],
    encodeData: (d) => d.community_url,
  },
{
    id: 556, name: 'Creator Merch Store', description: 'Link to creator merchandise store', icon: '👕',
    categoryId: 31, filenamePrefix: 'creator-merch',
    formFields: [
      { name: 'merch_url', label: 'Merch Store URL', type: 'url', placeholder: 'https://store.creator.com', required: true },
    ],
    encodeData: (d) => d.merch_url,
  },
{
    id: 557, name: 'Creator Tips', description: 'Link to creator tips and tutorials', icon: '💡',
    categoryId: 31, filenamePrefix: 'creator-tips',
    formFields: [
      { name: 'tips_url', label: 'Tips URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tips_url,
  },
{
    id: 558, name: 'Collab Inquiry', description: 'Link for brand collaboration inquiry', icon: '🤝',
    categoryId: 31, filenamePrefix: 'collab-inquiry',
    formFields: [
      { name: 'collab_url', label: 'Collab Form URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.collab_url,
  },
{
    id: 559, name: 'Gumroad Product', description: 'Link to Gumroad digital product', icon: '🛍️',
    categoryId: 31, filenamePrefix: 'gumroad-product',
    formFields: [
      { name: 'gumroad_url', label: 'Gumroad URL', type: 'url', placeholder: 'https://creator.gumroad.com/l/...', required: true },
    ],
    encodeData: (d) => d.gumroad_url,
  },

{
    id: 560, name: 'Stock Market Link', description: 'Link to stock market dashboard', icon: '📈',
    categoryId: 32, filenamePrefix: 'stock-market',
    formFields: [
      { name: 'stock_url', label: 'Dashboard URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.stock_url,
  },
{
    id: 561, name: 'Mutual Fund Info', description: 'Link to mutual fund details', icon: '📊',
    categoryId: 32, filenamePrefix: 'mutual-fund',
    formFields: [
      { name: 'fund_url', label: 'Fund URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'fund_name', label: 'Fund Name', type: 'text' },
    ],
    encodeData: (d) => ['Mutual Fund Info', (d.fund_name ? 'Fund Name: ' + d.fund_name : ''), (d.fund_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 562, name: 'SIP Calculator Link', description: 'Link to SIP investment calculator', icon: '🧮',
    categoryId: 32, filenamePrefix: 'sip-calculator',
    formFields: [
      { name: 'calculator_url', label: 'Calculator URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 563, name: 'Investment Portfolio', description: 'Link to investment portfolio view', icon: '💼',
    categoryId: 32, filenamePrefix: 'investment-portfolio',
    formFields: [
      { name: 'portfolio_url', label: 'Portfolio URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.portfolio_url,
  },
{
    id: 564, name: 'EMI Calculator Link', description: 'Link to EMI loan calculator', icon: '🏦',
    categoryId: 32, filenamePrefix: 'emi-calculator',
    formFields: [
      { name: 'calculator_url', label: 'Calculator URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 565, name: 'FD Calculator Link', description: 'Link to fixed deposit calculator', icon: '🏦',
    categoryId: 32, filenamePrefix: 'fd-calculator',
    formFields: [
      { name: 'calculator_url', label: 'Calculator URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 566, name: 'RD Calculator Link', description: 'Link to recurring deposit calculator', icon: '🏦',
    categoryId: 32, filenamePrefix: 'rd-calculator',
    formFields: [
      { name: 'calculator_url', label: 'Calculator URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 567, name: 'Tax Calculator Link', description: 'Link to income tax calculator', icon: '📋',
    categoryId: 32, filenamePrefix: 'tax-calculator',
    formFields: [
      { name: 'calculator_url', label: 'Calculator URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.calculator_url,
  },
{
    id: 568, name: 'Insurance Premium Link', description: 'Link to insurance premium details', icon: '🛡️',
    categoryId: 32, filenamePrefix: 'insurance-premium',
    formFields: [
      { name: 'insurance_url', label: 'Insurance URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.insurance_url,
  },
{
    id: 569, name: 'Demat Account Link', description: 'Link to demat/trading account', icon: '📊',
    categoryId: 32, filenamePrefix: 'demat-account',
    formFields: [
      { name: 'demat_url', label: 'Demat URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.demat_url,
  },
{
    id: 570, name: 'Trading Platform Link', description: 'Link to stock trading platform', icon: '📈',
    categoryId: 32, filenamePrefix: 'trading-platform',
    formFields: [
      { name: 'trading_url', label: 'Trading Platform URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.trading_url,
  },
{
    id: 571, name: 'Financial Report', description: 'Link to financial statement or report', icon: '📄',
    categoryId: 32, filenamePrefix: 'financial-report',
    formFields: [
      { name: 'report_url', label: 'Report URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.report_url,
  },
{
    id: 572, name: 'Budget Planner Link', description: 'Link to budget planning tool', icon: '💰',
    categoryId: 32, filenamePrefix: 'budget-planner',
    formFields: [
      { name: 'budget_url', label: 'Budget Tool URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.budget_url,
  },
{
    id: 573, name: 'Expense Tracker Link', description: 'Link to expense tracking tool', icon: '📊',
    categoryId: 32, filenamePrefix: 'expense-tracker',
    formFields: [
      { name: 'tracker_url', label: 'Tracker URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.tracker_url,
  },
{
    id: 574, name: 'Savings Goal Link', description: 'Link to savings goal tracker', icon: '🎯',
    categoryId: 32, filenamePrefix: 'savings-goal',
    formFields: [
      { name: 'savings_url', label: 'Savings Tool URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.savings_url,
  },
{
    id: 575, name: 'Retirement Planner', description: 'Link to retirement planning tool', icon: '🏖️',
    categoryId: 32, filenamePrefix: 'retirement-planner',
    formFields: [
      { name: 'retirement_url', label: 'Planner URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.retirement_url,
  },
{
    id: 576, name: 'Loan Application Link', description: 'Link to loan application page', icon: '🏦',
    categoryId: 32, filenamePrefix: 'loan-application',
    formFields: [
      { name: 'loan_url', label: 'Loan URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.loan_url,
  },
{
    id: 577, name: 'Credit Score Check', description: 'Link to credit score check page', icon: '📊',
    categoryId: 32, filenamePrefix: 'credit-score',
    formFields: [
      { name: 'score_url', label: 'Credit Score URL', type: 'url', placeholder: 'https://...', required: true },
    ],
    encodeData: (d) => d.score_url,
  },

{
    id: 578, name: 'URL QR', description: 'Basic URL QR code for any web link', icon: '🔗',
    categoryId: 33, popular: true, filenamePrefix: 'url-qr',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://example.com', required: true, helperText: 'Enter the full URL including https://', autoComplete: 'url' },
    ],
    encodeData: (d) => d.url?.startsWith('http') ? d.url : 'https://' + d.url,
  },
{
    id: 579, name: 'Website QR', description: 'Full website page QR code', icon: '🌐',
    categoryId: 33, filenamePrefix: 'website-qr',
    formFields: [
      { name: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com', required: true, autoComplete: 'url' },
      { name: 'title', label: 'Page Title', type: 'text', placeholder: 'My Website' },
    ],
    encodeData: (d) => ['Website QR', d.title ? 'Title: ' + d.title : '', (d.url?.startsWith('http') ? d.url : d.url ? 'https://' + d.url : '')].filter(Boolean).join(' | '),
  },
{
    id: 580, name: 'Dynamic URL QR', description: 'Editable redirect URL that can be changed after printing', icon: '🔗',
    categoryId: 33, filenamePrefix: 'dynamic-url',
    formFields: [
      { name: 'redirect_url', label: 'Redirect URL', type: 'url', placeholder: 'https://example.com/landing', required: true, helperText: 'This URL can be changed later' },
      { name: 'label', label: 'Label', type: 'text', placeholder: 'Campaign Spring 2025' },
    ],
    encodeData: (d) => ['Dynamic URL QR', (d.label ? 'Label: ' + d.label : ''), (d.redirect_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 581, name: 'Deep Link QR', description: 'App deep link with fallback URL', icon: '🔗',
    categoryId: 33, filenamePrefix: 'deep-link',
    formFields: [
      { name: 'deep_link_url', label: 'Deep Link URL', type: 'url', placeholder: 'myapp://path/page', required: true, helperText: 'App-specific deep link URL' },
      { name: 'fallback_url', label: 'Fallback URL', type: 'url', placeholder: 'https://example.com' },
      { name: 'app_name', label: 'App Name', type: 'text', placeholder: 'MyApp' },
    ],
    encodeData: (d) => ['Deep Link QR', (d.app_name ? 'App Name: ' + d.app_name : ''), (d.deep_link_url || ''), (d.fallback_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 582, name: 'Smart Redirect QR', description: 'Context-aware redirect based on device', icon: '🔗',
    categoryId: 33, filenamePrefix: 'smart-redirect',
    formFields: [
      { name: 'default_url', label: 'Default URL', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'mobile_url', label: 'Mobile URL', type: 'url', placeholder: 'https://m.example.com' },
      { name: 'desktop_url', label: 'Desktop URL', type: 'url', placeholder: 'https://desktop.example.com' },
    ],
    encodeData: (d) => ['Smart Redirect QR', (d.default_url || ''), (d.mobile_url || ''), (d.desktop_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 583, name: 'Landing Page QR', description: 'Marketing landing page link', icon: '🔗',
    categoryId: 33, filenamePrefix: 'landing-page',
    formFields: [
      { name: 'page_url', label: 'Landing Page URL', type: 'url', placeholder: 'https://example.com/landing', required: true },
      { name: 'campaign_name', label: 'Campaign Name', type: 'text', placeholder: 'Spring Sale 2025' },
    ],
    encodeData: (d) => ['Landing Page QR', (d.campaign_name ? 'Campaign Name: ' + d.campaign_name : ''), (d.page_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 584, name: 'App Link QR', description: 'App store/universal link for iOS, Android, and web', icon: '🔗',
    categoryId: 33, filenamePrefix: 'app-link',
    formFields: [
      { name: 'ios_url', label: 'iOS App Store URL', type: 'url', placeholder: 'https://apps.apple.com/app/...', required: true },
      { name: 'android_url', label: 'Android Play Store URL', type: 'url', placeholder: 'https://play.google.com/store/apps/...' },
      { name: 'web_fallback_url', label: 'Web Fallback URL', type: 'url', placeholder: 'https://example.com' },
    ],
    encodeData: (d) => ['App Link QR', (d.ios_url || ''), (d.android_url || ''), (d.web_fallback_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 585, name: 'Bio Link QR', description: 'Link-in-bio page for social profiles', icon: '🔗',
    categoryId: 33, filenamePrefix: 'bio-link',
    formFields: [
      { name: 'bio_url', label: 'Bio Page URL', type: 'url', placeholder: 'https://linktr.ee/username', required: true },
      { name: 'platform', label: 'Platform', type: 'select', defaultValue: 'linktree', options: [{ label: 'Linktree', value: 'linktree' }, { label: 'Bento', value: 'bento' }, { label: 'Carrd', value: 'carrd' }, { label: 'Custom', value: 'custom' }] },
    ],
    encodeData: (d) => ['Bio Link QR', (d.platform ? 'Platform: ' + d.platform : ''), (d.bio_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 586, name: 'Short Link QR', description: 'Shortened URL QR code', icon: '🔗',
    categoryId: 33, filenamePrefix: 'short-link',
    formFields: [
      { name: 'short_url', label: 'Short URL', type: 'url', placeholder: 'https://bit.ly/abc123', required: true },
      { name: 'original_url', label: 'Original URL', type: 'url', placeholder: 'https://example.com/very-long-url' },
    ],
    encodeData: (d) => ['Short Link QR', (d.short_url || ''), (d.original_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 587, name: 'Geo Redirect QR', description: 'Location-based redirect URL', icon: '🌍',
    categoryId: 33, filenamePrefix: 'geo-redirect',
    formFields: [
      { name: 'default_url', label: 'Default URL', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'region_url_1', label: 'Region 1 URL', type: 'url', placeholder: 'https://example.com/us', section: 'Region 1' },
      { name: 'region_code_1', label: 'Region 1 Code', type: 'text', placeholder: 'US', section: 'Region 1', helperText: 'ISO country code' },
      { name: 'region_url_2', label: 'Region 2 URL', type: 'url', placeholder: 'https://example.com/eu', section: 'Region 2' },
      { name: 'region_code_2', label: 'Region 2 Code', type: 'text', placeholder: 'EU', section: 'Region 2', helperText: 'ISO country code' },
    ],
    encodeData: (d) => ['Geo Redirect QR', (d.region_code_1 ? 'Region 1 Code: ' + d.region_code_1 : ''), (d.region_code_2 ? 'Region 2 Code: ' + d.region_code_2 : ''), (d.default_url || ''), (d.region_url_1 || ''), (d.region_url_2 || '')].filter(Boolean).join(' | '),
  },
{
    id: 588, name: 'Device Redirect QR', description: 'Device-based redirect URL', icon: '📱',
    categoryId: 33, filenamePrefix: 'device-redirect',
    formFields: [
      { name: 'default_url', label: 'Default URL', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'ios_url', label: 'iOS URL', type: 'url', placeholder: 'https://apps.apple.com/...' },
      { name: 'android_url', label: 'Android URL', type: 'url', placeholder: 'https://play.google.com/...' },
      { name: 'desktop_url', label: 'Desktop URL', type: 'url', placeholder: 'https://desktop.example.com' },
    ],
    encodeData: (d) => ['Device Redirect QR', (d.default_url || ''), (d.ios_url || ''), (d.android_url || ''), (d.desktop_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 589, name: 'Language Redirect QR', description: 'Language-based redirect URL', icon: '🗣️',
    categoryId: 33, filenamePrefix: 'language-redirect',
    formFields: [
      { name: 'default_url', label: 'Default URL', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'lang_url_1', label: 'Language 1 URL', type: 'url', placeholder: 'https://example.com/es', section: 'Language 1' },
      { name: 'lang_code_1', label: 'Language 1 Code', type: 'text', placeholder: 'es', section: 'Language 1', helperText: 'ISO language code' },
      { name: 'lang_url_2', label: 'Language 2 URL', type: 'url', placeholder: 'https://example.com/fr', section: 'Language 2' },
      { name: 'lang_code_2', label: 'Language 2 Code', type: 'text', placeholder: 'fr', section: 'Language 2', helperText: 'ISO language code' },
    ],
    encodeData: (d) => ['Language Redirect QR', (d.lang_code_1 ? 'Language 1 Code: ' + d.lang_code_1 : ''), (d.lang_code_2 ? 'Language 2 Code: ' + d.lang_code_2 : ''), (d.default_url || ''), (d.lang_url_1 || ''), (d.lang_url_2 || '')].filter(Boolean).join(' | '),
  },
{
    id: 590, name: 'Time-Based Redirect QR', description: 'Time-window redirect URL', icon: '⏰',
    categoryId: 33, filenamePrefix: 'time-based-redirect',
    formFields: [
      { name: 'active_url', label: 'Active URL', type: 'url', placeholder: 'https://example.com/promo', required: true, helperText: 'URL shown during active time window' },
      { name: 'expired_url', label: 'Expired URL', type: 'url', placeholder: 'https://example.com/expired', helperText: 'URL shown after time window ends' },
      { name: 'start_time', label: 'Start Time', type: 'datetime-local' },
      { name: 'end_time', label: 'End Time', type: 'datetime-local' },
    ],
    encodeData: (d) => ['Time-Based Redirect QR', (d.start_time ? 'Start Time: ' + d.start_time : ''), (d.end_time ? 'End Time: ' + d.end_time : ''), (d.active_url || ''), (d.expired_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 591, name: 'A/B Redirect QR', description: 'A/B split test redirect URL', icon: '🔬',
    categoryId: 33, filenamePrefix: 'a-b-redirect',
    formFields: [
      { name: 'url_a', label: 'URL A', type: 'url', placeholder: 'https://variant-a.com', required: true },
      { name: 'url_b', label: 'URL B', type: 'url', placeholder: 'https://variant-b.com', required: true },
      { name: 'split_ratio', label: 'Split Ratio', type: 'select', defaultValue: '50/50', options: [{ label: '50/50', value: '50/50' }, { label: '70/30', value: '70/30' }, { label: '80/20', value: '80/20' }] },
    ],
    encodeData: (d) => ['A/B Redirect QR', (d.split_ratio ? 'Split Ratio: ' + d.split_ratio : ''), (d.url_a || ''), (d.url_b || '')].filter(Boolean).join(' | '),
  },

{
    id: 592, name: 'UTM QR', description: 'URL with UTM tracking parameters', icon: '📊',
    categoryId: 33, filenamePrefix: 'utm-qr',
    formFields: [
      { name: 'base_url', label: 'Base URL', type: 'url', placeholder: 'https://example.com/page', required: true },
      { name: 'utm_source', label: 'UTM Source', type: 'text', placeholder: 'google', helperText: 'e.g., google, newsletter, facebook' },
      { name: 'utm_medium', label: 'UTM Medium', type: 'text', placeholder: 'cpc', helperText: 'e.g., cpc, email, social' },
      { name: 'utm_campaign', label: 'UTM Campaign', type: 'text', placeholder: 'spring_sale', helperText: 'Campaign name' },
      { name: 'utm_term', label: 'UTM Term', type: 'text', placeholder: 'running+shoes', helperText: 'Paid search keywords' },
      { name: 'utm_content', label: 'UTM Content', type: 'text', placeholder: 'logolink', helperText: 'A/B test differentiation' },
    ],
    encodeData: (d) => buildUrl(d.base_url, { utm_source: d.utm_source, utm_medium: d.utm_medium, utm_campaign: d.utm_campaign, utm_term: d.utm_term, utm_content: d.utm_content }),
  },
{
    id: 593, name: 'Campaign QR', description: 'Marketing campaign link with tracking', icon: '📢',
    categoryId: 33, filenamePrefix: 'campaign-qr',
    formFields: [
      { name: 'campaign_url', label: 'Campaign URL', type: 'url', placeholder: 'https://example.com/campaign', required: true },
      { name: 'campaign_name', label: 'Campaign Name', type: 'text', placeholder: 'Spring Sale 2025' },
      { name: 'campaign_id', label: 'Campaign ID', type: 'text', placeholder: 'CAMP-2025-001' },
    ],
    encodeData: (d) => buildUrl(d.campaign_url, { utm_campaign: d.campaign_name, cid: d.campaign_id }),
  },
{
    id: 594, name: 'CTA QR', description: 'Call-to-action link with button text', icon: '🎯',
    categoryId: 33, filenamePrefix: 'cta-qr',
    formFields: [
      { name: 'cta_url', label: 'CTA URL', type: 'url', placeholder: 'https://example.com/action', required: true },
      { name: 'cta_text', label: 'CTA Button Text', type: 'select', defaultValue: 'shop_now', options: [{ label: 'Shop Now', value: 'shop_now' }, { label: 'Learn More', value: 'learn_more' }, { label: 'Sign Up', value: 'sign_up' }, { label: 'Get Started', value: 'get_started' }, { label: 'Download', value: 'download' }, { label: 'Contact Us', value: 'contact_us' }] },
      { name: 'headline', label: 'Headline', type: 'text', placeholder: 'Limited Time Offer!' },
    ],
    encodeData: (d) => ['CTA QR', (d.cta_text ? 'CTA Button Text: ' + d.cta_text : ''), (d.headline ? 'Headline: ' + d.headline : ''), (d.cta_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 595, name: 'Retargeting QR', description: 'Retargeting pixel link for ad tracking', icon: '🔄',
    categoryId: 33, filenamePrefix: 'retargeting-qr',
    formFields: [
      { name: 'page_url', label: 'Page URL', type: 'url', placeholder: 'https://example.com/landing', required: true, helperText: 'Page with retargeting pixel' },
      { name: 'pixel_id', label: 'Pixel ID', type: 'text', placeholder: 'PIXEL-123456', helperText: 'Facebook/Meta or Google pixel ID' },
    ],
    encodeData: (d) => ['Retargeting QR', (d.pixel_id ? 'Pixel ID: ' + d.pixel_id : ''), (d.page_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 596, name: 'Conversion QR', description: 'Conversion tracking link', icon: '✅',
    categoryId: 33, filenamePrefix: 'conversion-qr',
    formFields: [
      { name: 'conversion_url', label: 'Conversion URL', type: 'url', placeholder: 'https://example.com/thank-you', required: true },
      { name: 'conversion_id', label: 'Conversion ID', type: 'text', placeholder: 'CONV-001', helperText: 'Google Ads conversion ID' },
      { name: 'conversion_label', label: 'Conversion Label', type: 'text', placeholder: 'LABEL-001', helperText: 'Google Ads conversion label' },
    ],
    encodeData: (d) => ['Conversion QR', (d.conversion_id ? 'Conversion ID: ' + d.conversion_id : ''), (d.conversion_label ? 'Conversion Label: ' + d.conversion_label : ''), (d.conversion_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 597, name: 'Lead QR', description: 'Lead capture link for form submissions', icon: '🧲',
    categoryId: 33, filenamePrefix: 'lead-qr',
    formFields: [
      { name: 'lead_form_url', label: 'Lead Form URL', type: 'url', placeholder: 'https://example.com/lead-form', required: true },
      { name: 'lead_source', label: 'Lead Source', type: 'text', placeholder: 'QR Code', helperText: 'Track where the lead came from' },
      { name: 'campaign_name', label: 'Campaign Name', type: 'text', placeholder: 'Lead Gen Campaign 2025' },
    ],
    encodeData: (d) => ['Lead QR', (d.lead_source ? 'Lead Source: ' + d.lead_source : ''), (d.campaign_name ? 'Campaign Name: ' + d.campaign_name : ''), (d.lead_form_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1208, name: 'Dark Kitchen QR', description: 'Dark kitchen or ghost kitchen operations', icon: '🌑',
    categoryId: 34, filenamePrefix: 'dark-kitchen-qr', subcategory: 'Core Kitchen Systems',
    formFields: [
      { name: 'kitchenUrl', label: 'Kitchen URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'kitchenName', label: 'Kitchen Name', type: 'text', placeholder: 'Dark Kitchen Hub' },
      { name: 'kitchenType', label: 'Kitchen Type', type: 'select', options: [{ label: 'Ghost Kitchen', value: 'Ghost Kitchen' }, { label: 'Cloud Kitchen', value: 'Cloud Kitchen' }, { label: 'Virtual Brand', value: 'Virtual Brand' }, { label: 'Shared Kitchen', value: 'Shared Kitchen' }] },
    ],
    encodeData: (d) => ['Dark Kitchen QR', (d.kitchenName ? 'Kitchen Name: ' + d.kitchenName : ''), (d.kitchenType ? 'Kitchen Type: ' + d.kitchenType : ''), (d.kitchenUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1209, name: 'Kitchen Brand QR', description: 'Cloud kitchen brand identity QR', icon: '🏷️',
    categoryId: 34, filenamePrefix: 'kitchen-brand-qr', subcategory: 'Core Kitchen Systems',
    formFields: [
      { name: 'brandUrl', label: 'Brand URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Kitchen Brand' },
      { name: 'cuisineType', label: 'Cuisine Type', type: 'text', placeholder: 'Italian, Asian, Mexican...' },
    ],
    encodeData: (d) => ['Kitchen Brand QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.cuisineType ? 'Cuisine Type: ' + d.cuisineType : ''), (d.brandUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1210, name: 'Multi Brand Kitchen QR', description: 'Multi-brand cloud kitchen QR code', icon: '🍽️',
    categoryId: 34, filenamePrefix: 'multi-brand-kitchen-qr', subcategory: 'Core Kitchen Systems',
    formFields: [
      { name: 'hubUrl', label: 'Hub URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'hubName', label: 'Hub Name', type: 'text', placeholder: 'Kitchen Hub' },
      { name: 'brandCount', label: 'Brand Count', type: 'number', placeholder: '3', min: 1 },
    ],
    encodeData: (d) => ['Multi Brand Kitchen QR', (d.hubName ? 'Hub Name: ' + d.hubName : ''), (d.brandCount ? 'Brand Count: ' + d.brandCount : ''), (d.hubUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1211, name: 'Delivery Menu QR', description: 'Delivery-optimized menu QR code', icon: '📋',
    categoryId: 34, filenamePrefix: 'delivery-menu-qr', subcategory: 'Core Kitchen Systems',
    formFields: [
      { name: 'menuUrl', label: 'Menu URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'restaurantName', label: 'Restaurant Name', type: 'text', placeholder: 'My Restaurant' },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Own Website', value: 'Own Website' }, { label: 'Swiggy', value: 'Swiggy' }, { label: 'Zomato', value: 'Zomato' }, { label: 'Uber Eats', value: 'Uber Eats' }, { label: 'Multi-platform', value: 'Multi-platform' }] },
    ],
    encodeData: (d) => ['Delivery Menu QR', (d.restaurantName ? 'Restaurant Name: ' + d.restaurantName : ''), (d.platform ? 'Platform: ' + d.platform : ''), (d.menuUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1212, name: 'Digital Food Menu QR', description: 'Digital food menu for cloud kitchen', icon: '📱',
    categoryId: 34, filenamePrefix: 'digital-food-menu-qr', subcategory: 'Core Kitchen Systems',
    formFields: [
      { name: 'menuUrl', label: 'Menu URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Cloud Kitchen' },
      { name: 'menuType', label: 'Menu Type', type: 'select', options: [{ label: 'Full Menu', value: 'Full Menu' }, { label: 'Quick Order', value: 'Quick Order' }, { label: 'Combo', value: 'Combo' }, { label: 'Daily Special', value: 'Daily Special' }] },
    ],
    encodeData: (d) => ['Digital Food Menu QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.menuType ? 'Menu Type: ' + d.menuType : ''), (d.menuUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1213, name: 'Delivery Order QR', description: 'Place a delivery order QR code', icon: '🛵',
    categoryId: 34, filenamePrefix: 'delivery-order-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'orderUrl', label: 'Order URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'restaurantName', label: 'Restaurant Name', type: 'text', placeholder: 'My Restaurant' },
      { name: 'orderType', label: 'Order Type', type: 'select', options: [{ label: 'Delivery', value: 'Delivery' }, { label: 'Pickup', value: 'Pickup' }, { label: 'Dine-in', value: 'Dine-in' }, { label: 'Curbside', value: 'Curbside' }] },
    ],
    encodeData: (d) => ['Delivery Order QR', (d.restaurantName ? 'Restaurant Name: ' + d.restaurantName : ''), (d.orderType ? 'Order Type: ' + d.orderType : ''), (d.orderUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1214, name: 'Restaurant Checkout QR', description: 'Restaurant checkout and payment link', icon: '💳',
    categoryId: 34, filenamePrefix: 'restaurant-checkout-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'checkoutUrl', label: 'Checkout URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'restaurantName', label: 'Restaurant Name', type: 'text', placeholder: 'My Restaurant' },
      { name: 'totalAmount', label: 'Total Amount', type: 'text', placeholder: '$25.00' },
    ],
    encodeData: (d) => ['Restaurant Checkout QR', (d.restaurantName ? 'Restaurant Name: ' + d.restaurantName : ''), (d.totalAmount ? 'Total Amount: ' + d.totalAmount : ''), (d.checkoutUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1215, name: 'Delivery Payment QR', description: 'Delivery payment and receipt QR', icon: '💰',
    categoryId: 34, filenamePrefix: 'delivery-payment-qr', subcategory: 'Ordering',
    formFields: [
      { name: 'paymentUrl', label: 'Payment URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'orderId', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
      { name: 'amount', label: 'Amount', type: 'text', placeholder: '$15.00' },
      { name: 'paymentMethod', label: 'Payment Method', type: 'select', options: [{ label: 'UPI', value: 'UPI' }, { label: 'Card', value: 'Card' }, { label: 'Cash', value: 'Cash' }, { label: 'Wallet', value: 'Wallet' }, { label: 'Prepaid', value: 'Prepaid' }] },
    ],
    encodeData: (d) => ['Delivery Payment QR', (d.orderId ? 'Order ID: ' + d.orderId : ''), (d.amount ? 'Amount: ' + d.amount : ''), (d.paymentMethod ? 'Payment Method: ' + d.paymentMethod : ''), (d.paymentUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1216, name: 'Rider QR', description: 'Delivery rider identity and assignment', icon: '🏍️',
    categoryId: 34, filenamePrefix: 'rider-qr', subcategory: 'Delivery Workflow',
    formFields: [
      { name: 'riderUrl', label: 'Rider URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'riderName', label: 'Rider Name', type: 'text', placeholder: 'John Doe' },
      { name: 'riderId', label: 'Rider ID', type: 'text', placeholder: 'RDR-001' },
    ],
    encodeData: (d) => ['Rider QR', (d.riderName ? 'Rider Name: ' + d.riderName : ''), (d.riderId ? 'Rider ID: ' + d.riderId : ''), (d.riderUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1217, name: 'Delivery Verification QR', description: 'Delivery order verification QR code', icon: '✅',
    categoryId: 34, filenamePrefix: 'delivery-verification-qr', subcategory: 'Delivery Workflow',
    formFields: [
      { name: 'verifyUrl', label: 'Verify URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'orderId', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
      { name: 'verificationType', label: 'Verification Type', type: 'select', options: [{ label: 'Delivery Confirmation', value: 'Delivery Confirmation' }, { label: 'Pickup Confirmation', value: 'Pickup Confirmation' }, { label: 'Photo Proof', value: 'Photo Proof' }, { label: 'OTP', value: 'OTP' }] },
    ],
    encodeData: (d) => ['Delivery Verification QR', (d.orderId ? 'Order ID: ' + d.orderId : ''), (d.verificationType ? 'Verification Type: ' + d.verificationType : ''), (d.verifyUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1218, name: 'Order Tracking QR', description: 'Track delivery order status', icon: '📍',
    categoryId: 34, filenamePrefix: 'order-tracking-qr', subcategory: 'Delivery Workflow',
    formFields: [
      { name: 'trackingUrl', label: 'Tracking URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'orderId', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
      { name: 'trackingType', label: 'Tracking Type', type: 'select', options: [{ label: 'Live GPS', value: 'Live GPS' }, { label: 'Status Updates', value: 'Status Updates' }, { label: 'ETA', value: 'ETA' }, { label: 'All', value: 'All' }] },
    ],
    encodeData: (d) => ['Order Tracking QR', (d.orderId ? 'Order ID: ' + d.orderId : ''), (d.trackingType ? 'Tracking Type: ' + d.trackingType : ''), (d.trackingUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1219, name: 'Delivery Hub QR', description: 'Delivery hub and staging area QR', icon: '🏢',
    categoryId: 34, filenamePrefix: 'delivery-hub-qr', subcategory: 'Logistics',
    formFields: [
      { name: 'hubUrl', label: 'Hub URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'hubName', label: 'Hub Name', type: 'text', placeholder: 'Central Hub' },
      { name: 'hubType', label: 'Hub Type', type: 'select', options: [{ label: 'Kitchen Hub', value: 'Kitchen Hub' }, { label: 'Dark Store', value: 'Dark Store' }, { label: 'Staging Area', value: 'Staging Area' }, { label: 'Dispatch Center', value: 'Dispatch Center' }] },
    ],
    encodeData: (d) => ['Delivery Hub QR', (d.hubName ? 'Hub Name: ' + d.hubName : ''), (d.hubType ? 'Hub Type: ' + d.hubType : ''), (d.hubUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1220, name: 'Delivery Feedback QR', description: 'Delivery experience feedback QR', icon: '💬',
    categoryId: 34, filenamePrefix: 'delivery-feedback-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'feedbackUrl', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'orderId', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
      { name: 'feedbackType', label: 'Feedback Type', type: 'select', options: [{ label: 'Overall', value: 'Overall' }, { label: 'Food Quality', value: 'Food Quality' }, { label: 'Delivery Speed', value: 'Delivery Speed' }, { label: 'Packaging', value: 'Packaging' }, { label: 'Driver Rating', value: 'Driver Rating' }] },
    ],
    encodeData: (d) => ['Delivery Feedback QR', (d.orderId ? 'Order ID: ' + d.orderId : ''), (d.feedbackType ? 'Feedback Type: ' + d.feedbackType : ''), (d.feedbackUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1221, name: 'Delivery Rating QR', description: 'Rate your delivery experience', icon: '⭐',
    categoryId: 34, filenamePrefix: 'delivery-rating-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'ratingUrl', label: 'Rating URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'restaurantName', label: 'Restaurant Name', type: 'text', placeholder: 'My Restaurant' },
      { name: 'ratingType', label: 'Rating Type', type: 'select', options: [{ label: '1-5 Stars', value: '1-5 Stars' }, { label: 'Thumbs Up/Down', value: 'Thumbs Up/Down' }, { label: 'Detailed Review', value: 'Detailed Review' }, { label: 'Quick Poll', value: 'Quick Poll' }] },
    ],
    encodeData: (d) => ['Delivery Rating QR', (d.restaurantName ? 'Restaurant Name: ' + d.restaurantName : ''), (d.ratingType ? 'Rating Type: ' + d.ratingType : ''), (d.ratingUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1222, name: 'Complaint QR', description: 'Delivery complaint and resolution QR', icon: '📝',
    categoryId: 34, filenamePrefix: 'complaint-qr', subcategory: 'Customer Experience',
    formFields: [
      { name: 'complaintUrl', label: 'Complaint URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'orderId', label: 'Order ID', type: 'text', placeholder: 'ORD-12345' },
      { name: 'complaintType', label: 'Complaint Type', type: 'select', options: [{ label: 'Late Delivery', value: 'Late Delivery' }, { label: 'Wrong Order', value: 'Wrong Order' }, { label: 'Missing Items', value: 'Missing Items' }, { label: 'Food Quality', value: 'Food Quality' }, { label: 'Cold Food', value: 'Cold Food' }, { label: 'Driver Issue', value: 'Driver Issue' }] },
    ],
    encodeData: (d) => ['Complaint QR', (d.orderId ? 'Order ID: ' + d.orderId : ''), (d.complaintType ? 'Complaint Type: ' + d.complaintType : ''), (d.complaintUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1223, name: 'Cloud Kitchen Offer QR', description: 'Cloud kitchen special offer QR code', icon: '🎯',
    categoryId: 34, filenamePrefix: 'cloud-kitchen-offer-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'offerUrl', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'offerTitle', label: 'Offer Title', type: 'text', placeholder: '20% Off First Order' },
      { name: 'offerType', label: 'Offer Type', type: 'select', options: [{ label: 'Percentage Off', value: 'Percentage Off' }, { label: 'Flat Discount', value: 'Flat Discount' }, { label: 'Free Delivery', value: 'Free Delivery' }, { label: 'Buy One Get One', value: 'Buy One Get One' }] },
    ],
    encodeData: (d) => ['Cloud Kitchen Offer QR', (d.offerTitle ? 'Offer Title: ' + d.offerTitle : ''), (d.offerType ? 'Offer Type: ' + d.offerType : ''), (d.offerUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1224, name: 'Cloud Kitchen Coupon QR', description: 'Cloud kitchen coupon and promo QR', icon: '🎟️',
    categoryId: 34, filenamePrefix: 'cloud-kitchen-coupon-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'couponUrl', label: 'Coupon URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'couponCode', label: 'Coupon Code', type: 'text', placeholder: 'CLOUD20' },
      { name: 'discount', label: 'Discount', type: 'text', placeholder: '20% off' },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => ['Cloud Kitchen Coupon QR', (d.couponCode ? 'Coupon Code: ' + d.couponCode : ''), (d.discount ? 'Discount: ' + d.discount : ''), (d.expiryDate ? 'Expiry Date: ' + d.expiryDate : ''), (d.couponUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1225, name: 'Delivery Combo QR', description: 'Delivery combo meal deal QR', icon: '🍱',
    categoryId: 34, filenamePrefix: 'delivery-combo-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'comboUrl', label: 'Combo URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'comboName', label: 'Combo Name', type: 'text', placeholder: 'Family Feast' },
      { name: 'comboType', label: 'Combo Type', type: 'select', options: [{ label: 'Meal Deal', value: 'Meal Deal' }, { label: 'Family Pack', value: 'Family Pack' }, { label: 'Value Bundle', value: 'Value Bundle' }, { label: 'Lunch Special', value: 'Lunch Special' }] },
    ],
    encodeData: (d) => ['Delivery Combo QR', (d.comboName ? 'Combo Name: ' + d.comboName : ''), (d.comboType ? 'Combo Type: ' + d.comboType : ''), (d.comboUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1226, name: 'Kitchen Festival Offer QR', description: 'Cloud kitchen festival season offer', icon: '🎉',
    categoryId: 34, filenamePrefix: 'kitchen-festival-offer-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'festivalUrl', label: 'Festival URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'festivalName', label: 'Festival Name', type: 'text', placeholder: 'Diwali Special' },
      { name: 'offerDetails', label: 'Offer Details', type: 'textarea', placeholder: 'Describe the festival offer...' },
    ],
    encodeData: (d) => ['Kitchen Festival Offer QR', (d.festivalName ? 'Festival Name: ' + d.festivalName : ''), (d.offerDetails ? 'Offer Details: ' + d.offerDetails : ''), (d.festivalUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1227, name: 'Kitchen Flash Sale QR', description: 'Cloud kitchen limited-time flash sale', icon: '⚡',
    categoryId: 34, filenamePrefix: 'kitchen-flash-sale-qr', subcategory: 'Promotions',
    formFields: [
      { name: 'saleUrl', label: 'Sale URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'saleTitle', label: 'Sale Title', type: 'text', placeholder: 'Flash Sale - 50% Off' },
      { name: 'duration', label: 'Duration', type: 'text', placeholder: '2 hours only' },
      { name: 'discount', label: 'Discount', type: 'text', placeholder: '50% off' },
    ],
    encodeData: (d) => ['Kitchen Flash Sale QR', (d.saleTitle ? 'Sale Title: ' + d.saleTitle : ''), (d.duration ? 'Duration: ' + d.duration : ''), (d.discount ? 'Discount: ' + d.discount : ''), (d.saleUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1228, name: 'WhatsApp Ordering QR', description: 'Order via WhatsApp QR code', icon: '💚',
    categoryId: 34, filenamePrefix: 'whatsapp-ordering-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'whatsappUrl', label: 'WhatsApp URL', type: 'url', placeholder: 'https://wa.me/...', required: true },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'My Kitchen' },
      { name: 'greeting', label: 'Greeting Message', type: 'textarea', placeholder: 'Hi! Welcome to our kitchen. How can we help?' },
    ],
    encodeData: (d) => ['WhatsApp Ordering QR', (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.greeting ? 'Greeting Message: ' + d.greeting : ''), (d.whatsappUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1229, name: 'Kitchen Social QR', description: 'Cloud kitchen social media presence', icon: '📱',
    categoryId: 34, filenamePrefix: 'kitchen-social-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'socialUrl', label: 'Social Media URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'platform', label: 'Platform', type: 'select', options: [{ label: 'Instagram', value: 'Instagram' }, { label: 'Facebook', value: 'Facebook' }, { label: 'Twitter', value: 'Twitter' }, { label: 'TikTok', value: 'TikTok' }, { label: 'YouTube', value: 'YouTube' }] },
      { name: 'handle', label: 'Handle', type: 'text', placeholder: '@mykitchen' },
    ],
    encodeData: (d) => ['Kitchen Social QR', (d.platform ? 'Platform: ' + d.platform : ''), (d.handle ? 'Handle: ' + d.handle : ''), (d.socialUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1230, name: 'Kitchen Referral QR', description: 'Cloud kitchen referral program QR', icon: '🤝',
    categoryId: 34, filenamePrefix: 'kitchen-referral-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'referralUrl', label: 'Referral URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'referrerCode', label: 'Referrer Code', type: 'text', placeholder: 'REF-ABC123' },
      { name: 'reward', label: 'Reward', type: 'text', placeholder: 'Free delivery on next order' },
    ],
    encodeData: (d) => ['Kitchen Referral QR', (d.referrerCode ? 'Referrer Code: ' + d.referrerCode : ''), (d.reward ? 'Reward: ' + d.reward : ''), (d.referralUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1231, name: 'Kitchen Loyalty QR', description: 'Cloud kitchen loyalty and rewards QR', icon: '🏅',
    categoryId: 34, filenamePrefix: 'kitchen-loyalty-qr', subcategory: 'Customer Acquisition',
    formFields: [
      { name: 'loyaltyUrl', label: 'Loyalty URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'programName', label: 'Program Name', type: 'text', placeholder: 'Kitchen Rewards' },
      { name: 'pointValue', label: 'Point Value', type: 'text', placeholder: '1 point = $0.10' },
    ],
    encodeData: (d) => ['Kitchen Loyalty QR', (d.programName ? 'Program Name: ' + d.programName : ''), (d.pointValue ? 'Point Value: ' + d.pointValue : ''), (d.loyaltyUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1232, name: 'Delivery Analytics QR', description: 'Delivery performance analytics dashboard', icon: '📊',
    categoryId: 34, filenamePrefix: 'delivery-analytics-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'analyticsUrl', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'metricType', label: 'Metric Type', type: 'select', options: [{ label: 'Delivery Time', value: 'Delivery Time' }, { label: 'Order Volume', value: 'Order Volume' }, { label: 'Customer Satisfaction', value: 'Customer Satisfaction' }, { label: 'Revenue', value: 'Revenue' }, { label: 'All', value: 'All' }] },
    ],
    encodeData: (d) => ['Delivery Analytics QR', (d.metricType ? 'Metric Type: ' + d.metricType : ''), (d.analyticsUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1233, name: 'Order Analytics QR', description: 'Order analytics and insights QR', icon: '📈',
    categoryId: 34, filenamePrefix: 'order-analytics-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'analyticsUrl', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportType', label: 'Report Type', type: 'select', options: [{ label: 'Daily', value: 'Daily' }, { label: 'Weekly', value: 'Weekly' }, { label: 'Monthly', value: 'Monthly' }, { label: 'Custom', value: 'Custom' }] },
      { name: 'metric', label: 'Metric', type: 'select', options: [{ label: 'Orders', value: 'Orders' }, { label: 'Revenue', value: 'Revenue' }, { label: 'Average Order Value', value: 'Average Order Value' }, { label: 'Repeat Rate', value: 'Repeat Rate' }] },
    ],
    encodeData: (d) => ['Order Analytics QR', (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.metric ? 'Metric: ' + d.metric : ''), (d.analyticsUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1234, name: 'Customer Analytics QR', description: 'Customer behavior analytics QR', icon: '👥',
    categoryId: 34, filenamePrefix: 'customer-analytics-qr', subcategory: 'Analytics',
    formFields: [
      { name: 'analyticsUrl', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'analysisType', label: 'Analysis Type', type: 'select', options: [{ label: 'Demographics', value: 'Demographics' }, { label: 'Order Frequency', value: 'Order Frequency' }, { label: 'Retention', value: 'Retention' }, { label: 'Lifetime Value', value: 'Lifetime Value' }, { label: 'Preferences', value: 'Preferences' }] },
    ],
    encodeData: (d) => ['Customer Analytics QR', (d.analysisType ? 'Analysis Type: ' + d.analysisType : ''), (d.analyticsUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1235, name: 'Smart Ordering QR', description: 'AI-powered smart ordering system QR', icon: '🧠',
    categoryId: 34, filenamePrefix: 'smart-ordering-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'orderingUrl', label: 'Ordering URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'restaurantName', label: 'Restaurant Name', type: 'text', placeholder: 'My Kitchen' },
      { name: 'smartFeature', label: 'Smart Feature', type: 'select', options: [{ label: 'Recommendations', value: 'Recommendations' }, { label: 'Auto-reorder', value: 'Auto-reorder' }, { label: 'Dietary Filters', value: 'Dietary Filters' }, { label: 'Popular Picks', value: 'Popular Picks' }] },
    ],
    encodeData: (d) => ['Smart Ordering QR', (d.restaurantName ? 'Restaurant Name: ' + d.restaurantName : ''), (d.smartFeature ? 'Smart Feature: ' + d.smartFeature : ''), (d.orderingUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1236, name: 'AI Recommendation QR', description: 'AI food recommendation QR code', icon: '🤖',
    categoryId: 34, filenamePrefix: 'ai-recommendation-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'recommendUrl', label: 'Recommendation URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'recommendationType', label: 'Recommendation Type', type: 'select', options: [{ label: 'Personalized', value: 'Personalized' }, { label: 'Trending', value: 'Trending' }, { label: 'Seasonal', value: 'Seasonal' }, { label: 'Dietary', value: 'Dietary' }, { label: 'Budget-friendly', value: 'Budget-friendly' }] },
    ],
    encodeData: (d) => ['AI Recommendation QR', (d.recommendationType ? 'Recommendation Type: ' + d.recommendationType : ''), (d.recommendUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1237, name: 'Personalized Offer QR', description: 'Personalized delivery offer QR', icon: '🎯',
    categoryId: 34, filenamePrefix: 'personalized-offer-qr', subcategory: 'Smart Systems',
    formFields: [
      { name: 'offerUrl', label: 'Offer URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'personalizationType', label: 'Personalization Type', type: 'select', options: [{ label: 'Based on History', value: 'Based on History' }, { label: 'Location-based', value: 'Location-based' }, { label: 'Time-based', value: 'Time-based' }, { label: 'Loyalty Tier', value: 'Loyalty Tier' }] },
    ],
    encodeData: (d) => ['Personalized Offer QR', (d.personalizationType ? 'Personalization Type: ' + d.personalizationType : ''), (d.offerUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1248, name: 'SIM Tray QR', description: 'QR code for SIM tray identification and information', icon: '📱',
    categoryId: 10, filenamePrefix: 'sim-tray-qr', subcategory: 'Small Electronics',
    formFields: [
      { name: 'simUrl', label: 'SIM URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'simType', label: 'SIM Type', type: 'select', options: [{ label: 'Nano SIM', value: 'Nano SIM' }, { label: 'Micro SIM', value: 'Micro SIM' }, { label: 'eSIM', value: 'eSIM' }, { label: 'Dual SIM', value: 'Dual SIM' }] },
    ],
    encodeData: (d) => ['SIM Tray QR', (d.simType ? 'SIM Type: ' + d.simType : ''), (d.simUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1255, name: 'USB Device QR', description: 'QR code for USB device identification and specs', icon: '💾',
    categoryId: 10, filenamePrefix: 'usb-device-qr', subcategory: 'Small Electronics',
    formFields: [
      { name: 'usbUrl', label: 'USB Device URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'usbType', label: 'USB Type', type: 'select', options: [{ label: 'Flash Drive', value: 'Flash Drive' }, { label: 'External SSD', value: 'External SSD' }, { label: 'Card Reader', value: 'Card Reader' }, { label: 'Hub', value: 'Hub' }] },
    ],
    encodeData: (d) => ['USB Device QR', (d.usbType ? 'USB Type: ' + d.usbType : ''), (d.usbUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1258, name: 'Quick Start QR', description: 'QR code for quick start instructions', icon: '🚀',
    categoryId: 10, filenamePrefix: 'quick-start-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'quickStartUrl', label: 'Quick Start URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Product name' },
    ],
    encodeData: (d) => ['Quick Start QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.quickStartUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1263, name: 'Serial Verification QR', description: 'QR code to verify product by serial number', icon: '🔢',
    categoryId: 10, filenamePrefix: 'serial-verification-qr', subcategory: 'Verification',
    formFields: [
      { name: 'serialUrl', label: 'Serial Verification URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serialNumber', label: 'Serial Number', type: 'text', placeholder: 'SN-XXXXX', required: true },
    ],
    encodeData: (d) => ['Serial Verification QR', (d.serialNumber ? 'Serial Number: ' + d.serialNumber : ''), (d.serialUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1265, name: 'Shelf QR', description: 'QR code for shelf location and product info', icon: '🗄️',
    categoryId: 10, filenamePrefix: 'shelf-qr', subcategory: 'Retail Labels',
    formFields: [
      { name: 'shelfUrl', label: 'Shelf URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'aisleNumber', label: 'Aisle Number', type: 'text', placeholder: 'A3' },
      { name: 'shelfPosition', label: 'Shelf Position', type: 'text', placeholder: 'Top' },
    ],
    encodeData: (d) => ['Shelf QR', (d.aisleNumber ? 'Aisle Number: ' + d.aisleNumber : ''), (d.shelfPosition ? 'Shelf Position: ' + d.shelfPosition : ''), (d.shelfUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1267, name: 'Product Tag QR', description: 'QR code for product tags and hang tags', icon: '🎫',
    categoryId: 10, filenamePrefix: 'product-tag-qr', subcategory: 'Retail Labels',
    formFields: [
      { name: 'tagUrl', label: 'Tag URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tagType', label: 'Tag Type', type: 'select', options: [{ label: 'Hang Tag', value: 'Hang Tag' }, { label: 'Price Tag', value: 'Price Tag' }, { label: 'Size Tag', value: 'Size Tag' }, { label: 'Brand Tag', value: 'Brand Tag' }] },
    ],
    encodeData: (d) => ['Product Tag QR', (d.tagType ? 'Tag Type: ' + d.tagType : ''), (d.tagUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1268, name: 'Retail Label QR', description: 'QR code for retail product labels', icon: '📦',
    categoryId: 10, filenamePrefix: 'retail-label-qr', subcategory: 'Retail Labels',
    formFields: [
      { name: 'labelUrl', label: 'Label URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'labelType', label: 'Label Type', type: 'select', options: [{ label: 'Product Label', value: 'Product Label' }, { label: 'Shipping Label', value: 'Shipping Label' }, { label: 'Barcode Label', value: 'Barcode Label' }, { label: 'Warning Label', value: 'Warning Label' }] },
    ],
    encodeData: (d) => ['Retail Label QR', (d.labelType ? 'Label Type: ' + d.labelType : ''), (d.labelUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1270, name: 'Product Info QR', description: 'QR code for detailed product information', icon: 'ℹ️',
    categoryId: 10, filenamePrefix: 'product-info-qr', subcategory: 'Smart Retail',
    formFields: [
      { name: 'infoUrl', label: 'Info URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Product name' },
      { name: 'category', label: 'Category', type: 'text', placeholder: 'Product category' },
    ],
    encodeData: (d) => ['Product Info QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.category ? 'Category: ' + d.category : ''), (d.infoUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1271, name: 'Store Inventory QR', description: 'QR code for store inventory management', icon: '📋',
    categoryId: 10, filenamePrefix: 'store-inventory-qr', subcategory: 'Smart Retail',
    formFields: [
      { name: 'inventoryUrl', label: 'Inventory URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'storeName', label: 'Store Name', type: 'text', placeholder: 'Store name' },
      { name: 'section', label: 'Section', type: 'text', placeholder: 'Section name' },
    ],
    encodeData: (d) => ['Store Inventory QR', (d.storeName ? 'Store Name: ' + d.storeName : ''), (d.section ? 'Section: ' + d.section : ''), (d.inventoryUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1272, name: 'Smart Shelf QR', description: 'QR code for smart shelf display and pricing', icon: '🏪',
    categoryId: 10, filenamePrefix: 'smart-shelf-qr', subcategory: 'Smart Retail',
    formFields: [
      { name: 'shelfUrl', label: 'Shelf URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'shelfId', label: 'Shelf ID', type: 'text', placeholder: 'SH-XXXX' },
      { name: 'storeZone', label: 'Store Zone', type: 'text', placeholder: 'Zone name' },
    ],
    encodeData: (d) => ['Smart Shelf QR', (d.shelfId ? 'Shelf ID: ' + d.shelfId : ''), (d.storeZone ? 'Store Zone: ' + d.storeZone : ''), (d.shelfUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1273, name: 'Discount QR', description: 'QR code for discounts and promotional offers', icon: '🏷️',
    categoryId: 10, filenamePrefix: 'discount-qr', subcategory: 'Smart Retail',
    formFields: [
      { name: 'discountUrl', label: 'Discount URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'discountCode', label: 'Discount Code', type: 'text', placeholder: 'SAVE20' },
      { name: 'discountValue', label: 'Discount Value', type: 'text', placeholder: '20% OFF' },
    ],
    encodeData: (d) => ['Discount QR', (d.discountCode ? 'Discount Code: ' + d.discountCode : ''), (d.discountValue ? 'Discount Value: ' + d.discountValue : ''), (d.discountUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1274, name: 'Stock QR', description: 'QR code for stock tracking and management', icon: '📦',
    categoryId: 10, filenamePrefix: 'stock-qr', subcategory: 'Store Operations',
    formFields: [
      { name: 'stockUrl', label: 'Stock URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productSku', label: 'Product SKU', type: 'text', placeholder: 'SKU-XXXXX' },
      { name: 'quantity', label: 'Quantity', type: 'number', placeholder: '0' },
    ],
    encodeData: (d) => ['Stock QR', (d.productSku ? 'Product SKU: ' + d.productSku : ''), (d.quantity ? 'Quantity: ' + d.quantity : ''), (d.stockUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1275, name: 'Warehouse QR', description: 'QR code for warehouse location and management', icon: '🏭',
    categoryId: 10, filenamePrefix: 'warehouse-qr', subcategory: 'Store Operations',
    formFields: [
      { name: 'warehouseUrl', label: 'Warehouse URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'warehouseZone', label: 'Warehouse Zone', type: 'text', placeholder: 'Zone A' },
      { name: 'binLocation', label: 'Bin Location', type: 'text', placeholder: 'A3-B2' },
    ],
    encodeData: (d) => ['Warehouse QR', (d.warehouseZone ? 'Warehouse Zone: ' + d.warehouseZone : ''), (d.binLocation ? 'Bin Location: ' + d.binLocation : ''), (d.warehouseUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1276, name: 'Product Locator QR', description: 'QR code to locate products in store', icon: '📍',
    categoryId: 10, filenamePrefix: 'product-locator-qr', subcategory: 'Store Operations',
    formFields: [
      { name: 'locatorUrl', label: 'Locator URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'storeName', label: 'Store Name', type: 'text', placeholder: 'Store name' },
      { name: 'productCategory', label: 'Product Category', type: 'text', placeholder: 'Category' },
    ],
    encodeData: (d) => ['Product Locator QR', (d.storeName ? 'Store Name: ' + d.storeName : ''), (d.productCategory ? 'Product Category: ' + d.productCategory : ''), (d.locatorUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1277, name: 'Mini Pack QR', description: 'QR code for mini pack product information', icon: '🍬',
    categoryId: 10, filenamePrefix: 'mini-pack-qr', subcategory: 'Packaging',
    formFields: [
      { name: 'packUrl', label: 'Pack URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'packSize', label: 'Pack Size', type: 'select', options: [{ label: 'Mini', value: 'Mini' }, { label: 'Small', value: 'Small' }, { label: 'Regular', value: 'Regular' }, { label: 'Family', value: 'Family' }, { label: 'Bulk', value: 'Bulk' }] },
    ],
    encodeData: (d) => ['Mini Pack QR', (d.packSize ? 'Pack Size: ' + d.packSize : ''), (d.packUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1283, name: 'Nutrition QR', description: 'QR code for nutritional information', icon: '📊',
    categoryId: 10, filenamePrefix: 'nutrition-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'nutritionUrl', label: 'Nutrition URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'servingSize', label: 'Serving Size', type: 'text', placeholder: '100g' },
      { name: 'calories', label: 'Calories', type: 'text', placeholder: '250 kcal' },
    ],
    encodeData: (d) => ['Nutrition QR', (d.servingSize ? 'Serving Size: ' + d.servingSize : ''), (d.calories ? 'Calories: ' + d.calories : ''), (d.nutritionUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1284, name: 'Ingredient QR', description: 'QR code for ingredient and composition details', icon: '🧪',
    categoryId: 10, filenamePrefix: 'ingredient-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'ingredientUrl', label: 'Ingredient URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Product name' },
      { name: 'allergenInfo', label: 'Allergen Info', type: 'text', placeholder: 'Contains allergens' },
    ],
    encodeData: (d) => ['Ingredient QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.allergenInfo ? 'Allergen Info: ' + d.allergenInfo : ''), (d.ingredientUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1285, name: 'Expiry QR', description: 'QR code for expiry date and freshness tracking', icon: '📅',
    categoryId: 10, filenamePrefix: 'expiry-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'expiryUrl', label: 'Expiry URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'manufactureDate', label: 'Manufacture Date', type: 'date' },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => ['Expiry QR', (d.manufactureDate ? 'Manufacture Date: ' + d.manufactureDate : ''), (d.expiryDate ? 'Expiry Date: ' + d.expiryDate : ''), (d.expiryUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1286, name: 'Allergy Info QR', description: 'QR code for allergy and allergen information', icon: '⚠️',
    categoryId: 10, filenamePrefix: 'allergy-info-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'allergyUrl', label: 'Allergy URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'allergens', label: 'Allergens', type: 'text', placeholder: 'Contains: Nuts, Dairy, Gluten' },
      { name: 'severity', label: 'Severity', type: 'select', options: [{ label: 'Mild', value: 'Mild' }, { label: 'Moderate', value: 'Moderate' }, { label: 'Severe', value: 'Severe' }] },
    ],
    encodeData: (d) => ['Allergy Info QR', (d.allergens ? 'Allergens: ' + d.allergens : ''), (d.severity ? 'Severity: ' + d.severity : ''), (d.allergyUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1287, name: 'Recipe QR', description: 'QR code for recipe and cooking instructions', icon: '🍳',
    categoryId: 10, filenamePrefix: 'recipe-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'recipeUrl', label: 'Recipe URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'recipeName', label: 'Recipe Name', type: 'text', placeholder: 'Recipe name' },
      { name: 'prepTime', label: 'Prep Time', type: 'text', placeholder: '30 min' },
    ],
    encodeData: (d) => ['Recipe QR', (d.recipeName ? 'Recipe Name: ' + d.recipeName : ''), (d.prepTime ? 'Prep Time: ' + d.prepTime : ''), (d.recipeUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1288, name: 'Review QR', description: 'QR code for product reviews and ratings', icon: '⭐',
    categoryId: 10, filenamePrefix: 'review-qr', subcategory: 'Consumer Engagement',
    formFields: [
      { name: 'reviewUrl', label: 'Review URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Product name' },
      { name: 'ratingType', label: 'Rating Type', type: 'select', options: [{ label: '1-5 Stars', value: '1-5 Stars' }, { label: 'Thumbs Up', value: 'Thumbs Up' }, { label: 'Detailed Review', value: 'Detailed Review' }] },
    ],
    encodeData: (d) => ['Review QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.ratingType ? 'Rating Type: ' + d.ratingType : ''), (d.reviewUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1289, name: 'Feedback QR', description: 'QR code for consumer feedback collection', icon: '💬',
    categoryId: 10, filenamePrefix: 'feedback-qr', subcategory: 'Consumer Engagement',
    formFields: [
      { name: 'feedbackUrl', label: 'Feedback URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productCode', label: 'Product Code', type: 'text', placeholder: 'PRD-XXXX' },
      { name: 'feedbackType', label: 'Feedback Type', type: 'select', options: [{ label: 'Quality', value: 'Quality' }, { label: 'Taste', value: 'Taste' }, { label: 'Packaging', value: 'Packaging' }, { label: 'Value', value: 'Value' }] },
    ],
    encodeData: (d) => ['Feedback QR', (d.productCode ? 'Product Code: ' + d.productCode : ''), (d.feedbackType ? 'Feedback Type: ' + d.feedbackType : ''), (d.feedbackUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1290, name: 'Loyalty QR', description: 'QR code for loyalty program enrollment and points', icon: '🏆',
    categoryId: 10, filenamePrefix: 'loyalty-qr', subcategory: 'Consumer Engagement',
    formFields: [
      { name: 'loyaltyUrl', label: 'Loyalty URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'programName', label: 'Program Name', type: 'text', placeholder: 'Rewards program' },
      { name: 'memberId', label: 'Member ID', type: 'text', placeholder: 'LYL-XXXXX' },
    ],
    encodeData: (d) => ['Loyalty QR', (d.programName ? 'Program Name: ' + d.programName : ''), (d.memberId ? 'Member ID: ' + d.memberId : ''), (d.loyaltyUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1291, name: 'Coupon QR', description: 'QR code for coupons and promotional offers', icon: '🎟️',
    categoryId: 10, filenamePrefix: 'coupon-qr', subcategory: 'Consumer Engagement',
    formFields: [
      { name: 'couponUrl', label: 'Coupon URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'couponCode', label: 'Coupon Code', type: 'text', placeholder: 'SAVE20' },
      { name: 'discount', label: 'Discount', type: 'text', placeholder: '20% OFF' },
      { name: 'expiryDate', label: 'Expiry Date', type: 'date' },
    ],
    encodeData: (d) => ['Coupon QR', (d.couponCode ? 'Coupon Code: ' + d.couponCode : ''), (d.discount ? 'Discount: ' + d.discount : ''), (d.expiryDate ? 'Expiry Date: ' + d.expiryDate : ''), (d.couponUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1296, name: 'Garment QR', description: 'QR code for garment product details', icon: '👗',
    categoryId: 10, filenamePrefix: 'garment-qr', subcategory: 'Clothing Labels',
    formFields: [
      { name: 'garmentUrl', label: 'Garment URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'garmentName', label: 'Garment Name', type: 'text', placeholder: 'Garment name' },
      { name: 'collection', label: 'Collection', type: 'text', placeholder: 'Collection name' },
    ],
    encodeData: (d) => ['Garment QR', (d.garmentName ? 'Garment Name: ' + d.garmentName : ''), (d.collection ? 'Collection: ' + d.collection : ''), (d.garmentUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1297, name: 'Material Info QR', description: 'QR code for material composition and sourcing', icon: '🧬',
    categoryId: 10, filenamePrefix: 'material-info-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'materialUrl', label: 'Material URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'materialType', label: 'Material Type', type: 'select', options: [{ label: 'Cotton', value: 'Cotton' }, { label: 'Polyester', value: 'Polyester' }, { label: 'Wool', value: 'Wool' }, { label: 'Silk', value: 'Silk' }, { label: 'Linen', value: 'Linen' }, { label: 'Blend', value: 'Blend' }] },
    ],
    encodeData: (d) => ['Material Info QR', (d.materialType ? 'Material Type: ' + d.materialType : ''), (d.materialUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1299, name: 'Brand QR', description: 'QR code for brand information and story', icon: '💎',
    categoryId: 10, filenamePrefix: 'brand-qr', subcategory: 'Product Information',
    formFields: [
      { name: 'brandUrl', label: 'Brand URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand name' },
      { name: 'collection', label: 'Collection', type: 'text', placeholder: 'Collection name' },
    ],
    encodeData: (d) => ['Brand QR', (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.collection ? 'Collection: ' + d.collection : ''), (d.brandUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1300, name: 'Fashion Product QR', description: 'QR code for fashion product details', icon: '👗',
    categoryId: 10, filenamePrefix: 'fashion-product-qr', subcategory: 'Retail & Marketing',
    formFields: [
      { name: 'productUrl', label: 'Product URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productName', label: 'Product Name', type: 'text', placeholder: 'Product name' },
      { name: 'season', label: 'Season', type: 'select', options: [{ label: 'Spring', value: 'Spring' }, { label: 'Summer', value: 'Summer' }, { label: 'Fall', value: 'Fall' }, { label: 'Winter', value: 'Winter' }, { label: 'Resort', value: 'Resort' }] },
    ],
    encodeData: (d) => ['Fashion Product QR', (d.productName ? 'Product Name: ' + d.productName : ''), (d.season ? 'Season: ' + d.season : ''), (d.productUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1301, name: 'Collection QR', description: 'QR code for fashion collection showcase', icon: '🗂️',
    categoryId: 10, filenamePrefix: 'collection-qr', subcategory: 'Retail & Marketing',
    formFields: [
      { name: 'collectionUrl', label: 'Collection URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'collectionName', label: 'Collection Name', type: 'text', placeholder: 'Summer 2026' },
    ],
    encodeData: (d) => ['Collection QR', (d.collectionName ? 'Collection Name: ' + d.collectionName : ''), (d.collectionUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1302, name: 'Lookbook QR', description: 'QR code for fashion lookbook and catalog', icon: '📸',
    categoryId: 10, filenamePrefix: 'lookbook-qr', subcategory: 'Retail & Marketing',
    formFields: [
      { name: 'lookbookUrl', label: 'Lookbook URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'season', label: 'Season', type: 'text', placeholder: 'Season' },
      { name: 'brandName', label: 'Brand Name', type: 'text', placeholder: 'Brand name' },
    ],
    encodeData: (d) => ['Lookbook QR', (d.season ? 'Season: ' + d.season : ''), (d.brandName ? 'Brand Name: ' + d.brandName : ''), (d.lookbookUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1303, name: 'Batch QR', description: 'QR code for batch tracking and production info', icon: '📦',
    categoryId: 10, filenamePrefix: 'batch-qr', subcategory: 'Traceability',
    formFields: [
      { name: 'batchUrl', label: 'Batch URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'batchNumber', label: 'Batch Number', type: 'text', placeholder: 'BATCH-XXXX', required: true },
      { name: 'productionDate', label: 'Production Date', type: 'date' },
    ],
    encodeData: (d) => ['Batch QR', (d.batchNumber ? 'Batch Number: ' + d.batchNumber : ''), (d.productionDate ? 'Production Date: ' + d.productionDate : ''), (d.batchUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1304, name: 'Manufacturing QR', description: 'QR code for manufacturing origin and details', icon: '🏭',
    categoryId: 10, filenamePrefix: 'manufacturing-qr', subcategory: 'Traceability',
    formFields: [
      { name: 'mfgUrl', label: 'Manufacturing URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'factoryName', label: 'Factory Name', type: 'text', placeholder: 'Factory name' },
      { name: 'productionLine', label: 'Production Line', type: 'text', placeholder: 'Line A' },
    ],
    encodeData: (d) => ['Manufacturing QR', (d.factoryName ? 'Factory Name: ' + d.factoryName : ''), (d.productionLine ? 'Production Line: ' + d.productionLine : ''), (d.mfgUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1305, name: 'Shipment QR', description: 'QR code for shipment tracking and logistics', icon: '🚚',
    categoryId: 10, filenamePrefix: 'shipment-qr', subcategory: 'Traceability',
    formFields: [
      { name: 'shipmentUrl', label: 'Shipment URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'shipmentId', label: 'Shipment ID', type: 'text', placeholder: 'SHP-XXXXX' },
      { name: 'destination', label: 'Destination', type: 'text', placeholder: 'Destination' },
    ],
    encodeData: (d) => ['Shipment QR', (d.shipmentId ? 'Shipment ID: ' + d.shipmentId : ''), (d.destination ? 'Destination: ' + d.destination : ''), (d.shipmentUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1306, name: 'Supply Chain QR', description: 'QR code for supply chain transparency', icon: '🔗',
    categoryId: 10, filenamePrefix: 'supply-chain-qr', subcategory: 'Traceability',
    formFields: [
      { name: 'supplyChainUrl', label: 'Supply Chain URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'origin', label: 'Origin', type: 'text', placeholder: 'Country of origin' },
      { name: 'currentStage', label: 'Current Stage', type: 'select', options: [{ label: 'Raw Material', value: 'Raw Material' }, { label: 'Manufacturing', value: 'Manufacturing' }, { label: 'Quality Check', value: 'Quality Check' }, { label: 'Distribution', value: 'Distribution' }, { label: 'Retail', value: 'Retail' }] },
    ],
    encodeData: (d) => ['Supply Chain QR', (d.origin ? 'Origin: ' + d.origin : ''), (d.currentStage ? 'Current Stage: ' + d.currentStage : ''), (d.supplyChainUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1307, name: 'Interactive Packaging QR', description: 'QR code for interactive packaging experiences', icon: '🎮',
    categoryId: 10, filenamePrefix: 'interactive-packaging-qr', subcategory: 'Smart Packaging',
    formFields: [
      { name: 'interactiveUrl', label: 'Interactive URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'experienceType', label: 'Experience Type', type: 'select', options: [{ label: 'AR Experience', value: 'AR Experience' }, { label: 'Video', value: 'Video' }, { label: '3D Model', value: '3D Model' }, { label: 'Game', value: 'Game' }, { label: 'Story', value: 'Story' }] },
    ],
    encodeData: (d) => ['Interactive Packaging QR', (d.experienceType ? 'Experience Type: ' + d.experienceType : ''), (d.interactiveUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1308, name: 'Smart Label QR', description: 'QR code for smart label with dynamic content', icon: '🏷️',
    categoryId: 10, filenamePrefix: 'smart-label-qr', subcategory: 'Smart Packaging',
    formFields: [
      { name: 'smartLabelUrl', label: 'Smart Label URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'labelType', label: 'Label Type', type: 'select', options: [{ label: 'Dynamic', value: 'Dynamic' }, { label: 'Temperature-Sensitive', value: 'Temperature-Sensitive' }, { label: 'Freshness', value: 'Freshness' }, { label: 'Anti-Counterfeit', value: 'Anti-Counterfeit' }] },
    ],
    encodeData: (d) => ['Smart Label QR', (d.labelType ? 'Label Type: ' + d.labelType : ''), (d.smartLabelUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1309, name: 'Dynamic QR', description: 'QR code with dynamic redirect capabilities', icon: '🔄',
    categoryId: 10, filenamePrefix: 'dynamic-qr', subcategory: 'Smart Packaging',
    formFields: [
      { name: 'dynamicUrl', label: 'Dynamic URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'redirectType', label: 'Redirect Type', type: 'select', options: [{ label: 'Time-Based', value: 'Time-Based' }, { label: 'Location-Based', value: 'Location-Based' }, { label: 'Product-Status', value: 'Product-Status' }, { label: 'Campaign', value: 'Campaign' }] },
    ],
    encodeData: (d) => ['Dynamic QR', (d.redirectType ? 'Redirect Type: ' + d.redirectType : ''), (d.dynamicUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1310, name: 'Scan Analytics QR', description: 'QR code for scan analytics and campaign tracking', icon: '📈',
    categoryId: 10, filenamePrefix: 'scan-analytics-qr', subcategory: 'Smart Packaging',
    formFields: [
      { name: 'analyticsUrl', label: 'Analytics URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'campaignName', label: 'Campaign Name', type: 'text', placeholder: 'Campaign name' },
      { name: 'metricType', label: 'Metric Type', type: 'select', options: [{ label: 'Scan Count', value: 'Scan Count' }, { label: 'Engagement', value: 'Engagement' }, { label: 'Conversion', value: 'Conversion' }, { label: 'Geographic', value: 'Geographic' }] },
    ],
    encodeData: (d) => ['Scan Analytics QR', (d.campaignName ? 'Campaign Name: ' + d.campaignName : ''), (d.metricType ? 'Metric Type: ' + d.metricType : ''), (d.analyticsUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1311, name: 'Certification QR', description: 'QR code for product certifications and standards', icon: '📋',
    categoryId: 10, filenamePrefix: 'certification-qr', subcategory: 'Compliance',
    formFields: [
      { name: 'certUrl', label: 'Certification URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'certType', label: 'Certification Type', type: 'select', options: [{ label: 'ISO', value: 'ISO' }, { label: 'FDA', value: 'FDA' }, { label: 'CE', value: 'CE' }, { label: 'FCC', value: 'FCC' }, { label: 'UL', value: 'UL' }, { label: 'Organic', value: 'Organic' }] },
    ],
    encodeData: (d) => ['Certification QR', (d.certType ? 'Certification Type: ' + d.certType : ''), (d.certUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1312, name: 'Compliance QR', description: 'QR code for regulatory compliance information', icon: '✅',
    categoryId: 10, filenamePrefix: 'compliance-qr', subcategory: 'Compliance',
    formFields: [
      { name: 'complianceUrl', label: 'Compliance URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'standard', label: 'Standard', type: 'text', placeholder: 'Standard name' },
      { name: 'region', label: 'Region', type: 'select', options: [{ label: 'US', value: 'US' }, { label: 'EU', value: 'EU' }, { label: 'UK', value: 'UK' }, { label: 'Asia', value: 'Asia' }, { label: 'Global', value: 'Global' }] },
    ],
    encodeData: (d) => ['Compliance QR', (d.standard ? 'Standard: ' + d.standard : ''), (d.region ? 'Region: ' + d.region : ''), (d.complianceUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1313, name: 'Inspection QR', description: 'QR code for inspection records and quality checks', icon: '🔎',
    categoryId: 10, filenamePrefix: 'inspection-qr', subcategory: 'Compliance',
    formFields: [
      { name: 'inspectionUrl', label: 'Inspection URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'inspectionType', label: 'Inspection Type', type: 'select', options: [{ label: 'Quality', value: 'Quality' }, { label: 'Safety', value: 'Safety' }, { label: 'Pre-Shipment', value: 'Pre-Shipment' }, { label: 'In-Process', value: 'In-Process' }] },
      { name: 'inspectorId', label: 'Inspector ID', type: 'text', placeholder: 'INS-XXXX' },
    ],
    encodeData: (d) => ['Inspection QR', (d.inspectionType ? 'Inspection Type: ' + d.inspectionType : ''), (d.inspectorId ? 'Inspector ID: ' + d.inspectorId : ''), (d.inspectionUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1314, name: 'Factory Asset QR', description: 'QR code for factory asset tracking and management', icon: '🏗️',
    categoryId: 10, filenamePrefix: 'factory-asset-qr', subcategory: 'Factory Operations',
    formFields: [
      { name: 'assetUrl', label: 'Asset URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'assetId', label: 'Asset ID', type: 'text', placeholder: 'AST-XXXXX', required: true },
      { name: 'assetType', label: 'Asset Type', type: 'select', options: [{ label: 'Equipment', value: 'Equipment' }, { label: 'Vehicle', value: 'Vehicle' }, { label: 'Tool', value: 'Tool' }, { label: 'Infrastructure', value: 'Infrastructure' }] },
    ],
    encodeData: (d) => ['Factory Asset QR', (d.assetId ? 'Asset ID: ' + d.assetId : ''), (d.assetType ? 'Asset Type: ' + d.assetType : ''), (d.assetUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1315, name: 'Machine Label QR', description: 'QR code for machine identification and specs', icon: '⚙️',
    categoryId: 10, filenamePrefix: 'machine-label-qr', subcategory: 'Factory Operations',
    formFields: [
      { name: 'machineUrl', label: 'Machine URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'machineName', label: 'Machine Name', type: 'text', placeholder: 'Machine name' },
      { name: 'machineType', label: 'Machine Type', type: 'select', options: [{ label: 'CNC', value: 'CNC' }, { label: 'Lathe', value: 'Lathe' }, { label: 'Press', value: 'Press' }, { label: 'Conveyor', value: 'Conveyor' }, { label: 'Robot', value: 'Robot' }] },
    ],
    encodeData: (d) => ['Machine Label QR', (d.machineName ? 'Machine Name: ' + d.machineName : ''), (d.machineType ? 'Machine Type: ' + d.machineType : ''), (d.machineUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1316, name: 'Tool QR', description: 'QR code for tool identification and tracking', icon: '🔧',
    categoryId: 10, filenamePrefix: 'tool-qr', subcategory: 'Factory Operations',
    formFields: [
      { name: 'toolUrl', label: 'Tool URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'toolName', label: 'Tool Name', type: 'text', placeholder: 'Tool name' },
      { name: 'toolCategory', label: 'Tool Category', type: 'select', options: [{ label: 'Hand Tool', value: 'Hand Tool' }, { label: 'Power Tool', value: 'Power Tool' }, { label: 'Measuring', value: 'Measuring' }, { label: 'Cutting', value: 'Cutting' }, { label: 'Fastening', value: 'Fastening' }] },
    ],
    encodeData: (d) => ['Tool QR', (d.toolName ? 'Tool Name: ' + d.toolName : ''), (d.toolCategory ? 'Tool Category: ' + d.toolCategory : ''), (d.toolUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1317, name: 'Spare Part QR', description: 'QR code for spare part identification and ordering', icon: '🔩',
    categoryId: 10, filenamePrefix: 'spare-part-qr', subcategory: 'Factory Operations',
    formFields: [
      { name: 'sparePartUrl', label: 'Spare Part URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'partNumber', label: 'Part Number', type: 'text', placeholder: 'PRT-XXXXX', required: true },
      { name: 'partName', label: 'Part Name', type: 'text', placeholder: 'Part name' },
    ],
    encodeData: (d) => ['Spare Part QR', (d.partNumber ? 'Part Number: ' + d.partNumber : ''), (d.partName ? 'Part Name: ' + d.partName : ''), (d.sparePartUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1318, name: 'Maintenance QR', description: 'QR code for equipment maintenance tracking', icon: '🔧',
    categoryId: 10, filenamePrefix: 'maintenance-qr', subcategory: 'Maintenance',
    formFields: [
      { name: 'maintenanceUrl', label: 'Maintenance URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'maintenanceType', label: 'Maintenance Type', type: 'select', options: [{ label: 'Preventive', value: 'Preventive' }, { label: 'Corrective', value: 'Corrective' }, { label: 'Predictive', value: 'Predictive' }, { label: 'Emergency', value: 'Emergency' }] },
      { name: 'equipmentId', label: 'Equipment ID', type: 'text', placeholder: 'EQP-XXXXX' },
    ],
    encodeData: (d) => ['Maintenance QR', (d.maintenanceType ? 'Maintenance Type: ' + d.maintenanceType : ''), (d.equipmentId ? 'Equipment ID: ' + d.equipmentId : ''), (d.maintenanceUrl || '')].filter(Boolean).join(' | '),
  },
{
    id: 1319, name: 'Safety QR', description: 'QR code for safety information and procedures', icon: '⚠️',
    categoryId: 10, filenamePrefix: 'safety-qr', subcategory: 'Maintenance',
    formFields: [
      { name: 'safetyUrl', label: 'Safety URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'safetyType', label: 'Safety Type', type: 'select', options: [{ label: 'Hazard', value: 'Hazard' }, { label: 'Emergency', value: 'Emergency' }, { label: 'PPE', value: 'PPE' }, { label: 'First Aid', value: 'First Aid' }, { label: 'Fire Safety', value: 'Fire Safety' }] },
    ],
    encodeData: (d) => ['Safety QR', (d.safetyType ? 'Safety Type: ' + d.safetyType : ''), (d.safetyUrl || '')].filter(Boolean).join(' | '),
  },

{
    id: 1332, name: 'Gmail QR', description: 'Scan to open Gmail compose or inbox', icon: '📧',
    categoryId: 35, filenamePrefix: 'gmail-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://mail.google.com/mail/u/0/#inbox', required: true },
      { name: 'action', label: 'Action', type: 'select', defaultValue: 'Inbox', options: [{ label: 'Compose', value: 'Compose' }, { label: 'Inbox', value: 'Inbox' }, { label: 'Sent', value: 'Sent' }, { label: 'Drafts', value: 'Drafts' }] },
    ],
    encodeData: (d) => ['Gmail QR', (d.action ? 'Action: ' + d.action : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1333, name: 'Drive QR', description: 'Link to a Google Drive file or folder', icon: '📁',
    categoryId: 35, filenamePrefix: 'drive-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://drive.google.com/...', required: true },
      { name: 'accessType', label: 'Access Type', type: 'select', defaultValue: 'View', options: [{ label: 'View', value: 'View' }, { label: 'Comment', value: 'Comment' }, { label: 'Edit', value: 'Edit' }] },
    ],
    encodeData: (d) => ['Drive QR', (d.accessType ? 'Access Type: ' + d.accessType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1334, name: 'Docs QR', description: 'Open a Google Docs document', icon: '📝',
    categoryId: 35, filenamePrefix: 'docs-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://docs.google.com/document/d/...', required: true },
      { name: 'docName', label: 'Document Name', type: 'text', placeholder: 'Document Name' },
    ],
    encodeData: (d) => ['Docs QR', (d.docName ? 'Document Name: ' + d.docName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1335, name: 'Sheets QR', description: 'Open a Google Sheets spreadsheet', icon: '📊',
    categoryId: 35, filenamePrefix: 'sheets-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://docs.google.com/spreadsheets/d/...', required: true },
      { name: 'sheetName', label: 'Sheet Name', type: 'text', placeholder: 'Sheet Name' },
    ],
    encodeData: (d) => ['Sheets QR', (d.sheetName ? 'Sheet Name: ' + d.sheetName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1336, name: 'Slides QR', description: 'Open a Google Slides presentation', icon: '📽️',
    categoryId: 35, filenamePrefix: 'slides-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://docs.google.com/presentation/d/...', required: true },
      { name: 'presentationName', label: 'Presentation Name', type: 'text', placeholder: 'Presentation Name' },
    ],
    encodeData: (d) => ['Slides QR', (d.presentationName ? 'Presentation Name: ' + d.presentationName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1337, name: 'Meet QR', description: 'Join a Google Meet video call', icon: '📹',
    categoryId: 35, filenamePrefix: 'google-meet-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://meet.google.com/abc-defg-hij', required: true },
      { name: 'meetingName', label: 'Meeting Name', type: 'text', placeholder: 'Weekly Standup' },
    ],
    encodeData: (d) => ['Meet QR', (d.meetingName ? 'Meeting Name: ' + d.meetingName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1338, name: 'Calendar QR', description: 'Add an event to Google Calendar', icon: '📅',
    categoryId: 35, filenamePrefix: 'google-calendar-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://calendar.google.com/...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Team Meeting' },
    ],
    encodeData: (d) => ['Calendar QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1339, name: 'Forms QR', description: 'Open a Google Forms survey or questionnaire', icon: '📋',
    categoryId: 35, filenamePrefix: 'google-forms-qr', subcategory: 'Google Workspace',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://forms.gle/...', required: true },
      { name: 'formTitle', label: 'Form Title', type: 'text', placeholder: 'Customer Feedback Form' },
    ],
    encodeData: (d) => ['Forms QR', (d.formTitle ? 'Form Title: ' + d.formTitle : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1340, name: 'Maps QR', description: 'Open a location in Google Maps', icon: '🗺️',
    categoryId: 35, filenamePrefix: 'google-maps-qr', subcategory: 'Google Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://maps.google.com/...', required: true },
      { name: 'locationName', label: 'Location Name', type: 'text', placeholder: 'Central Park' },
    ],
    encodeData: (d) => ['Maps QR', (d.locationName ? 'Location Name: ' + d.locationName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1341, name: 'Classroom QR', description: 'Join a Google Classroom course', icon: '🎓',
    categoryId: 35, filenamePrefix: 'google-classroom-qr', subcategory: 'Google Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://classroom.google.com/...', required: true },
      { name: 'courseName', label: 'Course Name', type: 'text', placeholder: 'Computer Science 101' },
    ],
    encodeData: (d) => ['Classroom QR', (d.courseName ? 'Course Name: ' + d.courseName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1342, name: 'Photos QR', description: 'Open a Google Photos album or shared link', icon: '📸',
    categoryId: 35, filenamePrefix: 'google-photos-qr', subcategory: 'Google Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://photos.google.com/...', required: true },
      { name: 'albumName', label: 'Album Name', type: 'text', placeholder: 'Event Photos' },
    ],
    encodeData: (d) => ['Photos QR', (d.albumName ? 'Album Name: ' + d.albumName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1343, name: 'Reviews QR', description: 'Leave a Google review for a business', icon: '⭐',
    categoryId: 35, filenamePrefix: 'google-reviews-qr', subcategory: 'Google Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://search.google.com/local/writereview/...', required: true },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'My Business' },
    ],
    encodeData: (d) => ['Reviews QR', (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1344, name: 'Business Profile QR', description: 'Link to a Google Business Profile', icon: '🏪',
    categoryId: 35, filenamePrefix: 'google-business-profile-qr', subcategory: 'Google Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://g.page/your-business', required: true },
      { name: 'businessName', label: 'Business Name', type: 'text', placeholder: 'Business Name' },
    ],
    encodeData: (d) => ['Business Profile QR', (d.businessName ? 'Business Name: ' + d.businessName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1345, name: 'Play App QR', description: 'Link to an app on Google Play Store', icon: '🤖',
    categoryId: 35, filenamePrefix: 'google-play-app-qr', subcategory: 'Google Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://play.google.com/store/apps/...', required: true },
      { name: 'appName', label: 'App Name', type: 'text', placeholder: 'App Name' },
    ],
    encodeData: (d) => ['Play App QR', (d.appName ? 'App Name: ' + d.appName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1346, name: 'YouTube QR', description: 'Link to a YouTube video or channel', icon: '▶️',
    categoryId: 35, filenamePrefix: 'youtube-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://youtube.com/...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel Name' },
    ],
    encodeData: (d) => ['YouTube QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1347, name: 'Playlist QR', description: 'Open a YouTube Music or video playlist', icon: '🎵',
    categoryId: 35, filenamePrefix: 'youtube-playlist-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://youtube.com/playlist?list=...', required: true },
      { name: 'playlistName', label: 'Playlist Name', type: 'text', placeholder: 'My Playlist' },
    ],
    encodeData: (d) => ['Playlist QR', (d.playlistName ? 'Playlist Name: ' + d.playlistName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1348, name: 'Subscribe QR', description: 'Subscribe to a YouTube channel', icon: '🔔',
    categoryId: 35, filenamePrefix: 'youtube-subscribe-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://youtube.com/@channel?sub_confirmation=1', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: 'Channel Name' },
    ],
    encodeData: (d) => ['Subscribe QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1349, name: 'Contact QR', description: 'Add a contact via Google People API', icon: '👤',
    categoryId: 35, filenamePrefix: 'google-contact-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://contacts.google.com/...', required: true },
      { name: 'contactName', label: 'Contact Name', type: 'text', placeholder: 'John Doe' },
    ],
    encodeData: (d) => ['Contact QR', (d.contactName ? 'Contact Name: ' + d.contactName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1350, name: 'Search QR', description: 'Open a pre-filled Google Search', icon: '🔍',
    categoryId: 35, filenamePrefix: 'google-search-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'searchQuery', label: 'Search Query', type: 'text', placeholder: 'Enter search query', required: true },
      { name: 'searchType', label: 'Search Type', type: 'select', defaultValue: 'Web', options: [{ label: 'Web', value: 'Web' }, { label: 'Images', value: 'Images' }, { label: 'News', value: 'News' }, { label: 'Videos', value: 'Videos' }, { label: 'Maps', value: 'Maps' }] },
    ],
    encodeData: (d) => 'https://www.google.com/search?q=' + encodeURIComponent(d.searchQuery || ''),
  },
{
    id: 1351, name: 'Lens QR', description: 'Open Google Lens for visual search', icon: '📷',
    categoryId: 35, filenamePrefix: 'google-lens-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://lens.google.com/', required: true },
      { name: 'searchContext', label: 'Search Context', type: 'select', defaultValue: 'Product Search', options: [{ label: 'Product Search', value: 'Product Search' }, { label: 'Translate', value: 'Translate' }, { label: 'Dining', value: 'Dining' }, { label: 'Text', value: 'Text' }] },
    ],
    encodeData: (d) => ['Lens QR', (d.searchContext ? 'Search Context: ' + d.searchContext : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1352, name: 'Gemini QR', description: 'Open Google Gemini AI assistant', icon: '✨',
    categoryId: 35, filenamePrefix: 'google-gemini-qr', subcategory: 'Google Media & AI',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://gemini.google.com/', required: true },
      { name: 'prompt', label: 'Pre-filled Prompt', type: 'textarea', placeholder: 'Pre-filled prompt for Gemini...' },
    ],
    encodeData: (d) => ['Gemini QR', (d.prompt ? 'Pre-filled Prompt: ' + d.prompt : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1353, name: 'Outlook QR', description: 'Open Outlook email or calendar', icon: '📧',
    categoryId: 36, filenamePrefix: 'outlook-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://outlook.live.com/...', required: true },
      { name: 'action', label: 'Action', type: 'select', defaultValue: 'Inbox', options: [{ label: 'Inbox', value: 'Inbox' }, { label: 'Compose', value: 'Compose' }, { label: 'Calendar', value: 'Calendar' }] },
    ],
    encodeData: (d) => ['Outlook QR', (d.action ? 'Action: ' + d.action : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1354, name: 'Teams QR', description: 'Join a Microsoft Teams meeting or channel', icon: '💬',
    categoryId: 36, filenamePrefix: 'microsoft-teams-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://teams.microsoft.com/...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Team Name' },
    ],
    encodeData: (d) => ['Teams QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1355, name: 'OneDrive QR', description: 'Link to a OneDrive file or folder', icon: '☁️',
    categoryId: 36, filenamePrefix: 'onedrive-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://onedrive.live.com/...', required: true },
      { name: 'fileName', label: 'Document Name', type: 'text', placeholder: 'Document Name' },
    ],
    encodeData: (d) => ['OneDrive QR', (d.fileName ? 'Document Name: ' + d.fileName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1356, name: 'Excel QR', description: 'Open an Excel spreadsheet online', icon: '📊',
    categoryId: 36, filenamePrefix: 'excel-online-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://excel.office.com/...', required: true },
      { name: 'workbookName', label: 'Workbook Name', type: 'text', placeholder: 'Workbook Name' },
    ],
    encodeData: (d) => ['Excel QR', (d.workbookName ? 'Workbook Name: ' + d.workbookName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1357, name: 'Word QR', description: 'Open a Word document online', icon: '📄',
    categoryId: 36, filenamePrefix: 'word-online-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://word.office.com/...', required: true },
      { name: 'docName', label: 'Document Name', type: 'text', placeholder: 'Document Name' },
    ],
    encodeData: (d) => ['Word QR', (d.docName ? 'Document Name: ' + d.docName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1358, name: 'PowerPoint QR', description: 'Open a PowerPoint presentation online', icon: '📽️',
    categoryId: 36, filenamePrefix: 'powerpoint-online-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://powerpoint.office.com/...', required: true },
      { name: 'presentationName', label: 'Presentation Name', type: 'text', placeholder: 'Presentation Name' },
    ],
    encodeData: (d) => ['PowerPoint QR', (d.presentationName ? 'Presentation Name: ' + d.presentationName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1359, name: 'Microsoft Forms QR', description: 'Open a Microsoft Forms survey or quiz', icon: '📋',
    categoryId: 36, filenamePrefix: 'microsoft-forms-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://forms.office.com/...', required: true },
      { name: 'formTitle', label: 'Form Title', type: 'text', placeholder: 'Employee Survey' },
    ],
    encodeData: (d) => ['Microsoft Forms QR', (d.formTitle ? 'Form Title: ' + d.formTitle : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1360, name: 'Azure QR', description: 'Link to Microsoft Azure portal or resource', icon: '☁️',
    categoryId: 36, filenamePrefix: 'azure-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://portal.azure.com/...', required: true },
      { name: 'resourceType', label: 'Resource Type', type: 'select', defaultValue: 'Dashboard', options: [{ label: 'Dashboard', value: 'Dashboard' }, { label: 'App Service', value: 'App Service' }, { label: 'Storage', value: 'Storage' }, { label: 'Database', value: 'Database' }, { label: 'Virtual Machine', value: 'Virtual Machine' }] },
    ],
    encodeData: (d) => ['Azure QR', (d.resourceType ? 'Resource Type: ' + d.resourceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1361, name: 'Xbox QR', description: 'Link to an Xbox game or profile', icon: '🎮',
    categoryId: 36, filenamePrefix: 'xbox-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://xbox.com/...', required: true },
      { name: 'gamertag', label: 'GamerTag', type: 'text', placeholder: 'GamerTag' },
    ],
    encodeData: (d) => ['Xbox QR', (d.gamertag ? 'GamerTag: ' + d.gamertag : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1367, name: 'Apple Maps QR', description: 'Open a location in Apple Maps', icon: '🗺️',
    categoryId: 37, filenamePrefix: 'apple-maps-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://maps.apple.com/...', required: true },
      { name: 'locationName', label: 'Location Name', type: 'text', placeholder: 'Location Name' },
    ],
    encodeData: (d) => ['Apple Maps QR', (d.locationName ? 'Location Name: ' + d.locationName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1368, name: 'FaceTime QR', description: 'Start a FaceTime video or audio call', icon: '📹',
    categoryId: 37, filenamePrefix: 'facetime-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'contactInfo', label: 'Contact Info', type: 'text', placeholder: 'email@example.com or phone', required: true },
      { name: 'callType', label: 'Call Type', type: 'select', defaultValue: 'Video', options: [{ label: 'Video', value: 'Video' }, { label: 'Audio', value: 'Audio' }] },
    ],
    encodeData: (d) => (d.callType === 'Audio' ? 'facetime-audio:' : 'facetime:') + encodeURIComponent(d.contactInfo || ''),
  },
{
    id: 1369, name: 'Apple Music QR', description: 'Open a song, album, or playlist on Apple Music', icon: '🎵',
    categoryId: 37, filenamePrefix: 'apple-music-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://music.apple.com/...', required: true },
      { name: 'contentType', label: 'Content Type', type: 'select', defaultValue: 'Song', options: [{ label: 'Song', value: 'Song' }, { label: 'Album', value: 'Album' }, { label: 'Playlist', value: 'Playlist' }, { label: 'Artist', value: 'Artist' }, { label: 'Radio', value: 'Radio' }] },
    ],
    encodeData: (d) => ['Apple Music QR', (d.contentType ? 'Content Type: ' + d.contentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1370, name: 'App Store QR', description: 'Link to an app on the Apple App Store', icon: '🍎',
    categoryId: 37, filenamePrefix: 'app-store-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://apps.apple.com/app/...', required: true },
      { name: 'appName', label: 'App Name', type: 'text', placeholder: 'App Name' },
    ],
    encodeData: (d) => ['App Store QR', (d.appName ? 'App Name: ' + d.appName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1371, name: 'Apple Wallet QR', description: 'Add a pass to Apple Wallet', icon: '💳',
    categoryId: 37, filenamePrefix: 'apple-wallet-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://wallet.apple.com/...', required: true },
      { name: 'passType', label: 'Pass Type', type: 'select', defaultValue: 'Generic', options: [{ label: 'Boarding Pass', value: 'Boarding Pass' }, { label: 'Coupon', value: 'Coupon' }, { label: 'Event Ticket', value: 'Event Ticket' }, { label: 'Store Card', value: 'Store Card' }, { label: 'Generic', value: 'Generic' }] },
    ],
    encodeData: (d) => ['Apple Wallet QR', (d.passType ? 'Pass Type: ' + d.passType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1372, name: 'Apple Calendar QR', description: 'Add an event to Apple Calendar', icon: '📅',
    categoryId: 37, filenamePrefix: 'apple-calendar-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'webcal://p01-calendarws.apple.com/...', required: true },
      { name: 'eventName', label: 'Event Name', type: 'text', placeholder: 'Event Name' },
    ],
    encodeData: (d) => ['Apple Calendar QR', (d.eventName ? 'Event Name: ' + d.eventName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1373, name: 'ChatGPT QR', description: 'Open ChatGPT AI assistant', icon: '🤖',
    categoryId: 28, filenamePrefix: 'chatgpt-qr', subcategory: 'AI Chatbots',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://chat.openai.com/', required: true },
      { name: 'prompt', label: 'Pre-filled Prompt', type: 'textarea', placeholder: 'Pre-filled prompt...' },
    ],
    encodeData: (d) => ['ChatGPT QR', (d.prompt ? 'Pre-filled Prompt: ' + d.prompt : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1374, name: 'Gemini AI QR', description: 'Open Google Gemini AI assistant', icon: '✨',
    categoryId: 28, filenamePrefix: 'gemini-ai-qr', subcategory: 'AI Chatbots',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://gemini.google.com/', required: true },
      { name: 'prompt', label: 'Pre-filled Prompt', type: 'textarea', placeholder: 'Pre-filled prompt...' },
    ],
    encodeData: (d) => ['Gemini AI QR', (d.prompt ? 'Pre-filled Prompt: ' + d.prompt : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1375, name: 'Claude QR', description: 'Open Claude AI assistant', icon: '🧠',
    categoryId: 28, filenamePrefix: 'claude-ai-qr', subcategory: 'AI Chatbots',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://claude.ai/', required: true },
      { name: 'prompt', label: 'Pre-filled Prompt', type: 'textarea', placeholder: 'Pre-filled prompt...' },
    ],
    encodeData: (d) => ['Claude QR', (d.prompt ? 'Pre-filled Prompt: ' + d.prompt : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1376, name: 'Perplexity QR', description: 'Open Perplexity AI search', icon: '🔮',
    categoryId: 28, filenamePrefix: 'perplexity-ai-qr', subcategory: 'AI Chatbots',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://perplexity.ai/', required: true },
      { name: 'searchQuery', label: 'Search Query', type: 'text', placeholder: 'Search query...' },
    ],
    encodeData: (d) => ['Perplexity QR', (d.searchQuery ? 'Search Query: ' + d.searchQuery : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1377, name: 'Copilot QR', description: 'Open Microsoft Copilot AI assistant', icon: '🪟',
    categoryId: 28, filenamePrefix: 'copilot-ai-qr', subcategory: 'AI Chatbots',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://copilot.microsoft.com/', required: true },
      { name: 'prompt', label: 'Pre-filled Prompt', type: 'textarea', placeholder: 'Pre-filled prompt...' },
    ],
    encodeData: (d) => ['Copilot QR', (d.prompt ? 'Pre-filled Prompt: ' + d.prompt : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1378, name: 'Midjourney QR', description: 'Open Midjourney AI image generation', icon: '🎨',
    categoryId: 28, filenamePrefix: 'midjourney-qr', subcategory: 'AI Creative Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://midjourney.com/', required: true },
      { name: 'promptType', label: 'Prompt Type', type: 'select', defaultValue: 'Image Generation', options: [{ label: 'Image Generation', value: 'Image Generation' }, { label: 'Upscale', value: 'Upscale' }, { label: 'Variation', value: 'Variation' }, { label: 'Style', value: 'Style' }] },
    ],
    encodeData: (d) => ['Midjourney QR', (d.promptType ? 'Prompt Type: ' + d.promptType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1379, name: 'Runway QR', description: 'Open Runway AI video generation', icon: '🎬',
    categoryId: 28, filenamePrefix: 'runway-ai-qr', subcategory: 'AI Creative Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://runwayml.com/', required: true },
      { name: 'projectType', label: 'Project Type', type: 'select', defaultValue: 'Text to Video', options: [{ label: 'Text to Video', value: 'Text to Video' }, { label: 'Image to Video', value: 'Image to Video' }, { label: 'Motion Brush', value: 'Motion Brush' }, { label: 'Inpainting', value: 'Inpainting' }] },
    ],
    encodeData: (d) => ['Runway QR', (d.projectType ? 'Project Type: ' + d.projectType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1380, name: 'Suno QR', description: 'Open Suno AI music creation', icon: '🎶',
    categoryId: 28, filenamePrefix: 'suno-ai-qr', subcategory: 'AI Creative Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://suno.com/', required: true },
      { name: 'musicType', label: 'Music Type', type: 'select', defaultValue: 'Custom Song', options: [{ label: 'Custom Song', value: 'Custom Song' }, { label: 'Instrumental', value: 'Instrumental' }, { label: 'Lyrics', value: 'Lyrics' }, { label: 'Remix', value: 'Remix' }] },
    ],
    encodeData: (d) => ['Suno QR', (d.musicType ? 'Music Type: ' + d.musicType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1381, name: 'ElevenLabs QR', description: 'Open ElevenLabs AI voice synthesis', icon: '🎙️',
    categoryId: 28, filenamePrefix: 'elevenlabs-ai-qr', subcategory: 'AI Creative Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://elevenlabs.io/', required: true },
      { name: 'voiceType', label: 'Voice Type', type: 'select', defaultValue: 'Text to Speech', options: [{ label: 'Text to Speech', value: 'Text to Speech' }, { label: 'Voice Cloning', value: 'Voice Cloning' }, { label: 'Dubbing', value: 'Dubbing' }, { label: 'Sound Effects', value: 'Sound Effects' }] },
    ],
    encodeData: (d) => ['ElevenLabs QR', (d.voiceType ? 'Voice Type: ' + d.voiceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1382, name: 'Notion AI QR', description: 'Open Notion AI writing assistant', icon: '📝',
    categoryId: 28, filenamePrefix: 'notion-ai-qr', subcategory: 'AI Creative Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://notion.so/', required: true },
      { name: 'aiFeature', label: 'AI Feature', type: 'select', defaultValue: 'Summarize', options: [{ label: 'Summarize', value: 'Summarize' }, { label: 'Write', value: 'Write' }, { label: 'Brainstorm', value: 'Brainstorm' }, { label: 'Translate', value: 'Translate' }, { label: 'Fix Grammar', value: 'Fix Grammar' }] },
    ],
    encodeData: (d) => ['Notion AI QR', (d.aiFeature ? 'AI Feature: ' + d.aiFeature : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1383, name: 'Notion QR', description: 'Open a Notion page or workspace', icon: '📝',
    categoryId: 38, filenamePrefix: 'notion-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://notion.so/...', required: true },
      { name: 'pageType', label: 'Page Type', type: 'select', defaultValue: 'Page', options: [{ label: 'Page', value: 'Page' }, { label: 'Database', value: 'Database' }, { label: 'Kanban', value: 'Kanban' }, { label: 'Calendar', value: 'Calendar' }, { label: 'Wiki', value: 'Wiki' }] },
    ],
    encodeData: (d) => ['Notion QR', (d.pageType ? 'Page Type: ' + d.pageType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1384, name: 'Trello QR', description: 'Open a Trello board or card', icon: '📋',
    categoryId: 38, filenamePrefix: 'trello-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://trello.com/...', required: true },
      { name: 'boardName', label: 'Board Name', type: 'text', placeholder: 'Project Board' },
    ],
    encodeData: (d) => ['Trello QR', (d.boardName ? 'Board Name: ' + d.boardName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1385, name: 'ClickUp QR', description: 'Open a ClickUp task or project', icon: '✅',
    categoryId: 38, filenamePrefix: 'clickup-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://app.clickup.com/...', required: true },
      { name: 'viewType', label: 'View Type', type: 'select', defaultValue: 'List', options: [{ label: 'List', value: 'List' }, { label: 'Board', value: 'Board' }, { label: 'Calendar', value: 'Calendar' }, { label: 'Gantt', value: 'Gantt' }, { label: 'Dashboard', value: 'Dashboard' }] },
    ],
    encodeData: (d) => ['ClickUp QR', (d.viewType ? 'View Type: ' + d.viewType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1386, name: 'Asana QR', description: 'Open an Asana project or task', icon: '🎯',
    categoryId: 38, filenamePrefix: 'asana-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://app.asana.com/...', required: true },
      { name: 'projectName', label: 'Project Name', type: 'text', placeholder: 'Project Name' },
    ],
    encodeData: (d) => ['Asana QR', (d.projectName ? 'Project Name: ' + d.projectName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1387, name: 'Monday QR', description: 'Open a Monday.com board or item', icon: '📌',
    categoryId: 38, filenamePrefix: 'monday-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://monday.com/...', required: true },
      { name: 'boardName', label: 'Board Name', type: 'text', placeholder: 'Board Name' },
    ],
    encodeData: (d) => ['Monday QR', (d.boardName ? 'Board Name: ' + d.boardName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1388, name: 'Airtable QR', description: 'Open an Airtable base or view', icon: '🗃️',
    categoryId: 38, filenamePrefix: 'airtable-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://airtable.com/...', required: true },
      { name: 'viewType', label: 'View Type', type: 'select', defaultValue: 'Grid', options: [{ label: 'Grid', value: 'Grid' }, { label: 'Kanban', value: 'Kanban' }, { label: 'Calendar', value: 'Calendar' }, { label: 'Gallery', value: 'Gallery' }, { label: 'Form', value: 'Form' }] },
    ],
    encodeData: (d) => ['Airtable QR', (d.viewType ? 'View Type: ' + d.viewType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1389, name: 'Slack QR', description: 'Open a Slack workspace or channel', icon: '💬',
    categoryId: 38, filenamePrefix: 'slack-qr', subcategory: 'Communication & Scheduling',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://slack.com/...', required: true },
      { name: 'channelName', label: 'Channel Name', type: 'text', placeholder: '#general' },
    ],
    encodeData: (d) => ['Slack QR', (d.channelName ? 'Channel Name: ' + d.channelName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1390, name: 'Zoom QR', description: 'Join a Zoom meeting', icon: '📹',
    categoryId: 38, filenamePrefix: 'zoom-qr', subcategory: 'Communication & Scheduling',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://zoom.us/j/...', required: true },
      { name: 'meetingName', label: 'Meeting Name', type: 'text', placeholder: 'Team Meeting' },
    ],
    encodeData: (d) => ['Zoom QR', (d.meetingName ? 'Meeting Name: ' + d.meetingName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1391, name: 'Calendly QR', description: 'Book a time slot via Calendly', icon: '📆',
    categoryId: 38, filenamePrefix: 'calendly-qr', subcategory: 'Communication & Scheduling',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://calendly.com/...', required: true },
      { name: 'eventType', label: 'Event Type', type: 'select', defaultValue: 'One-on-One', options: [{ label: 'One-on-One', value: 'One-on-One' }, { label: 'Group', value: 'Group' }, { label: 'Round Robin', value: 'Round Robin' }, { label: 'Collective', value: 'Collective' }] },
    ],
    encodeData: (d) => ['Calendly QR', (d.eventType ? 'Event Type: ' + d.eventType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1392, name: 'Canva QR', description: 'Open a Canva design or template', icon: '🎨',
    categoryId: 38, filenamePrefix: 'canva-qr', subcategory: 'Design & Creative',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://canva.com/...', required: true },
      { name: 'designType', label: 'Design Type', type: 'select', defaultValue: 'Presentation', options: [{ label: 'Presentation', value: 'Presentation' }, { label: 'Social Media', value: 'Social Media' }, { label: 'Poster', value: 'Poster' }, { label: 'Logo', value: 'Logo' }, { label: 'Video', value: 'Video' }] },
    ],
    encodeData: (d) => ['Canva QR', (d.designType ? 'Design Type: ' + d.designType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1393, name: 'Figma QR', description: 'Open a Figma design file or prototype', icon: '🖌️',
    categoryId: 38, filenamePrefix: 'figma-qr', subcategory: 'Design & Creative',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://figma.com/...', required: true },
      { name: 'fileType', label: 'File Type', type: 'select', defaultValue: 'Design File', options: [{ label: 'Design File', value: 'Design File' }, { label: 'Prototype', value: 'Prototype' }, { label: 'FigJam', value: 'FigJam' }, { label: 'Dev Mode', value: 'Dev Mode' }] },
    ],
    encodeData: (d) => ['Figma QR', (d.fileType ? 'File Type: ' + d.fileType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1558, name: 'Todoist QR', description: 'Open Todoist task manager', icon: '✅',
    categoryId: 38, filenamePrefix: 'todoist-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://todoist.com/...', required: true },
      { name: 'view', label: 'View', type: 'select', defaultValue: 'Inbox', options: [{ label: 'Inbox', value: 'Inbox' }, { label: 'Today', value: 'Today' }, { label: 'Upcoming', value: 'Upcoming' }, { label: 'Labels', value: 'Labels' }, { label: 'Filters', value: 'Filters' }] },
    ],
    encodeData: (d) => ['Todoist QR', (d.view ? 'View: ' + d.view : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1559, name: 'Jira QR', description: 'Open Jira issue tracker', icon: '🐛',
    categoryId: 38, filenamePrefix: 'jira-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://yourteam.atlassian.net/...', required: true },
      { name: 'projectType', label: 'Project Type', type: 'select', defaultValue: 'Scrum', options: [{ label: 'Scrum', value: 'Scrum' }, { label: 'Kanban', value: 'Kanban' }, { label: 'Bug Tracking', value: 'Bug Tracking' }, { label: 'Service Management', value: 'Service Management' }] },
    ],
    encodeData: (d) => ['Jira QR', (d.projectType ? 'Project Type: ' + d.projectType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1560, name: 'Basecamp QR', description: 'Open Basecamp project', icon: '⛺',
    categoryId: 38, filenamePrefix: 'basecamp-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://basecamp.com/...', required: true },
      { name: 'section', label: 'Section', type: 'select', defaultValue: 'Message Board', options: [{ label: 'Message Board', value: 'Message Board' }, { label: 'To-Do List', value: 'To-Do List' }, { label: 'Schedule', value: 'Schedule' }, { label: 'Docs', value: 'Docs' }, { label: 'Campfire', value: 'Campfire' }] },
    ],
    encodeData: (d) => ['Basecamp QR', (d.section ? 'Section: ' + d.section : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1561, name: 'Linear QR', description: 'Open Linear issue tracker', icon: '➡️',
    categoryId: 38, filenamePrefix: 'linear-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://linear.app/...', required: true },
      { name: 'teamName', label: 'Team Name', type: 'text', placeholder: 'Engineering' },
    ],
    encodeData: (d) => ['Linear QR', (d.teamName ? 'Team Name: ' + d.teamName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1562, name: 'Miro QR', description: 'Open Miro collaborative whiteboard', icon: '🎨',
    categoryId: 38, filenamePrefix: 'miro-qr', subcategory: 'Project Management',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://miro.com/...', required: true },
      { name: 'boardType', label: 'Board Type', type: 'select', defaultValue: 'Brainstorm', options: [{ label: 'Brainstorm', value: 'Brainstorm' }, { label: 'Flowchart', value: 'Flowchart' }, { label: 'Wireframe', value: 'Wireframe' }, { label: 'Mind Map', value: 'Mind Map' }, { label: 'Retrospective', value: 'Retrospective' }] },
    ],
    encodeData: (d) => ['Miro QR', (d.boardType ? 'Board Type: ' + d.boardType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1563, name: 'Evernote QR', description: 'Open Evernote notebook', icon: '🐘',
    categoryId: 38, filenamePrefix: 'evernote-qr', subcategory: 'Note-Taking & Knowledge',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://evernote.com/...', required: true },
      { name: 'noteType', label: 'Note Type', type: 'select', defaultValue: 'Note', options: [{ label: 'Note', value: 'Note' }, { label: 'Notebook', value: 'Notebook' }, { label: 'Stack', value: 'Stack' }, { label: 'Shortcut', value: 'Shortcut' }] },
    ],
    encodeData: (d) => ['Evernote QR', (d.noteType ? 'Note Type: ' + d.noteType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1564, name: 'Obsidian QR', description: 'Open Obsidian vault', icon: '💎',
    categoryId: 38, filenamePrefix: 'obsidian-qr', subcategory: 'Note-Taking & Knowledge',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://obsidian.md/...', required: true },
      { name: 'vaultName', label: 'Vault Name', type: 'text', placeholder: 'My Vault' },
    ],
    encodeData: (d) => ['Obsidian QR', (d.vaultName ? 'Vault Name: ' + d.vaultName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1565, name: 'Roam Research QR', description: 'Open Roam Research graph', icon: '🧠',
    categoryId: 38, filenamePrefix: 'roam-research-qr', subcategory: 'Note-Taking & Knowledge',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://roamresearch.com/...', required: true },
      { name: 'graphName', label: 'Graph Name', type: 'text', placeholder: 'My Graph' },
    ],
    encodeData: (d) => ['Roam Research QR', (d.graphName ? 'Graph Name: ' + d.graphName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1566, name: 'Bear Notes QR', description: 'Open Bear note', icon: '🐻',
    categoryId: 38, filenamePrefix: 'bear-notes-qr', subcategory: 'Note-Taking & Knowledge',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://bear.app/...', required: true },
      { name: 'noteType', label: 'Note Type', type: 'select', defaultValue: 'Note', options: [{ label: 'Note', value: 'Note' }, { label: 'Tag', value: 'Tag' }, { label: 'Archive', value: 'Archive' }] },
    ],
    encodeData: (d) => ['Bear Notes QR', (d.noteType ? 'Note Type: ' + d.noteType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1567, name: 'Loom QR', description: 'Open Loom video message', icon: '🎥',
    categoryId: 38, filenamePrefix: 'loom-qr', subcategory: 'Communication & Collaboration',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://loom.com/...', required: true },
      { name: 'videoType', label: 'Video Type', type: 'select', defaultValue: 'Recording', options: [{ label: 'Recording', value: 'Recording' }, { label: 'Playlist', value: 'Playlist' }, { label: 'Channel', value: 'Channel' }, { label: 'Team Library', value: 'Team Library' }] },
    ],
    encodeData: (d) => ['Loom QR', (d.videoType ? 'Video Type: ' + d.videoType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1568, name: 'Grammarly QR', description: 'Open Grammarly document', icon: '✍️',
    categoryId: 38, filenamePrefix: 'grammarly-qr', subcategory: 'Communication & Collaboration',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://grammarly.com/...', required: true },
      { name: 'docType', label: 'Document Type', type: 'select', defaultValue: 'Document', options: [{ label: 'Document', value: 'Document' }, { label: 'Grammar Check', value: 'Grammar Check' }, { label: 'Tone', value: 'Tone' }, { label: 'Plagiarism', value: 'Plagiarism' }] },
    ],
    encodeData: (d) => ['Grammarly QR', (d.docType ? 'Document Type: ' + d.docType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1569, name: '1Password QR', description: 'Access 1Password vault', icon: '🔑',
    categoryId: 38, filenamePrefix: '1password-qr', subcategory: 'Communication & Collaboration',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://1password.com/...', required: true },
      { name: 'vaultType', label: 'Vault Type', type: 'select', defaultValue: 'Personal', options: [{ label: 'Personal', value: 'Personal' }, { label: 'Business', value: 'Business' }, { label: 'Shared', value: 'Shared' }, { label: 'Emergency', value: 'Emergency' }] },
    ],
    encodeData: (d) => ['1Password QR', (d.vaultType ? 'Vault Type: ' + d.vaultType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1570, name: 'Things QR', description: 'Open Things task manager', icon: '☑️',
    categoryId: 38, filenamePrefix: 'things-qr', subcategory: 'Scheduling & Workflow',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://culturedcode.com/things/...', required: true },
      { name: 'listType', label: 'List Type', type: 'select', defaultValue: 'Today', options: [{ label: 'Today', value: 'Today' }, { label: 'Upcoming', value: 'Upcoming' }, { label: 'Anytime', value: 'Anytime' }, { label: 'Someday', value: 'Someday' }, { label: 'Project', value: 'Project' }] },
    ],
    encodeData: (d) => ['Things QR', (d.listType ? 'List Type: ' + d.listType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1571, name: 'Height QR', description: 'Open Height project management', icon: '📐',
    categoryId: 38, filenamePrefix: 'height-qr', subcategory: 'Scheduling & Workflow',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://height.app/...', required: true },
      { name: 'viewType', label: 'View Type', type: 'select', defaultValue: 'List', options: [{ label: 'List', value: 'List' }, { label: 'Kanban', value: 'Kanban' }, { label: 'Calendar', value: 'Calendar' }, { label: 'Gantt', value: 'Gantt' }] },
    ],
    encodeData: (d) => ['Height QR', (d.viewType ? 'View Type: ' + d.viewType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1394, name: 'Apple Pay QR', description: 'Link to Apple Pay payment', icon: '💳',
    categoryId: 37, filenamePrefix: 'apple-pay-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'paymentType', label: 'Payment Type', type: 'select', defaultValue: 'In-Store', options: [{ label: 'In-Store', value: 'In-Store' }, { label: 'In-App', value: 'In-App' }, { label: 'Web', value: 'Web' }] },
    ],
    encodeData: (d) => ['Apple Pay QR', (d.paymentType ? 'Payment Type: ' + d.paymentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1395, name: 'iCloud Link QR', description: 'Share an iCloud file or folder link', icon: '☁️',
    categoryId: 37, filenamePrefix: 'icloud-link-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'shareType', label: 'Share Type', type: 'select', defaultValue: 'File', options: [{ label: 'File', value: 'File' }, { label: 'Folder', value: 'Folder' }, { label: 'Photo Album', value: 'Photo Album' }, { label: 'Note', value: 'Note' }] },
    ],
    encodeData: (d) => ['iCloud Link QR', (d.shareType ? 'Share Type: ' + d.shareType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1396, name: 'Apple TV+ QR', description: 'Link to Apple TV+ content', icon: '📺',
    categoryId: 37, filenamePrefix: 'apple-tv-plus-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://tv.apple.com/...', required: true },
      { name: 'contentType', label: 'Content Type', type: 'select', defaultValue: 'Movie', options: [{ label: 'Movie', value: 'Movie' }, { label: 'TV Show', value: 'TV Show' }, { label: 'Documentary', value: 'Documentary' }, { label: 'Channel', value: 'Channel' }] },
    ],
    encodeData: (d) => ['Apple TV+ QR', (d.contentType ? 'Content Type: ' + d.contentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1397, name: 'Apple Arcade QR', description: 'Link to Apple Arcade game', icon: '🎮',
    categoryId: 37, filenamePrefix: 'apple-arcade-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'gameName', label: 'Game Name', type: 'text', placeholder: 'Game Name' },
    ],
    encodeData: (d) => ['Apple Arcade QR', (d.gameName ? 'Game Name: ' + d.gameName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1398, name: 'Apple Fitness+ QR', description: 'Link to Apple Fitness+ workout', icon: '💪',
    categoryId: 37, filenamePrefix: 'apple-fitness-plus-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'workoutType', label: 'Workout Type', type: 'select', defaultValue: 'HIIT', options: [{ label: 'HIIT', value: 'HIIT' }, { label: 'Yoga', value: 'Yoga' }, { label: 'Strength', value: 'Strength' }, { label: 'Cycling', value: 'Cycling' }, { label: 'Treadmill', value: 'Treadmill' }, { label: 'Mindful Cooldown', value: 'Mindful Cooldown' }] },
    ],
    encodeData: (d) => ['Apple Fitness+ QR', (d.workoutType ? 'Workout Type: ' + d.workoutType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1399, name: 'Apple News+ QR', description: 'Link to Apple News+ article or magazine', icon: '📰',
    categoryId: 37, filenamePrefix: 'apple-news-plus-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'contentType', label: 'Content Type', type: 'select', defaultValue: 'Article', options: [{ label: 'Article', value: 'Article' }, { label: 'Magazine', value: 'Magazine' }, { label: 'Newspaper', value: 'Newspaper' }] },
    ],
    encodeData: (d) => ['Apple News+ QR', (d.contentType ? 'Content Type: ' + d.contentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1400, name: 'Apple Books QR', description: 'Link to Apple Books reading', icon: '📚',
    categoryId: 37, filenamePrefix: 'apple-books-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'bookType', label: 'Book Type', type: 'select', defaultValue: 'eBook', options: [{ label: 'eBook', value: 'eBook' }, { label: 'Audiobook', value: 'Audiobook' }, { label: 'PDF', value: 'PDF' }] },
    ],
    encodeData: (d) => ['Apple Books QR', (d.bookType ? 'Book Type: ' + d.bookType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1401, name: 'Apple Podcasts QR', description: 'Link to Apple Podcasts show or episode', icon: '🎙️',
    categoryId: 37, filenamePrefix: 'apple-podcasts-qr', subcategory: 'Apple Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://podcasts.apple.com/...', required: true },
      { name: 'showName', label: 'Show Name', type: 'text', placeholder: 'Show Name' },
    ],
    encodeData: (d) => ['Apple Podcasts QR', (d.showName ? 'Show Name: ' + d.showName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1402, name: 'Siri Shortcut QR', description: 'Run a Siri Shortcut', icon: '⚡',
    categoryId: 37, filenamePrefix: 'siri-shortcut-qr', subcategory: 'Apple Utilities',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://www.icloud.com/shortcuts/...', required: true },
      { name: 'shortcutName', label: 'Shortcut Name', type: 'text', placeholder: 'Shortcut Name' },
    ],
    encodeData: (d) => ['Siri Shortcut QR', (d.shortcutName ? 'Shortcut Name: ' + d.shortcutName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1403, name: 'Find My QR', description: 'Share a Find My location', icon: '📍',
    categoryId: 37, filenamePrefix: 'find-my-qr', subcategory: 'Apple Utilities',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'locationType', label: 'Location Type', type: 'select', defaultValue: 'Device', options: [{ label: 'Device', value: 'Device' }, { label: 'Person', value: 'Person' }, { label: 'Item', value: 'Item' }] },
    ],
    encodeData: (d) => ['Find My QR', (d.locationType ? 'Location Type: ' + d.locationType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1404, name: 'AirDrop QR', description: 'Share via AirDrop link', icon: '📲',
    categoryId: 37, filenamePrefix: 'airdrop-qr', subcategory: 'Apple Utilities',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'shareType', label: 'Share Type', type: 'select', defaultValue: 'File', options: [{ label: 'File', value: 'File' }, { label: 'Photo', value: 'Photo' }, { label: 'Contact', value: 'Contact' }, { label: 'Link', value: 'Link' }] },
    ],
    encodeData: (d) => ['AirDrop QR', (d.shareType ? 'Share Type: ' + d.shareType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1405, name: 'Apple HomeKit QR', description: 'Set up a HomeKit accessory', icon: '🏠',
    categoryId: 37, filenamePrefix: 'apple-homekit-qr', subcategory: 'Apple Utilities',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'deviceType', label: 'Device Type', type: 'select', defaultValue: 'Light', options: [{ label: 'Light', value: 'Light' }, { label: 'Thermostat', value: 'Thermostat' }, { label: 'Camera', value: 'Camera' }, { label: 'Lock', value: 'Lock' }, { label: 'Speaker', value: 'Speaker' }, { label: 'Sensor', value: 'Sensor' }] },
    ],
    encodeData: (d) => ['Apple HomeKit QR', (d.deviceType ? 'Device Type: ' + d.deviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1406, name: 'iMessage QR', description: 'Start an iMessage conversation', icon: '💬',
    categoryId: 37, filenamePrefix: 'imessage-qr', subcategory: 'Apple Utilities',
    formFields: [
      { name: 'contactInfo', label: 'Contact Info', type: 'text', placeholder: 'email@example.com or phone', required: true },
      { name: 'messagePreview', label: 'Message Preview', type: 'text', placeholder: 'Hi there!' },
    ],
    encodeData: (d) => 'sms:' + encodeURIComponent(d.contactInfo || ''),
  },
{
    id: 1407, name: 'Apple Sign In QR', description: 'Sign in with Apple', icon: '🔐',
    categoryId: 37, filenamePrefix: 'apple-sign-in-qr', subcategory: 'Apple Utilities',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'appName', label: 'App Name', type: 'text', placeholder: 'App Name' },
    ],
    encodeData: (d) => ['Apple Sign In QR', (d.appName ? 'App Name: ' + d.appName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1408, name: 'GDPR Data Request QR', description: 'Submit a GDPR data access or deletion request', icon: '🇪🇺',
    categoryId: 14, filenamePrefix: 'gdpr-data-request-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'requestType', label: 'Request Type', type: 'select', defaultValue: 'Data Access', options: [{ label: 'Data Access', value: 'Data Access' }, { label: 'Data Deletion', value: 'Data Deletion' }, { label: 'Data Portability', value: 'Data Portability' }, { label: 'Consent Withdrawal', value: 'Consent Withdrawal' }] },
    ],
    encodeData: (d) => ['GDPR Data Request QR', (d.requestType ? 'Request Type: ' + d.requestType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1409, name: 'Employment Contract QR', description: 'Link to employment contract', icon: '👔',
    categoryId: 14, filenamePrefix: 'employment-contract-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'contractType', label: 'Contract Type', type: 'select', defaultValue: 'Full-Time', options: [{ label: 'Full-Time', value: 'Full-Time' }, { label: 'Part-Time', value: 'Part-Time' }, { label: 'Contractor', value: 'Contractor' }, { label: 'Intern', value: 'Intern' }, { label: 'Freelance', value: 'Freelance' }] },
    ],
    encodeData: (d) => ['Employment Contract QR', (d.contractType ? 'Contract Type: ' + d.contractType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1410, name: 'Lease Agreement QR', description: 'Link to lease or rental agreement', icon: '🏠',
    categoryId: 14, filenamePrefix: 'lease-agreement-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'leaseType', label: 'Lease Type', type: 'select', defaultValue: 'Residential', options: [{ label: 'Residential', value: 'Residential' }, { label: 'Commercial', value: 'Commercial' }, { label: 'Short-Term', value: 'Short-Term' }, { label: 'Sublease', value: 'Sublease' }] },
    ],
    encodeData: (d) => ['Lease Agreement QR', (d.leaseType ? 'Lease Type: ' + d.leaseType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1411, name: 'Non-Compete Agreement QR', description: 'Link to non-compete agreement', icon: '📋',
    categoryId: 14, filenamePrefix: 'non-compete-agreement-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'agreementScope', label: 'Agreement Scope', type: 'select', defaultValue: 'Industry', options: [{ label: 'Industry', value: 'Industry' }, { label: 'Geographic', value: 'Geographic' }, { label: 'Time-Based', value: 'Time-Based' }, { label: 'Client-Specific', value: 'Client-Specific' }] },
    ],
    encodeData: (d) => ['Non-Compete Agreement QR', (d.agreementScope ? 'Agreement Scope: ' + d.agreementScope : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1412, name: 'Intellectual Property Disclosure QR', description: 'Link to IP disclosure form', icon: '💡',
    categoryId: 14, filenamePrefix: 'ip-disclosure-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'ipType', label: 'IP Type', type: 'select', defaultValue: 'Patent', options: [{ label: 'Patent', value: 'Patent' }, { label: 'Trademark', value: 'Trademark' }, { label: 'Copyright', value: 'Copyright' }, { label: 'Trade Secret', value: 'Trade Secret' }] },
    ],
    encodeData: (d) => ['Intellectual Property Disclosure QR', (d.ipType ? 'IP Type: ' + d.ipType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1413, name: 'Consent Form QR', description: 'Link to consent form', icon: '✍️',
    categoryId: 14, filenamePrefix: 'consent-form-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'consentType', label: 'Consent Type', type: 'select', defaultValue: 'Medical', options: [{ label: 'Medical', value: 'Medical' }, { label: 'Data Processing', value: 'Data Processing' }, { label: 'Media Release', value: 'Media Release' }, { label: 'Research Participation', value: 'Research Participation' }] },
    ],
    encodeData: (d) => ['Consent Form QR', (d.consentType ? 'Consent Type: ' + d.consentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1414, name: 'Insurance Claim QR', description: 'Submit an insurance claim', icon: '🛡️',
    categoryId: 14, filenamePrefix: 'insurance-claim-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'claimType', label: 'Claim Type', type: 'select', defaultValue: 'Health', options: [{ label: 'Health', value: 'Health' }, { label: 'Auto', value: 'Auto' }, { label: 'Home', value: 'Home' }, { label: 'Travel', value: 'Travel' }, { label: 'Life', value: 'Life' }] },
    ],
    encodeData: (d) => ['Insurance Claim QR', (d.claimType ? 'Claim Type: ' + d.claimType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1415, name: 'Liability Waiver QR', description: 'Link to liability waiver', icon: '📄',
    categoryId: 14, filenamePrefix: 'liability-waiver-qr', subcategory: 'Legal Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'activityType', label: 'Activity Type', type: 'select', defaultValue: 'Sports', options: [{ label: 'Sports', value: 'Sports' }, { label: 'Event', value: 'Event' }, { label: 'Tour', value: 'Tour' }, { label: 'Workshop', value: 'Workshop' }, { label: 'Medical', value: 'Medical' }] },
    ],
    encodeData: (d) => ['Liability Waiver QR', (d.activityType ? 'Activity Type: ' + d.activityType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1416, name: 'Regulatory Filing QR', description: 'Link to regulatory filing portal', icon: '📑',
    categoryId: 14, filenamePrefix: 'regulatory-filing-qr', subcategory: 'Compliance & Regulatory',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'filingType', label: 'Filing Type', type: 'select', defaultValue: 'SEC', options: [{ label: 'SEC', value: 'SEC' }, { label: 'IRS', value: 'IRS' }, { label: 'FDA', value: 'FDA' }, { label: 'FTC', value: 'FTC' }, { label: 'State', value: 'State' }] },
    ],
    encodeData: (d) => ['Regulatory Filing QR', (d.filingType ? 'Filing Type: ' + d.filingType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1417, name: 'Trademark Registration QR', description: 'Link to trademark registration', icon: '™️',
    categoryId: 14, filenamePrefix: 'trademark-registration-qr', subcategory: 'Compliance & Regulatory',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'trademarkType', label: 'Trademark Type', type: 'select', defaultValue: 'Word Mark', options: [{ label: 'Word Mark', value: 'Word Mark' }, { label: 'Design Mark', value: 'Design Mark' }, { label: 'Sound Mark', value: 'Sound Mark' }, { label: 'Service Mark', value: 'Service Mark' }] },
    ],
    encodeData: (d) => ['Trademark Registration QR', (d.trademarkType ? 'Trademark Type: ' + d.trademarkType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1418, name: 'Patent Filing QR', description: 'Link to patent filing', icon: '🔬',
    categoryId: 14, filenamePrefix: 'patent-filing-qr', subcategory: 'Compliance & Regulatory',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'patentType', label: 'Patent Type', type: 'select', defaultValue: 'Utility', options: [{ label: 'Utility', value: 'Utility' }, { label: 'Design', value: 'Design' }, { label: 'Plant', value: 'Plant' }, { label: 'Provisional', value: 'Provisional' }] },
    ],
    encodeData: (d) => ['Patent Filing QR', (d.patentType ? 'Patent Type: ' + d.patentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1419, name: 'Whistleblower Report QR', description: 'Submit a confidential whistleblower report', icon: '📢',
    categoryId: 14, filenamePrefix: 'whistleblower-report-qr', subcategory: 'Compliance & Regulatory',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportCategory', label: 'Report Category', type: 'select', defaultValue: 'Fraud', options: [{ label: 'Fraud', value: 'Fraud' }, { label: 'Safety', value: 'Safety' }, { label: 'Compliance', value: 'Compliance' }, { label: 'Ethics', value: 'Ethics' }, { label: 'Environmental', value: 'Environmental' }] },
    ],
    encodeData: (d) => ['Whistleblower Report QR', (d.reportCategory ? 'Report Category: ' + d.reportCategory : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1420, name: 'Data Processing Agreement QR', description: 'Link to DPA document', icon: '📊',
    categoryId: 14, filenamePrefix: 'data-processing-agreement-qr', subcategory: 'Compliance & Regulatory',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'processorType', label: 'Processor Type', type: 'select', defaultValue: 'Cloud Provider', options: [{ label: 'Cloud Provider', value: 'Cloud Provider' }, { label: 'Analytics', value: 'Analytics' }, { label: 'Marketing', value: 'Marketing' }, { label: 'Payment', value: 'Payment' }] },
    ],
    encodeData: (d) => ['Data Processing Agreement QR', (d.processorType ? 'Processor Type: ' + d.processorType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1421, name: 'Cookie Consent QR', description: 'Manage cookie consent preferences', icon: '🍪',
    categoryId: 14, filenamePrefix: 'cookie-consent-qr', subcategory: 'Compliance & Regulatory',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'consentLevel', label: 'Consent Level', type: 'select', defaultValue: 'Essential', options: [{ label: 'Essential', value: 'Essential' }, { label: 'Analytics', value: 'Analytics' }, { label: 'Marketing', value: 'Marketing' }, { label: 'All', value: 'All' }] },
    ],
    encodeData: (d) => ['Cookie Consent QR', (d.consentLevel ? 'Consent Level: ' + d.consentLevel : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1422, name: 'Identity Verification QR', description: 'Verify identity with document', icon: '🪪',
    categoryId: 18, filenamePrefix: 'identity-verification-qr', subcategory: 'Identity & Access',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'verifyMethod', label: 'Verify Method', type: 'select', defaultValue: 'Government ID', options: [{ label: 'Government ID', value: 'Government ID' }, { label: 'Selfie Match', value: 'Selfie Match' }, { label: 'Knowledge-Based', value: 'Knowledge-Based' }, { label: 'Two-Factor', value: 'Two-Factor' }] },
    ],
    encodeData: (d) => ['Identity Verification QR', (d.verifyMethod ? 'Verify Method: ' + d.verifyMethod : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1423, name: 'Age Verification QR', description: 'Verify age for restricted content', icon: '🔞',
    categoryId: 18, filenamePrefix: 'age-verification-qr', subcategory: 'Identity & Access',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'ageThreshold', label: 'Age Threshold', type: 'select', defaultValue: '18+', options: [{ label: '13+', value: '13+' }, { label: '16+', value: '16+' }, { label: '18+', value: '18+' }, { label: '21+', value: '21+' }] },
    ],
    encodeData: (d) => ['Age Verification QR', (d.ageThreshold ? 'Age Threshold: ' + d.ageThreshold : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1424, name: 'Badge Scanner QR', description: 'Scan and verify staff badge', icon: '🏷️',
    categoryId: 18, filenamePrefix: 'badge-scanner-qr', subcategory: 'Identity & Access',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'badgeType', label: 'Badge Type', type: 'select', defaultValue: 'Employee', options: [{ label: 'Employee', value: 'Employee' }, { label: 'Contractor', value: 'Contractor' }, { label: 'Visitor', value: 'Visitor' }, { label: 'VIP', value: 'VIP' }, { label: 'Temporary', value: 'Temporary' }] },
    ],
    encodeData: (d) => ['Badge Scanner QR', (d.badgeType ? 'Badge Type: ' + d.badgeType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1425, name: 'Gate Pass QR', description: 'Generate or verify gate pass', icon: '🚪',
    categoryId: 18, filenamePrefix: 'gate-pass-qr', subcategory: 'Identity & Access',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'passType', label: 'Pass Type', type: 'select', defaultValue: 'Entry', options: [{ label: 'Entry', value: 'Entry' }, { label: 'Exit', value: 'Exit' }, { label: 'Temporary', value: 'Temporary' }, { label: 'Delivery', value: 'Delivery' }, { label: 'Emergency', value: 'Emergency' }] },
    ],
    encodeData: (d) => ['Gate Pass QR', (d.passType ? 'Pass Type: ' + d.passType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1426, name: 'Key Cabinet QR', description: 'Manage key cabinet access', icon: '🔑',
    categoryId: 18, filenamePrefix: 'key-cabinet-qr', subcategory: 'Identity & Access',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'keyType', label: 'Key Type', type: 'select', defaultValue: 'Master', options: [{ label: 'Master', value: 'Master' }, { label: 'Room', value: 'Room' }, { label: 'Vehicle', value: 'Vehicle' }, { label: 'Equipment', value: 'Equipment' }, { label: 'Emergency', value: 'Emergency' }] },
    ],
    encodeData: (d) => ['Key Cabinet QR', (d.keyType ? 'Key Type: ' + d.keyType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1427, name: 'Password Reset QR', description: 'Initiate secure password reset', icon: '🔐',
    categoryId: 18, filenamePrefix: 'password-reset-qr', subcategory: 'Identity & Access',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'accountType', label: 'Account Type', type: 'select', defaultValue: 'Email', options: [{ label: 'Email', value: 'Email' }, { label: 'SSO', value: 'SSO' }, { label: 'VPN', value: 'VPN' }, { label: 'Application', value: 'Application' }, { label: 'Admin', value: 'Admin' }] },
    ],
    encodeData: (d) => ['Password Reset QR', (d.accountType ? 'Account Type: ' + d.accountType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1428, name: 'Incident Report QR', description: 'Submit a security incident report', icon: '📋',
    categoryId: 18, filenamePrefix: 'incident-report-qr', subcategory: 'Safety & Emergency',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'incidentType', label: 'Incident Type', type: 'select', defaultValue: 'Theft', options: [{ label: 'Theft', value: 'Theft' }, { label: 'Vandalism', value: 'Vandalism' }, { label: 'Access Violation', value: 'Access Violation' }, { label: 'Harassment', value: 'Harassment' }, { label: 'Other', value: 'Other' }] },
    ],
    encodeData: (d) => ['Incident Report QR', (d.incidentType ? 'Incident Type: ' + d.incidentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1429, name: 'Emergency Exit Map QR', description: 'Show emergency exit locations', icon: '🚨',
    categoryId: 18, filenamePrefix: 'emergency-exit-map-qr', subcategory: 'Safety & Emergency',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'floorNumber', label: 'Floor Number', type: 'text', placeholder: 'e.g. 3' },
      { name: 'buildingZone', label: 'Building Zone', type: 'text', placeholder: 'e.g. Wing A' },
    ],
    encodeData: (d) => ['Emergency Exit Map QR', (d.floorNumber ? 'Floor Number: ' + d.floorNumber : ''), (d.buildingZone ? 'Building Zone: ' + d.buildingZone : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1430, name: 'Fire Drill QR', description: 'Access fire drill procedures', icon: '🧯',
    categoryId: 18, filenamePrefix: 'fire-drill-qr', subcategory: 'Safety & Emergency',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'drillType', label: 'Drill Type', type: 'select', defaultValue: 'Evacuation', options: [{ label: 'Evacuation', value: 'Evacuation' }, { label: 'Fire', value: 'Fire' }, { label: 'Earthquake', value: 'Earthquake' }, { label: 'Active Shooter', value: 'Active Shooter' }, { label: 'Chemical', value: 'Chemical' }] },
    ],
    encodeData: (d) => ['Fire Drill QR', (d.drillType ? 'Drill Type: ' + d.drillType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1431, name: 'Lost & Found Report QR', description: 'Report or claim lost items', icon: '🔍',
    categoryId: 18, filenamePrefix: 'lost-found-report-qr', subcategory: 'Safety & Emergency',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportType', label: 'Report Type', type: 'select', defaultValue: 'Lost Item', options: [{ label: 'Lost Item', value: 'Lost Item' }, { label: 'Found Item', value: 'Found Item' }, { label: 'Claim', value: 'Claim' }] },
    ],
    encodeData: (d) => ['Lost & Found Report QR', (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1432, name: 'Cybersecurity Tips QR', description: 'Access cybersecurity best practices', icon: '🛡️',
    categoryId: 18, filenamePrefix: 'cybersecurity-tips-qr', subcategory: 'Safety & Emergency',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'topic', label: 'Topic', type: 'select', defaultValue: 'Phishing', options: [{ label: 'Phishing', value: 'Phishing' }, { label: 'Password Safety', value: 'Password Safety' }, { label: 'Social Engineering', value: 'Social Engineering' }, { label: 'Data Protection', value: 'Data Protection' }, { label: 'VPN', value: 'VPN' }] },
    ],
    encodeData: (d) => ['Cybersecurity Tips QR', (d.topic ? 'Topic: ' + d.topic : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1433, name: 'Secure Document Share QR', description: 'Share a document securely', icon: '🔒',
    categoryId: 18, filenamePrefix: 'secure-document-share-qr', subcategory: 'Secure Sharing',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'accessLevel', label: 'Access Level', type: 'select', defaultValue: 'View Only', options: [{ label: 'View Only', value: 'View Only' }, { label: 'Comment', value: 'Comment' }, { label: 'Edit', value: 'Edit' }, { label: 'Download', value: 'Download' }, { label: 'Time-Limited', value: 'Time-Limited' }] },
    ],
    encodeData: (d) => ['Secure Document Share QR', (d.accessLevel ? 'Access Level: ' + d.accessLevel : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1434, name: 'Biometric Enrollment QR', description: 'Enroll in biometric verification', icon: '👁️',
    categoryId: 18, filenamePrefix: 'biometric-enrollment-qr', subcategory: 'Secure Sharing',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'biometricType', label: 'Biometric Type', type: 'select', defaultValue: 'Fingerprint', options: [{ label: 'Fingerprint', value: 'Fingerprint' }, { label: 'Face', value: 'Face' }, { label: 'Iris', value: 'Iris' }, { label: 'Voice', value: 'Voice' }] },
    ],
    encodeData: (d) => ['Biometric Enrollment QR', (d.biometricType ? 'Biometric Type: ' + d.biometricType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1435, name: 'Security Audit QR', description: 'Access security audit report', icon: '📊',
    categoryId: 18, filenamePrefix: 'security-audit-qr', subcategory: 'Secure Sharing',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'auditType', label: 'Audit Type', type: 'select', defaultValue: 'Network', options: [{ label: 'Network', value: 'Network' }, { label: 'Physical', value: 'Physical' }, { label: 'Application', value: 'Application' }, { label: 'Compliance', value: 'Compliance' }, { label: 'Penetration Test', value: 'Penetration Test' }] },
    ],
    encodeData: (d) => ['Security Audit QR', (d.auditType ? 'Audit Type: ' + d.auditType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1436, name: 'Boarding Pass QR', description: 'Digital boarding pass for flights', icon: '✈️',
    categoryId: 20, filenamePrefix: 'boarding-pass-qr', subcategory: 'Travel Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'airline', label: 'Airline', type: 'text', placeholder: 'Airline Name' },
    ],
    encodeData: (d) => ['Boarding Pass QR', (d.airline ? 'Airline: ' + d.airline : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1437, name: 'Hotel Check-in QR', description: 'Digital hotel check-in', icon: '🏨',
    categoryId: 20, filenamePrefix: 'hotel-check-in-qr', subcategory: 'Travel Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'hotelName', label: 'Hotel Name', type: 'text', placeholder: 'Hotel Name' },
    ],
    encodeData: (d) => ['Hotel Check-in QR', (d.hotelName ? 'Hotel Name: ' + d.hotelName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1438, name: 'Visa Application QR', description: 'Link to visa application portal', icon: '🛂',
    categoryId: 20, filenamePrefix: 'visa-application-qr', subcategory: 'Travel Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'visaType', label: 'Visa Type', type: 'select', defaultValue: 'Tourist', options: [{ label: 'Tourist', value: 'Tourist' }, { label: 'Business', value: 'Business' }, { label: 'Student', value: 'Student' }, { label: 'Work', value: 'Work' }, { label: 'Transit', value: 'Transit' }] },
    ],
    encodeData: (d) => ['Visa Application QR', (d.visaType ? 'Visa Type: ' + d.visaType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1439, name: 'Passport Verification QR', description: 'Verify passport information', icon: '📘',
    categoryId: 20, filenamePrefix: 'passport-verification-qr', subcategory: 'Travel Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'verificationType', label: 'Verification Type', type: 'select', defaultValue: 'Identity', options: [{ label: 'Identity', value: 'Identity' }, { label: 'Travel Authorization', value: 'Travel Authorization' }, { label: 'Visa Status', value: 'Visa Status' }] },
    ],
    encodeData: (d) => ['Passport Verification QR', (d.verificationType ? 'Verification Type: ' + d.verificationType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1440, name: 'Travel Itinerary QR', description: 'Access complete travel itinerary', icon: '🗺️',
    categoryId: 20, filenamePrefix: 'travel-itinerary-qr', subcategory: 'Travel Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'tripName', label: 'Trip Name', type: 'text', placeholder: 'Trip Name' },
    ],
    encodeData: (d) => ['Travel Itinerary QR', (d.tripName ? 'Trip Name: ' + d.tripName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1441, name: 'Currency Exchange QR', description: 'Find currency exchange rates and locations', icon: '💱',
    categoryId: 20, filenamePrefix: 'currency-exchange-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'currency', label: 'Currency', type: 'select', defaultValue: 'USD', options: [{ label: 'USD', value: 'USD' }, { label: 'EUR', value: 'EUR' }, { label: 'GBP', value: 'GBP' }, { label: 'JPY', value: 'JPY' }, { label: 'INR', value: 'INR' }, { label: 'AED', value: 'AED' }] },
    ],
    encodeData: (d) => ['Currency Exchange QR', (d.currency ? 'Currency: ' + d.currency : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1442, name: 'Museum Guide QR', description: 'Access museum audio or digital guide', icon: '🏛️',
    categoryId: 20, filenamePrefix: 'museum-guide-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'museumName', label: 'Museum Name', type: 'text', placeholder: 'Museum Name' },
    ],
    encodeData: (d) => ['Museum Guide QR', (d.museumName ? 'Museum Name: ' + d.museumName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1443, name: 'City Pass QR', description: 'Digital city tourist pass', icon: '🎟️',
    categoryId: 20, filenamePrefix: 'city-pass-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'passType', label: 'Pass Type', type: 'select', defaultValue: 'Day Pass', options: [{ label: 'Day Pass', value: 'Day Pass' }, { label: '3-Day', value: '3-Day' }, { label: 'Weekly', value: 'Weekly' }, { label: 'Annual', value: 'Annual' }] },
    ],
    encodeData: (d) => ['City Pass QR', (d.passType ? 'Pass Type: ' + d.passType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1444, name: 'Rental Car Pickup QR', description: 'Rental car pickup and return', icon: '🚗',
    categoryId: 20, filenamePrefix: 'rental-car-pickup-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rentalCompany', label: 'Rental Company', type: 'text', placeholder: 'Rental Company' },
    ],
    encodeData: (d) => ['Rental Car Pickup QR', (d.rentalCompany ? 'Rental Company: ' + d.rentalCompany : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1445, name: 'Cruise Boarding QR', description: 'Cruise ship boarding pass', icon: '🚢',
    categoryId: 20, filenamePrefix: 'cruise-boarding-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'cruiseLine', label: 'Cruise Line', type: 'text', placeholder: 'Cruise Line' },
    ],
    encodeData: (d) => ['Cruise Boarding QR', (d.cruiseLine ? 'Cruise Line: ' + d.cruiseLine : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1446, name: 'Airport Lounge Access QR', description: 'Access airport lounge', icon: '🛋️',
    categoryId: 20, filenamePrefix: 'airport-lounge-access-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'loungeName', label: 'Lounge Name', type: 'text', placeholder: 'Lounge Name' },
    ],
    encodeData: (d) => ['Airport Lounge Access QR', (d.loungeName ? 'Lounge Name: ' + d.loungeName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1447, name: 'Luggage Tracking QR', description: 'Track luggage status', icon: '🧳',
    categoryId: 20, filenamePrefix: 'luggage-tracking-qr', subcategory: 'Travel Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'airline', label: 'Airline', type: 'text', placeholder: 'Airline Name' },
      { name: 'baggageTag', label: 'Baggage Tag', type: 'text', placeholder: 'Baggage Tag Number' },
    ],
    encodeData: (d) => ['Luggage Tracking QR', (d.airline ? 'Airline: ' + d.airline : ''), (d.baggageTag ? 'Baggage Tag: ' + d.baggageTag : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1448, name: 'Tourist Discount QR', description: 'Access tourist discounts and deals', icon: '💰',
    categoryId: 20, filenamePrefix: 'tourist-discount-qr', subcategory: 'Local Experience',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'discountType', label: 'Discount Type', type: 'select', defaultValue: 'Attraction', options: [{ label: 'Attraction', value: 'Attraction' }, { label: 'Restaurant', value: 'Restaurant' }, { label: 'Transport', value: 'Transport' }, { label: 'Shopping', value: 'Shopping' }] },
    ],
    encodeData: (d) => ['Tourist Discount QR', (d.discountType ? 'Discount Type: ' + d.discountType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1449, name: 'Taxi Rideshare QR', description: 'Book a taxi or rideshare', icon: '🚕',
    categoryId: 20, filenamePrefix: 'taxi-rideshare-qr', subcategory: 'Local Experience',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'select', defaultValue: 'Uber', options: [{ label: 'Uber', value: 'Uber' }, { label: 'Lyft', value: 'Lyft' }, { label: 'Local Taxi', value: 'Local Taxi' }, { label: 'Airport Transfer', value: 'Airport Transfer' }] },
    ],
    encodeData: (d) => ['Taxi Rideshare QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1450, name: 'SharePoint QR', description: 'Open SharePoint site or document', icon: '📁',
    categoryId: 36, filenamePrefix: 'sharepoint-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'siteType', label: 'Site Type', type: 'select', defaultValue: 'Team Site', options: [{ label: 'Team Site', value: 'Team Site' }, { label: 'Communication Site', value: 'Communication Site' }, { label: 'Document Library', value: 'Document Library' }, { label: 'List', value: 'List' }] },
    ],
    encodeData: (d) => ['SharePoint QR', (d.siteType ? 'Site Type: ' + d.siteType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1451, name: 'OneNote QR', description: 'Open OneNote notebook', icon: '📓',
    categoryId: 36, filenamePrefix: 'onenote-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'notebookName', label: 'Notebook Name', type: 'text', placeholder: 'Notebook Name' },
    ],
    encodeData: (d) => ['OneNote QR', (d.notebookName ? 'Notebook Name: ' + d.notebookName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1452, name: 'Microsoft To Do QR', description: 'Open Microsoft To Do task list', icon: '✅',
    categoryId: 36, filenamePrefix: 'microsoft-todo-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'listType', label: 'List Type', type: 'select', defaultValue: 'My Day', options: [{ label: 'My Day', value: 'My Day' }, { label: 'Planned', value: 'Planned' }, { label: 'Assigned', value: 'Assigned' }, { label: 'Custom List', value: 'Custom List' }] },
    ],
    encodeData: (d) => ['Microsoft To Do QR', (d.listType ? 'List Type: ' + d.listType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1453, name: 'Microsoft Planner QR', description: 'Open Planner board', icon: '📋',
    categoryId: 36, filenamePrefix: 'microsoft-planner-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'planName', label: 'Plan Name', type: 'text', placeholder: 'Plan Name' },
    ],
    encodeData: (d) => ['Microsoft Planner QR', (d.planName ? 'Plan Name: ' + d.planName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1454, name: 'Microsoft Bookings QR', description: 'Book an appointment via Microsoft Bookings', icon: '📅',
    categoryId: 36, filenamePrefix: 'microsoft-bookings-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'text', placeholder: 'Service Type' },
    ],
    encodeData: (d) => ['Microsoft Bookings QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1455, name: 'Microsoft Sway QR', description: 'Open a Sway presentation', icon: '🎨',
    categoryId: 36, filenamePrefix: 'microsoft-sway-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'swayTitle', label: 'Sway Title', type: 'text', placeholder: 'Sway Title' },
    ],
    encodeData: (d) => ['Microsoft Sway QR', (d.swayTitle ? 'Sway Title: ' + d.swayTitle : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1456, name: 'Microsoft Stream QR', description: 'Open a Stream video', icon: '🎥',
    categoryId: 36, filenamePrefix: 'microsoft-stream-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'videoType', label: 'Video Type', type: 'select', defaultValue: 'Meeting Recording', options: [{ label: 'Meeting Recording', value: 'Meeting Recording' }, { label: 'Training', value: 'Training' }, { label: 'Company Update', value: 'Company Update' }, { label: 'Tutorial', value: 'Tutorial' }] },
    ],
    encodeData: (d) => ['Microsoft Stream QR', (d.videoType ? 'Video Type: ' + d.videoType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1457, name: 'Microsoft Loop QR', description: 'Open a Loop workspace', icon: '🔄',
    categoryId: 36, filenamePrefix: 'microsoft-loop-qr', subcategory: 'Microsoft 365',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'componentType', label: 'Component Type', type: 'select', defaultValue: 'Page', options: [{ label: 'Page', value: 'Page' }, { label: 'Table', value: 'Table' }, { label: 'Task List', value: 'Task List' }, { label: 'Component', value: 'Component' }] },
    ],
    encodeData: (d) => ['Microsoft Loop QR', (d.componentType ? 'Component Type: ' + d.componentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1458, name: 'Microsoft Power BI QR', description: 'Open Power BI dashboard', icon: '📊',
    categoryId: 36, filenamePrefix: 'microsoft-power-bi-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportType', label: 'Report Type', type: 'select', defaultValue: 'Dashboard', options: [{ label: 'Dashboard', value: 'Dashboard' }, { label: 'Report', value: 'Report' }, { label: 'Paginated Report', value: 'Paginated Report' }, { label: 'Dataset', value: 'Dataset' }] },
    ],
    encodeData: (d) => ['Microsoft Power BI QR', (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1459, name: 'Microsoft Power Automate QR', description: 'Open Power Automate flow', icon: '⚡',
    categoryId: 36, filenamePrefix: 'microsoft-power-automate-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'flowType', label: 'Flow Type', type: 'select', defaultValue: 'Automated', options: [{ label: 'Automated', value: 'Automated' }, { label: 'Instant', value: 'Instant' }, { label: 'Scheduled', value: 'Scheduled' }, { label: 'Desktop', value: 'Desktop' }] },
    ],
    encodeData: (d) => ['Microsoft Power Automate QR', (d.flowType ? 'Flow Type: ' + d.flowType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1460, name: 'Microsoft Defender QR', description: 'Access Microsoft Defender security', icon: '🛡️',
    categoryId: 36, filenamePrefix: 'microsoft-defender-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'defenderType', label: 'Defender Type', type: 'select', defaultValue: 'Endpoint', options: [{ label: 'Endpoint', value: 'Endpoint' }, { label: 'Cloud', value: 'Cloud' }, { label: 'Identity', value: 'Identity' }, { label: 'Office 365', value: 'Office 365' }] },
    ],
    encodeData: (d) => ['Microsoft Defender QR', (d.defenderType ? 'Defender Type: ' + d.defenderType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1461, name: 'Microsoft Edge QR', description: 'Open Microsoft Edge settings or extensions', icon: '🌐',
    categoryId: 36, filenamePrefix: 'microsoft-edge-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'edgeFeature', label: 'Edge Feature', type: 'select', defaultValue: 'Favorites', options: [{ label: 'Favorites', value: 'Favorites' }, { label: 'Collections', value: 'Collections' }, { label: 'Extensions', value: 'Extensions' }, { label: 'Reading List', value: 'Reading List' }, { label: 'Passwords', value: 'Passwords' }] },
    ],
    encodeData: (d) => ['Microsoft Edge QR', (d.edgeFeature ? 'Edge Feature: ' + d.edgeFeature : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1462, name: 'Windows Update QR', description: 'Check Windows Update status', icon: '🖥️',
    categoryId: 36, filenamePrefix: 'windows-update-qr', subcategory: 'Microsoft Platform',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'updateType', label: 'Update Type', type: 'select', defaultValue: 'Security', options: [{ label: 'Security', value: 'Security' }, { label: 'Feature', value: 'Feature' }, { label: 'Driver', value: 'Driver' }, { label: 'Optional', value: 'Optional' }] },
    ],
    encodeData: (d) => ['Windows Update QR', (d.updateType ? 'Update Type: ' + d.updateType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1463, name: 'Birth Certificate QR', description: 'Apply for or verify birth certificate', icon: '👶',
    categoryId: 11, filenamePrefix: 'birth-certificate-qr', subcategory: 'Civic Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'select', defaultValue: 'New Application', options: [{ label: 'New Application', value: 'New Application' }, { label: 'Verification', value: 'Verification' }, { label: 'Correction', value: 'Correction' }, { label: 'Copy', value: 'Copy' }] },
    ],
    encodeData: (d) => ['Birth Certificate QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1464, name: 'Marriage Certificate QR', description: 'Apply for or verify marriage certificate', icon: '💍',
    categoryId: 11, filenamePrefix: 'marriage-certificate-qr', subcategory: 'Civic Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'select', defaultValue: 'New Application', options: [{ label: 'New Application', value: 'New Application' }, { label: 'Verification', value: 'Verification' }, { label: 'Copy', value: 'Copy' }] },
    ],
    encodeData: (d) => ['Marriage Certificate QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1465, name: 'Voter Registration QR', description: 'Register to vote or check registration', icon: '🗳️',
    categoryId: 11, filenamePrefix: 'voter-registration-qr', subcategory: 'Civic Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'actionType', label: 'Action Type', type: 'select', defaultValue: 'Register', options: [{ label: 'Register', value: 'Register' }, { label: 'Check Status', value: 'Check Status' }, { label: 'Find Polling Station', value: 'Find Polling Station' }] },
    ],
    encodeData: (d) => ['Voter Registration QR', (d.actionType ? 'Action Type: ' + d.actionType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1466, name: 'Passport Renewal QR', description: 'Apply for passport renewal', icon: '📘',
    categoryId: 11, filenamePrefix: 'passport-renewal-qr', subcategory: 'Civic Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'renewalType', label: 'Renewal Type', type: 'select', defaultValue: 'Standard', options: [{ label: 'Standard', value: 'Standard' }, { label: 'Expedited', value: 'Expedited' }, { label: 'Emergency', value: 'Emergency' }] },
    ],
    encodeData: (d) => ['Passport Renewal QR', (d.renewalType ? 'Renewal Type: ' + d.renewalType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1467, name: 'Social Security QR', description: 'Access social security services', icon: '🏛️',
    categoryId: 11, filenamePrefix: 'social-security-qr', subcategory: 'Civic Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'select', defaultValue: 'Benefits', options: [{ label: 'Benefits', value: 'Benefits' }, { label: 'Statement', value: 'Statement' }, { label: 'Card Replacement', value: 'Card Replacement' }, { label: 'Application Status', value: 'Application Status' }] },
    ],
    encodeData: (d) => ['Social Security QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1468, name: 'Police Report QR', description: 'File or check a police report', icon: '👮',
    categoryId: 11, filenamePrefix: 'police-report-qr', subcategory: 'Public Safety & Infrastructure',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportType', label: 'Report Type', type: 'select', defaultValue: 'Crime', options: [{ label: 'Crime', value: 'Crime' }, { label: 'Accident', value: 'Accident' }, { label: 'Theft', value: 'Theft' }, { label: 'Noise Complaint', value: 'Noise Complaint' }, { label: 'Lost Property', value: 'Lost Property' }] },
    ],
    encodeData: (d) => ['Police Report QR', (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1469, name: 'Parking Fine Payment QR', description: 'Pay a parking citation', icon: '🅿️',
    categoryId: 11, filenamePrefix: 'parking-fine-payment-qr', subcategory: 'Public Safety & Infrastructure',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'citationNumber', label: 'Citation Number', type: 'text', placeholder: 'Citation Number' },
    ],
    encodeData: (d) => ['Parking Fine Payment QR', (d.citationNumber ? 'Citation Number: ' + d.citationNumber : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1470, name: 'Building Permit QR', description: 'Apply for or check building permit', icon: '🏗️',
    categoryId: 11, filenamePrefix: 'building-permit-qr', subcategory: 'Public Safety & Infrastructure',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'permitType', label: 'Permit Type', type: 'select', defaultValue: 'New Construction', options: [{ label: 'New Construction', value: 'New Construction' }, { label: 'Renovation', value: 'Renovation' }, { label: 'Electrical', value: 'Electrical' }, { label: 'Plumbing', value: 'Plumbing' }, { label: 'Demolition', value: 'Demolition' }] },
    ],
    encodeData: (d) => ['Building Permit QR', (d.permitType ? 'Permit Type: ' + d.permitType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1471, name: 'Disaster Alert QR', description: 'Access current disaster alerts', icon: '⚠️',
    categoryId: 11, filenamePrefix: 'disaster-alert-qr', subcategory: 'Public Safety & Infrastructure',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'alertType', label: 'Alert Type', type: 'select', defaultValue: 'Weather', options: [{ label: 'Weather', value: 'Weather' }, { label: 'Earthquake', value: 'Earthquake' }, { label: 'Flood', value: 'Flood' }, { label: 'Fire', value: 'Fire' }, { label: 'Chemical', value: 'Chemical' }] },
    ],
    encodeData: (d) => ['Disaster Alert QR', (d.alertType ? 'Alert Type: ' + d.alertType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1472, name: 'Public WiFi QR', description: 'Connect to public WiFi', icon: '📶',
    categoryId: 11, filenamePrefix: 'public-wifi-qr', subcategory: 'Public Safety & Infrastructure',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'networkName', label: 'Network Name', type: 'text', placeholder: 'Network Name' },
      { name: 'locationType', label: 'Location Type', type: 'select', defaultValue: 'Library', options: [{ label: 'Library', value: 'Library' }, { label: 'Park', value: 'Park' }, { label: 'Transit', value: 'Transit' }, { label: 'Government Building', value: 'Government Building' }] },
    ],
    encodeData: (d) => ['Public WiFi QR', (d.networkName ? 'Network Name: ' + d.networkName : ''), (d.locationType ? 'Location Type: ' + d.locationType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1473, name: 'Water Quality Report QR', description: 'Access local water quality report', icon: '💧',
    categoryId: 11, filenamePrefix: 'water-quality-report-qr', subcategory: 'Public Safety & Infrastructure',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportPeriod', label: 'Report Period', type: 'select', defaultValue: 'Monthly', options: [{ label: 'Monthly', value: 'Monthly' }, { label: 'Quarterly', value: 'Quarterly' }, { label: 'Annual', value: 'Annual' }] },
    ],
    encodeData: (d) => ['Water Quality Report QR', (d.reportPeriod ? 'Report Period: ' + d.reportPeriod : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1474, name: 'Court Schedule QR', description: 'Check court schedule and case status', icon: '⚖️',
    categoryId: 11, filenamePrefix: 'court-schedule-qr', subcategory: 'Community Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'caseType', label: 'Case Type', type: 'select', defaultValue: 'Civil', options: [{ label: 'Civil', value: 'Civil' }, { label: 'Criminal', value: 'Criminal' }, { label: 'Family', value: 'Family' }, { label: 'Traffic', value: 'Traffic' }, { label: 'Small Claims', value: 'Small Claims' }] },
    ],
    encodeData: (d) => ['Court Schedule QR', (d.caseType ? 'Case Type: ' + d.caseType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1475, name: 'Health Department QR', description: 'Access health department services', icon: '🏥',
    categoryId: 11, filenamePrefix: 'health-department-qr', subcategory: 'Community Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'select', defaultValue: 'Inspections', options: [{ label: 'Inspections', value: 'Inspections' }, { label: 'Permits', value: 'Permits' }, { label: 'Vaccinations', value: 'Vaccinations' }, { label: 'Complaints', value: 'Complaints' }, { label: 'Restaurant Ratings', value: 'Restaurant Ratings' }] },
    ],
    encodeData: (d) => ['Health Department QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1476, name: 'Census Participation QR', description: 'Participate in census survey', icon: '📊',
    categoryId: 11, filenamePrefix: 'census-participation-qr', subcategory: 'Community Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'surveyType', label: 'Survey Type', type: 'select', defaultValue: 'Population', options: [{ label: 'Population', value: 'Population' }, { label: 'Housing', value: 'Housing' }, { label: 'Economic', value: 'Economic' }, { label: 'Agriculture', value: 'Agriculture' }] },
    ],
    encodeData: (d) => ['Census Participation QR', (d.surveyType ? 'Survey Type: ' + d.surveyType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1477, name: 'Air Quality Index QR', description: 'Check local air quality index', icon: '🌫️',
    categoryId: 15, filenamePrefix: 'air-quality-index-qr', subcategory: 'Environmental Monitoring',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'pollutantType', label: 'Pollutant Type', type: 'select', defaultValue: 'PM2.5', options: [{ label: 'PM2.5', value: 'PM2.5' }, { label: 'PM10', value: 'PM10' }, { label: 'Ozone', value: 'Ozone' }, { label: 'NO2', value: 'NO2' }, { label: 'SO2', value: 'SO2' }] },
    ],
    encodeData: (d) => ['Air Quality Index QR', (d.pollutantType ? 'Pollutant Type: ' + d.pollutantType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1478, name: 'Water Quality Dashboard QR', description: 'Monitor water quality data', icon: '💧',
    categoryId: 15, filenamePrefix: 'water-quality-dashboard-qr', subcategory: 'Environmental Monitoring',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'waterSource', label: 'Water Source', type: 'select', defaultValue: 'River', options: [{ label: 'River', value: 'River' }, { label: 'Lake', value: 'Lake' }, { label: 'Groundwater', value: 'Groundwater' }, { label: 'Tap', value: 'Tap' }, { label: 'Ocean', value: 'Ocean' }] },
    ],
    encodeData: (d) => ['Water Quality Dashboard QR', (d.waterSource ? 'Water Source: ' + d.waterSource : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1479, name: 'Biodiversity Report QR', description: 'Access biodiversity assessment', icon: '🦋',
    categoryId: 15, filenamePrefix: 'biodiversity-report-qr', subcategory: 'Environmental Monitoring',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'habitatType', label: 'Habitat Type', type: 'select', defaultValue: 'Forest', options: [{ label: 'Forest', value: 'Forest' }, { label: 'Wetland', value: 'Wetland' }, { label: 'Grassland', value: 'Grassland' }, { label: 'Marine', value: 'Marine' }, { label: 'Urban', value: 'Urban' }] },
    ],
    encodeData: (d) => ['Biodiversity Report QR', (d.habitatType ? 'Habitat Type: ' + d.habitatType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1480, name: 'Environmental Impact QR', description: 'View environmental impact assessment', icon: '🌍',
    categoryId: 15, filenamePrefix: 'environmental-impact-qr', subcategory: 'Environmental Monitoring',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'projectType', label: 'Project Type', type: 'select', defaultValue: 'Construction', options: [{ label: 'Construction', value: 'Construction' }, { label: 'Industrial', value: 'Industrial' }, { label: 'Agricultural', value: 'Agricultural' }, { label: 'Transportation', value: 'Transportation' }] },
    ],
    encodeData: (d) => ['Environmental Impact QR', (d.projectType ? 'Project Type: ' + d.projectType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1481, name: 'Waste Sorting Guide QR', description: 'Guide to proper waste sorting', icon: '♻️',
    categoryId: 15, filenamePrefix: 'waste-sorting-guide-qr', subcategory: 'Sustainable Living',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'wasteType', label: 'Waste Type', type: 'select', defaultValue: 'Household', options: [{ label: 'Household', value: 'Household' }, { label: 'Electronic', value: 'Electronic' }, { label: 'Hazardous', value: 'Hazardous' }, { label: 'Organic', value: 'Organic' }, { label: 'Construction', value: 'Construction' }] },
    ],
    encodeData: (d) => ['Waste Sorting Guide QR', (d.wasteType ? 'Waste Type: ' + d.wasteType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1482, name: 'Composting Guide QR', description: 'Access composting instructions', icon: '🌱',
    categoryId: 15, filenamePrefix: 'composting-guide-qr', subcategory: 'Sustainable Living',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'compostType', label: 'Compost Type', type: 'select', defaultValue: 'Backyard', options: [{ label: 'Backyard', value: 'Backyard' }, { label: 'Indoor', value: 'Indoor' }, { label: 'Vermicomposting', value: 'Vermicomposting' }, { label: 'Bokashi', value: 'Bokashi' }] },
    ],
    encodeData: (d) => ['Composting Guide QR', (d.compostType ? 'Compost Type: ' + d.compostType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1483, name: 'Carbon Offset QR', description: 'Purchase carbon offset credits', icon: '🌳',
    categoryId: 15, filenamePrefix: 'carbon-offset-qr', subcategory: 'Sustainable Living',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'offsetType', label: 'Offset Type', type: 'select', defaultValue: 'Reforestation', options: [{ label: 'Reforestation', value: 'Reforestation' }, { label: 'Renewable Energy', value: 'Renewable Energy' }, { label: 'Methane Capture', value: 'Methane Capture' }, { label: 'Direct Air Capture', value: 'Direct Air Capture' }] },
    ],
    encodeData: (d) => ['Carbon Offset QR', (d.offsetType ? 'Offset Type: ' + d.offsetType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1484, name: 'Sustainable Product QR', description: 'Find sustainable product alternatives', icon: '🌿',
    categoryId: 15, filenamePrefix: 'sustainable-product-qr', subcategory: 'Sustainable Living',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'category', label: 'Category', type: 'select', defaultValue: 'Food', options: [{ label: 'Food', value: 'Food' }, { label: 'Clothing', value: 'Clothing' }, { label: 'Home', value: 'Home' }, { label: 'Electronics', value: 'Electronics' }, { label: 'Personal Care', value: 'Personal Care' }] },
    ],
    encodeData: (d) => ['Sustainable Product QR', (d.category ? 'Category: ' + d.category : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1485, name: 'Eco-Friendly Product Finder QR', description: 'Locate eco-friendly products nearby', icon: '🍃',
    categoryId: 15, filenamePrefix: 'eco-friendly-product-finder-qr', subcategory: 'Sustainable Living',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'productCategory', label: 'Product Category', type: 'select', defaultValue: 'Organic', options: [{ label: 'Organic', value: 'Organic' }, { label: 'Fair Trade', value: 'Fair Trade' }, { label: 'Zero Waste', value: 'Zero Waste' }, { label: 'Local', value: 'Local' }, { label: 'Certified B Corp', value: 'Certified B Corp' }] },
    ],
    encodeData: (d) => ['Eco-Friendly Product Finder QR', (d.productCategory ? 'Product Category: ' + d.productCategory : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1486, name: 'Rainwater Harvesting QR', description: 'Access rainwater harvesting guide', icon: '🌧️',
    categoryId: 15, filenamePrefix: 'rainwater-harvesting-qr', subcategory: 'Sustainable Living',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'systemType', label: 'System Type', type: 'select', defaultValue: 'Rooftop', options: [{ label: 'Rooftop', value: 'Rooftop' }, { label: 'Ground', value: 'Ground' }, { label: 'Barrel', value: 'Barrel' }, { label: 'Underground', value: 'Underground' }] },
    ],
    encodeData: (d) => ['Rainwater Harvesting QR', (d.systemType ? 'System Type: ' + d.systemType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1487, name: 'ESG Report QR', description: 'Access ESG (Environmental, Social, Governance) report', icon: '📊',
    categoryId: 15, filenamePrefix: 'esg-report-qr', subcategory: 'Green Business',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportType', label: 'Report Type', type: 'select', defaultValue: 'Annual', options: [{ label: 'Annual', value: 'Annual' }, { label: 'Quarterly', value: 'Quarterly' }, { label: 'Impact', value: 'Impact' }, { label: 'Sustainability', value: 'Sustainability' }] },
    ],
    encodeData: (d) => ['ESG Report QR', (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1488, name: 'Green Building QR', description: 'View green building certification', icon: '🏢',
    categoryId: 15, filenamePrefix: 'green-building-qr', subcategory: 'Green Business',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'certType', label: 'Certification Type', type: 'select', defaultValue: 'LEED', options: [{ label: 'LEED', value: 'LEED' }, { label: 'BREEAM', value: 'BREEAM' }, { label: 'Green Star', value: 'Green Star' }, { label: 'WELL', value: 'WELL' }, { label: 'Energy Star', value: 'Energy Star' }] },
    ],
    encodeData: (d) => ['Green Building QR', (d.certType ? 'Certification Type: ' + d.certType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1489, name: 'Climate Pledge QR', description: 'View corporate climate pledge', icon: '🤝',
    categoryId: 15, filenamePrefix: 'climate-pledge-qr', subcategory: 'Green Business',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'pledgeType', label: 'Pledge Type', type: 'select', defaultValue: 'Net Zero', options: [{ label: 'Net Zero', value: 'Net Zero' }, { label: 'Science Based', value: 'Science Based' }, { label: 'Renewable', value: 'Renewable' }, { label: 'Circular Economy', value: 'Circular Economy' }] },
    ],
    encodeData: (d) => ['Climate Pledge QR', (d.pledgeType ? 'Pledge Type: ' + d.pledgeType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1490, name: 'Renewable Energy QR', description: 'Access renewable energy information', icon: '⚡',
    categoryId: 15, filenamePrefix: 'renewable-energy-qr', subcategory: 'Green Business',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'energyType', label: 'Energy Type', type: 'select', defaultValue: 'Solar', options: [{ label: 'Solar', value: 'Solar' }, { label: 'Wind', value: 'Wind' }, { label: 'Hydro', value: 'Hydro' }, { label: 'Geothermal', value: 'Geothermal' }, { label: 'Biomass', value: 'Biomass' }] },
    ],
    encodeData: (d) => ['Renewable Energy QR', (d.energyType ? 'Energy Type: ' + d.energyType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1491, name: 'Prescription QR', description: 'Access digital prescription', icon: '💊',
    categoryId: 8, filenamePrefix: 'prescription-qr', subcategory: 'Medical Records',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'prescriptionType', label: 'Prescription Type', type: 'select', defaultValue: 'New', options: [{ label: 'New', value: 'New' }, { label: 'Refill', value: 'Refill' }, { label: 'Transfer', value: 'Transfer' }] },
    ],
    encodeData: (d) => ['Prescription QR', (d.prescriptionType ? 'Prescription Type: ' + d.prescriptionType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1492, name: 'Lab Results QR', description: 'View laboratory test results', icon: '🔬',
    categoryId: 8, filenamePrefix: 'lab-results-qr', subcategory: 'Medical Records',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'testCategory', label: 'Test Category', type: 'select', defaultValue: 'Blood', options: [{ label: 'Blood', value: 'Blood' }, { label: 'Urine', value: 'Urine' }, { label: 'Imaging', value: 'Imaging' }, { label: 'Pathology', value: 'Pathology' }, { label: 'Genetic', value: 'Genetic' }] },
    ],
    encodeData: (d) => ['Lab Results QR', (d.testCategory ? 'Test Category: ' + d.testCategory : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1493, name: 'Vaccination Record QR', description: 'Access vaccination records', icon: '💉',
    categoryId: 8, filenamePrefix: 'vaccination-record-qr', subcategory: 'Medical Records',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'vaccineType', label: 'Vaccine Type', type: 'select', defaultValue: 'COVID-19', options: [{ label: 'COVID-19', value: 'COVID-19' }, { label: 'Flu', value: 'Flu' }, { label: 'Travel', value: 'Travel' }, { label: 'Routine', value: 'Routine' }, { label: 'Booster', value: 'Booster' }] },
    ],
    encodeData: (d) => ['Vaccination Record QR', (d.vaccineType ? 'Vaccine Type: ' + d.vaccineType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1494, name: 'Health Insurance QR', description: 'Access health insurance card details', icon: '🏥',
    categoryId: 8, filenamePrefix: 'health-insurance-qr', subcategory: 'Medical Records',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'planType', label: 'Plan Type', type: 'select', defaultValue: 'HMO', options: [{ label: 'HMO', value: 'HMO' }, { label: 'PPO', value: 'PPO' }, { label: 'EPO', value: 'EPO' }, { label: 'POS', value: 'POS' }, { label: 'HDHP', value: 'HDHP' }] },
    ],
    encodeData: (d) => ['Health Insurance QR', (d.planType ? 'Plan Type: ' + d.planType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1495, name: 'Allergy Card QR', description: 'Digital allergy information card', icon: '⚠️',
    categoryId: 8, filenamePrefix: 'allergy-card-qr', subcategory: 'Medical Records',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'allergyCategory', label: 'Allergy Category', type: 'select', defaultValue: 'Food', options: [{ label: 'Food', value: 'Food' }, { label: 'Drug', value: 'Drug' }, { label: 'Environmental', value: 'Environmental' }, { label: 'Latex', value: 'Latex' }, { label: 'Insect', value: 'Insect' }] },
    ],
    encodeData: (d) => ['Allergy Card QR', (d.allergyCategory ? 'Allergy Category: ' + d.allergyCategory : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1496, name: 'Medical Device QR', description: 'Access medical device information', icon: '🩺',
    categoryId: 8, filenamePrefix: 'medical-device-qr', subcategory: 'Medical Records',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'deviceType', label: 'Device Type', type: 'select', defaultValue: 'Implant', options: [{ label: 'Implant', value: 'Implant' }, { label: 'Wearable', value: 'Wearable' }, { label: 'Diagnostic', value: 'Diagnostic' }, { label: 'Therapeutic', value: 'Therapeutic' }, { label: 'Prosthetic', value: 'Prosthetic' }] },
    ],
    encodeData: (d) => ['Medical Device QR', (d.deviceType ? 'Device Type: ' + d.deviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1497, name: 'Wellness Program QR', description: 'Access corporate wellness program', icon: '🧘',
    categoryId: 8, filenamePrefix: 'wellness-program-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'programType', label: 'Program Type', type: 'select', defaultValue: 'Fitness', options: [{ label: 'Fitness', value: 'Fitness' }, { label: 'Nutrition', value: 'Nutrition' }, { label: 'Mental Health', value: 'Mental Health' }, { label: 'Stress Management', value: 'Stress Management' }, { label: 'Preventive Care', value: 'Preventive Care' }] },
    ],
    encodeData: (d) => ['Wellness Program QR', (d.programType ? 'Program Type: ' + d.programType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1498, name: 'Sleep Tracker QR', description: 'Access sleep tracking data', icon: '😴',
    categoryId: 8, filenamePrefix: 'sleep-tracker-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'trackingType', label: 'Tracking Type', type: 'select', defaultValue: 'Duration', options: [{ label: 'Duration', value: 'Duration' }, { label: 'Quality', value: 'Quality' }, { label: 'Patterns', value: 'Patterns' }, { label: 'Disorders', value: 'Disorders' }] },
    ],
    encodeData: (d) => ['Sleep Tracker QR', (d.trackingType ? 'Tracking Type: ' + d.trackingType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1499, name: 'First Aid Guide QR', description: 'Access first aid instructions', icon: '🩹',
    categoryId: 8, filenamePrefix: 'first-aid-guide-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'emergencyType', label: 'Emergency Type', type: 'select', defaultValue: 'Burns', options: [{ label: 'Burns', value: 'Burns' }, { label: 'Bleeding', value: 'Bleeding' }, { label: 'Choking', value: 'Choking' }, { label: 'Fracture', value: 'Fracture' }, { label: 'CPR', value: 'CPR' }, { label: 'Allergic Reaction', value: 'Allergic Reaction' }] },
    ],
    encodeData: (d) => ['First Aid Guide QR', (d.emergencyType ? 'Emergency Type: ' + d.emergencyType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1500, name: 'Rehabilitation QR', description: 'Access rehabilitation program', icon: '🏃',
    categoryId: 8, filenamePrefix: 'rehabilitation-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'rehabType', label: 'Rehab Type', type: 'select', defaultValue: 'Physical', options: [{ label: 'Physical', value: 'Physical' }, { label: 'Occupational', value: 'Occupational' }, { label: 'Cardiac', value: 'Cardiac' }, { label: 'Pulmonary', value: 'Pulmonary' }, { label: 'Speech', value: 'Speech' }] },
    ],
    encodeData: (d) => ['Rehabilitation QR', (d.rehabType ? 'Rehab Type: ' + d.rehabType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1501, name: 'Mental Health Helpline QR', description: 'Access mental health crisis support', icon: '💚',
    categoryId: 8, filenamePrefix: 'mental-health-helpline-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'supportType', label: 'Support Type', type: 'select', defaultValue: 'Crisis Hotline', options: [{ label: 'Crisis Hotline', value: 'Crisis Hotline' }, { label: 'Chat Support', value: 'Chat Support' }, { label: 'Therapist Directory', value: 'Therapist Directory' }, { label: 'Self-Help Resources', value: 'Self-Help Resources' }] },
    ],
    encodeData: (d) => ['Mental Health Helpline QR', (d.supportType ? 'Support Type: ' + d.supportType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1502, name: 'Appointment Reminder QR', description: 'Set up medical appointment reminder', icon: '🔔',
    categoryId: 8, filenamePrefix: 'appointment-reminder-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reminderType', label: 'Reminder Type', type: 'select', defaultValue: 'SMS', options: [{ label: 'SMS', value: 'SMS' }, { label: 'Email', value: 'Email' }, { label: 'Push', value: 'Push' }, { label: 'Calendar', value: 'Calendar' }] },
    ],
    encodeData: (d) => ['Appointment Reminder QR', (d.reminderType ? 'Reminder Type: ' + d.reminderType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1503, name: 'BMI Calculator QR', description: 'Access BMI and health metrics calculator', icon: '📊',
    categoryId: 8, filenamePrefix: 'bmi-calculator-qr', subcategory: 'Wellness & Prevention',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'metricType', label: 'Metric Type', type: 'select', defaultValue: 'BMI', options: [{ label: 'BMI', value: 'BMI' }, { label: 'Body Fat', value: 'Body Fat' }, { label: 'Calorie', value: 'Calorie' }, { label: 'Ideal Weight', value: 'Ideal Weight' }, { label: 'Heart Rate Zone', value: 'Heart Rate Zone' }] },
    ],
    encodeData: (d) => ['BMI Calculator QR', (d.metricType ? 'Metric Type: ' + d.metricType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1504, name: 'PDF Invoice QR', description: 'Link to PDF invoice', icon: '🧾',
    categoryId: 26, filenamePrefix: 'pdf-invoice-qr', subcategory: 'Business Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'invoiceType', label: 'Invoice Type', type: 'select', defaultValue: 'Commercial', options: [{ label: 'Commercial', value: 'Commercial' }, { label: 'Proforma', value: 'Proforma' }, { label: 'Recurring', value: 'Recurring' }, { label: 'Credit Note', value: 'Credit Note' }] },
    ],
    encodeData: (d) => ['PDF Invoice QR', (d.invoiceType ? 'Invoice Type: ' + d.invoiceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1505, name: 'PDF Contract QR', description: 'Link to PDF contract', icon: '📄',
    categoryId: 26, filenamePrefix: 'pdf-contract-qr', subcategory: 'Business Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'contractType', label: 'Contract Type', type: 'select', defaultValue: 'Service', options: [{ label: 'Service', value: 'Service' }, { label: 'Sales', value: 'Sales' }, { label: 'Employment', value: 'Employment' }, { label: 'Rental', value: 'Rental' }, { label: 'Partnership', value: 'Partnership' }] },
    ],
    encodeData: (d) => ['PDF Contract QR', (d.contractType ? 'Contract Type: ' + d.contractType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1506, name: 'PDF Proposal QR', description: 'Link to PDF proposal', icon: '📋',
    categoryId: 26, filenamePrefix: 'pdf-proposal-qr', subcategory: 'Business Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'proposalType', label: 'Proposal Type', type: 'select', defaultValue: 'Business', options: [{ label: 'Business', value: 'Business' }, { label: 'Project', value: 'Project' }, { label: 'Grant', value: 'Grant' }, { label: 'Sales', value: 'Sales' }, { label: 'Research', value: 'Research' }] },
    ],
    encodeData: (d) => ['PDF Proposal QR', (d.proposalType ? 'Proposal Type: ' + d.proposalType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1507, name: 'PDF Certificate QR', description: 'Link to PDF certificate', icon: '🏅',
    categoryId: 26, filenamePrefix: 'pdf-certificate-qr', subcategory: 'Business Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'certType', label: 'Certificate Type', type: 'select', defaultValue: 'Achievement', options: [{ label: 'Achievement', value: 'Achievement' }, { label: 'Completion', value: 'Completion' }, { label: 'Award', value: 'Award' }, { label: 'Compliance', value: 'Compliance' }, { label: 'Training', value: 'Training' }] },
    ],
    encodeData: (d) => ['PDF Certificate QR', (d.certType ? 'Certificate Type: ' + d.certType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1508, name: 'PDF Receipt QR', description: 'Link to PDF receipt', icon: '🧾',
    categoryId: 26, filenamePrefix: 'pdf-receipt-qr', subcategory: 'Business Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'receiptType', label: 'Receipt Type', type: 'select', defaultValue: 'Purchase', options: [{ label: 'Purchase', value: 'Purchase' }, { label: 'Payment', value: 'Payment' }, { label: 'Donation', value: 'Donation' }, { label: 'Expense', value: 'Expense' }, { label: 'Refund', value: 'Refund' }] },
    ],
    encodeData: (d) => ['PDF Receipt QR', (d.receiptType ? 'Receipt Type: ' + d.receiptType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1509, name: 'PDF Agreement QR', description: 'Link to PDF agreement', icon: '✍️',
    categoryId: 26, filenamePrefix: 'pdf-agreement-qr', subcategory: 'Business Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'agreementType', label: 'Agreement Type', type: 'select', defaultValue: 'NDA', options: [{ label: 'NDA', value: 'NDA' }, { label: 'License', value: 'License' }, { label: 'Lease', value: 'Lease' }, { label: 'Service Level', value: 'Service Level' }, { label: 'Partnership', value: 'Partnership' }] },
    ],
    encodeData: (d) => ['PDF Agreement QR', (d.agreementType ? 'Agreement Type: ' + d.agreementType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1510, name: 'eBook QR', description: 'Link to eBook or digital publication', icon: '📚',
    categoryId: 26, filenamePrefix: 'ebook-qr', subcategory: 'Reference Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'format', label: 'Format', type: 'select', defaultValue: 'PDF', options: [{ label: 'PDF', value: 'PDF' }, { label: 'EPUB', value: 'EPUB' }, { label: 'MOBI', value: 'MOBI' }, { label: 'Audiobook', value: 'Audiobook' }] },
    ],
    encodeData: (d) => ['eBook QR', (d.format ? 'Format: ' + d.format : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1511, name: 'PDF Syllabus QR', description: 'Link to PDF course syllabus', icon: '🎓',
    categoryId: 26, filenamePrefix: 'pdf-syllabus-qr', subcategory: 'Reference Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'courseName', label: 'Course Name', type: 'text', placeholder: 'Enter course name' },
    ],
    encodeData: (d) => ['PDF Syllabus QR', (d.courseName ? 'Course Name: ' + d.courseName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1512, name: 'PDF Handbook QR', description: 'Link to PDF handbook', icon: '📖',
    categoryId: 26, filenamePrefix: 'pdf-handbook-qr', subcategory: 'Reference Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'handbookType', label: 'Handbook Type', type: 'select', defaultValue: 'Employee', options: [{ label: 'Employee', value: 'Employee' }, { label: 'Student', value: 'Student' }, { label: 'Product', value: 'Product' }, { label: 'Safety', value: 'Safety' }, { label: 'Policy', value: 'Policy' }] },
    ],
    encodeData: (d) => ['PDF Handbook QR', (d.handbookType ? 'Handbook Type: ' + d.handbookType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1513, name: 'PDF Policy QR', description: 'Link to PDF policy document', icon: '📜',
    categoryId: 26, filenamePrefix: 'pdf-policy-qr', subcategory: 'Reference Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'policyType', label: 'Policy Type', type: 'select', defaultValue: 'Privacy', options: [{ label: 'Privacy', value: 'Privacy' }, { label: 'Return', value: 'Return' }, { label: 'Cancellation', value: 'Cancellation' }, { label: 'Terms', value: 'Terms' }, { label: 'Refund', value: 'Refund' }] },
    ],
    encodeData: (d) => ['PDF Policy QR', (d.policyType ? 'Policy Type: ' + d.policyType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1514, name: 'PDF Checklist QR', description: 'Link to PDF checklist', icon: '✅',
    categoryId: 26, filenamePrefix: 'pdf-checklist-qr', subcategory: 'Reference Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'checklistType', label: 'Checklist Type', type: 'select', defaultValue: 'Inspection', options: [{ label: 'Inspection', value: 'Inspection' }, { label: 'Onboarding', value: 'Onboarding' }, { label: 'Travel', value: 'Travel' }, { label: 'Event', value: 'Event' }, { label: 'Safety', value: 'Safety' }] },
    ],
    encodeData: (d) => ['PDF Checklist QR', (d.checklistType ? 'Checklist Type: ' + d.checklistType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1515, name: 'PDF Warranty QR', description: 'Link to PDF warranty document', icon: '🛡️',
    categoryId: 26, filenamePrefix: 'pdf-warranty-qr', subcategory: 'Reference Documents',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'warrantyType', label: 'Warranty Type', type: 'select', defaultValue: 'Product', options: [{ label: 'Product', value: 'Product' }, { label: 'Extended', value: 'Extended' }, { label: 'Service', value: 'Service' }, { label: 'Lifetime', value: 'Lifetime' }] },
    ],
    encodeData: (d) => ['PDF Warranty QR', (d.warrantyType ? 'Warranty Type: ' + d.warrantyType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1516, name: 'WeChat Pay QR', description: 'WeChat Pay payment (China)', icon: '🇨🇳',
    categoryId: 3, filenamePrefix: 'wechat-pay-qr', subcategory: 'International Payments',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'merchantId', label: 'Merchant ID', type: 'text', placeholder: 'Enter merchant ID' },
    ],
    encodeData: (d) => ['WeChat Pay QR', (d.merchantId ? 'Merchant ID: ' + d.merchantId : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1517, name: 'Alipay QR', description: 'Alipay payment (China)', icon: '🇨🇳',
    categoryId: 3, filenamePrefix: 'alipay-qr', subcategory: 'International Payments',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'merchantId', label: 'Merchant ID', type: 'text', placeholder: 'Enter merchant ID' },
    ],
    encodeData: (d) => ['Alipay QR', (d.merchantId ? 'Merchant ID: ' + d.merchantId : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1518, name: 'Zelle QR', description: 'Zelle payment (US)', icon: '💵',
    categoryId: 3, filenamePrefix: 'zelle-qr', subcategory: 'International Payments',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'recipientInfo', label: 'Recipient Info', type: 'text', placeholder: 'Email or phone' },
    ],
    encodeData: (d) => ['Zelle QR', (d.recipientInfo ? 'Recipient Info: ' + d.recipientInfo : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1519, name: 'Revolut QR', description: 'Revolut payment link', icon: '🔄',
    categoryId: 3, filenamePrefix: 'revolut-qr', subcategory: 'International Payments',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'currency', label: 'Currency', type: 'select', defaultValue: 'USD', options: [{ label: 'USD', value: 'USD' }, { label: 'EUR', value: 'EUR' }, { label: 'GBP', value: 'GBP' }, { label: 'INR', value: 'INR' }, { label: 'AED', value: 'AED' }] },
    ],
    encodeData: (d) => ['Revolut QR', (d.currency ? 'Currency: ' + d.currency : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1520, name: 'Wise Transfer QR', description: 'Wise international transfer', icon: '🌍',
    categoryId: 3, filenamePrefix: 'wise-transfer-qr', subcategory: 'International Payments',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'transferType', label: 'Transfer Type', type: 'select', defaultValue: 'Personal', options: [{ label: 'Personal', value: 'Personal' }, { label: 'Business', value: 'Business' }, { label: 'Large Amount', value: 'Large Amount' }, { label: 'Recurring', value: 'Recurring' }] },
    ],
    encodeData: (d) => ['Wise Transfer QR', (d.transferType ? 'Transfer Type: ' + d.transferType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1521, name: 'Apple Pay QR', description: 'Apple Pay payment link', icon: '🍎',
    categoryId: 3, filenamePrefix: 'apple-pay-qr', subcategory: 'Payment Methods',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'merchantName', label: 'Merchant Name', type: 'text', placeholder: 'Enter merchant name' },
    ],
    encodeData: (d) => ['Apple Pay QR', (d.merchantName ? 'Merchant Name: ' + d.merchantName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1522, name: 'Samsung Pay QR', description: 'Samsung Pay payment link', icon: '📱',
    categoryId: 3, filenamePrefix: 'samsung-pay-qr', subcategory: 'Payment Methods',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'merchantName', label: 'Merchant Name', type: 'text', placeholder: 'Enter merchant name' },
    ],
    encodeData: (d) => ['Samsung Pay QR', (d.merchantName ? 'Merchant Name: ' + d.merchantName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1523, name: 'Shop Pay QR', description: 'Shop Pay quick checkout', icon: '🛍️',
    categoryId: 3, filenamePrefix: 'shop-pay-qr', subcategory: 'Payment Methods',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'shopName', label: 'Shop Name', type: 'text', placeholder: 'Enter shop name' },
    ],
    encodeData: (d) => ['Shop Pay QR', (d.shopName ? 'Shop Name: ' + d.shopName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1524, name: 'Split Bill QR', description: 'Split a bill among friends', icon: '💰',
    categoryId: 3, filenamePrefix: 'split-bill-qr', subcategory: 'Payment Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'splitType', label: 'Split Type', type: 'select', defaultValue: 'Equal', options: [{ label: 'Equal', value: 'Equal' }, { label: 'Percentage', value: 'Percentage' }, { label: 'Custom', value: 'Custom' }, { label: 'Tip Included', value: 'Tip Included' }] },
    ],
    encodeData: (d) => ['Split Bill QR', (d.splitType ? 'Split Type: ' + d.splitType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1525, name: 'Tip Jar QR', description: 'Digital tip jar for service workers', icon: '🫰',
    categoryId: 3, filenamePrefix: 'tip-jar-qr', subcategory: 'Payment Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'serviceType', label: 'Service Type', type: 'select', defaultValue: 'Restaurant', options: [{ label: 'Restaurant', value: 'Restaurant' }, { label: 'Barber', value: 'Barber' }, { label: 'Taxi', value: 'Taxi' }, { label: 'Delivery', value: 'Delivery' }, { label: 'Valet', value: 'Valet' }] },
    ],
    encodeData: (d) => ['Tip Jar QR', (d.serviceType ? 'Service Type: ' + d.serviceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1526, name: 'Invoice QR', description: 'Digital invoice for payment', icon: '🧾',
    categoryId: 3, filenamePrefix: 'invoice-qr', subcategory: 'Payment Tools',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'invoiceType', label: 'Invoice Type', type: 'select', defaultValue: 'Standard', options: [{ label: 'Standard', value: 'Standard' }, { label: 'Recurring', value: 'Recurring' }, { label: 'Proforma', value: 'Proforma' }, { label: 'Past Due', value: 'Past Due' }] },
    ],
    encodeData: (d) => ['Invoice QR', (d.invoiceType ? 'Invoice Type: ' + d.invoiceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1527, name: 'Brand Mission QR', description: 'Link to brand mission statement', icon: '🎯',
    categoryId: 24, filenamePrefix: 'brand-mission-qr', subcategory: 'Brand Strategy',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'missionType', label: 'Mission Type', type: 'select', defaultValue: 'Vision', options: [{ label: 'Vision', value: 'Vision' }, { label: 'Mission', value: 'Mission' }, { label: 'Purpose', value: 'Purpose' }, { label: 'Values', value: 'Values' }] },
    ],
    encodeData: (d) => ['Brand Mission QR', (d.missionType ? 'Mission Type: ' + d.missionType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1528, name: 'Brand Positioning QR', description: 'Link to brand positioning document', icon: '📐',
    categoryId: 24, filenamePrefix: 'brand-positioning-qr', subcategory: 'Brand Strategy',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'positioningType', label: 'Positioning Type', type: 'select', defaultValue: 'Market Map', options: [{ label: 'Market Map', value: 'Market Map' }, { label: 'Value Proposition', value: 'Value Proposition' }, { label: 'Competitive Analysis', value: 'Competitive Analysis' }, { label: 'Target Audience', value: 'Target Audience' }] },
    ],
    encodeData: (d) => ['Brand Positioning QR', (d.positioningType ? 'Positioning Type: ' + d.positioningType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1529, name: 'Brand Persona QR', description: 'Link to brand persona profile', icon: '👤',
    categoryId: 24, filenamePrefix: 'brand-persona-qr', subcategory: 'Brand Strategy',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'personaType', label: 'Persona Type', type: 'select', defaultValue: 'Customer', options: [{ label: 'Customer', value: 'Customer' }, { label: 'Brand Archetype', value: 'Brand Archetype' }, { label: 'Influencer', value: 'Influencer' }, { label: 'Employee', value: 'Employee' }] },
    ],
    encodeData: (d) => ['Brand Persona QR', (d.personaType ? 'Persona Type: ' + d.personaType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1530, name: 'Brand Audit QR', description: 'Access brand audit report', icon: '🔍',
    categoryId: 24, filenamePrefix: 'brand-audit-qr', subcategory: 'Brand Strategy',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'auditType', label: 'Audit Type', type: 'select', defaultValue: 'Visual', options: [{ label: 'Visual', value: 'Visual' }, { label: 'Verbal', value: 'Verbal' }, { label: 'Digital', value: 'Digital' }, { label: 'Competitive', value: 'Competitive' }, { label: 'Internal', value: 'Internal' }] },
    ],
    encodeData: (d) => ['Brand Audit QR', (d.auditType ? 'Audit Type: ' + d.auditType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1531, name: 'Brand Launch Kit QR', description: 'Access brand launch toolkit', icon: '🚀',
    categoryId: 24, filenamePrefix: 'brand-launch-kit-qr', subcategory: 'Brand Strategy',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'launchType', label: 'Launch Type', type: 'select', defaultValue: 'Product', options: [{ label: 'Product', value: 'Product' }, { label: 'Rebrand', value: 'Rebrand' }, { label: 'Campaign', value: 'Campaign' }, { label: 'Partnership', value: 'Partnership' }] },
    ],
    encodeData: (d) => ['Brand Launch Kit QR', (d.launchType ? 'Launch Type: ' + d.launchType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1532, name: 'Brand Photography Guide QR', description: 'Link to brand photography guidelines', icon: '📸',
    categoryId: 24, filenamePrefix: 'brand-photography-guide-qr', subcategory: 'Brand Assets & Guidelines',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'guideType', label: 'Guide Type', type: 'select', defaultValue: 'Style', options: [{ label: 'Style', value: 'Style' }, { label: 'Mood Board', value: 'Mood Board' }, { label: 'Shot List', value: 'Shot List' }, { label: 'Usage Rules', value: 'Usage Rules' }] },
    ],
    encodeData: (d) => ['Brand Photography Guide QR', (d.guideType ? 'Guide Type: ' + d.guideType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1533, name: 'Brand Motion Guide QR', description: 'Link to brand motion/animation guidelines', icon: '🎬',
    categoryId: 24, filenamePrefix: 'brand-motion-guide-qr', subcategory: 'Brand Assets & Guidelines',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'motionType', label: 'Motion Type', type: 'select', defaultValue: 'Animation', options: [{ label: 'Animation', value: 'Animation' }, { label: 'Video', value: 'Video' }, { label: 'Transitions', value: 'Transitions' }, { label: 'Loading States', value: 'Loading States' }] },
    ],
    encodeData: (d) => ['Brand Motion Guide QR', (d.motionType ? 'Motion Type: ' + d.motionType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1534, name: 'Brand Sound QR', description: 'Link to brand audio identity', icon: '🎵',
    categoryId: 24, filenamePrefix: 'brand-sound-qr', subcategory: 'Brand Assets & Guidelines',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'soundType', label: 'Sound Type', type: 'select', defaultValue: 'Logo Sound', options: [{ label: 'Logo Sound', value: 'Logo Sound' }, { label: 'Background Music', value: 'Background Music' }, { label: 'UI Sounds', value: 'UI Sounds' }, { label: 'Podcast Intro', value: 'Podcast Intro' }] },
    ],
    encodeData: (d) => ['Brand Sound QR', (d.soundType ? 'Sound Type: ' + d.soundType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1535, name: 'Brand Evolution QR', description: 'View brand evolution timeline', icon: '📈',
    categoryId: 24, filenamePrefix: 'brand-evolution-qr', subcategory: 'Brand Assets & Guidelines',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'eraType', label: 'Era Type', type: 'select', defaultValue: 'Founding', options: [{ label: 'Founding', value: 'Founding' }, { label: 'Growth', value: 'Growth' }, { label: 'Rebrand', value: 'Rebrand' }, { label: 'Modern', value: 'Modern' }, { label: 'Future', value: 'Future' }] },
    ],
    encodeData: (d) => ['Brand Evolution QR', (d.eraType ? 'Era Type: ' + d.eraType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1536, name: 'Brand Compliance Checklist QR', description: 'Brand usage compliance checklist', icon: '✅',
    categoryId: 24, filenamePrefix: 'brand-compliance-checklist-qr', subcategory: 'Brand Assets & Guidelines',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'channelType', label: 'Channel Type', type: 'select', defaultValue: 'Social Media', options: [{ label: 'Social Media', value: 'Social Media' }, { label: 'Print', value: 'Print' }, { label: 'Digital', value: 'Digital' }, { label: 'Packaging', value: 'Packaging' }, { label: 'Events', value: 'Events' }] },
    ],
    encodeData: (d) => ['Brand Compliance Checklist QR', (d.channelType ? 'Channel Type: ' + d.channelType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1537, name: 'Brand Newsletter QR', description: 'Subscribe to brand updates', icon: '📬',
    categoryId: 24, filenamePrefix: 'brand-newsletter-qr', subcategory: 'Brand Assets & Guidelines',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'newsletterType', label: 'Newsletter Type', type: 'select', defaultValue: 'Internal', options: [{ label: 'Internal', value: 'Internal' }, { label: 'Partner', value: 'Partner' }, { label: 'Customer', value: 'Customer' }, { label: 'Press', value: 'Press' }] },
    ],
    encodeData: (d) => ['Brand Newsletter QR', (d.newsletterType ? 'Newsletter Type: ' + d.newsletterType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1538, name: 'Conference Badge QR', description: 'Digital conference badge', icon: '🎫',
    categoryId: 5, filenamePrefix: 'conference-badge-qr', subcategory: 'Professional Identity',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'attendeeType', label: 'Attendee Type', type: 'select', defaultValue: 'Speaker', options: [{ label: 'Speaker', value: 'Speaker' }, { label: 'Attendee', value: 'Attendee' }, { label: 'VIP', value: 'VIP' }, { label: 'Sponsor', value: 'Sponsor' }, { label: 'Staff', value: 'Staff' }] },
    ],
    encodeData: (d) => ['Conference Badge QR', (d.attendeeType ? 'Attendee Type: ' + d.attendeeType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1539, name: 'Digital Name Tag QR', description: 'Digital name tag for events', icon: '📛',
    categoryId: 5, filenamePrefix: 'digital-name-tag-qr', subcategory: 'Professional Identity',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'nameTagType', label: 'Name Tag Type', type: 'select', defaultValue: 'Standard', options: [{ label: 'Standard', value: 'Standard' }, { label: 'Premium', value: 'Premium' }, { label: 'Speaker', value: 'Speaker' }, { label: 'Exhibitor', value: 'Exhibitor' }] },
    ],
    encodeData: (d) => ['Digital Name Tag QR', (d.nameTagType ? 'Name Tag Type: ' + d.nameTagType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1540, name: 'Certification Badge QR', description: 'Digital certification badge', icon: '🏅',
    categoryId: 5, filenamePrefix: 'certification-badge-qr', subcategory: 'Professional Identity',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'certType', label: 'Certification Type', type: 'select', defaultValue: 'Professional', options: [{ label: 'Professional', value: 'Professional' }, { label: 'Technical', value: 'Technical' }, { label: 'Academic', value: 'Academic' }, { label: 'Industry', value: 'Industry' }, { label: 'Safety', value: 'Safety' }] },
    ],
    encodeData: (d) => ['Certification Badge QR', (d.certType ? 'Certification Type: ' + d.certType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1541, name: 'Alumni Card QR', description: 'Digital alumni association card', icon: '🎓',
    categoryId: 5, filenamePrefix: 'alumni-card-qr', subcategory: 'Professional Identity',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'institutionName', label: 'Institution Name', type: 'text', placeholder: 'Enter institution name' },
    ],
    encodeData: (d) => ['Alumni Card QR', (d.institutionName ? 'Institution Name: ' + d.institutionName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1542, name: 'Freelancer ID QR', description: 'Digital freelancer identity card', icon: '💻',
    categoryId: 5, filenamePrefix: 'freelancer-id-qr', subcategory: 'Professional Identity',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'profession', label: 'Profession', type: 'text', placeholder: 'Designer, Developer, Writer...' },
    ],
    encodeData: (d) => ['Freelancer ID QR', (d.profession ? 'Profession: ' + d.profession : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1543, name: 'Volunteer ID QR', description: 'Digital volunteer identity', icon: '🤝',
    categoryId: 5, filenamePrefix: 'volunteer-id-qr', subcategory: 'Access & Membership',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'orgType', label: 'Organization Type', type: 'select', defaultValue: 'Non-Profit', options: [{ label: 'Non-Profit', value: 'Non-Profit' }, { label: 'Event', value: 'Event' }, { label: 'Community', value: 'Community' }, { label: 'Disaster Relief', value: 'Disaster Relief' }, { label: 'Environmental', value: 'Environmental' }] },
    ],
    encodeData: (d) => ['Volunteer ID QR', (d.orgType ? 'Organization Type: ' + d.orgType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1544, name: 'Club Membership QR', description: 'Digital club membership card', icon: '♠️',
    categoryId: 5, filenamePrefix: 'club-membership-qr', subcategory: 'Access & Membership',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'clubType', label: 'Club Type', type: 'select', defaultValue: 'Sports', options: [{ label: 'Sports', value: 'Sports' }, { label: 'Social', value: 'Social' }, { label: 'Professional', value: 'Professional' }, { label: 'Hobby', value: 'Hobby' }, { label: 'Alumni', value: 'Alumni' }] },
    ],
    encodeData: (d) => ['Club Membership QR', (d.clubType ? 'Club Type: ' + d.clubType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1545, name: 'Gym Member ID QR', description: 'Digital gym membership card', icon: '💪',
    categoryId: 5, filenamePrefix: 'gym-member-id-qr', subcategory: 'Access & Membership',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'membershipType', label: 'Membership Type', type: 'select', defaultValue: 'Basic', options: [{ label: 'Basic', value: 'Basic' }, { label: 'Premium', value: 'Premium' }, { label: 'VIP', value: 'VIP' }, { label: 'Day Pass', value: 'Day Pass' }, { label: 'Corporate', value: 'Corporate' }] },
    ],
    encodeData: (d) => ['Gym Member ID QR', (d.membershipType ? 'Membership Type: ' + d.membershipType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1546, name: 'Co-Working Access QR', description: 'Digital co-working space access', icon: '🏢',
    categoryId: 5, filenamePrefix: 'co-working-access-qr', subcategory: 'Access & Membership',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'spaceType', label: 'Space Type', type: 'select', defaultValue: 'Hot Desk', options: [{ label: 'Hot Desk', value: 'Hot Desk' }, { label: 'Dedicated', value: 'Dedicated' }, { label: 'Private Office', value: 'Private Office' }, { label: 'Meeting Room', value: 'Meeting Room' }, { label: 'Event Space', value: 'Event Space' }] },
    ],
    encodeData: (d) => ['Co-Working Access QR', (d.spaceType ? 'Space Type: ' + d.spaceType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1547, name: 'Contractor Badge QR', description: 'Digital contractor identification badge', icon: '👷',
    categoryId: 5, filenamePrefix: 'contractor-badge-qr', subcategory: 'Access & Membership',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'contractorType', label: 'Contractor Type', type: 'select', defaultValue: 'IT', options: [{ label: 'IT', value: 'IT' }, { label: 'Construction', value: 'Construction' }, { label: 'Security', value: 'Security' }, { label: 'Cleaning', value: 'Cleaning' }, { label: 'Catering', value: 'Catering' }] },
    ],
    encodeData: (d) => ['Contractor Badge QR', (d.contractorType ? 'Contractor Type: ' + d.contractorType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1548, name: 'Tuition Payment QR', description: 'Pay tuition fees', icon: '💰',
    categoryId: 7, filenamePrefix: 'tuition-payment-qr', subcategory: 'Academic Resources',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'paymentType', label: 'Payment Type', type: 'select', defaultValue: 'Full', options: [{ label: 'Full', value: 'Full' }, { label: 'Installment', value: 'Installment' }, { label: 'Scholarship', value: 'Scholarship' }, { label: 'Financial Aid', value: 'Financial Aid' }] },
    ],
    encodeData: (d) => ['Tuition Payment QR', (d.paymentType ? 'Payment Type: ' + d.paymentType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1549, name: 'Grade Report QR', description: 'Access grade report or transcript', icon: '📊',
    categoryId: 7, filenamePrefix: 'grade-report-qr', subcategory: 'Academic Resources',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'reportType', label: 'Report Type', type: 'select', defaultValue: 'Semester', options: [{ label: 'Semester', value: 'Semester' }, { label: 'Annual', value: 'Annual' }, { label: 'Transcript', value: 'Transcript' }, { label: 'Progress', value: 'Progress' }, { label: 'GPA', value: 'GPA' }] },
    ],
    encodeData: (d) => ['Grade Report QR', (d.reportType ? 'Report Type: ' + d.reportType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1550, name: 'Course Syllabus QR', description: 'Access course syllabus', icon: '📚',
    categoryId: 7, filenamePrefix: 'course-syllabus-qr', subcategory: 'Academic Resources',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'courseName', label: 'Course Name', type: 'text', placeholder: 'Enter course name' },
    ],
    encodeData: (d) => ['Course Syllabus QR', (d.courseName ? 'Course Name: ' + d.courseName : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1551, name: 'Virtual Lab QR', description: 'Access virtual laboratory', icon: '🔬',
    categoryId: 7, filenamePrefix: 'virtual-lab-qr', subcategory: 'Academic Resources',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'labType', label: 'Lab Type', type: 'select', defaultValue: 'Science', options: [{ label: 'Science', value: 'Science' }, { label: 'Programming', value: 'Programming' }, { label: 'Engineering', value: 'Engineering' }, { label: 'Medical', value: 'Medical' }, { label: 'Language', value: 'Language' }] },
    ],
    encodeData: (d) => ['Virtual Lab QR', (d.labType ? 'Lab Type: ' + d.labType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1552, name: 'Textbook QR', description: 'Access digital textbook', icon: '📖',
    categoryId: 7, filenamePrefix: 'textbook-qr', subcategory: 'Academic Resources',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'format', label: 'Format', type: 'select', defaultValue: 'PDF', options: [{ label: 'PDF', value: 'PDF' }, { label: 'Interactive', value: 'Interactive' }, { label: 'Audio', value: 'Audio' }, { label: 'Video', value: 'Video' }] },
    ],
    encodeData: (d) => ['Textbook QR', (d.format ? 'Format: ' + d.format : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1553, name: 'Student Feedback QR', description: 'Submit course or teacher feedback', icon: '💬',
    categoryId: 7, filenamePrefix: 'student-feedback-qr', subcategory: 'Student Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'feedbackType', label: 'Feedback Type', type: 'select', defaultValue: 'Course Evaluation', options: [{ label: 'Course Evaluation', value: 'Course Evaluation' }, { label: 'Teacher Rating', value: 'Teacher Rating' }, { label: 'Facility', value: 'Facility' }, { label: 'Cafeteria', value: 'Cafeteria' }, { label: 'Overall', value: 'Overall' }] },
    ],
    encodeData: (d) => ['Student Feedback QR', (d.feedbackType ? 'Feedback Type: ' + d.feedbackType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1554, name: 'Alumni Network QR', description: 'Access alumni network portal', icon: '🤝',
    categoryId: 7, filenamePrefix: 'alumni-network-qr', subcategory: 'Student Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'networkType', label: 'Network Type', type: 'select', defaultValue: 'Global', options: [{ label: 'Global', value: 'Global' }, { label: 'Regional', value: 'Regional' }, { label: 'Department', value: 'Department' }, { label: 'Year', value: 'Year' }, { label: 'Interest Group', value: 'Interest Group' }] },
    ],
    encodeData: (d) => ['Alumni Network QR', (d.networkType ? 'Network Type: ' + d.networkType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1555, name: 'Career Counseling QR', description: 'Book career counseling session', icon: '🧭',
    categoryId: 7, filenamePrefix: 'career-counseling-qr', subcategory: 'Student Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'counselingType', label: 'Counseling Type', type: 'select', defaultValue: 'Career Planning', options: [{ label: 'Career Planning', value: 'Career Planning' }, { label: 'Resume Review', value: 'Resume Review' }, { label: 'Interview Prep', value: 'Interview Prep' }, { label: 'Job Search', value: 'Job Search' }, { label: 'Graduate School', value: 'Graduate School' }] },
    ],
    encodeData: (d) => ['Career Counseling QR', (d.counselingType ? 'Counseling Type: ' + d.counselingType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1556, name: 'Tutor Booking QR', description: 'Book a tutoring session', icon: '📝',
    categoryId: 7, filenamePrefix: 'tutor-booking-qr', subcategory: 'Student Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'subject', label: 'Subject', type: 'text', placeholder: 'Math, Science, English...' },
    ],
    encodeData: (d) => ['Tutor Booking QR', (d.subject ? 'Subject: ' + d.subject : ''), (d.url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1557, name: 'Exam Results QR', description: 'Check exam results', icon: '📋',
    categoryId: 7, filenamePrefix: 'exam-results-qr', subcategory: 'Student Services',
    formFields: [
      { name: 'url', label: 'URL', type: 'url', placeholder: 'https://...', required: true },
      { name: 'examType', label: 'Exam Type', type: 'select', defaultValue: 'Midterm', options: [{ label: 'Midterm', value: 'Midterm' }, { label: 'Final', value: 'Final' }, { label: 'Entrance', value: 'Entrance' }, { label: 'Competitive', value: 'Competitive' }, { label: 'Certification', value: 'Certification' }] },
    ],
    encodeData: (d) => ['Exam Results QR', (d.examType ? 'Exam Type: ' + d.examType : ''), (d.url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1572, name: 'Solid Color QR', description: 'Pick any solid color for QR code modules', icon: '🎨',
    categoryId: 39, popular: true, filenamePrefix: 'solid-color-qr', subcategory: 'Color & Gradient',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'primary_color', label: 'Primary Color', type: 'color', defaultValue: '#000000' },
      { name: 'bg_color', label: 'Background Color', type: 'color', defaultValue: '#FFFFFF' },
    ],
    encodeData: (d) => ['Solid Color QR', (d.primary_color ? 'Primary Color: ' + d.primary_color : ''), (d.bg_color ? 'Background Color: ' + d.bg_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1573, name: 'Gradient QR', description: 'Two-color gradient across QR modules', icon: '🌈',
    categoryId: 39, popular: true, filenamePrefix: 'gradient-qr', subcategory: 'Color & Gradient',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'gradient_start', label: 'Gradient Start', type: 'color', defaultValue: '#FF6B6B' },
      { name: 'gradient_end', label: 'Gradient End', type: 'color', defaultValue: '#4ECDC4' },
      { name: 'gradient_direction', label: 'Gradient Direction', type: 'select', defaultValue: 'Diagonal', options: [{ label: 'Horizontal', value: 'Horizontal' }, { label: 'Vertical', value: 'Vertical' }, { label: 'Diagonal', value: 'Diagonal' }, { label: 'Radial', value: 'Radial' }] },
    ],
    encodeData: (d) => ['Gradient QR', (d.gradient_start ? 'Gradient Start: ' + d.gradient_start : ''), (d.gradient_end ? 'Gradient End: ' + d.gradient_end : ''), (d.gradient_direction ? 'Gradient Direction: ' + d.gradient_direction : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1574, name: 'Multi-Color QR', description: 'Multiple colors for different QR sections', icon: '🎭',
    categoryId: 39, filenamePrefix: 'multi-color-qr', subcategory: 'Color & Gradient',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'finder_color', label: 'Finder Color', type: 'color' },
      { name: 'data_color', label: 'Data Color', type: 'color' },
      { name: 'alignment_color', label: 'Alignment Color', type: 'color' },
      { name: 'bg_color', label: 'Background Color', type: 'color' },
    ],
    encodeData: (d) => ['Multi-Color QR', (d.finder_color ? 'Finder Color: ' + d.finder_color : ''), (d.data_color ? 'Data Color: ' + d.data_color : ''), (d.alignment_color ? 'Alignment Color: ' + d.alignment_color : ''), (d.bg_color ? 'Background Color: ' + d.bg_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1575, name: 'Transparent QR', description: 'Semi-transparent QR for overlays', icon: '💎',
    categoryId: 39, filenamePrefix: 'transparent-qr', subcategory: 'Color & Gradient',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'opacity', label: 'Opacity (%)', type: 'range', min: 10, max: 100, defaultValue: '80' },
      { name: 'module_color', label: 'Module Color', type: 'color', defaultValue: '#000000' },
    ],
    encodeData: (d) => ['Transparent QR', (d.opacity ? 'Opacity (%): ' + d.opacity : ''), (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1576, name: 'Dark Mode QR', description: 'QR optimized for dark backgrounds', icon: '🌙',
    categoryId: 39, filenamePrefix: 'dark-mode-qr', subcategory: 'Color & Gradient',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'light_module_color', label: 'Light Module Color', type: 'color', defaultValue: '#FFFFFF' },
      { name: 'dark_bg_color', label: 'Dark Background Color', type: 'color', defaultValue: '#1A1A2E' },
    ],
    encodeData: (d) => ['Dark Mode QR', (d.light_module_color ? 'Light Module Color: ' + d.light_module_color : ''), (d.dark_bg_color ? 'Dark Background Color: ' + d.dark_bg_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1577, name: 'Round Dots QR', description: 'Rounded dot style modules', icon: '⚫',
    categoryId: 39, popular: true, filenamePrefix: 'round-dots-qr', subcategory: 'Shape & Pattern',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'dot_size', label: 'Dot Size (%)', type: 'range', min: 50, max: 100, defaultValue: '80' },
      { name: 'module_color', label: 'Module Color', type: 'color' },
    ],
    encodeData: (d) => ['Round Dots QR', (d.dot_size ? 'Dot Size (%): ' + d.dot_size : ''), (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1578, name: 'Square Dots QR', description: 'Classic sharp square modules', icon: '⬛',
    categoryId: 39, filenamePrefix: 'square-dots-qr', subcategory: 'Shape & Pattern',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'module_color', label: 'Module Color', type: 'color', defaultValue: '#000000' },
      { name: 'module_size', label: 'Module Size (%)', type: 'range', min: 80, max: 100, defaultValue: '100' },
    ],
    encodeData: (d) => ['Square Dots QR', (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.module_size ? 'Module Size (%): ' + d.module_size : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1579, name: 'Diamond Dots QR', description: 'Diamond-shaped QR modules', icon: '💠',
    categoryId: 39, filenamePrefix: 'diamond-dots-qr', subcategory: 'Shape & Pattern',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'module_color', label: 'Module Color', type: 'color', defaultValue: '#2D3436' },
      { name: 'rotation', label: 'Rotation', type: 'select', defaultValue: '0°', options: [{ label: '0°', value: '0°' }, { label: '45°', value: '45°' }] },
    ],
    encodeData: (d) => ['Diamond Dots QR', (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.rotation ? 'Rotation: ' + d.rotation : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1580, name: 'Heart Dots QR', description: 'Heart-shaped QR modules', icon: '❤️',
    categoryId: 39, filenamePrefix: 'heart-dots-qr', subcategory: 'Shape & Pattern',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'heart_color', label: 'Heart Color', type: 'color', defaultValue: '#E74C3C' },
      { name: 'dot_scale', label: 'Dot Scale (%)', type: 'range', min: 60, max: 100, defaultValue: '85' },
    ],
    encodeData: (d) => ['Heart Dots QR', (d.heart_color ? 'Heart Color: ' + d.heart_color : ''), (d.dot_scale ? 'Dot Scale (%): ' + d.dot_scale : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1581, name: 'Star Dots QR', description: 'Star-shaped QR modules', icon: '⭐',
    categoryId: 39, filenamePrefix: 'star-dots-qr', subcategory: 'Shape & Pattern',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'star_color', label: 'Star Color', type: 'color', defaultValue: '#F1C40F' },
      { name: 'points', label: 'Points', type: 'select', defaultValue: '5', options: [{ label: '4', value: '4' }, { label: '5', value: '5' }, { label: '6', value: '6' }, { label: '8', value: '8' }] },
    ],
    encodeData: (d) => ['Star Dots QR', (d.star_color ? 'Star Color: ' + d.star_color : ''), (d.points ? 'Points: ' + d.points : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1582, name: 'Custom Corner QR', description: 'Custom finder pattern corner styles', icon: '◢',
    categoryId: 39, filenamePrefix: 'custom-corner-qr', subcategory: 'Shape & Pattern',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'corner_style', label: 'Corner Style', type: 'select', defaultValue: 'Square', options: [{ label: 'Square', value: 'Square' }, { label: 'Rounded', value: 'Rounded' }, { label: 'Dot', value: 'Dot' }, { label: 'Leaf', value: 'Leaf' }, { label: 'Inset', value: 'Inset' }] },
      { name: 'outer_color', label: 'Outer Color', type: 'color' },
      { name: 'inner_color', label: 'Inner Color', type: 'color' },
    ],
    encodeData: (d) => ['Custom Corner QR', (d.corner_style ? 'Corner Style: ' + d.corner_style : ''), (d.outer_color ? 'Outer Color: ' + d.outer_color : ''), (d.inner_color ? 'Inner Color: ' + d.inner_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1583, name: 'Center Logo QR', description: 'Embed logo in QR center', icon: '🏷️',
    categoryId: 39, popular: true, filenamePrefix: 'center-logo-qr', subcategory: 'Logo & Branding',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'logo_url', label: 'Logo URL', type: 'url', helperText: 'URL of your logo image' },
      { name: 'logo_size', label: 'Logo Size (%)', type: 'range', min: 10, max: 30, defaultValue: '20' },
      { name: 'bg_padding', label: 'Background Padding', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Center Logo QR', (d.logo_size ? 'Logo Size (%): ' + d.logo_size : ''), (d.bg_padding ? 'Background Padding: ' + d.bg_padding : ''), (d.data || ''), (d.logo_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1584, name: 'Brand Colors QR', description: 'Apply brand color palette', icon: '🎯',
    categoryId: 39, filenamePrefix: 'brand-colors-qr', subcategory: 'Logo & Branding',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'brand_primary', label: 'Brand Primary', type: 'color' },
      { name: 'brand_secondary', label: 'Brand Secondary', type: 'color' },
      { name: 'brand_accent', label: 'Brand Accent', type: 'color' },
      { name: 'bg_color', label: 'Background Color', type: 'color' },
    ],
    encodeData: (d) => ['Brand Colors QR', (d.brand_primary ? 'Brand Primary: ' + d.brand_primary : ''), (d.brand_secondary ? 'Brand Secondary: ' + d.brand_secondary : ''), (d.brand_accent ? 'Brand Accent: ' + d.brand_accent : ''), (d.bg_color ? 'Background Color: ' + d.bg_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1585, name: 'Watermark QR', description: 'Subtle watermark overlay on QR', icon: '💧',
    categoryId: 39, filenamePrefix: 'watermark-qr', subcategory: 'Logo & Branding',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'watermark_text', label: 'Watermark Text', type: 'text', placeholder: 'CONFIDENTIAL' },
      { name: 'watermark_opacity', label: 'Watermark Opacity (%)', type: 'range', min: 5, max: 30, defaultValue: '10' },
    ],
    encodeData: (d) => ['Watermark QR', (d.watermark_text ? 'Watermark Text: ' + d.watermark_text : ''), (d.watermark_opacity ? 'Watermark Opacity (%): ' + d.watermark_opacity : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1586, name: 'Branded Frame QR', description: 'Custom brand frame around QR', icon: '🖼️',
    categoryId: 39, filenamePrefix: 'branded-frame-qr', subcategory: 'Logo & Branding',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'brand_name', label: 'Brand Name', type: 'text', required: true },
      { name: 'brand_color', label: 'Brand Color', type: 'color' },
      { name: 'frame_style', label: 'Frame Style', type: 'select', defaultValue: 'Top-Banner', options: [{ label: 'Top-Banner', value: 'Top-Banner' }, { label: 'Bottom-Banner', value: 'Bottom-Banner' }, { label: 'Full-Frame', value: 'Full-Frame' }, { label: 'Corner-Badge', value: 'Corner-Badge' }] },
    ],
    encodeData: (d) => ['Branded Frame QR', (d.brand_name ? 'Brand Name: ' + d.brand_name : ''), (d.brand_color ? 'Brand Color: ' + d.brand_color : ''), (d.frame_style ? 'Frame Style: ' + d.frame_style : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1587, name: 'Simple Border QR', description: 'Clean border around QR code', icon: '▭',
    categoryId: 39, filenamePrefix: 'simple-border-qr', subcategory: 'Frame & Border',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'border_width', label: 'Border Width', type: 'range', min: 1, max: 10, defaultValue: '2' },
      { name: 'border_color', label: 'Border Color', type: 'color', defaultValue: '#000000' },
      { name: 'border_style', label: 'Border Style', type: 'select', defaultValue: 'Solid', options: [{ label: 'Solid', value: 'Solid' }, { label: 'Dashed', value: 'Dashed' }, { label: 'Dotted', value: 'Dotted' }, { label: 'Double', value: 'Double' }] },
    ],
    encodeData: (d) => ['Simple Border QR', (d.border_width ? 'Border Width: ' + d.border_width : ''), (d.border_color ? 'Border Color: ' + d.border_color : ''), (d.border_style ? 'Border Style: ' + d.border_style : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1588, name: 'Call-to-Action Frame QR', description: 'CTA text frame prompting scan', icon: '📢',
    categoryId: 39, popular: true, filenamePrefix: 'cta-frame-qr', subcategory: 'Frame & Border',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'cta_text', label: 'CTA Text', type: 'text', required: true, placeholder: 'SCAN ME' },
      { name: 'cta_position', label: 'CTA Position', type: 'select', defaultValue: 'Top', options: [{ label: 'Top', value: 'Top' }, { label: 'Bottom', value: 'Bottom' }, { label: 'Left', value: 'Left' }, { label: 'Right', value: 'Right' }] },
      { name: 'frame_color', label: 'Frame Color', type: 'color', defaultValue: '#000000' },
      { name: 'text_color', label: 'Text Color', type: 'color', defaultValue: '#FFFFFF' },
    ],
    encodeData: (d) => ['Call-to-Action Frame QR', (d.cta_text ? 'CTA Text: ' + d.cta_text : ''), (d.cta_position ? 'CTA Position: ' + d.cta_position : ''), (d.frame_color ? 'Frame Color: ' + d.frame_color : ''), (d.text_color ? 'Text Color: ' + d.text_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1589, name: 'Decorative Frame QR', description: 'Ornamental decorative frame', icon: '🏛️',
    categoryId: 39, filenamePrefix: 'decorative-frame-qr', subcategory: 'Frame & Border',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'frame_theme', label: 'Frame Theme', type: 'select', defaultValue: 'Vintage', options: [{ label: 'Vintage', value: 'Vintage' }, { label: 'Art-Deco', value: 'Art-Deco' }, { label: 'Floral', value: 'Floral' }, { label: 'Geometric', value: 'Geometric' }, { label: 'Ornate', value: 'Ornate' }] },
      { name: 'frame_color', label: 'Frame Color', type: 'color' },
    ],
    encodeData: (d) => ['Decorative Frame QR', (d.frame_theme ? 'Frame Theme: ' + d.frame_theme : ''), (d.frame_color ? 'Frame Color: ' + d.frame_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1590, name: 'Seasonal Frame QR', description: 'Holiday and seasonal themed frames', icon: '🎄',
    categoryId: 39, filenamePrefix: 'seasonal-frame-qr', subcategory: 'Frame & Border',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'season', label: 'Season', type: 'select', defaultValue: 'Christmas', options: [{ label: 'Christmas', value: 'Christmas' }, { label: 'New-Year', value: 'New-Year' }, { label: 'Halloween', value: 'Halloween' }, { label: 'Valentine', value: 'Valentine' }, { label: 'Easter', value: 'Easter' }, { label: 'Diwali', value: 'Diwali' }, { label: 'Thanksgiving', value: 'Thanksgiving' }, { label: 'Spring', value: 'Spring' }, { label: 'Summer', value: 'Summer' }, { label: 'Autumn', value: 'Autumn' }, { label: 'Winter', value: 'Winter' }] },
      { name: 'accent_color', label: 'Accent Color', type: 'color' },
    ],
    encodeData: (d) => ['Seasonal Frame QR', (d.season ? 'Season: ' + d.season : ''), (d.accent_color ? 'Accent Color: ' + d.accent_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1591, name: 'Image Background QR', description: 'Place image behind QR code', icon: '🖼️',
    categoryId: 39, filenamePrefix: 'image-bg-qr', subcategory: 'Background & Texture',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'bg_image_url', label: 'Background Image URL', type: 'url', helperText: 'URL of background image' },
      { name: 'bg_opacity', label: 'Background Opacity (%)', type: 'range', min: 10, max: 50, defaultValue: '25' },
      { name: 'module_color', label: 'Module Color', type: 'color', defaultValue: '#FFFFFF' },
    ],
    encodeData: (d) => ['Image Background QR', (d.bg_opacity ? 'Background Opacity (%): ' + d.bg_opacity : ''), (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.data || ''), (d.bg_image_url || '')].filter(Boolean).join(' | '),
  },
{
    id: 1592, name: 'Pattern Background QR', description: 'Pattern texture behind QR', icon: '🔲',
    categoryId: 39, filenamePrefix: 'pattern-bg-qr', subcategory: 'Background & Texture',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'pattern_type', label: 'Pattern Type', type: 'select', defaultValue: 'Dots', options: [{ label: 'Dots', value: 'Dots' }, { label: 'Lines', value: 'Lines' }, { label: 'Grid', value: 'Grid' }, { label: 'Waves', value: 'Waves' }, { label: 'Chevron', value: 'Chevron' }, { label: 'Crosshatch', value: 'Crosshatch' }] },
      { name: 'pattern_color', label: 'Pattern Color', type: 'color' },
      { name: 'module_color', label: 'Module Color', type: 'color' },
    ],
    encodeData: (d) => ['Pattern Background QR', (d.pattern_type ? 'Pattern Type: ' + d.pattern_type : ''), (d.pattern_color ? 'Pattern Color: ' + d.pattern_color : ''), (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1593, name: 'Photo QR', description: 'Photo overlay with QR integration', icon: '📸',
    categoryId: 39, filenamePrefix: 'photo-qr', subcategory: 'Background & Texture',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'photo_url', label: 'Photo URL', type: 'url' },
      { name: 'blend_mode', label: 'Blend Mode', type: 'select', defaultValue: 'Overlay', options: [{ label: 'Overlay', value: 'Overlay' }, { label: 'Multiply', value: 'Multiply' }, { label: 'Screen', value: 'Screen' }, { label: 'Soft-Light', value: 'Soft-Light' }] },
      { name: 'qr_opacity', label: 'QR Opacity (%)', type: 'range', min: 50, max: 100, defaultValue: '85' },
    ],
    encodeData: (d) => ['Photo QR', (d.blend_mode ? 'Blend Mode: ' + d.blend_mode : ''), (d.qr_opacity ? 'QR Opacity (%): ' + d.qr_opacity : ''), (d.data || ''), (d.photo_url || '')].filter(Boolean).join(' | '),
  },

{
    id: 1594, name: 'Mini QR', description: 'Extra small compact format', icon: '🔍',
    categoryId: 39, filenamePrefix: 'mini-qr', subcategory: 'Size & Layout',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'size_px', label: 'Size (px)', type: 'number', min: 64, max: 256, defaultValue: '128', helperText: 'Output size in pixels' },
      { name: 'module_color', label: 'Module Color', type: 'color' },
    ],
    encodeData: (d) => ['Mini QR', (d.size_px ? 'Size (px): ' + d.size_px : ''), (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1595, name: 'Large Print QR', description: 'High resolution for print media', icon: '🖨️',
    categoryId: 39, filenamePrefix: 'large-print-qr', subcategory: 'Size & Layout',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'size_px', label: 'Size (px)', type: 'number', min: 1000, max: 5000, defaultValue: '2000', helperText: 'Output size in pixels' },
      { name: 'dpi', label: 'DPI', type: 'select', defaultValue: '300', options: [{ label: '150', value: '150' }, { label: '300', value: '300' }, { label: '600', value: '600' }] },
    ],
    encodeData: (d) => ['Large Print QR', (d.size_px ? 'Size (px): ' + d.size_px : ''), (d.dpi ? 'DPI: ' + d.dpi : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1596, name: 'Sticker QR', description: 'Die-cut sticker format with bleed', icon: '🏷️',
    categoryId: 39, filenamePrefix: 'sticker-qr', subcategory: 'Size & Layout',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'sticker_shape', label: 'Sticker Shape', type: 'select', defaultValue: 'Rounded-Square', options: [{ label: 'Circle', value: 'Circle' }, { label: 'Square', value: 'Square' }, { label: 'Rounded-Square', value: 'Rounded-Square' }, { label: 'Rectangle', value: 'Rectangle' }, { label: 'Oval', value: 'Oval' }] },
      { name: 'bleed_mm', label: 'Bleed (mm)', type: 'number', min: 1, max: 5, defaultValue: '3', helperText: 'Bleed area in mm' },
    ],
    encodeData: (d) => ['Sticker QR', (d.sticker_shape ? 'Sticker Shape: ' + d.sticker_shape : ''), (d.bleed_mm ? 'Bleed (mm): ' + d.bleed_mm : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1597, name: 'Batch Layout QR', description: 'Multiple QR codes on one page', icon: '📄',
    categoryId: 39, filenamePrefix: 'batch-layout-qr', subcategory: 'Size & Layout',
    formFields: [
      { name: 'data', label: 'URLs', type: 'textarea', required: true, placeholder: 'One URL per line...' },
      { name: 'per_row', label: 'Per Row', type: 'number', min: 1, max: 5, defaultValue: '3' },
      { name: 'label', label: 'Show Label', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Batch Layout QR', (d.data ? 'URLs: ' + d.data : ''), (d.per_row ? 'Per Row: ' + d.per_row : ''), (d.label ? 'Show Label: ' + d.label : '')].filter(Boolean).join(' | '),
  },

{
    id: 1598, name: 'High Redundancy QR', description: 'Maximum error correction (Level H)', icon: '🛡️',
    categoryId: 39, filenamePrefix: 'high-redundancy-qr', subcategory: 'Error Correction',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'logo_coverage', label: 'Logo Coverage', type: 'select', defaultValue: 'None', helperText: 'Higher error correction allows more logo coverage', options: [{ label: 'None', value: 'None' }, { label: 'Small', value: 'Small' }, { label: 'Medium', value: 'Medium' }, { label: 'Large', value: 'Large' }] },
    ],
    encodeData: (d) => ['High Redundancy QR', (d.logo_coverage ? 'Logo Coverage: ' + d.logo_coverage : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1599, name: 'Balanced Quality QR', description: 'Balanced quality and data density', icon: '⚖️',
    categoryId: 39, filenamePrefix: 'balanced-quality-qr', subcategory: 'Error Correction',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'priority', label: 'Priority', type: 'select', defaultValue: 'Balanced', options: [{ label: 'Visual-Quality', value: 'Visual-Quality' }, { label: 'Data-Size', value: 'Data-Size' }, { label: 'Balanced', value: 'Balanced' }] },
    ],
    encodeData: (d) => ['Balanced Quality QR', (d.priority ? 'Priority: ' + d.priority : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1600, name: '3D Effect QR', description: 'Three-dimensional depth effect', icon: '🧊',
    categoryId: 39, filenamePrefix: '3d-effect-qr', subcategory: 'Advanced Effects',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'depth_level', label: 'Depth Level', type: 'range', min: 1, max: 5, defaultValue: '2' },
      { name: 'shadow_color', label: 'Shadow Color', type: 'color', defaultValue: '#666666' },
      { name: 'perspective', label: 'Perspective', type: 'select', defaultValue: 'Top-Left', options: [{ label: 'Top-Left', value: 'Top-Left' }, { label: 'Top-Right', value: 'Top-Right' }, { label: 'Bottom-Left', value: 'Bottom-Left' }, { label: 'Bottom-Right', value: 'Bottom-Right' }] },
    ],
    encodeData: (d) => ['3D Effect QR', (d.depth_level ? 'Depth Level: ' + d.depth_level : ''), (d.shadow_color ? 'Shadow Color: ' + d.shadow_color : ''), (d.perspective ? 'Perspective: ' + d.perspective : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1601, name: 'Shadow QR', description: 'Drop shadow effect on modules', icon: '🌤️',
    categoryId: 39, filenamePrefix: 'shadow-qr', subcategory: 'Advanced Effects',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'shadow_color', label: 'Shadow Color', type: 'color', defaultValue: '#CCCCCC' },
      { name: 'shadow_offset', label: 'Shadow Offset', type: 'range', min: 1, max: 5, defaultValue: '2' },
      { name: 'shadow_blur', label: 'Shadow Blur', type: 'range', min: 0, max: 10, defaultValue: '3' },
    ],
    encodeData: (d) => ['Shadow QR', (d.shadow_color ? 'Shadow Color: ' + d.shadow_color : ''), (d.shadow_offset ? 'Shadow Offset: ' + d.shadow_offset : ''), (d.shadow_blur ? 'Shadow Blur: ' + d.shadow_blur : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1602, name: 'Glow QR', description: 'Neon glow effect around modules', icon: '✨',
    categoryId: 39, filenamePrefix: 'glow-qr', subcategory: 'Advanced Effects',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'glow_color', label: 'Glow Color', type: 'color', defaultValue: '#00FFFF' },
      { name: 'glow_intensity', label: 'Glow Intensity', type: 'range', min: 1, max: 10, defaultValue: '5' },
      { name: 'dark_bg', label: 'Dark Background', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Glow QR', (d.glow_color ? 'Glow Color: ' + d.glow_color : ''), (d.glow_intensity ? 'Glow Intensity: ' + d.glow_intensity : ''), (d.dark_bg ? 'Dark Background: ' + d.dark_bg : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1603, name: 'Metallic QR', description: 'Metallic foil finish effect', icon: '🥇',
    categoryId: 39, filenamePrefix: 'metallic-qr', subcategory: 'Advanced Effects',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'metal_type', label: 'Metal Type', type: 'select', defaultValue: 'Gold', options: [{ label: 'Gold', value: 'Gold' }, { label: 'Silver', value: 'Silver' }, { label: 'Rose-Gold', value: 'Rose-Gold' }, { label: 'Bronze', value: 'Bronze' }, { label: 'Platinum', value: 'Platinum' }] },
      { name: 'shine_level', label: 'Shine Level', type: 'range', min: 1, max: 10, defaultValue: '5' },
    ],
    encodeData: (d) => ['Metallic QR', (d.metal_type ? 'Metal Type: ' + d.metal_type : ''), (d.shine_level ? 'Shine Level: ' + d.shine_level : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1604, name: 'Embossed QR', description: 'Embossed raised effect', icon: '🔲',
    categoryId: 39, filenamePrefix: 'embossed-qr', subcategory: 'Advanced Effects',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'emboss_depth', label: 'Emboss Depth', type: 'range', min: 1, max: 5, defaultValue: '2' },
      { name: 'base_color', label: 'Base Color', type: 'color', defaultValue: '#F5F5F5' },
      { name: 'highlight_color', label: 'Highlight Color', type: 'color', defaultValue: '#FFFFFF' },
    ],
    encodeData: (d) => ['Embossed QR', (d.emboss_depth ? 'Emboss Depth: ' + d.emboss_depth : ''), (d.base_color ? 'Base Color: ' + d.base_color : ''), (d.highlight_color ? 'Highlight Color: ' + d.highlight_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1605, name: 'Sketch QR', description: 'Hand-drawn sketch style', icon: '✏️',
    categoryId: 39, filenamePrefix: 'sketch-qr', subcategory: 'Advanced Effects',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'stroke_width', label: 'Stroke Width', type: 'range', min: 1, max: 4, defaultValue: '2' },
      { name: 'sketch_style', label: 'Sketch Style', type: 'select', defaultValue: 'Pencil', options: [{ label: 'Pencil', value: 'Pencil' }, { label: 'Pen', value: 'Pen' }, { label: 'Marker', value: 'Marker' }, { label: 'Chalk', value: 'Chalk' }] },
      { name: 'stroke_color', label: 'Stroke Color', type: 'color', defaultValue: '#333333' },
    ],
    encodeData: (d) => ['Sketch QR', (d.stroke_width ? 'Stroke Width: ' + d.stroke_width : ''), (d.sketch_style ? 'Sketch Style: ' + d.sketch_style : ''), (d.stroke_color ? 'Stroke Color: ' + d.stroke_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1606, name: 'SVG QR', description: 'Scalable vector format export', icon: '📐',
    categoryId: 39, filenamePrefix: 'svg-qr', subcategory: 'Format & Export',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'module_color', label: 'Module Color', type: 'color' },
      { name: 'bg_color', label: 'Background Color', type: 'color' },
      { name: 'viewBox_size', label: 'ViewBox Size', type: 'number', defaultValue: '1000' },
    ],
    encodeData: (d) => ['SVG QR', (d.module_color ? 'Module Color: ' + d.module_color : ''), (d.bg_color ? 'Background Color: ' + d.bg_color : ''), (d.viewBox_size ? 'ViewBox Size: ' + d.viewBox_size : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1607, name: 'PNG QR', description: 'High-quality raster PNG format', icon: '🖼️',
    categoryId: 39, filenamePrefix: 'png-qr', subcategory: 'Format & Export',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'resolution', label: 'Resolution', type: 'select', defaultValue: '1024x1024', options: [{ label: '256x256', value: '256x256' }, { label: '512x512', value: '512x512' }, { label: '1024x1024', value: '1024x1024' }, { label: '2048x2048', value: '2048x2048' }, { label: '4096x4096', value: '4096x4096' }] },
      { name: 'transparent_bg', label: 'Transparent Background', type: 'checkbox' },
    ],
    encodeData: (d) => ['PNG QR', (d.resolution ? 'Resolution: ' + d.resolution : ''), (d.transparent_bg ? 'Transparent Background: ' + d.transparent_bg : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1608, name: 'PDF QR', description: 'Print-ready PDF document', icon: '📋',
    categoryId: 39, filenamePrefix: 'pdf-qr', subcategory: 'Format & Export',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'page_size', label: 'Page Size', type: 'select', defaultValue: 'A4', options: [{ label: 'A4', value: 'A4' }, { label: 'A5', value: 'A5' }, { label: 'Letter', value: 'Letter' }, { label: 'Business-Card', value: 'Business-Card' }] },
      { name: 'position', label: 'Position', type: 'select', defaultValue: 'Center', options: [{ label: 'Center', value: 'Center' }, { label: 'Top-Left', value: 'Top-Left' }, { label: 'Top-Right', value: 'Top-Right' }, { label: 'Bottom-Left', value: 'Bottom-Left' }, { label: 'Bottom-Right', value: 'Bottom-Right' }] },
    ],
    encodeData: (d) => ['PDF QR', (d.page_size ? 'Page Size: ' + d.page_size : ''), (d.position ? 'Position: ' + d.position : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1609, name: 'EPS QR', description: 'Encapsulated PostScript vector', icon: '📊',
    categoryId: 39, filenamePrefix: 'eps-qr', subcategory: 'Format & Export',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'color_mode', label: 'Color Mode', type: 'select', defaultValue: 'CMYK', options: [{ label: 'CMYK', value: 'CMYK' }, { label: 'RGB', value: 'RGB' }, { label: 'Spot-Color', value: 'Spot-Color' }] },
      { name: 'bleed', label: 'Include Bleed', type: 'checkbox' },
    ],
    encodeData: (d) => ['EPS QR', (d.color_mode ? 'Color Mode: ' + d.color_mode : ''), (d.bleed ? 'Include Bleed: ' + d.bleed : ''), (d.data || '')].filter(Boolean).join(' | '),
  },

{
    id: 1610, name: 'Minimal QR', description: 'Clean minimal style', icon: '➖',
    categoryId: 39, popular: true, filenamePrefix: 'minimal-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'accent_color', label: 'Accent Color', type: 'color', defaultValue: '#2C3E50' },
      { name: 'line_weight', label: 'Line Weight', type: 'select', defaultValue: 'Regular', options: [{ label: 'Thin', value: 'Thin' }, { label: 'Regular', value: 'Regular' }, { label: 'Bold', value: 'Bold' }] },
    ],
    encodeData: (d) => ['Minimal QR', (d.accent_color ? 'Accent Color: ' + d.accent_color : ''), (d.line_weight ? 'Line Weight: ' + d.line_weight : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1611, name: 'Retro QR', description: 'Vintage retro style', icon: '📺',
    categoryId: 39, filenamePrefix: 'retro-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'retro_palette', label: 'Retro Palette', type: 'select', defaultValue: 'Sepia', options: [{ label: 'Sepia', value: 'Sepia' }, { label: 'Mono', value: 'Mono' }, { label: '70s-Pop', value: '70s-Pop' }, { label: '80s-Neon', value: '80s-Neon' }, { label: 'Art-Nouveau', value: 'Art-Nouveau' }] },
      { name: 'grain_effect', label: 'Grain Effect', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Retro QR', (d.retro_palette ? 'Retro Palette: ' + d.retro_palette : ''), (d.grain_effect ? 'Grain Effect: ' + d.grain_effect : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1612, name: 'Neon QR', description: 'Neon light glowing style', icon: '💡',
    categoryId: 39, filenamePrefix: 'neon-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'neon_color', label: 'Neon Color', type: 'select', defaultValue: 'Cyan', options: [{ label: 'Cyan', value: 'Cyan' }, { label: 'Magenta', value: 'Magenta' }, { label: 'Green', value: 'Green' }, { label: 'Yellow', value: 'Yellow' }, { label: 'Pink', value: 'Pink' }, { label: 'Multi', value: 'Multi' }] },
      { name: 'glow_spread', label: 'Glow Spread', type: 'range', min: 1, max: 10, defaultValue: '5' },
      { name: 'dark_bg', label: 'Dark Background', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Neon QR', (d.neon_color ? 'Neon Color: ' + d.neon_color : ''), (d.glow_spread ? 'Glow Spread: ' + d.glow_spread : ''), (d.dark_bg ? 'Dark Background: ' + d.dark_bg : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1613, name: 'Pastel QR', description: 'Soft pastel color palette', icon: '🌸',
    categoryId: 39, filenamePrefix: 'pastel-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'palette', label: 'Palette', type: 'select', defaultValue: 'Lavender-Dreams', options: [{ label: 'Rose-Garden', value: 'Rose-Garden' }, { label: 'Ocean-Breeze', value: 'Ocean-Breeze' }, { label: 'Lavender-Dreams', value: 'Lavender-Dreams' }, { label: 'Mint-Fresh', value: 'Mint-Fresh' }, { label: 'Peach-Sunset', value: 'Peach-Sunset' }, { label: 'Sky-Blue', value: 'Sky-Blue' }] },
      { name: 'bg_color', label: 'Background Color', type: 'color' },
    ],
    encodeData: (d) => ['Pastel QR', (d.palette ? 'Palette: ' + d.palette : ''), (d.bg_color ? 'Background Color: ' + d.bg_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1614, name: 'Corporate QR', description: 'Professional business style', icon: '💼',
    categoryId: 39, filenamePrefix: 'corporate-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'style', label: 'Style', type: 'select', defaultValue: 'Modern', options: [{ label: 'Executive', value: 'Executive' }, { label: 'Modern', value: 'Modern' }, { label: 'Classic', value: 'Classic' }, { label: 'Tech', value: 'Tech' }, { label: 'Minimal-Professional', value: 'Minimal-Professional' }] },
      { name: 'company_color', label: 'Company Color', type: 'color' },
      { name: 'include_label', label: 'Include Label', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Corporate QR', (d.style ? 'Style: ' + d.style : ''), (d.company_color ? 'Company Color: ' + d.company_color : ''), (d.include_label ? 'Include Label: ' + d.include_label : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1615, name: 'Festival QR', description: 'Festival and event themed', icon: '🎪',
    categoryId: 39, filenamePrefix: 'festival-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'festival_type', label: 'Festival Type', type: 'select', defaultValue: 'Music-Festival', options: [{ label: 'Music-Festival', value: 'Music-Festival' }, { label: 'Food-Festival', value: 'Food-Festival' }, { label: 'Cultural', value: 'Cultural' }, { label: 'Tech-Conference', value: 'Tech-Conference' }, { label: 'Sports', value: 'Sports' }, { label: 'Film', value: 'Film' }, { label: 'Art-Fair', value: 'Art-Fair' }] },
      { name: 'accent_color', label: 'Accent Color', type: 'color' },
    ],
    encodeData: (d) => ['Festival QR', (d.festival_type ? 'Festival Type: ' + d.festival_type : ''), (d.accent_color ? 'Accent Color: ' + d.accent_color : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1616, name: 'Wedding QR', description: 'Elegant wedding style', icon: '💍',
    categoryId: 39, filenamePrefix: 'wedding-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'theme', label: 'Theme', type: 'select', defaultValue: 'Classic-White', options: [{ label: 'Classic-White', value: 'Classic-White' }, { label: 'Rose-Gold', value: 'Rose-Gold' }, { label: 'Blush', value: 'Blush' }, { label: 'Garden', value: 'Garden' }, { label: 'Rustic', value: 'Rustic' }, { label: 'Modern-Black', value: 'Modern-Black' }] },
      { name: 'couple_names', label: 'Couple Names', type: 'text', placeholder: 'Alex & Jordan' },
    ],
    encodeData: (d) => ['Wedding QR', (d.theme ? 'Theme: ' + d.theme : ''), (d.couple_names ? 'Couple Names: ' + d.couple_names : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1617, name: 'Holiday QR', description: 'Christmas and holiday themed', icon: '🎅',
    categoryId: 39, filenamePrefix: 'holiday-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'holiday', label: 'Holiday', type: 'select', defaultValue: 'Christmas', options: [{ label: 'Christmas', value: 'Christmas' }, { label: 'New-Year', value: 'New-Year' }, { label: 'Halloween', value: 'Halloween' }, { label: 'Valentine', value: 'Valentine' }, { label: 'Easter', value: 'Easter' }, { label: 'Diwali', value: 'Diwali' }, { label: 'Hanukkah', value: 'Hanukkah' }, { label: 'Thanksgiving', value: 'Thanksgiving' }] },
      { name: 'festive_colors', label: 'Festive Colors', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Holiday QR', (d.holiday ? 'Holiday: ' + d.holiday : ''), (d.festive_colors ? 'Festive Colors: ' + d.festive_colors : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1618, name: 'Sports QR', description: 'Sports team themed QR', icon: '⚽',
    categoryId: 39, filenamePrefix: 'sports-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'sport', label: 'Sport', type: 'select', defaultValue: 'Football', options: [{ label: 'Football', value: 'Football' }, { label: 'Soccer', value: 'Soccer' }, { label: 'Basketball', value: 'Basketball' }, { label: 'Cricket', value: 'Cricket' }, { label: 'Tennis', value: 'Tennis' }, { label: 'Baseball', value: 'Baseball' }, { label: 'Hockey', value: 'Hockey' }, { label: 'Rugby', value: 'Rugby' }] },
      { name: 'team_colors', label: 'Team Colors', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Sports QR', (d.sport ? 'Sport: ' + d.sport : ''), (d.team_colors ? 'Team Colors: ' + d.team_colors : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1619, name: 'Food & Drink QR', description: 'Food and beverage themed', icon: '🍕',
    categoryId: 39, filenamePrefix: 'food-drink-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'cuisine', label: 'Cuisine', type: 'select', defaultValue: 'Italian', options: [{ label: 'Italian', value: 'Italian' }, { label: 'Mexican', value: 'Mexican' }, { label: 'Japanese', value: 'Japanese' }, { label: 'Indian', value: 'Indian' }, { label: 'French', value: 'French' }, { label: 'American', value: 'American' }, { label: 'Chinese', value: 'Chinese' }, { label: 'Mediterranean', value: 'Mediterranean' }] },
      { name: 'warm_tones', label: 'Warm Tones', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Food & Drink QR', (d.cuisine ? 'Cuisine: ' + d.cuisine : ''), (d.warm_tones ? 'Warm Tones: ' + d.warm_tones : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1620, name: 'Nature QR', description: 'Nature and botanical themed', icon: '🌿',
    categoryId: 39, filenamePrefix: 'nature-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'nature_theme', label: 'Nature Theme', type: 'select', defaultValue: 'Forest', options: [{ label: 'Forest', value: 'Forest' }, { label: 'Ocean', value: 'Ocean' }, { label: 'Desert', value: 'Desert' }, { label: 'Mountain', value: 'Mountain' }, { label: 'Floral', value: 'Floral' }, { label: 'Tropical', value: 'Tropical' }, { label: 'Autumn', value: 'Autumn' }, { label: 'Spring', value: 'Spring' }] },
      { name: 'earth_tones', label: 'Earth Tones', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Nature QR', (d.nature_theme ? 'Nature Theme: ' + d.nature_theme : ''), (d.earth_tones ? 'Earth Tones: ' + d.earth_tones : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
{
    id: 1621, name: 'Tech QR', description: 'Technology and digital themed', icon: '💻',
    categoryId: 39, filenamePrefix: 'tech-qr', subcategory: 'Template Presets',
    formFields: [
      { name: 'data', label: 'Data', type: 'url', placeholder: 'https://example.com', required: true },
      { name: 'tech_style', label: 'Tech Style', type: 'select', defaultValue: 'Cyberpunk', options: [{ label: 'Cyberpunk', value: 'Cyberpunk' }, { label: 'Matrix', value: 'Matrix' }, { label: 'Circuit-Board', value: 'Circuit-Board' }, { label: 'Glitch', value: 'Glitch' }, { label: 'Hologram', value: 'Hologram' }, { label: 'Data-Flow', value: 'Data-Flow' }] },
      { name: 'dark_mode', label: 'Dark Mode', type: 'checkbox', defaultValue: 'true' },
    ],
    encodeData: (d) => ['Tech QR', (d.tech_style ? 'Tech Style: ' + d.tech_style : ''), (d.dark_mode ? 'Dark Mode: ' + d.dark_mode : ''), (d.data || '')].filter(Boolean).join(' | '),
  },
    ];
  }
  return _QR_TYPES;
}

// ─── Convenience exports ──────────────────────────────────────────────────────

/** Lazy accessor — returns the full QR_TYPES array (loads on first call). */
export function getQR_TYPES(): QRType[] {
  return getQRTypes();
}

/**
 * Proxy export: QR_TYPES is accessed as a getter so the 14k+ line array
 * is only parsed when first referenced, not at module import time.
 * Components that import { QR_TYPES } will get a Proxy that lazily delegates
 * to getQRTypes().
 */
export const QR_TYPES = new Proxy([] as QRType[], {
  get(_target, prop) {
    const arr = getQRTypes();
    const value = (arr as QRType[])[prop as keyof QRType[]];
    if (typeof value === 'function') {
      return value.bind(arr);
    }
    return value;
  },
});

/** Find a single QR type by its numeric ID. */
export function getTypeById(id: number): QRType | undefined {
  return getQRTypes().find(t => t.id === id);
}

/** Get popular types that belong to active categories. */
export function getActivePopularTypes(): QRType[] {
  return getQRTypes().filter(t =>
    _POPULAR_TYPE_IDS.includes(t.id) && _isCategoryActive(t.categoryId)
  );
}

/** Get all QR types that belong to a specific category. */
export function getTypesByCategory(categoryId: number): QRType[] {
  return getQRTypes().filter(t => t.categoryId === categoryId);
}

/** Get the count of QR types in a specific category. */
export function getCategoryTypeCount(categoryId: number): number {
  return getQRTypes().filter(t => t.categoryId === categoryId).length;
}

export function searchTypes(query: string): QRType[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  return getQRTypes().filter(t =>
    t.name.toLowerCase().includes(q) ||
    t.description.toLowerCase().includes(q) ||
    t.filenamePrefix.toLowerCase().includes(q)
  );
}