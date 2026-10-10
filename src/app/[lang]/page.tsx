/**
 * Translated Homepage — Multi-language landing page (/de/, /es/, /ja/, etc.)
 *
 * ARCHITECTURE:
 * - Server component (pre-rendered at build time)
 * - Uses dictionary JSON for translated strings
 * - hreflang generated dynamically from config (25 languages)
 * - Language switcher in header
 * - ZERO English modifications — this is a SEPARATE page
 *
 * 25 LANGUAGES (Arabic removed — all LTR):
 * Phase 1: de, es, fr, it, pt, ja, ru, ko, zh, nl, hi
 * Phase 2: zh-TW, id, pl, tr, sv, uk, vi, th, ms, el, bg, ca, sw
 */

import type { Metadata } from 'next';
import { LOCALES, BASE_URL, generateHreflang } from '@/i18n/config';
import { getDictionary } from '@/i18n/get-dictionary';
import { LanguageSwitcher } from '@/i18n/LanguageSwitcher';
import type { Locale } from '@/i18n/config';
import { FileImage, Settings2, Download, Globe } from 'lucide-react';

// Pre-render for all non-English languages (inherited from [lang] layout)
export function generateStaticParams() {
  return LOCALES.filter(l => l.code !== 'en').map(l => ({ lang: l.code }));
}

