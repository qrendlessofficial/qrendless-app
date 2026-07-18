/**
 * i18n — Lightweight internationalization layer.
 *
 * Why this exists
 * ───────────────
 * The Customize QR tool (and the wider app shell) was hardcoded English.
 * For worldwide reach, this module provides a minimal key-value translation
 * system: a single dictionary per locale, a `t()` function, and a Zustand
 * store for the active locale.
 *
 * Design
 * ──────
 * - Locale stored in localStorage (`qrendless-locale`) and synced across tabs.
 * - Falls back to English (`en`) for any missing key, so adding a new locale
 *   incrementally is safe.
 * - Browser language is detected on first load; if it matches a supported
 *   locale, we use it. Otherwise English.
 *
 * Adding a locale
 * ───────────────
 * 1. Create `src/lib/locales/<code>.ts` exporting a `Record<string, string>`.
 * 2. Register it in `LOCALES` below.
 * 3. Translate the keys you care about — missing keys fall back to English.
 *
 * This is intentionally NOT a full ICU MessageFormat implementation. Strings
 * are looked up by key with simple `{name}` placeholder interpolation:
 *   t('greeting', { name: 'Sam' })  →  "Hello, Sam!"
 */

import { create } from 'zustand';
import { createAutoSave, armAutoSave, peekAutoSave } from '@/lib/auto-save';
import { logger } from '@/lib/logger';

export type LocaleCode = 'en' | 'es' | 'fr' | 'de' | 'hi' | 'zh' | 'ja' | 'pt';

type Dictionary = Record<string, string>;

// ─── English (source-of-truth — every key MUST exist here) ──────────────────
const en: Dictionary = {
  // App shell
  'app.name': 'QREndless',
  'app.tagline': 'Premium QR Code Studio',
  'nav.home': 'Home',
  'nav.generator': 'Generator',
  'nav.bulk': 'Bulk',
  'nav.customize': 'Customize',
  'nav.scanner': 'Scanner',
  'nav.decoder': 'Decoder',

  // Customize tool — step labels
  'customize.step.chooseType': 'Choose Type',
  'customize.step.enterData': 'Enter Data',
  'customize.step.download': 'Download',

  // Customize download page section labels
  'customize.download.size': 'Size',
  'customize.download.quality': 'Quality',
  'customize.download.format': 'Format',
  'customize.download.filename': 'Filename',
  'customize.download.printReady': 'Print-Ready PNG',
  'customize.download.svgVector': 'SVG Vector',

  // Quick actions
  'action.copy': 'Copy',
  'action.share': 'Share',
  'action.print': 'Print',
  'action.save': 'Save',
  'action.download': 'Download',
  'action.retry': 'Retry',

  // Preview states
  'preview.generating': 'Generating...',
  'preview.failed': 'Preview failed',
  'preview.empty.qr': 'Your QR code',
  'preview.empty.fillForm': 'Fill in the form to generate your QR code',

  // Errors
  'error.copyFailed': 'Copy failed',
  'error.downloadFailed': 'Download failed',
  'error.shareFailed': 'Share failed',
  'error.printFailed': 'Print failed',
  'error.saveFailed': 'Save failed',
  'error.previewLogo': 'Logo image failed to load. Try removing and re-uploading the logo.',

  // Common
  'common.goBack': 'Go Back',
  'common.cancel': 'Cancel',
};

// ─── Spanish ─────────────────────────────────────────────────────────────────
const es: Dictionary = {
  'app.tagline': 'Estudio de Códigos QR Premium',
  'nav.home': 'Inicio',
  'nav.generator': 'Generador',
  'nav.bulk': 'Lote',
  'nav.customize': 'Personalizar',
  'nav.scanner': 'Escáner',
  'nav.decoder': 'Decodificador',
  'customize.step.chooseType': 'Elegir Tipo',
  'customize.step.enterData': 'Ingresar Datos',
  'customize.step.download': 'Descargar',
  'customize.download.size': 'Tamaño',
  'customize.download.quality': 'Calidad',
  'customize.download.format': 'Formato',
  'customize.download.filename': 'Nombre de archivo',
  'customize.download.printReady': 'PNG Listo para Imprimir',
  'customize.download.svgVector': 'SVG Vectorial',
  'action.copy': 'Copiar',
  'action.share': 'Compartir',
  'action.print': 'Imprimir',
  'action.save': 'Guardar',
  'action.download': 'Descargar',
  'action.retry': 'Reintentar',
  'preview.generating': 'Generando...',
  'preview.failed': 'Vista previa fallida',
  'preview.empty.qr': 'Tu código QR',
  'preview.empty.fillForm': 'Completa el formulario para generar tu código QR',
  'error.copyFailed': 'Copia fallida',
  'error.downloadFailed': 'Descarga fallida',
  'error.shareFailed': 'Compartir fallido',
  'error.printFailed': 'Impresión fallida',
  'error.saveFailed': 'Guardado fallido',
  'error.previewLogo': 'No se pudo cargar el logo. Intenta quitarlo y volver a subirlo.',
  'common.goBack': 'Volver',
  'common.cancel': 'Cancelar',
};

