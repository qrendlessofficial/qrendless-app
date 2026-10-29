'use client';

import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';
const CustomizeQRApp = dynamic(() => import('@/components/qr/CustomizeQRApp').then(m => ({ default: m.CustomizeQRApp })), { ssr: true });
import { useCustomizeStore } from '@/lib/customize-store';
import { useInViewViewport } from '@/lib/scroll-root-context';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import {
  Sliders,
  Palette,
  ImagePlus,
  Eye,
  Gauge,
  Shield,
  Type,
  BadgeCheck,
  Zap,
  Layers,
  CheckCircle2,
  Smartphone,
  Link,
  Wifi,
  CreditCard,
  User,
  Mail,
  Phone,
  MapPin,
  Download,
  Search,
  Sparkles,
  Frame,
  Paintbrush,
  ScanLine,
  SunMedium,
  Grid3X3,
  Square,
  CircleDot,
  PenTool,
  FileDown,
  Ruler,
  Settings,
  Lock,
  Globe,
  RotateCw,
} from '@/components/shared/sprite-icons';
import { fadeUp, staggerContainer, staggerChild } from '@/lib/animation-variants';
import PremiumFooter from '@/components/shared/PremiumFooter';
import { SectionWrapper } from '@/components/shared/SectionWrapper';
import { RelatedToolsSection } from '@/components/shared/RelatedToolsSection';
import { QRDemoImageHero } from '@/components/shared/QRDemoImageHero';

// ─── Section Header ──────────────────────────────────────────────────────────

function SectionHeader({
  badge,
  title,
  description,
  badgeColor = 'bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground',
}: {
  badge: string;
  title: string;
  description: string;
  badgeColor?: string;
}) {
  return (
    <div className="text-center mb-12 sm:mb-16">
      <Badge
        variant="outline"
        className={`mb-4 px-3 py-1 text-xs font-medium border-0 ${badgeColor}`}
      >
        {badge}
      </Badge>
      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-foreground mb-3">
        {title}
      </h2>
      <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
        {description}
      </p>
    </div>
  );
}

// ─── JSON-LD Schemas ─────────────────────────────────────────────────────────

