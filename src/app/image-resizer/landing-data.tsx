'use client';

/**
 * Image Resizer — unified landing data (master structure: barcode-enhancer).
 *
 * Migrated 1:1 from the content that previously lived in ImageResizerClient.tsx:
 * FEATURE_CARDS → features, HOW_IT_WORKS → steps, USE_CASES → useCases,
 * FAQ_ITEMS → faq (including the two "How do I resize my image?" entries that
 * existed verbatim in the old page). The SEO hero uses the page's metadata
 * title text because the tool's upload section keeps its own visible
 * "Resize Your Image Now" h1 (no sr-only h1 is added — never duplicate an
 * existing visible h1). Security/problems/free-forever come from the
 * PDF/Image-style universal boilerplate with Canvas API facts (this tool's
 * real engine is the HTML5 Canvas API — no bwip-js/pdf-lib claims).
 *
 * Sections omitted (no real tool content — never invented):
 * - demo data: the existing <ToolDemoImage /> illustration passes through
 *   verbatim as the demoImage node from the client.
 * - types / controls / compare: presets and units are live engine controls
 *   already covered in steps and FAQ; no per-card landing copy exists.
 * - finalCta: the old final CTA section is kept as JSX in the client because
 *   it contains an interactive "Start Now" anchor and a real 18-link chip row
 *   that cannot be expressed in LandingFinalCta data.
 */

import type { ToolLandingData } from '@/components/shared/tool-landing/types';
import {
  Zap,
  Shield,
  FileDown,
  Globe,
  Smartphone,
  Camera,
  FileImage,
  Layers,
  Eye,
  MousePointerClick,
  Settings2,
  WifiOff,
  Lock,
} from '@/components/shared/sprite-icons';