// ─── French ──────────────────────────────────────────────────────────────────
const fr: Dictionary = {
  'app.tagline': 'Studio de Codes QR Premium',
  'nav.home': 'Accueil',
  'nav.generator': 'Générateur',
  'nav.bulk': 'Lot',
  'nav.customize': 'Personnaliser',
  'nav.scanner': 'Scanner',
  'nav.decoder': 'Décodeur',
  'customize.step.chooseType': 'Choisir le Type',
  'customize.step.enterData': 'Saisir les Données',
  'customize.step.download': 'Télécharger',
  'customize.download.size': 'Taille',
  'customize.download.quality': 'Qualité',
  'customize.download.format': 'Format',
  'customize.download.filename': 'Nom de fichier',
  'customize.download.printReady': 'PNG Prêt à Imprimer',
  'customize.download.svgVector': 'SVG Vectoriel',
  'action.copy': 'Copier',
  'action.share': 'Partager',
  'action.print': 'Imprimer',
  'action.save': 'Enregistrer',
  'action.download': 'Télécharger',
  'action.retry': 'Réessayer',
  'preview.generating': 'Génération...',
  'preview.failed': 'Aperçu échoué',
  'preview.empty.qr': 'Votre code QR',
  'preview.empty.fillForm': 'Remplissez le formulaire pour générer votre code QR',
  'error.copyFailed': 'Copie échouée',
  'error.downloadFailed': 'Téléchargement échoué',
  'error.shareFailed': 'Partage échoué',
  'error.printFailed': 'Impression échouée',
  'error.saveFailed': 'Enregistrement échoué',
  'error.previewLogo': 'Échec du chargement du logo. Essayez de le supprimer et de le retélécharger.',
  'common.goBack': 'Retour',
  'common.cancel': 'Annuler',
};

// ─── German ──────────────────────────────────────────────────────────────────
const de: Dictionary = {
  'app.tagline': 'Premium QR-Code-Studio',
  'nav.home': 'Start',
  'nav.generator': 'Generator',
  'nav.bulk': 'Massen',
  'nav.customize': 'Anpassen',
  'nav.scanner': 'Scanner',
  'nav.decoder': 'Dekodierer',
  'customize.step.chooseType': 'Typ Wählen',
  'customize.step.enterData': 'Daten Eingeben',
  'customize.step.download': 'Herunterladen',
  'customize.download.size': 'Größe',
  'customize.download.quality': 'Qualität',
  'customize.download.format': 'Format',
  'customize.download.filename': 'Dateiname',
  'customize.download.printReady': 'Druckfertiges PNG',
  'customize.download.svgVector': 'SVG-Vektor',
  'action.copy': 'Kopieren',
  'action.share': 'Teilen',
  'action.print': 'Drucken',
  'action.save': 'Speichern',
  'action.download': 'Herunterladen',
  'action.retry': 'Erneut versuchen',
  'preview.generating': 'Wird generiert...',
  'preview.failed': 'Vorschau fehlgeschlagen',
  'preview.empty.qr': 'Ihr QR-Code',
  'preview.empty.fillForm': 'Füllen Sie das Formular aus, um Ihren QR-Code zu generieren',
  'error.copyFailed': 'Kopieren fehlgeschlagen',
  'error.downloadFailed': 'Download fehlgeschlagen',
  'error.shareFailed': 'Teilen fehlgeschlagen',
  'error.printFailed': 'Drucken fehlgeschlagen',
  'error.saveFailed': 'Speichern fehlgeschlagen',
  'error.previewLogo': 'Logo konnte nicht geladen werden. Versuchen Sie, das Logo zu entfernen und erneut hochzuladen.',
  'common.goBack': 'Zurück',
  'common.cancel': 'Abbrechen',
};