// SEO metadata with hreflang for ALL 25 languages (dynamically generated)
export async function generateMetadata({ params }: { params: { lang: string } }): Promise<Metadata> {
  const dict = await getDictionary(params.lang as Locale);

  return {
    title: `${dict['site.name']} — ${dict['site.tagline']}`,
    description: dict['site.tagline'],
    alternates: {
      canonical: `${BASE_URL}/${params.lang}/`,
      // generateHreflang('') generates ALL 25 languages + x-default
      languages: generateHreflang(''),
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
  const localeConfig = LOCALES.find(l => l.code === lang) || LOCALES[0];

  // Translated hero text (from dictionary or fallback per language)
  const heroTexts: Record<string, string> = {
    de: '70+ kostenlose browserbasierte Werkzeuge. QR-Codes, Barcodes, Bildbearbeitung, Rechner und mehr. Keine Anmeldung, kein Upload, 100% privat.',
    es: '70+ herramientas gratuitas basadas en navegador. Códigos QR, códigos de barras, edición de imágenes, calculadoras y más. Sin registro, sin carga, 100% privado.',
    fr: "70+ outils gratuits basés sur navigateur. Codes QR, codes-barres, édition d'images, calculatrices et plus. Sans inscription, sans téléchargement, 100% privé.",
    it: '70+ strumenti gratuiti basati su browser. Codici QR, codici a barre, modifica immagini, calcolatori e altro. Senza registrazione, senza upload, 100% privato.',
    pt: '70+ ferramentas gratuitas baseadas em navegador. Códigos QR, códigos de barras, edição de imagens, calculadoras e mais. Sem registro, sem upload, 100% privado.',
    ja: '70以上の無料ブラウザベースツール。QRコード、バーコード、画像編集、電卓など。登録不要、アップロード不要、100%プライベート。',
    ru: '70+ бесплатных браузерных инструментов. QR-коды, штрих-коды, обработка изображений, калькуляторы и многое другое. Без регистрации, без загрузки, 100% конфиденциально.',
    ko: '70개 이상의 무료 브라우저 기반 도구. QR 코드, 바코드, 이미지 편집, 계산기 등. 가입 불필요, 업로드 불필요, 100% 프라이빗.',
    zh: '70+ 免费基于浏览器的工具。QR码、条形码、图像编辑、计算器等。无需注册，无需上传，100%私密。',
    nl: '70+ gratis browsergebaseerde tools. QR-codes, barcodes, beeldbewerking, rekenmachines en meer. Geen registratie, geen upload, 100% privé.',
    hi: '70+ मुफ्त ब्राउज़र-आधारित उपकरण। QR कोड, बारकोड, छवि संपादन, कैलकुलेटर और बहुत कुछ। पंजीकरण नहीं, अपलोड नहीं, 100% निजी।',
    'zh-TW': '70+ 免費基於瀏覽器的工具。QR碼、條碼、影像編輯、計算機等。無需註冊，無需上傳，100%私密。',
    id: '70+ alat gratis berbasis browser. Kode QR, barcode, edit gambar, kalkulator, dan lainnya. Tanpa registrasi, tanpa unggah, 100% privat.',
    pl: '70+ darmowych narzędzi opartych na przeglądarce. Kody QR, kody kreskowe, edycja obrazów, kalkulatory i więcej. Bez rejestracji, bez przesyłania, 100% prywatne.',
    tr: "70+ tarayıcı tabanlı ücretsiz araç. QR kodları, barkodlar, görüntü düzenleme, hesap makineleri ve daha fazlası. Kayıt yok, yükleme yok, %100 özel.",
    sv: '70+ gratis webbläsarbaserade verktyg. QR-koder, streckkoder, bildredigering, kalkylatorer och mer. Ingen registrering, ingen uppladdning, 100% privat.',
    uk: '70+ безкоштовних інструментів на базі браузера. QR-коди, штрих-коди, редагування зображень, калькулятори та інше. Без реєстрації, без завантаження, 100% приватно.',
    vi: '70+ công cụ miễn phí dựa trên trình duyệt. Mã QR, mã vạch, chỉnh sửa hình ảnh, máy tính và hơn thế nữa. Không cần đăng ký, không tải lên, 100% riêng tư.',
    th: '70+ เครื่องมือฟรีบนเบราว์เซอร์ รหัส QR บาร์โค้ด แก้ไขรูปภาพ เครื่องคิดเลข และอื่นๆ ไม่ต้องสมัคร ไม่ต้องอัปโหลด 100% เป็นส่วนตัว',
    ms: '70+ alat percuma berasaskan pelayar. Kod QR, kod bar, penyuntingan imej, kalkulator dan lain-lain. Tanpa pendaftaran, tanpa muat naik, 100% peribadi.',
    el: '70+ δωρεάν εργαλεία που βασίζονται στον περιηγητή. Κωδικοί QR, γραμμωτοί κωδικοί, επεξεργασία εικόνων, αριθμομηχανές και άλλα. Χωρίς εγγραφή, χωρίς μεταφόρτωση, 100% ιδιωτικό.',
    bg: '70+ безплатни инструменти, базирани в браузър. QR кодове, баркодове, редактиране на изображения, калкулатори и други. Без регистрация, без качване, 100% поверително.',
    ca: '70+ eines gratuïtes basades en navegador. Codi QR, codis de barres, edició d\'imatges, calculadores i més. Sense registre, sense pujar, 100% privat.',
    sw: 'Zaidi ya zana 70 za bure zinazotumia vivinjari. Misimbo ya QR, misimbo ya wembe, uhariri wa picha, vikokotoi na zaidi. Bila usajili, bila kupakia, faragha 100%.',
  };

  // Translated "Popular Tools" heading
  const popularHeading: Record<string, string> = {
    de: 'Beliebte Werkzeuge', es: 'Herramientas populares', fr: 'Outils populaires',
    it: 'Strumenti popolari', pt: 'Ferramentas populares', ja: '人気ツール',
    ru: 'Популярные инструменты', ko: '인기 도구', zh: '热门工具',
    nl: 'Populaire tools', hi: 'लोकप्रिय उपकरण', 'zh-TW': '熱門工具',
    id: 'Alat populer', pl: 'Popularne narzędzia', tr: 'Popüler araçlar',
    sv: 'Populära verktyg', uk: 'Популярні інструменти', vi: 'Công cụ phổ biến',
    th: 'เครื่องมือยอดนิยม', ms: 'Alat popular', el: 'Δημοφαλή εργαλεία',
    bg: 'Популярни инструменти', ca: 'Eines populars', sw: 'Zana maarufu',
  };

  // Tool labels per language
  const toolLabels = {
    resizer: { de: 'Bildgröße ändern', es: 'Cambiar tamaño', fr: 'Redimensionner', it: 'Ridimensiona', pt: 'Redimensionar', ja: '画像リサイズ', ru: 'Изменить размер', ko: '이미지 크기조정', zh: '调整大小', nl: 'Afbeelding wijzigen', hi: 'छवि आकार', 'zh-TW': '調整大小', id: 'Ubah ukuran', pl: 'Zmień rozmiar', tr: 'Yeniden boyutlandır', sv: 'Ändra storlek', uk: 'Змінити розмір', vi: 'Thay đổi kích thước', th: 'ปรับขนาด', ms: 'Ubah saiz', el: 'Αλλαγή μεγέθους', bg: 'Промени размера', ca: 'Canviar mida', sw: 'Badilisha ukubwa' },
    qr: { de: 'QR-Generator', es: 'Generador QR', fr: 'Générateur QR', it: 'Generatore QR', pt: 'Gerador QR', ja: 'QR作成', ru: 'QR-генератор', ko: 'QR 생성기', zh: 'QR生成器', nl: 'QR-generator', hi: 'QR जनरेटर', 'zh-TW': 'QR產生器', id: 'Generator QR', pl: 'Generator QR', tr: 'QR üreteci', sv: 'QR-generator', uk: 'QR-генератор', vi: 'Tạo mã QR', th: 'สร้าง QR', ms: 'Penjana QR', el: 'Γεννήτρια QR', bg: 'Генератор QR', ca: 'Generador QR', sw: 'Kijenishi QR' },
    barcode: { de: 'Barcode-Generator', es: 'Generador de código', fr: 'Générateur de code', it: 'Generatore di codice', pt: 'Gerador de código', ja: 'バーコード作成', ru: 'Генератор штрих-кода', ko: '바코드 생성기', zh: '条形码生成器', nl: 'Barcode-generator', hi: 'बारकोड जनरेटर', 'zh-TW': '條碼產生器', id: 'Generator barcode', pl: 'Generator kodów kreskowych', tr: 'Barkod üreteci', sv: 'Streckkodsgenerator', uk: 'Генератор штрих-коду', vi: 'Tạo mã vạch', th: 'สร้างบาร์โค้ด', ms: 'Penjana kod bar', el: 'Γεννήτρια γραμμοκώδικου', bg: 'Генератор баркод', ca: 'Generador de codi', sw: 'Kijenishi msimbo' },
    cropper: { de: 'Bild zuschneiden', es: 'Recortar imagen', fr: 'Recadrer image', it: 'Ritaglia immagine', pt: 'Recortar imagem', ja: '画像切り抜き', ru: 'Обрезать изображение', ko: '이미지 자르기', zh: '裁剪图片', nl: 'Afbeelding bijsnijden', hi: 'छवि क्रॉप', 'zh-TW': '裁剪圖片', id: 'Pangkas gambar', pl: 'Przytnij obraz', tr: 'Görüntüyü kırp', sv: 'Beskär bild', uk: 'Обрізати зображення', vi: 'Cắt hình ảnh', th: 'ครอปภาพ', ms: 'Pangkas imej', el: 'Περικοπή εικόνας', bg: 'Изрежи изображение', ca: 'Retallar imatge', sw: 'Punguza picha' },
  };

  const langCode = lang as keyof typeof toolLabels.resizer;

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
            {heroTexts[langCode] || heroTexts.en}
          </p>
        </div>
      </section>

      {/* Quick Links to Tools */}
      <section className="py-8 sm:py-12">
        <div className="max-w-4xl mx-auto px-4">
          <h2 className="text-lg sm:text-2xl font-bold text-center mb-6">
            {popularHeading[langCode] || 'Popular Tools'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { href: `/image-resizer/`, icon: FileImage, label: toolLabels.resizer[langCode] || 'Image Resizer' },
              { href: `/qr-generator/`, icon: Settings2, label: toolLabels.qr[langCode] || 'QR Generator' },
              { href: `/barcode-generator/`, icon: Download, label: toolLabels.barcode[langCode] || 'Barcode Generator' },
              { href: `/image-cropper/`, icon: Globe, label: toolLabels.cropper[langCode] || 'Image Cropper' },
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