export const imageResizerLanding: ToolLandingData = {
  // ─── SEO hero (page title text from page.tsx metadata; the tool's upload
  //     section keeps its own visible h1, so no sr-only h1 is added) ───
  heroTitle: 'Free Image Resizer Online — Resize Photo by Pixels or %',
  heroDescription:
    'Resize images online free. Change photo size by pixels or percentage, keep aspect ratio. JPG, PNG, WebP. No signup, no upload, 100% browser-based.',

  // ─── How it works (from old HOW_IT_WORKS; titles without the "1. " prefix) ───
  steps: {
    header: {
      badge: 'How It Works',
      title: 'Resize an Image in 3 Steps',
      description:
        'Upload, pick the new size, download — the whole flow runs inside your browser with the Canvas API.',
    },
    items: [
      {
        num: '01',
        title: 'Upload Your Image',
        description:
          'Click to pick a file, drag and drop, or paste from your clipboard. JPG, PNG, WebP, GIF, and BMP all work.',
        icon: MousePointerClick,
      },
      {
        num: '02',
        title: 'Pick the New Size',
        description:
          'Type exact pixels for width and height, pick a preset, or use the zoom slider. Tick "Maintain aspect ratio" to avoid stretching.',
        icon: Settings2,
      },
      {
        num: '03',
        title: 'Download the Result',
        description:
          'Choose PNG, JPG, WebP, PDF, BMP, or keep the original format. Click Download — or grab all formats as a ZIP. No watermark, no waiting.',
        icon: FileDown,
      },
    ],
  },

  // ─── Feature spotlights (from old FEATURE_CARDS 1:1) ───
  features: {
    header: {
      badge: 'Features',
      title: 'The Best Free Image Resizer',
      description:
        'Six+ output formats, exact pixels, live preview, rotate and flip, ZIP download. No signup, no watermark, no limits. 100% browser-based.',
    },
    items: [
      {
        icon: Zap,
        title: 'Instant Resize',
        description:
          'Type exact pixels or pick a preset. Live preview updates in real time. No waiting, no page reload.',
        color: 'from-primary-gradient-from to-primary-gradient-to',
      },
      {
        icon: Shield,
        title: '100% Private',
        description:
          'Your image never leaves your device. The HTML5 Canvas API does all the work inside your browser. No uploads. No tracking.',
        color: 'from-emerald-600 to-emerald-500',
      },
      {
        icon: FileDown,
        title: 'Five+ Formats',
        description:
          'Download as PNG, JPG, WebP, PDF, BMP, or keep the original format. One click or download all in a ZIP.',
        color: 'from-amber-600 to-amber-500',
      },
      {
        icon: Globe,
        title: 'Works Anywhere',
        description:
          'Any device, any browser, any OS. Desktop, tablet, mobile. No install needed. Resize images on the go.',
        color: 'from-teal-600 to-teal-500',
      },
    ],
  },

  // ─── Security (PDF/Image-style universal boilerplate — Canvas API facts) ───
  security: {
    header: {
      badge: 'Security & Privacy',
      title: 'Your Image Never Leaves Your Device',
      description:
        'No server uploads. No cloud processing. No data collection. Everything runs locally in your browser.',
    },
    items: [
      {
        icon: Shield,
        title: '100% Browser-Based',
        description:
          'All image processing happens in your browser with the HTML5 Canvas API. No files are uploaded to any server.',
      },
      {
        icon: Lock,
        title: 'Zero Data Uploads',
        description:
          'Your images and results never leave your device. No server processing, no API calls, no storage.',
      },
      {
        icon: WifiOff,
        title: 'Works Offline',
        description:
          'Once the page has loaded, the tool keeps working even without an internet connection.',
      },
      {
        icon: FileDown,
        title: 'Local Download Only',
        description:
          'Your result is handed over as a local browser download — it is not kept anywhere and vanishes when you close the tab.',
      },
    ],
  },

  // ─── Use cases (from old USE_CASES 1:1; no tags in the old content) ───
  useCases: {
    header: {
      badge: 'Use Cases',
      title: 'Resize Images for Every Job',
      description:
        'From web pages to email to social media — get the right size every time.',
    },
    items: [
      {
        icon: Globe,
        title: 'Web Images',
        description:
          'Resize big photos before uploading to a website or blog. Smaller files load faster and save bandwidth.',
      },
      {
        icon: Smartphone,
        title: 'Social Media',
        description:
          'Get the right size for Instagram, Facebook, Twitter, or LinkedIn. Resize profile pictures and cover photos.',
      },
      {
        icon: Camera,
        title: 'Email Photos',
        description:
          'Shrink photos to a friendly size before sending by email. No more 20 MB attachments that get blocked.',
      },
      {
        icon: FileImage,
        title: 'Thumbnails',
        description:
          'Make small thumbnail versions of larger images. Perfect for galleries, product lists, and previews.',
      },
      {
        icon: Layers,
        title: 'Batch Prep',
        description:
          'Prepare many photos to the same width and height for a clean grid layout on your site or shop.',
      },
      {
        icon: Eye,
        title: 'Compress & Resize',
        description:
          'Cut the file size while resizing. Smaller files save storage and load faster on slow connections.',
      },
    ],
  },

  // ─── Problems solved (PDF/Image-style universal boilerplate, image facts) ───
  problems: {
    header: {
      badge: 'Problems Solved',
      title: 'Every Image-Tool Headache — Fixed',
      description:
        'Real problems people have with online image tools, and exactly how this tool solves each one.',
      badgeColor: 'bg-rose-50 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400',
    },
    items: [
      {
        problem:
          'Most online image tools upload your photos to their servers, where they can be stored, read, or retained.',
        solution:
          'This tool processes your image entirely inside your browser — your files never leave your device.',
      },
      {
        problem:
          'Desktop photo software needs installation, licenses, and constant updates for one quick resize.',
        solution:
          'Nothing to install. The tool works in any modern browser on phone, tablet, and desktop.',
      },
      {
        problem:
          'Free image tools stamp watermarks on results, cap daily usage, or hide basic options behind a paywall.',
        solution:
          'No watermarks, no sign-up, no daily caps — every option is free, unlimited, forever.',
      },
      {
        problem:
          'Server-based converters are slow, queue your job, and fail when the connection drops.',
        solution:
          'Processing is instant and local. Once the page is loaded it even works offline.',
      },
    ],
  },

  // ─── Free forever (boilerplate items = old feature titles + universal items) ───
  freeForever: {
    badge: '100% Free',
    title: 'Every Feature Is Free — No Exceptions',
    description:
      'No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no usage caps.',
    items: [
      'Instant Resize',
      '100% Private',
      'Five+ Formats',
      'Works Anywhere',
      'No sign-up, no account',
      'No watermarks',
      'Unlimited use — no daily caps',
      'Works on phone, tablet, and desktop',
    ],
    guaranteeTitle: 'Free Forever Guarantee',
    guaranteeText:
      'This tool will never charge you. The HTML5 Canvas API runs inside your browser, so there are no server costs to pass on to you. Every feature you see today will remain free tomorrow, next month, and forever.',
    guaranteeBadges: ['No Credit Card', 'No Sign-Up', 'No Watermarks', 'No Limits', 'No Expiry'],
  },

  // ─── FAQ (from old FAQ_ITEMS verbatim — every question kept, including the
  //     two "How do I resize my image?" entries that existed on the old page) ───
  faq: {
    header: {
      badge: 'FAQ',
      title: 'Frequently Asked Questions',
      description: 'Everything you need to know about image resizing.',
    },
    items: [
      { q: 'Is the image resizer free?', a: 'Yes. 100% free. No signup, no account, no watermark, no daily limit. Resize one image or a thousand — same free price forever.' },
      { q: 'How does the image resizer work?', a: 'The tool loads your image into your browser using the HTML5 Canvas API. You set the new width or height (in pixels) or pick a preset. The canvas redraws the image at the new size, applies any rotate or flip, then you download as PNG, JPG, WebP, PDF, BMP, or the original format. Nothing is sent to a server.' },
      { q: 'Is my image uploaded to a server?', a: 'No. Your image never leaves your device. All resizing, rotation, flipping, and format conversion happen inside your browser using the Canvas API. There is no upload, no server, no copy of your photo saved anywhere. 100% private.' },
      { q: 'What image formats can I resize and download?', a: 'You can upload JPG, PNG, WebP, GIF (first frame), and BMP files. You can download the resized image as PNG (lossless), JPG (smallest for photos), WebP (modern, smallest file size), PDF (single-page document with the image centered), BMP (uncompressed), or keep the original file format. You can also download all five formats bundled in a ZIP file.' },
      { q: 'How do I resize my image?', a: 'Yes. Type the exact width or height in pixels. Tick the "Maintain aspect ratio" box and the other dimension fills in automatically so your image is not stretched or squished.' },
      { q: 'How do I resize my image?', a: 'Type the exact width or height in pixels. Pick a preset for social media sizes. Use the zoom slider (1x to 10x) to zoom into the preview and check details. Tick "Maintain aspect ratio" to avoid stretching.' },
      { q: 'Can I rotate or flip the image while resizing?', a: 'Yes. Use the rotate controls to turn the image 90° left, 90° right, or 180°. Use the flip controls to mirror the image horizontally or vertically. All transforms are applied live in the preview and combined with your chosen resize.' },
      { q: 'Are there preset sizes for social media?', a: 'Yes. Click any preset to instantly set the size: Instagram Post (1080×1080), Instagram Story (1080×1920), Facebook Post (1200×630), Facebook Cover (828×315), Twitter Post (1200×675), Twitter Header (1500×500), LinkedIn Post, LinkedIn Cover, Web Hero (1920×1080), Web Thumbnail (640×360), Email (600×400), or Avatar (400×400).' },
      { q: 'Can I download all formats at once?', a: 'Yes. Click "Download All (ZIP)" and the tool generates PNG, JPG, WebP, PDF, and BMP versions of your resized image, bundles them into a single ZIP file, and saves it to your device in one click.' },
      { q: 'Will resizing reduce image quality?', a: 'Resizing down (smaller) keeps quality high. Resizing up (larger) can look softer because the tool adds new pixels. PNG and BMP keep full quality. JPG and WebP let you pick a quality level to balance size and sharpness.' },
      { q: 'Can I download the resized image?', a: 'Yes. Pick PNG, JPG, WebP, PDF, BMP, or Original and click Download. The file saves to your device instantly. No watermark, no waiting, no email required.' },
    ],
  },

  // ─── Final CTA: omitted — the old final CTA section is kept as JSX in the
  //     client (interactive "Start Now" anchor + a real 18-link chip row
  //     that cannot be expressed in LandingFinalCta data).
};