// ─── Hindi ───────────────────────────────────────────────────────────────────
const hi: Dictionary = {
  'app.tagline': 'प्रीमियम क्यूआर कोड स्टूडियो',
  'nav.home': 'होम',
  'nav.generator': 'जनरेटर',
  'nav.bulk': 'बल्क',
  'nav.customize': 'कस्टमाइज़',
  'nav.scanner': 'स्कैनर',
  'nav.decoder': 'डिकोडर',
  'customize.step.chooseType': 'प्रकार चुनें',
  'customize.step.enterData': 'डेटा दर्ज करें',
  'customize.step.download': 'डाउनलोड',
  'customize.download.size': 'आकार',
  'customize.download.quality': 'गुणवत्ता',
  'customize.download.format': 'प्रारूप',
  'customize.download.filename': 'फ़ाइल नाम',
  'customize.download.printReady': 'प्रिंट-तैयार PNG',
  'customize.download.svgVector': 'SVG वेक्टर',
  'action.copy': 'कॉपी',
  'action.share': 'शेयर',
  'action.print': 'प्रिंट',
  'action.save': 'सहेजें',
  'action.download': 'डाउनलोड',
  'action.retry': 'पुनः प्रयास',
  'preview.generating': 'जनरेट हो रहा है...',
  'preview.failed': 'पूर्वावलोकन विफल',
  'preview.empty.qr': 'आपका क्यूआर कोड',
  'preview.empty.fillForm': 'अपना क्यूआर कोड जनरेट करने के लिए फ़ॉर्म भरें',
  'error.copyFailed': 'कॉपी विफल',
  'error.downloadFailed': 'डाउनलोड विफल',
  'error.shareFailed': 'शेयर विफल',
  'error.printFailed': 'प्रिंट विफल',
  'error.saveFailed': 'सहेजना विफल',
  'error.previewLogo': 'लोगो लोड करने में विफल। लोगो हटाकर फिर से अपलोड करने का प्रयास करें।',
  'common.goBack': 'वापस जाएं',
  'common.cancel': 'रद्द करें',
};

// ─── Chinese (Simplified) ────────────────────────────────────────────────────
const zh: Dictionary = {
  'app.tagline': '高级二维码工作室',
  'nav.home': '首页',
  'nav.generator': '生成器',
  'nav.bulk': '批量',
  'nav.customize': '自定义',
  'nav.scanner': '扫描器',
  'nav.decoder': '解码器',
  'customize.step.chooseType': '选择类型',
  'customize.step.enterData': '输入数据',
  'customize.step.download': '下载',
  'customize.download.size': '尺寸',
  'customize.download.quality': '质量',
  'customize.download.format': '格式',
  'customize.download.filename': '文件名',
  'customize.download.printReady': '印刷级 PNG',
  'customize.download.svgVector': 'SVG 矢量',
  'action.copy': '复制',
  'action.share': '分享',
  'action.print': '打印',
  'action.save': '保存',
  'action.download': '下载',
  'action.retry': '重试',
  'preview.generating': '生成中...',
  'preview.failed': '预览失败',
  'preview.empty.qr': '您的二维码',
  'preview.empty.fillForm': '填写表单以生成您的二维码',
  'error.copyFailed': '复制失败',
  'error.downloadFailed': '下载失败',
  'error.shareFailed': '分享失败',
  'error.printFailed': '打印失败',
  'error.saveFailed': '保存失败',
  'error.previewLogo': 'Logo 加载失败。请尝试移除并重新上传 Logo。',
  'common.goBack': '返回',
  'common.cancel': '取消',
};

// ─── Japanese ────────────────────────────────────────────────────────────────
const ja: Dictionary = {
  'app.tagline': 'プレミアムQRコードスタジオ',
  'nav.home': 'ホーム',
  'nav.generator': 'ジェネレータ',
  'nav.bulk': '一括',
  'nav.customize': 'カスタマイズ',
  'nav.scanner': 'スキャナー',
  'nav.decoder': 'デコーダー',
  'customize.step.chooseType': 'タイプ選択',
  'customize.step.enterData': 'データ入力',
  'customize.step.download': 'ダウンロード',
  'customize.download.size': 'サイズ',
  'customize.download.quality': '品質',
  'customize.download.format': '形式',
  'customize.download.filename': 'ファイル名',
  'customize.download.printReady': '印刷用PNG',
  'customize.download.svgVector': 'SVGベクター',
  'action.copy': 'コピー',
  'action.share': '共有',
  'action.print': '印刷',
  'action.save': '保存',
  'action.download': 'ダウンロード',
  'action.retry': '再試行',
  'preview.generating': '生成中...',
  'preview.failed': 'プレビュー失敗',
  'preview.empty.qr': 'あなたのQRコード',
  'preview.empty.fillForm': 'QRコードを生成するにはフォームに入力してください',
  'error.copyFailed': 'コピー失敗',
  'error.downloadFailed': 'ダウンロード失敗',
  'error.shareFailed': '共有失敗',
  'error.printFailed': '印刷失敗',
  'error.saveFailed': '保存失敗',
  'error.previewLogo': 'ロゴの読み込みに失敗しました。ロゴを削除して再アップロードしてみてください。',
  'common.goBack': '戻る',
  'common.cancel': 'キャンセル',
};