function JsonLdSchemas() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How do I customize QR code dots?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Choose from 75 dot styles including square, rounded, circle, diamond, hexagon, heart, star, and many more. Select any dot style from the Style tab in the customization panel, and your QR code updates in real-time.',
        },
      },
      {
        '@type': 'Question',
        name: 'What are finder patterns in a QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Finder patterns are the three large squares in the corners of a QR code that help scanners detect and orient the code. You can customize them with 46 different styles including square, rounded, circle, diamond, leaf, and more.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to add a logo to a QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Upload a PNG or JPG image up to 5MB in the Logo tab. The tool automatically boosts error correction to Level H for maximum protection and adds a white background behind the logo for better scanning reliability.',
        },
      },
      {
        '@type': 'Question',
        name: 'What are QR code frame templates?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Frame templates are decorative borders that wrap around your QR code. There are 25 SVG frame templates including business card frames, label frames, badge frames, and more. You can add custom text, choose fonts from 26 Google Fonts, and customize frame colors.',
        },
      },
      {
        '@type': 'Question',
        name: 'How does the scannability score work?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The scannability score checks your customized QR code in real-time and rates it from 0% to 100%. It accounts for dot styles, colors, logo overlay, and other customizations to tell you if the QR code will still scan reliably. A green score means safe to use.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I use custom colors on my QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can choose from 30+ color presets or use custom color pickers for any color. The tool supports solid colors and gradients (linear, radial, conic). A contrast check ensures your custom colors keep the QR code scannable.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the smart palette feature?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Smart Palette automatically extracts colors from your uploaded logo and suggests matching QR code color schemes. This ensures your QR code colors stay consistent with your brand identity without manual color picking.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to add a gradient to a QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'In the Colors section, enable gradient mode and choose from three gradient types: linear, radial, or conic. Pick your start and end colors, adjust the angle, and the QR code foreground applies the gradient in real-time.',
        },
      },
      {
        '@type': 'Question',
        name: 'What dot styles are available?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'There are 75 dot styles including: square, rounded square, circle, diamond, hexagon, heart, star, cross, plus, triangle, pentagon, octagon, arrow, leaf, teardrop, and many more creative shapes. Each style updates the preview instantly.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is QR code customization free?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, every customization feature is completely free forever. All 75 dot styles, 57 finder styles, 150 frame templates, brand templates, color presets, logo upload, and advanced effects — all free with no premium tiers, no sign-up, and no watermarks.',
        },
      },
      {
        '@type': 'Question',
        name: 'Does customization affect QR code scanning?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Some customizations can affect scannability. The built-in scannability score (0-100%) tells you in real-time whether your customized QR code will still scan reliably. The tool also auto-boosts error correction to Level H when you add a logo for extra protection.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to use brand templates?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Brand templates are pre-designed style combinations you can apply with one click. Choose from templates like Follow Gradient, Linkus Blue, and others. Each template sets dot style, finder style, colors, and effects together for a consistent branded look.',
        },
      },
      {
        '@type': 'Question',
        name: 'What export formats are available for customized QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'You can export customized QR codes in 7 formats: PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG. You can also download all formats at once as a ZIP file. DPI control from 72 to 600 and scale from 1x to 10x are available for high-resolution output.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I add text to my QR code frame?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, frame templates support custom text including your name, URL, or call-to-action. Circular frames support arc text that curves along the frame. You can choose from 26 Google Fonts and customize the text color and size.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the environment simulator?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The environment simulator shows how your QR code will look in three conditions: Normal lighting, Sunlight (bright/washed out), and Dark Room (low visibility). This helps you verify your custom QR code will scan in real-world conditions.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to control dot size and finder scale?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Use the Dot Size Ratio slider to adjust how large each dot appears, the Finder Scale slider to resize the three corner finder patterns, and the Gap Size control to add space between dots. All adjustments update the preview in real-time.',
        },
      },
      {
        '@type': 'Question',
        name: 'Can I rotate my QR code?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, you can rotate the QR code by any angle using the rotation control. The preview updates in real-time so you can find the perfect orientation for your design.',
        },
      },
      {
        '@type': 'Question',
        name: 'What background patterns are available?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Background patterns include dots, lines, grid, crosshatch, and more. These patterns add a subtle design element behind your QR code without affecting scannability.',
        },
      },
      {
        '@type': 'Question',
        name: 'How to export an animated QR code GIF?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'The animated GIF export feature creates a rotating or transitioning animation of your customized QR code. This is useful for digital displays, websites, and social media posts where you want an eye-catching animated QR code.',
        },
      },
      {
        '@type': 'Question',
        name: 'What print specifications are included?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Print specifications include bleed/trim marks, CMYK color warnings, and safe zone indicators. These ensure your customized QR code prints correctly at professional print shops with proper margins and color accuracy.',
        },
      },
      {
        '@type': 'Question',
        name: 'Is my data safe when customizing QR codes?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Yes, all QR code customization happens 100% in your browser. No data is ever uploaded to any server. Your QR code content, logo, colors, and settings never leave your device.',
        },
      },
    ],
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'QREndless QR Code Customizer',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    description:
      'Free online QR code customizer with 75 dot styles, 57 finder patterns, 150 frame templates, brand templates, logo upload with smart ECC protection, smart palette, gradient support, scannability score, and 7 export formats. 100% browser-based, no sign-up required.',
    featureList: [
      '75 dot styles (square, rounded, circle, diamond, hexagon, heart, star, etc.)',
      '57 finder/eye styles',
      '25 premium SVG frame templates',
      'Brand style templates with one-click apply',
      '30+ color presets + custom color pickers with gradient support',
      'Logo upload with smart ECC Level H protection',
      'Smart Palette from Logo (automatic color extraction)',
      'Scannability Score (0-100%) real-time check',
      'Environment Simulator (Normal, Sunlight, Dark Room)',
      'Gradient foreground (linear, radial, conic)',
      'Background patterns (dots, lines, grid, crosshatch)',
      'QR code rotation',
      'Dot size ratio, finder scale, gap size controls',
      '7 export formats: PNG, SVG, PDF, JPG, WebP, EPS, Transparent PNG',
      'DPI control (72-600) and scale 1x-10x',
      'Download All as ZIP',
      'Animated GIF export',
      'Print specifications: bleed/trim, CMYK warning, safe zone',
      '26 Google Fonts for frame text',
      'Arc text along circular frames',
      'Undo/Redo history system',
      'Session auto-save and restore',
      '100% free with no watermarks',
      '100% browser-based, no server processing',
    ],
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://qrendless.pro',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'QR Code Customizer',
        item: 'https://qrendless.pro/qr-customize/',
      },
    ],
  };

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'QR Code Customizer',
    description:
      'Customize QR codes with brand colors, logo, gradients, frames. Export PNG, SVG, PDF free.',
    url: 'https://qrendless.pro/qr-customize/',
    applicationCategory: 'UtilityApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    browserRequirements: 'Requires JavaScript. Works in all modern browsers.',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppSchema) }}
      />
    </>
  );
}

// ─── Section 1: How It Works ─────────────────────────────────────────────────

function HowItWorksSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const steps = [
    {
      num: '01',
      title: 'Choose QR Type',
      description: 'Pick from 1,421+ QR types across 38 categories. Search by keyword or browse by industry to find the exact type you need.',
      icon: Search,
      details: ['1,421+ QR types', '38 industry categories', 'Instant keyword search', 'Popular type shortcuts'],
    },
    {
      num: '02',
      title: 'Enter Your Data',
      description: 'Fill smart forms with validation and sensible defaults for every QR type. Forms auto-complete and validate in real-time.',
      icon: Type,
      details: ['Custom form per type', 'Real-time validation', 'Smart defaults (WPA2, https://)', 'Section grouping'],
    },
    {
      num: '03',
      title: 'Customize Style',
      description: 'Apply dot styles, finder patterns, colors, logos, frames, and effects. Choose from 75 dot styles, 57 finder styles, 150 frames, and brand templates.',
      icon: Paintbrush,
      details: ['75 dot styles', '57 finder patterns', '150 frame templates', 'Brand templates & effects'],
    },
    {
      num: '04',
      title: 'Download & Share',
      description: 'Export in 7 formats with DPI and scale control. Copy in 5 modes, share anywhere, or download all formats as ZIP.',
      icon: Download,
      details: ['7 export formats', '5 copy modes', 'Download All as ZIP', 'DPI 72-600, Scale 1x-10x'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="how-it-works">
      <SectionHeader
        badge="How It Works"
        title="Customize Your QR Code in 4 Simple Steps"
        description="From choosing a type to downloading your fully customized QR code — the entire process takes under a minute."
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-4"
      >
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div key={step.num} variants={staggerChild} className="relative">
              {idx < steps.length - 1 && (
                <div className="hidden lg:block absolute top-10 left-[calc(100%)] w-4 h-px bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to dark:from-primary-gradient-from dark:to-primary-gradient-to" />
              )}
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex flex-col items-start gap-4">
                  <div className="flex items-center gap-3 w-full">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary-gradient-from to-primary-gradient-to text-white font-bold text-sm shrink-0 shadow-md">
                      {step.num}
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary-gradient-from/10 to-primary-gradient-to/10 dark:from-primary-gradient-from/20 dark:to-primary-gradient-to/20 shrink-0">
                      <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-foreground leading-snug">
                    {step.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                  <ul className="space-y-1.5 w-full">
                    {step.details.map((detail) => (
                      <li key={detail} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
                        {detail}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 2: Style Customization ──────────────────────────────────────────

function StyleCustomizationSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: Square,
      title: '61 Dot Styles — Shape Every Pixel',
      description:
        'Transform the data modules of your QR code from plain squares into creative shapes. Each dot style changes how individual data pixels appear while keeping the QR code scannable.',
      details: [
        'Classic: square, rounded square, circle',
        'Geometric: diamond, hexagon, octagon, pentagon',
        'Creative: heart, star, cross, plus, arrow',
        'Organic: leaf, teardrop, flower, petal',
        'Decorative: dot-in-square, rounded-diamond, star-rounded',
        'Real-time preview updates as you pick styles',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['61 Styles', 'Real-Time', 'Scannable'],
    },
    {
      icon: CircleDot,
      title: '46 Finder/Eye Styles — Frame the Corners',
      description:
        'Customize the three corner finder patterns that scanners use to detect your QR code. Choose from 46 eye styles to give your QR code a distinctive look while maintaining scan reliability.',
      details: [
        'Basic: square, rounded, circle, diamond',
        'Stylized: leaf, eye, frame-rounded, dot-frame',
        'Decorative: star-finder, heart-finder, hexagon-frame',
        'Inner/outer style mixing — different inner and outer shapes',
        'Finder scale slider to resize patterns proportionally',
        'Automatic scannability check with every style change',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['46 Styles', 'Mix & Match', 'Auto Check'],
    },
    {
      icon: Frame,
      title: '25 Premium Frame Templates',
      description:
        'Wrap your QR code in professional SVG frame templates designed for business cards, product labels, event badges, and more. Add custom text with 26 Google Fonts.',
      details: [
        'Business card frames with contact info layout',
        'Product label frames for packaging and tags',
        'Event badge frames with name and title fields',
        'Circular frames with arc text along the border',
        'Minimal border frames for clean designs',
        'Custom frame text: name, URL, call-to-action',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['25 Templates', 'SVG Frames', 'Arc Text'],
    },
    {
      icon: Palette,
      title: '30+ Color Presets + Custom Pickers + Gradients',
      description:
        'Choose from 30+ curated color presets or create your own with custom color pickers. Support for solid colors and gradient fills (linear, radial, conic) for eye-catching QR codes.',
      details: [
        '30+ presets: Classic, Dark, Ocean, Forest, Sunset, Neon, and more',
        'Custom hex color pickers for foreground and background',
        'Gradient support: linear, radial, and conic types',
        'Smart Palette from Logo — auto-extract brand colors',
        'Automatic contrast check for scannability',
        'One-click Reset button to restore defaults',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['30+ Presets', 'Gradients', 'Smart Palette'],
    },
    {
      icon: ImagePlus,
      title: 'Logo Upload with Smart ECC Protection',
      description:
        'Add your brand logo to the center of any QR code. The tool automatically boosts error correction to Level H (30% recovery) to ensure the QR code remains scannable even with a logo overlay.',
      details: [
        'Upload PNG or JPG images up to 5MB',
        'Automatic ECC Level H boost when logo is added',
        'Logo size slider from 10% to 35% of QR code area',
        'White background behind logo for contrast',
        'Smart Palette extracts colors from uploaded logo',
        'One-click logo removal to restore original',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['5MB Upload', 'ECC H Auto', 'Smart Palette'],
    },
    {
      icon: Sparkles,
      title: 'Brand Style Templates — One-Click Apply',
      description:
        'Pre-designed style templates like Follow Gradient, Linkus Blue, and more. Apply a complete branded look with one click — dot style, finder style, colors, and effects all set together.',
      details: [
        'Follow Gradient — smooth gradient color transitions',
        'Linkus Blue — professional blue-themed style',
        'Multiple templates for different brand vibes',
        'One-click apply: dots, finders, colors, effects',
        'Easy to modify after applying — full control remains',
        'Consistent branding across all your QR codes',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['One-Click', 'Full Style', 'Consistent'],
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="style-customization">
      <SectionHeader
        badge="Style Customization"
        title="Make Your QR Code Uniquely Yours"
        description="75 dot styles, 57 finder patterns, 150 frames, brand templates, colors, and logo — every detail is customizable."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <div className="space-y-12 sm:space-y-16">
        {features.map((feature, idx) => {
          const Icon = feature.icon;
          const isEven = idx % 2 === 0;
          return (
            <motion.div
              key={feature.title}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              variants={fadeUp}
              className={`flex flex-col ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-6 lg:gap-10 items-center`}
            >
              {/* Text Side */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${feature.lightBg} dark:bg-gradient-to-br ${feature.darkBg} shrink-0`}>
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-foreground">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
                <ul className="space-y-2">
                  {feature.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
                <Badge
                  variant="outline"
                  className="mt-2 border-primary/20 dark:border-primary/30 bg-primary/10 dark:bg-primary/15 text-primary dark:text-foreground text-xs font-medium"
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  100% Free — No Premium Unlock Needed
                </Badge>
              </div>
              {/* Visual Card Side */}
              <div className="flex-1 w-full max-w-md">
                <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-muted/30">
                  <CardContent className="p-8 flex flex-col items-center gap-5 text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${feature.color} shadow-lg`}>
                      <Icon className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h4 className="text-lg font-bold text-foreground">{feature.title.split('—')[0].trim()}</h4>
                    <div className="flex flex-wrap justify-center gap-2">
                      {feature.badges.map((badge) => (
                        <Badge
                          key={badge}
                          variant="secondary"
                          className="text-xs font-medium"
                        >
                          {badge}
                        </Badge>
                      ))}
                    </div>
                    <div className="w-full h-1 rounded-full bg-gradient-to-r from-muted via-muted-foreground/20 to-muted" />
                    <p className="text-xs text-muted-foreground">
                      Fully customizable — no restrictions, no paywalls
                    </p>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 3: Advanced Effects ─────────────────────────────────────────────

function AdvancedEffectsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: ScanLine,
      title: 'Scannability Score (0-100%)',
      description: 'Real-time check that rates whether your customized QR code will still scan reliably. Color indicator: green (safe), amber (caution), red (may not scan). Adjust styles until you get a safe score.',
    },
    {
      icon: Sliders,
      title: 'Dot Size Ratio & Finder Scale',
      description: 'Fine-tune how large each data dot appears with the dot size ratio slider. Resize the three corner finder patterns independently with the finder scale control. Every adjustment updates the preview instantly.',
    },
    {
      icon: Grid3X3,
      title: 'Background Patterns',
      description: 'Add subtle design patterns behind your QR code: dots, lines, grid, crosshatch, and more. Patterns add visual interest without interfering with QR code scanning.',
    },
    {
      icon: Paintbrush,
      title: 'Gradient Foreground',
      description: 'Apply gradient fills to QR code dots with three modes: linear (straight transition), radial (circular from center), and conic (sweeping angle). Pick start and end colors for eye-catching effects.',
    },
    {
      icon: SunMedium,
      title: 'Environment Simulator',
      description: 'Preview your QR code in three real-world conditions: Normal lighting, Sunlight (bright/washed out), and Dark Room (low visibility). Verify your custom design works everywhere.',
    },
    {
      icon: RotateCw,
      title: 'QR Code Rotation',
      description: 'Rotate the entire QR code by any angle for creative layouts. The preview updates in real-time so you can find the perfect orientation for your design project.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="advanced-effects">
      <SectionHeader
        badge="Advanced Effects"
        title="Fine-Tune Every Visual Detail"
        description="Scannability score, environment simulation, gradients, patterns, and precise controls — all updating in real-time."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/20">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 4: Live Preview & Validation ────────────────────────────────────

function LivePreviewSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Eye,
      title: 'Real-Time Preview',
      description: 'See your QR code update instantly as you change dot styles, finder patterns, colors, logo, or any setting. No waiting, no refresh — every customization appears immediately.',
    },
    {
      icon: Gauge,
      title: 'Scannability Score with Color Indicator',
      description: 'A 0-100% score with green/amber/red indicator tells you at a glance if your customized QR code will scan reliably. No guessing — the score updates with every style change.',
    },
    {
      icon: BadgeCheck,
      title: 'Three-State Data Validation',
      description: 'Real-time data capacity check: Valid (green — safe to use), Near Capacity (amber — close to limit), and Invalid (red — exceeds capacity). Always know your data status.',
    },
    {
      icon: Shield,
      title: 'Color Contrast Check',
      description: 'WCAG-compliant contrast validation ensures your foreground and background colors produce a readable QR code. Custom colors are checked automatically for scannability.',
    },
    {
      icon: SunMedium,
      title: 'Environment Simulation Preview',
      description: 'Preview how your customized QR code looks in Normal, Sunlight, and Dark Room conditions. Catch visibility issues before printing or publishing.',
    },
    {
      icon: Settings,
      title: '4 Error Correction Levels',
      description: 'Choose from L (7% recovery), M (15%), Q (25%), or H (30%). The tool auto-suggests Level H when you add a logo for maximum protection against damage and overlays.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="live-preview">
      <SectionHeader
        badge="Live Preview"
        title="See Your Customizations Come to Life"
        description="Real-time preview, scannability scoring, and multi-condition validation — everything updates as you customize."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 5: Brand Templates ──────────────────────────────────────────────

function BrandTemplatesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Sparkles,
      title: 'Pre-Designed Brand Looks',
      description: 'Choose from templates like Follow Gradient (smooth color transitions), Linkus Blue (professional blue theme), and more. Each template sets dot style, finder style, colors, and effects together.',
    },
    {
      icon: Zap,
      title: 'One-Click Apply Full Style',
      description: 'Apply an entire branded style with one click — no need to adjust each setting individually. Dot shape, finder pattern, color scheme, and visual effects all change at once.',
    },
    {
      icon: ImagePlus,
      title: 'Smart Palette from Logo',
      description: 'Upload your brand logo and Smart Palette automatically extracts its colors to suggest matching QR code color schemes. Your QR code colors stay consistent with your brand identity.',
    },
    {
      icon: Layers,
      title: 'Consistent Branding Across QR Codes',
      description: 'Use the same brand template for all your QR codes to maintain a consistent visual identity. Every QR code you create looks like it belongs to your brand.',
    },
    {
      icon: Paintbrush,
      title: 'Easy to Modify After Applying',
      description: 'Brand templates set a starting point — you keep full control. Change any individual element after applying a template: swap dot styles, adjust colors, or tweak effects.',
    },
    {
      icon: Lock,
      title: 'No Sign-Up or Brand Lock-In',
      description: 'All brand templates are free to use with no account required. Switch between templates freely, mix elements from different templates, and create your own unique style.',
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="brand-templates">
      <SectionHeader
        badge="Brand Templates"
        title="Professional Looks in One Click"
        description="Pre-designed style templates for consistent branding. Apply a complete look instantly, then fine-tune to perfection."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/15">
                    <Icon className="h-6 w-6 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 6: Frame System ─────────────────────────────────────────────────

function FrameSystemSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const cards = [
    {
      icon: Frame,
      title: '25 SVG Frame Templates',
      description: 'Professional vector frames that wrap around your QR code: business card layouts, product labels, event badges, promotional banners, and more. All rendered as crisp SVG — no blur at any size.',
    },
    {
      icon: Type,
      title: 'Custom Frame Text',
      description: 'Add your name, URL, call-to-action, or any text to frame templates. Text areas are pre-positioned for optimal readability and visual balance.',
    },
    {
      icon: PenTool,
      title: 'Arc Text Along Circular Frames',
      description: 'Circular and badge frames support arc text that curves along the frame border. Perfect for logos, seals, and official-looking QR code badges.',
    },
    {
      icon: Sparkles,
      title: '26 Google Fonts Integration',
      description: 'Choose from 26 web-optimized Google Fonts for frame text. Professional typography options without needing to install any fonts locally.',
    },
    {
      icon: Palette,
      title: 'Frame Color Customization',
      description: 'Change frame background color, border color, and text color independently. Match your brand colors or create contrast for maximum visibility.',
    },
    {
      icon: Sliders,
      title: 'Frame Text Size Control',
      description: 'Adjust frame text size with a slider for perfect fit. Letter spacing control for arc text ensures even distribution along curved paths.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="frame-system">
      <SectionHeader
        badge="Frame System"
        title="Professional Frames for Every Use"
        description="25 SVG templates with custom text, Google Fonts, and arc text — turn your QR code into a complete branded piece."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <motion.div key={card.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 space-y-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/20">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 7: Export Options ───────────────────────────────────────────────

function ExportOptionsSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const features = [
    {
      icon: FileDown,
      title: '7 Export Formats',
      description: 'Export your customized QR code in any format you need — from web-ready PNG and SVG to print-ready PDF and EPS.',
      details: [
        'PNG — Universal raster, lossless quality',
        'SVG — Scalable vector, infinite resolution',
        'PDF — A4 page at up to 600DPI, print-ready',
        'JPG — Compressed for email and web',
        'WebP — 30% smaller than PNG, modern format',
        'EPS — Professional print and signage',
        'Transparent PNG — No background, overlay-ready',
      ],
      color: 'from-primary-gradient-from to-primary-gradient-to',
      lightBg: 'from-primary-gradient-from/10 to-primary-gradient-to/10',
      darkBg: 'from-primary-gradient-from/20 to-primary-gradient-to/20',
      badges: ['7 Formats', 'ZIP Download', '300DPI+'],
    },
    {
      icon: Ruler,
      title: 'DPI Control (72-600) & Scale 1x-10x',
      description: 'Set DPI from 72 (screen) to 600 (high-quality print). Scale from 1x to 10x for ultra-high resolution output up to 3840px and beyond.',
      details: [
        'DPI range: 72 (web) to 600 (professional print)',
        'Scale 1x to 10x for ultra-high resolution',
        'Automatic pixel dimension calculation from DPI + scale',
        'Size presets for common print dimensions',
        'Transparent background option at any DPI/scale',
        'Anti-alias toggle for crisp edges',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['72-600 DPI', '1x-10x Scale', 'Ultra HD'],
    },
    {
      icon: Download,
      title: 'Download All as ZIP + Print Specs',
      description: 'Download all 7 formats in a single ZIP file. Print specifications include bleed/trim marks, CMYK warnings, and safe zone indicators for professional printing.',
      details: [
        'Download All as ZIP — all 7 formats in one click',
        'Print specs: bleed area and trim marks',
        'CMYK color warning for non-printable colors',
        'Safe zone indicator to keep QR code clear of edges',
        'Animated GIF export for digital displays',
        'Custom filename with type prefix and date stamp',
      ],
      color: 'bg-primary',
      lightBg: 'from-primary/10',
      darkBg: 'from-primary/20',
      badges: ['ZIP Download', 'Print Specs', 'GIF Export'],
    },
  ];

  return (
    <SectionWrapper className="bg-background" id="export-options">
      <SectionHeader
        badge="Export Options"
        title="Professional Output for Every Need"
        description="7 formats, DPI control, scale up to 10x, print specifications, and animated GIF — export your customized QR code perfectly."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <div className="space-y-12 sm:space-y-16">
        {features.map((feature, idx) => {
          const Icon = feature.icon;
          const isEven = idx % 2 === 0;
          return (
            <motion.div
              key={feature.title}
              initial="visible"
              whileInView="visible"
              viewport={vp}
              variants={fadeUp}
              className={`flex flex-col ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-6 lg:gap-10 items-center`}
            >
              {/* Text Side */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${feature.lightBg} dark:bg-gradient-to-br ${feature.darkBg} shrink-0`}>
                    <Icon className="h-5 w-5 text-primary dark:text-foreground" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-foreground">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
                <ul className="space-y-2">
                  {feature.details.map((detail) => (
                    <li key={detail} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{detail}</span>
                    </li>
                  ))}
                </ul>
                <Badge
                  variant="outline"
                  className="mt-2 border-primary/20 dark:border-primary/30 bg-primary/10 dark:bg-primary/15 text-primary dark:text-foreground text-xs font-medium"
                >
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  100% Free — No Premium Unlock Needed
                </Badge>
              </div>
              {/* Visual Card Side */}
              <div className="flex-1 w-full max-w-md">
                <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-muted/30">
                  <CardContent className="p-8 flex flex-col items-center gap-5 text-center">
                    <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${feature.color} shadow-lg`}>
                      <Icon className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <h4 className="text-lg font-bold text-foreground">{feature.title.split('+')[0].trim()}</h4>
                    <div className="flex flex-wrap justify-center gap-2">
                      {feature.badges.map((badge) => (
                        <Badge
                          key={badge}
                          variant="secondary"
                          className="text-xs font-medium"
                        >
                          {badge}
                        </Badge>
                      ))}
                    </div>
                    <div className="w-full h-1 rounded-full bg-gradient-to-r from-muted via-muted-foreground/20 to-muted" />
                    <p className="text-xs text-muted-foreground">
                      Fully customizable — no restrictions, no paywalls
                    </p>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          );
        })}
      </div>
    </SectionWrapper>
  );
}

// ─── Section 8: Popular QR Types for Customization ───────────────────────────

function PopularTypesSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const types = [
    {
      icon: Link,
      title: 'URL / Website',
      description: 'Customize QR codes for web links with branded dot styles and colors. Perfect for business cards, flyers, and marketing materials that need a professional look.',
      count: '20+',
    },
    {
      icon: Wifi,
      title: 'WiFi',
      description: 'Style WiFi QR codes for cafes, hotels, and offices. Add your brand logo and colors so the WiFi code matches your venue decor.',
      count: '3',
    },
    {
      icon: CreditCard,
      title: 'UPI Payment',
      description: 'Customize payment QR codes with your business logo and brand colors. Frame templates add your shop name and payment instructions.',
      count: '25+',
    },
    {
      icon: User,
      title: 'vCard Contact',
      description: 'Create branded contact QR codes with professional frames. Add your photo as logo, use company colors, and include your name in the frame text.',
      count: '5+',
    },
    {
      icon: Mail,
      title: 'Email',
      description: 'Customize email QR codes with frames that show your email address. Use brand colors and dot styles that match your email signature.',
      count: '3',
    },
    {
      icon: Phone,
      title: 'Phone / SMS',
      description: 'Style phone and SMS QR codes for customer support cards. Add your company logo and a frame with your support hours.',
      count: '4',
    },
    {
      icon: MapPin,
      title: 'Google Maps',
      description: 'Customize location QR codes for real estate signs, event venues, and store fronts. Use frame templates with address text.',
      count: '5+',
    },
    {
      icon: Smartphone,
      title: 'App Store',
      description: 'Create eye-catching app download QR codes with gradient colors, your app icon as logo, and frame text saying "Download Our App".',
      count: '4',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="popular-types">
      <SectionHeader
        badge="Popular Types"
        title="Most Customized QR Code Types"
        description="The QR code types people customize most often — each one benefits from branded styling, logos, and frames."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp}
        className="grid grid-cols-1 sm:grid-cols-2 gap-6"
      >
        {types.map((type) => {
          const Icon = type.icon;
          return (
            <motion.div key={type.title} variants={staggerChild}>
              <Card className="h-full border-0 shadow-md hover:shadow-lg transition-shadow bg-card">
                <CardContent className="p-6 flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 dark:bg-primary/20 shrink-0">
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-base font-semibold text-foreground">{type.title}</h3>
                      <Badge variant="secondary" className="text-xs font-medium shrink-0">
                        {type.count} types
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{type.description}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 9: Free Features ────────────────────────────────────────────────

function FreeFeaturesSection() {
  const vp1 = useInViewViewport({ once: true, margin: '-40px' });
  const vp2 = useInViewViewport({ once: true });
  const freeItems = [
    '75 dot styles — all unlocked',
    '57 finder/eye styles — all free',
    '25 premium SVG frame templates',
    'Brand style templates — one-click apply',
    '30+ color presets + custom color pickers',
    'Gradient support (linear, radial, conic)',
    'Logo upload with smart ECC H protection',
    'Smart Palette from Logo',
    'Scannability Score (0-100%)',
    'Environment Simulator (3 conditions)',
    '7 export formats including SVG, PDF, EPS',
    'DPI control (72-600) and scale 1x-10x',
    'Download All as ZIP',
    'Animated GIF export',
    'Print specifications (bleed/trim, CMYK, safe zone)',
    'Undo/Redo history system',
    '26 Google Fonts for frame text',
    'Arc text along circular frames',
    'Session auto-save and restore',
    'QR code rotation',
  ];

  return (
    <SectionWrapper className="bg-background" id="free-features">
      <SectionHeader
        badge="100% Free"
        title="Every Customization Feature Is Free — No Exceptions"
        description="No premium tiers, no subscriptions, no credit card, no sign-up, no watermarks, no feature limits, no usage caps."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        variants={staggerContainer}
        initial="visible"
        whileInView="visible"
        viewport={vp1}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {freeItems.map((item) => (
          <motion.div key={item} variants={staggerChild}>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/10 dark:bg-primary/15 border border-primary/20 dark:border-primary/30">
              <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
              <span className="text-sm font-medium text-foreground">{item}</span>
            </div>
          </motion.div>
        ))}
      </motion.div>
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp2}
        variants={fadeUp}
        className="mt-10"
      >
        <Card className="border-0 shadow-lg bg-gradient-to-r from-primary-gradient-from to-primary-gradient-to text-white">
          <CardContent className="p-8 text-center space-y-3">
            <h3 className="text-xl sm:text-2xl font-bold">Free Forever Guarantee</h3>
            <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              This tool will never charge you. No premium tiers will ever be added. Every customization feature you see today will remain free tomorrow, next month, and forever.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Badge className="bg-white/20 text-white border-0 text-xs">No Credit Card</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Sign-Up</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Watermarks</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Limits</Badge>
              <Badge className="bg-white/20 text-white border-0 text-xs">No Expiry</Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 10: FAQ ─────────────────────────────────────────────────────────

function FAQSection() {
  const vp = useInViewViewport({ once: true, margin: '-40px' });
  const faqs = [
    {
      q: 'How do I customize QR code dots?',
      a: 'Choose from 75 dot styles including square, rounded, circle, diamond, hexagon, heart, star, and many more. Select any dot style from the Style tab in the customization panel, and your QR code updates in real-time.',
    },
    {
      q: 'What are finder patterns in a QR code?',
      a: 'Finder patterns are the three large squares in the corners of a QR code that help scanners detect and orient the code. You can customize them with 46 different styles including square, rounded, circle, diamond, leaf, and more.',
    },
    {
      q: 'How to add a logo to a QR code?',
      a: 'Upload a PNG or JPG image up to 5MB in the Logo tab. The tool automatically boosts error correction to Level H for maximum protection and adds a white background behind the logo for better scanning reliability.',
    },
    {
      q: 'What are QR code frame templates?',
      a: 'Frame templates are decorative borders that wrap around your QR code. There are 25 SVG frame templates including business card frames, label frames, badge frames, and more. You can add custom text, choose fonts from 26 Google Fonts, and customize frame colors.',
    },
    {
      q: 'How does the scannability score work?',
      a: 'The scannability score checks your customized QR code in real-time and rates it from 0% to 100%. It accounts for dot styles, colors, logo overlay, and other customizations to tell you if the QR code will still scan reliably. A green score means safe to use.',
    },
    {
      q: 'Can I use custom colors on my QR code?',
      a: 'Yes, you can choose from 30+ color presets or use custom color pickers for any color. The tool supports solid colors and gradients (linear, radial, conic). A contrast check ensures your custom colors keep the QR code scannable.',
    },
    {
      q: 'What is the smart palette feature?',
      a: 'Smart Palette automatically extracts colors from your uploaded logo and suggests matching QR code color schemes. This ensures your QR code colors stay consistent with your brand identity without manual color picking.',
    },
    {
      q: 'How to add a gradient to a QR code?',
      a: 'In the Colors section, enable gradient mode and choose from three gradient types: linear, radial, or conic. Pick your start and end colors, adjust the angle, and the QR code foreground applies the gradient in real-time.',
    },
    {
      q: 'What dot styles are available?',
      a: 'There are 75 dot styles including: square, rounded square, circle, diamond, hexagon, heart, star, cross, plus, triangle, pentagon, octagon, arrow, leaf, teardrop, and many more creative shapes. Each style updates the preview instantly.',
    },
    {
      q: 'Is QR code customization free?',
      a: 'Yes, every customization feature is completely free forever. All 75 dot styles, 57 finder styles, 150 frame templates, brand templates, color presets, logo upload, and advanced effects — all free with no premium tiers, no sign-up, and no watermarks.',
    },
    {
      q: 'Does customization affect QR code scanning?',
      a: 'Some customizations can affect scannability. The built-in scannability score (0-100%) tells you in real-time whether your customized QR code will still scan reliably. The tool also auto-boosts error correction to Level H when you add a logo for extra protection.',
    },
    {
      q: 'How to use brand templates?',
      a: 'Brand templates are pre-designed style combinations you can apply with one click. Choose from templates like Follow Gradient, Linkus Blue, and others. Each template sets dot style, finder style, colors, and effects together for a consistent branded look.',
    },
    {
      q: 'What export formats are available for customized QR codes?',
      a: 'You can export customized QR codes in 7 formats: PNG, SVG, PDF, JPG, WebP, EPS, and Transparent PNG. You can also download all formats at once as a ZIP file. DPI control from 72 to 600 and scale from 1x to 10x are available for high-resolution output.',
    },
    {
      q: 'Can I add text to my QR code frame?',
      a: 'Yes, frame templates support custom text including your name, URL, or call-to-action. Circular frames support arc text that curves along the frame. You can choose from 26 Google Fonts and customize the text color and size.',
    },
    {
      q: 'What is the environment simulator?',
      a: 'The environment simulator shows how your QR code will look in three conditions: Normal lighting, Sunlight (bright/washed out), and Dark Room (low visibility). This helps you verify your custom QR code will scan in real-world conditions.',
    },
    {
      q: 'How to control dot size and finder scale?',
      a: 'Use the Dot Size Ratio slider to adjust how large each dot appears, the Finder Scale slider to resize the three corner finder patterns, and the Gap Size control to add space between dots. All adjustments update the preview in real-time.',
    },
    {
      q: 'Can I rotate my QR code?',
      a: 'Yes, you can rotate the QR code by any angle using the rotation control. The preview updates in real-time so you can find the perfect orientation for your design.',
    },
    {
      q: 'What background patterns are available?',
      a: 'Background patterns include dots, lines, grid, crosshatch, and more. These patterns add a subtle design element behind your QR code without affecting scannability.',
    },
    {
      q: 'How to export an animated QR code GIF?',
      a: 'The animated GIF export feature creates a rotating or transitioning animation of your customized QR code. This is useful for digital displays, websites, and social media posts where you want an eye-catching animated QR code.',
    },
    {
      q: 'What print specifications are included?',
      a: 'Print specifications include bleed/trim marks, CMYK color warnings, and safe zone indicators. These ensure your customized QR code prints correctly at professional print shops with proper margins and color accuracy.',
    },
    {
      q: 'Is my data safe when customizing QR codes?',
      a: 'Yes, all QR code customization happens 100% in your browser. No data is ever uploaded to any server. Your QR code content, logo, colors, and settings never leave your device.',
    },
    {
      q: 'Can I undo and redo customizations?',
      a: 'Yes, the tool includes a full undo/redo history system. Every style change, color adjustment, and setting modification can be undone and redone, so you can experiment freely without losing your work.',
    },
  ];

  return (
    <SectionWrapper className="bg-muted/30" id="faq">
      <SectionHeader
        badge="FAQ"
        title="Frequently Asked Questions"
        description="Everything you need to know about customizing QR codes with this free tool."
        badgeColor="bg-primary/5 text-primary dark:bg-primary/10 dark:text-foreground"
      />
      <motion.div
        initial="visible"
        whileInView="visible"
        viewport={vp}
        variants={fadeUp}
        className="max-w-3xl mx-auto"
      >
        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, idx) => (
            <AccordionItem
              key={idx}
              value={`faq-${idx}`}
              className="bg-card border-0 rounded-xl shadow-sm px-6 data-[state=open]:shadow-md transition-shadow"
            >
              <AccordionTrigger className="text-left text-sm sm:text-base font-medium text-foreground hover:no-underline py-4">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </motion.div>
    </SectionWrapper>
  );
}

// ─── Section 11: Final CTA ───────────────────────────────────────────────────

function FinalCTASection() {
  const badges = [
    { icon: Lock, text: 'Zero Data Collection' },
    { icon: Globe, text: 'Works Offline' },
    { icon: Zap, text: 'No Sign-Up Needed' },
    { icon: Paintbrush, text: '61 Dot Styles' },
    { icon: Frame, text: '25 Frame Templates' },
    { icon: Shield, text: '100% Browser-Based' },
  ];

  return (
    <section id="cta" className="py-16 sm:py-20 lg:py-24 px-4 sm:px-6 bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to text-white">
      <div className="lg:px-8 xl:px-12 2xl:px-16 text-center space-y-8">
        <div className="space-y-4">
          <Badge variant="outline" className="mb-2 px-3 py-1 text-xs font-medium border-0 bg-white/20 text-white">
            Start Customizing
          </Badge>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Ready to Customize Your QR Code?
          </h2>
          <p className="text-white/70 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
            75 dot styles. 57 finder patterns. 150 frame templates. Logo upload. Gradients. All free, forever. No sign-up required.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div key={badge.text} className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 backdrop-blur-sm">
                <Icon className="h-4 w-4 text-white/70" />
                <span className="text-xs sm:text-sm font-medium text-white">{badge.text}</span>
              </div>
            );
          })}
        </div>
        <p className="text-white/40 text-xs">
          QREndless · 100% Browser-Based QR Customization · No Server Processing · Your Data Never Leaves Your Device
        </p>
      </div>
    </section>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function CustomizeLandingPage() {
  const step = useCustomizeStore((s) => s.step);
  const selectedCategoryId = useCustomizeStore((s) => s.selectedCategoryId);

  // When user is still choosing a type (category grid visible), let the
  // category grid render at natural height so ALL categories and type tags
  // are visible. The entire page scrolls together with SEO content below.
  // When they've selected a type and are entering data or downloading, give
  // the tool full viewport height for the form/preview layout and hide SEO.
  const isChoosingType = step === 'choose-type' && selectedCategoryId === null;
  const isToolActive = !isChoosingType;

  return (
    <div className="flex flex-col bg-background text-foreground">
      <div
        className={isToolActive
          ? 'h-[calc(100dvh-var(--header-height))] shrink-0 flex flex-col min-h-0'
          : 'shrink-0 flex flex-col'
        }
        data-scroll-pass
      >
        <CustomizeQRApp />
      </div>
      {isChoosingType && (
        <div className="flex-shrink-0">
          <JsonLdSchemas />
          {/* ─── SEO Hero H1 ─── Must be the first heading on the page for Google */}
          <section className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-background to-muted/30">
            <div className="lg:px-8 xl:px-12 2xl:px-16 text-center">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground mb-3">
                Customize QR Code
              </h1>
              <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
                Free QR code customizer with brand colors, logo embedding, gradient fills, custom frames, and 35+ fonts. PNG, SVG, PDF export. No sign-up.
              </p>
            </div>
          </section>
          <QRDemoImageHero currentMode="customize" />
          <HowItWorksSection />
          <StyleCustomizationSection />
          <AdvancedEffectsSection />
          <LivePreviewSection />
          <BrandTemplatesSection />
          <FrameSystemSection />
          <ExportOptionsSection />
          <PopularTypesSection />
          <FreeFeaturesSection />
          <FAQSection />
          <RelatedToolsSection currentMode="customize" />
          <FinalCTASection />
        </div>
      )}
      {isChoosingType && <PremiumFooter />}
    </div>
  );
}
