/**
 * Translated Homepage — German (/de/)
 *
 * This is a SAMPLE translated page to verify the i18n architecture works.
 * The same structure will be replicated for: es, ja, fr, pt, hi, ar
 *
 * ARCHITECTURE:
 * - Server component (pre-rendered at build time)
 * - Uses dictionary JSON for translated strings
 * - Includes hreflang tags for all 8 languages
 * - Language switcher in header
 * - ZERO English modifications — this is a SEPARATE page
 */

import type { Metadata } from 'next';
import { LOCALES, BASE_URL } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import type { Locale } from '@/i18n/config';
import { FileImage, Settings2, Download, Globe } from 'lucide-react';

// Pre-render for all non-English languages (inherited from [lang] layout)
export function generateStaticParams() {
  return LOCALES.filter(l => l.code !== 'en').map(l => ({ lang: l.code }));
}

// SEO metadata with hreflang for all languages
export async function generateMetadata({ params }: { params: { lang: string } }): Promise<Metadata> {
  const dict = await getDictionary(params.lang as Locale);

  return {
    title: `${dict['site.name']} — ${dict['site.tagline']}`,
    description: 'Kostenlose Online-Werkzeuge: QR-Code-Generator, Bild-Resizer, Barcode-Generator und mehr. 100% browserbasiert, keine Anmeldung, kein Wasserzeichen.',
    alternates: {
      canonical: `${BASE_URL}/${params.lang}/`,
      languages: {
        'en': `${BASE_URL}/`,
        'de': `${BASE_URL}/de/`,
        'es': `${BASE_URL}/es/`,
        'ja': `${BASE_URL}/ja/`,
        'fr': `${BASE_URL}/fr/`,
        'pt': `${BASE_URL}/pt/`,
        'hi': `${BASE_URL}/hi/`,
        'ar': `${BASE_URL}/ar/`,
        'x-default': `${BASE_URL}/`,
      },
    },
    openGraph: {
      locale: params.lang,
      alternateLocale: LOCALES.map(l => l.htmlLang),
    },
  };
}

export default async function TranslatedHomepage({ params }: { params: { lang: string } }) {
  const lang = params.lang as Locale;
  const dict = await getDictionary(lang);

  return (
    <main className="flex-1">
      {/* Language Switcher */}
      <div className="flex justify-end px-4 py-2">
        <LanguageSwitcher currentLang={lang} />
      </div>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-gradient-from via-primary-gradient-via to-primary-gradient-to py-12 sm:py-20 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white mb-3">
            {dict['site.name']} — {dict['site.tagline']}
          </h1>
          <p className="text-sm sm:text-lg text-white/70 mb-4">
            {lang === 'de' && '70+ kostenlose browserbasierte Werkzeuge. QR-Codes, Barcodes, Bildbearbeitung, Rechner und mehr. Keine Anmeldung, kein Upload, 100% privat.'}
            {lang === 'es' && '70+ herramientas gratuitas basadas en navegador. Códigos QR, códigos de barras, edición de imágenes, calculadoras y más. Sin registro, sin carga, 100% privado.'}
            {lang === 'fr' && '70+ outils gratuits basés sur navigateur. Codes QR, codes-barres, édition d\'images, calculatrices et plus. Sans inscription, sans téléchargement, 100% privé.'}
            {lang === 'ja' && '70以上の無料ブラウザベースツール。QRコード、バーコード、画像編集、電卓など。登録不要、アップロード不要、100%プライベート。'}
            {lang === 'pt' && '70+ ferramentas gratuitas baseadas em navegador. Códigos QR, códigos de barras, edição de imagens, calculadoras e mais. Sem registro, sem upload, 100% privado.'}
            {lang === 'hi' && '70+ मुफ्त ब्राउज़र-आधारित उपकरण। QR कोड, बारकोड, छवि संपादन, कैलकुलेटर और बहुत कुछ। पंजीकरण नहीं, अपलोड नहीं, 100% निजी।'}
            {lang === 'ar' && 'أكثر من 70 أداة مجانية تعمل في المتصفح. أكواد QR، أكواد شريطية، تحرير الصور، حاسبات والمزيد. بدون تسجيل، بدون رفع، خصوصية 100%.'}
          </p>
        </div>
      </section>

      {/* Quick Links to Translated Tools */}
      <section className="py-8 sm:py-12">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-lg sm:text-2xl font-bold text-center mb-6">
            {lang === 'de' && 'Beliebte Werkzeuge'}
            {lang === 'es' && 'Herramientas populares'}
            {lang === 'fr' && 'Outils populaires'}
            {lang === 'ja' && '人気ツール'}
            {lang === 'pt' && 'Ferramentas populares'}
            {lang === 'hi' && 'लोकप्रिय उपकरण'}
            {lang === 'ar' && 'أدوات شائعة'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { href: `/image-resizer/`, icon: FileImage, label: lang === 'de' ? 'Bildgröße ändern' : lang === 'es' ? 'Cambiar tamaño' : lang === 'fr' ? 'Redimensionner' : lang === 'ja' ? '画像リサイズ' : lang === 'pt' ? 'Redimensionar' : lang === 'hi' ? 'छवि आकार' : 'تغيير حجم' },
              { href: `/qr-generator/`, icon: Settings2, label: lang === 'de' ? 'QR-Generator' : lang === 'es' ? 'Generador QR' : lang === 'fr' ? 'Générateur QR' : lang === 'ja' ? 'QR作成' : lang === 'pt' ? 'Gerador QR' : lang === 'hi' ? 'QR जनरेटर' : 'مولد QR' },
              { href: `/barcode-generator/`, icon: Download, label: lang === 'de' ? 'Barcode-Generator' : lang === 'es' ? 'Generador de código' : lang === 'fr' ? 'Générateur de code' : lang === 'ja' ? 'バーコード作成' : lang === 'pt' ? 'Gerador de código' : lang === 'hi' ? 'बारकोड जनरेटर' : 'مولد باركود' },
              { href: `/image-cropper/`, icon: Globe, label: lang === 'de' ? 'Bild zuschneiden' : lang === 'es' ? 'Recortar imagen' : lang === 'fr' ? 'Recadrer image' : lang === 'ja' ? '画像切り抜き' : lang === 'pt' ? 'Recortar imagem' : lang === 'hi' ? 'छवि क्रॉप' : 'قص الصورة' },
            ].map(tool => {
              const Icon = tool.icon;
              return (
                <a
                  key={tool.href}
                  href={tool.href}
                  className="group flex flex-col items-center gap-2 p-4 rounded-xl border border-border/40 hover:border-primary/40 hover:shadow-md transition-all no-underline"
                >
                  <Icon className="h-8 w-8 text-primary group-hover:scale-110 transition-transform" />
                  <span className="text-xs sm:text-sm font-semibold text-foreground text-center">{tool.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