// ─── Portuguese (Brazilian) ──────────────────────────────────────────────────
const pt: Dictionary = {
  'app.tagline': 'Estúdio Premium de Códigos QR',
  'nav.home': 'Início',
  'nav.generator': 'Gerador',
  'nav.bulk': 'Lote',
  'nav.customize': 'Personalizar',
  'nav.scanner': 'Scanner',
  'nav.decoder': 'Decodificador',
  'customize.step.chooseType': 'Escolher Tipo',
  'customize.step.enterData': 'Inserir Dados',
  'customize.step.download': 'Baixar',
  'customize.download.size': 'Tamanho',
  'customize.download.quality': 'Qualidade',
  'customize.download.format': 'Formato',
  'customize.download.filename': 'Nome do arquivo',
  'customize.download.printReady': 'PNG Pronto para Impressão',
  'customize.download.svgVector': 'SVG Vetorial',
  'action.copy': 'Copiar',
  'action.share': 'Compartilhar',
  'action.print': 'Imprimir',
  'action.save': 'Salvar',
  'action.download': 'Baixar',
  'action.retry': 'Tentar novamente',
  'preview.generating': 'Gerando...',
  'preview.failed': 'Falha na pré-visualização',
  'preview.empty.qr': 'Seu código QR',
  'preview.empty.fillForm': 'Preencha o formulário para gerar seu código QR',
  'error.copyFailed': 'Falha ao copiar',
  'error.downloadFailed': 'Falha no download',
  'error.shareFailed': 'Falha ao compartilhar',
  'error.printFailed': 'Falha ao imprimir',
  'error.saveFailed': 'Falha ao salvar',
  'error.previewLogo': 'Falha ao carregar o logotipo. Tente remover e reenviar o logotipo.',
  'common.goBack': 'Voltar',
  'common.cancel': 'Cancelar',
};

export const LOCALES: Record<LocaleCode, { name: string; dict: Dictionary }> = {
  en: { name: 'English', dict: en },
  es: { name: 'Español', dict: es },
  fr: { name: 'Français', dict: fr },
  de: { name: 'Deutsch', dict: de },
  hi: { name: 'हिन्दी', dict: hi },
  zh: { name: '中文', dict: zh },
  ja: { name: '日本語', dict: ja },
  pt: { name: 'Português', dict: pt },
};

// ─── Locale Store ────────────────────────────────────────────────────────────
const AUTOSAVE_KEY = 'qrendless-autosave-locale';
const LEGACY_KEY = 'qrendless-locale';

function detectInitialLocale(): LocaleCode {
  // Server-side render: default to English.
  if (typeof window === 'undefined') return 'en';

  // 1. Explicit user preference wins — check auto-save draft.
  try {
    const peek = peekAutoSave(AUTOSAVE_KEY);
    if (peek.hasData) {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const state: Record<string, unknown> =
          parsed.v && parsed.state && typeof parsed.state === 'object'
            ? parsed.state
            : parsed;
        const saved = state.locale as LocaleCode | undefined;
        if (saved && LOCALES[saved]) return saved;
      }
    }
    // Backward compat: if no auto-save data, check the legacy key.
    const legacy = localStorage.getItem(LEGACY_KEY) as LocaleCode | null;
    if (legacy && LOCALES[legacy]) return legacy;
  } catch (err) {
    // localStorage may be disabled (private mode, cookies blocked) — fall through.
    logger.warn('i18n', 'Failed to read saved locale from localStorage', err);
  }

  // 2. Browser language.
  const nav = navigator.language?.toLowerCase() || '';
  const prefix = nav.split('-')[0] as LocaleCode;
  if (LOCALES[prefix]) return prefix;

  // 3. Default.
  return 'en';
}

interface I18nState {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
}

export const useI18n = create<I18nState>((set) => ({
  locale: detectInitialLocale(),
  setLocale: (locale) => {
    set({ locale });
  },
}));

createAutoSave(useI18n, AUTOSAVE_KEY);
// Arm auto-save since detectInitialLocale may have already read from saved data.
armAutoSave(AUTOSAVE_KEY);

// ─── Translation Function ────────────────────────────────────────────────────
/**
 * Translate a key with optional {placeholder} interpolation.
 * Falls back to English if the key is missing in the active locale, then to
 * the key itself if also missing from English (defensive — shouldn't happen).
 *
 * Usage:
 *   const t = useT();
 *   t('nav.customize')
 *   t('preview.empty.fillForm')
 */
export function translate(
  locale: LocaleCode,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = LOCALES[locale]?.dict ?? en;
  let str = dict[key] ?? en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return str;
}
