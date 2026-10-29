'use client';

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCustomizeStore } from '@/lib/customize-store';
import { getTypeById } from '@/lib/qr-types';
import type { FormField } from '@/lib/qr-types';
import { generateCustomQR, isSvgTemplateFrame } from '@/lib/qr-custom-renderer';
import type { CustomQROptions } from '@/lib/qr-custom-renderer';
import { QR_FRAME_TEMPLATES } from '@/lib/qr-frame-templates';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Sparkles,
  Loader2,
  Eye,
  EyeOff,
  ArrowLeft,
  Upload,
  CheckCircle2,
  ChevronDown,
  Code2,
  RotateCcw,
  AlertTriangle,
} from '@/components/shared/sprite-icons';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { logger } from '@/lib/logger';

// ─── Validation ──────────────────────────────────────────────────────────────

interface FieldError {
  [fieldName: string]: string | null;
}

function validateField(field: FormField, value: string): string | null {
  if (field.required && !value.trim()) {
    return `${field.label} is required`;
  }

  if (!value.trim()) return null; // Non-required empty fields are valid

  switch (field.type) {
    case 'email': {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) return 'Please enter a valid email address';
      break;
    }
    case 'url': {
      try {
        new URL(value.startsWith('http') ? value : `https://${value}`);
      } catch {
        return 'Please enter a valid URL';
      }
      break;
    }
    case 'tel': {
      const telRegex = /^[+]?[\d\s()-]{7,20}$/;
      if (!telRegex.test(value)) return 'Please enter a valid phone number';
      break;
    }
    case 'number': {
      const num = Number(value);
      if (isNaN(num)) return 'Please enter a valid number';
      if (field.min !== undefined && num < field.min) return `Minimum value is ${field.min}`;
      if (field.max !== undefined && num > field.max) return `Maximum value is ${field.max}`;
      break;
    }
    case 'checkbox': {
      if (field.required && value !== 'true') return `${field.label} must be checked`;
      break;
    }
    case 'color': {
      if (value && !/^#[0-9a-fA-F]{3,8}$/.test(value)) return 'Please enter a valid color';
      break;
    }
    case 'range': {
      const num = Number(value);
      if (isNaN(num)) return 'Please enter a valid number';
      if (field.min !== undefined && num < field.min) return `Minimum value is ${field.min}`;
      if (field.max !== undefined && num > field.max) return `Maximum value is ${field.max}`;
      break;
    }
  }

  if (field.maxLength && value.length > field.maxLength) {
    return `Maximum ${field.maxLength} characters`;
  }

  if (field.pattern) {
    const regex = new RegExp(field.pattern);
    if (!regex.test(value)) return `Invalid format`;
  }

  return null;
}

// ─── Section Grouping Helper ─────────────────────────────────────────────────

interface SectionGroup {
  name: string;
  fields: FormField[];
}

function groupFieldsBySection(fields: FormField[]): SectionGroup[] {
  const sectionMap = new Map<string, FormField[]>();
  const sectionOrder: string[] = [];

  for (const field of fields) {
    const sectionName = field.section || '';
    if (!sectionMap.has(sectionName)) {
      sectionMap.set(sectionName, []);
      sectionOrder.push(sectionName);
    }
    sectionMap.get(sectionName)!.push(field);
  }

  return sectionOrder.map((name) => ({
    name,
    fields: sectionMap.get(name)!,
  }));
}

// ─── Shake Animation Variants ────────────────────────────────────────────────

const shakeVariants = {
  shake: {
    x: [0, -6, 6, -4, 4, -2, 2, 0],
    transition: { duration: 0.4 },
  },
  stable: { x: 0 },
};

// ─── Field Component ─────────────────────────────────────────────────────────

function FormFieldRenderer({
  field,
  value,
  error,
  isValid,
  onChange,
  onBlur,
}: {
  field: FormField;
  value: string;
  error: string | null;
  isValid: boolean;
  onChange: (name: string, value: string) => void;
  onBlur: (name: string) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);

  const inputClasses = `h-12 sm:h-10 rounded-lg text-base sm:text-sm transition-all duration-200 ${
    error
      ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20'
      : isValid
        ? 'border-green-500/50 focus-visible:border-green-500 focus-visible:ring-green-500/20'
        : 'focus-visible:border-primary focus-visible:ring-primary/20'
  }`;

  const renderInput = () => {
    switch (field.type) {
      case 'textarea':
        return (
          <div className="relative">
            <Textarea
              id={field.name}
              placeholder={field.placeholder}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              maxLength={field.maxLength}
              className={`min-h-[120px] sm:min-h-24 rounded-lg text-base sm:text-sm transition-all duration-200 resize-y ${
                error
                  ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20'
                  : isValid
                    ? 'border-green-500/50 focus-visible:border-green-500 focus-visible:ring-green-500/20'
                    : 'focus-visible:border-primary focus-visible:ring-primary/20'
              }`}
              aria-invalid={!!error}
            />
            {isValid && !error && (
              <CheckCircle2 className="absolute right-3 top-3 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      case 'select':
        return (
          <div className="relative">
            <Select
              value={value || field.defaultValue || ''}
              onValueChange={(val) => onChange(field.name, val)}
            >
              <SelectTrigger
                className={`w-full h-12 sm:h-10 rounded-lg text-base sm:text-sm ${inputClasses}`}
                aria-invalid={!!error}
              >
                <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isValid && !error && value && (
              <CheckCircle2 className="absolute right-10 top-3.5 h-4 w-4 text-green-500 pointer-events-none" />
            )}
          </div>
        );

      case 'checkbox':
        return (
          <div className="flex items-center gap-3 min-h-[48px]">
            <Checkbox
              id={field.name}
              checked={value === 'true'}
              onCheckedChange={(checked) =>
                onChange(field.name, checked ? 'true' : 'false')
              }
              className="h-5 w-5 sm:h-6 sm:w-6 rounded"
            />
            <Label htmlFor={field.name} className="text-[14px] sm:text-[15px] font-normal cursor-pointer leading-snug">
              {field.placeholder || field.label}
            </Label>
          </div>
        );

      case 'file':
        return (
          <div
            className={`border-2 border-dashed rounded-lg p-6 sm:p-6 min-h-[100px] text-center cursor-pointer transition-colors duration-200 hover:border-primary/40 hover:bg-primary/5/50 dark:hover:bg-primary/20 flex flex-col items-center justify-center ${
              error ? 'border-red-500' : 'border-muted-foreground/25'
            }`}
            onClick={() => {
              const input = document.createElement('input');
              input.type = 'file';
              input.onchange = (e) => {
                const file = (e.target as HTMLInputElement).files?.[0];
                if (file) onChange(field.name, file.name);
              };
              input.click();
            }}
          >
            <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {value ? value : field.placeholder || 'Click to upload a file'}
            </p>
          </div>
        );

      case 'password':
        return (
          <div className="relative">
            <Input
              id={field.name}
              type={showPassword ? 'text' : 'password'}
              placeholder={field.placeholder}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              maxLength={field.maxLength}
              autoComplete={field.autoComplete}
              className={`${inputClasses} pr-10`}
              aria-invalid={!!error}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
            {isValid && !error && (
              <CheckCircle2 className="absolute right-10 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      case 'date':
      case 'time':
      case 'datetime-local':
        return (
          <div className="relative">
            <Input
              id={field.name}
              type={field.type}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              className={inputClasses}
              aria-invalid={!!error}
            />
            {isValid && !error && value && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      case 'color':
        return (
          <div className="flex items-center gap-3 min-h-[44px]">
            <input
              type="color"
              value={value || '#000000'}
              onChange={(e) => onChange(field.name, e.target.value)}
              className="h-12 w-16 rounded-lg border cursor-pointer"
            />
            <span className="text-sm text-muted-foreground">{value || '#000000'}</span>
          </div>
        );

      case 'range':
        return (
          <div className="space-y-2 py-2">
            <input
              type="range"
              min={field.min}
              max={field.max}
              value={value || String(field.min || 0)}
              onChange={(e) => onChange(field.name, e.target.value)}
              className="w-full accent-primary h-3"
              style={{ touchAction: 'pan-y' }}
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{field.min ?? 0}</span>
              <span className="font-medium text-foreground">{value || field.min || 0}</span>
              <span>{field.max ?? 100}</span>
            </div>
          </div>
        );

      case 'number':
        return (
          <div className="relative">
            <Input
              id={field.name}
              type="number"
              placeholder={field.placeholder}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              min={field.min}
              max={field.max}
              className={inputClasses}
              aria-invalid={!!error}
            />
            {isValid && !error && value && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      case 'url':
        return (
          <div className="relative">
            <Input
              id={field.name}
              type="url"
              placeholder={field.placeholder || 'https://'}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              maxLength={field.maxLength}
              autoComplete={field.autoComplete}
              className={`${inputClasses} ${field.prefix ? 'pl-20' : ''}`}
              aria-invalid={!!error}
            />
            {field.prefix && (
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                {field.prefix}
              </span>
            )}
            {isValid && !error && value && !field.prefix && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      case 'tel':
        return (
          <div className="relative">
            <Input
              id={field.name}
              type="tel"
              placeholder={field.placeholder}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              autoComplete={field.autoComplete}
              className={`${inputClasses} ${field.prefix ? 'pl-16' : ''}`}
              aria-invalid={!!error}
            />
            {field.prefix && (
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                {field.prefix}
              </span>
            )}
            {isValid && !error && value && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      case 'email':
        return (
          <div className="relative">
            <Input
              id={field.name}
              type="email"
              placeholder={field.placeholder}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              maxLength={field.maxLength}
              autoComplete={field.autoComplete}
              className={inputClasses}
              aria-invalid={!!error}
            />
            {isValid && !error && value && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );

      // Default: text input
      case 'text':
      default:
        return (
          <div className="relative">
            <Input
              id={field.name}
              type="text"
              placeholder={field.placeholder}
              value={value}
              onChange={(e) => onChange(field.name, e.target.value)}
              onBlur={() => onBlur(field.name)}
              maxLength={field.maxLength}
              autoComplete={field.autoComplete}
              className={`${inputClasses} ${field.prefix ? 'pl-16' : ''}`}
              aria-invalid={!!error}
            />
            {field.prefix && (
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-events-none">
                {field.prefix}
              </span>
            )}
            {isValid && !error && value && !field.prefix && (
              <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-500" />
            )}
          </div>
        );
    }
  };

  return (
    <motion.div
      className="space-y-1"
      variants={shakeVariants}
      animate={error ? 'shake' : 'stable'}
    >
      {field.type !== 'checkbox' && (
        <Label
          htmlFor={field.name}
          className="text-sm font-medium leading-none"
        >
          {field.label}
          {field.required && (
            <span className="text-red-500 ml-0.5">*</span>
          )}
        </Label>
      )}
      {renderInput()}
      <div className="min-h-[20px]">
        {error ? (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-[13px] sm:text-xs text-red-500"
          >
            {error}
          </motion.p>
        ) : field.helperText ? (
          <p className="text-[13px] sm:text-xs text-muted-foreground">{field.helperText}</p>
        ) : null}
        {field.maxLength && ['text', 'textarea', 'url', 'email', 'tel', 'password'].includes(field.type) && value.length > 0 && (
          <span className={`text-[11px] sm:text-[10px] tabular-nums ${
            value.length > field.maxLength * 0.9
              ? value.length >= field.maxLength
                ? 'text-red-500 font-semibold'
                : 'text-amber-500'
              : 'text-muted-foreground/40'
          }`}>
            {value.length}/{field.maxLength}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// ─── Main CustomizeDynamicForm Component ──────────────────────────────────────

export default function CustomizeDynamicForm() {
  const {
    selectedTypeId,
    formData,
    updateFormField,
    resetFormData,
    setFormData,
    errorCorrectionLevel,
    foregroundColor,
    backgroundColor,
    downloadSize,
    setQRGenerating,
    setQRResult,
    setStep,
    setEncodedContent,
    goBack,
  } = useCustomizeStore();

  const qrGenerating = useCustomizeStore((s) => s.qrGenerating);
  const qrGenerated = useCustomizeStore((s) => s.qrGenerated);

  const [errors, setErrors] = useState<FieldError>({});
  const [previewOpen, setPreviewOpen] = useState(false);

  // Get the selected QR type
  const selectedType = useMemo(
    () => (selectedTypeId ? getTypeById(selectedTypeId) : null),
    [selectedTypeId],
  );

  // Group fields by section
  const sectionGroups = useMemo(
    () => (selectedType ? groupFieldsBySection(selectedType.formFields) : []),
    [selectedType],
  );

  // Compute encoded content live
  const encodedContent = useMemo(() => {
    if (!selectedType) return '';
    try {
      return selectedType.encodeData(formData);
    } catch {
      return '';
    }
  }, [selectedType, formData]);

  // Check if all required fields are filled
  const allRequiredFilled = useMemo(() => {
    if (!selectedType) return false;
    return selectedType.formFields
      .filter((f) => f.required)
      .every((f) => formData[f.name]?.trim());
  }, [selectedType, formData]);

  // Handle field change — auto-save to store
  const handleChange = useCallback(
    (name: string, value: string) => {
      updateFormField(name, value);
    },
    [updateFormField],
  );

  // Handle blur — validate the field
  const handleBlur = useCallback(
    (name: string) => {
      if (!selectedType) return;
      const field = selectedType.formFields.find((f) => f.name === name);
      if (!field) return;
      const error = validateField(field, formData[name] || '');
      setErrors((prev) => ({ ...prev, [name]: error }));
    },
    [selectedType, formData],
  );

  // Validate all fields
  const validateAll = useCallback((): boolean => {
    if (!selectedType) return false;
    const newErrors: FieldError = {};
    let hasError = false;

    for (const field of selectedType.formFields) {
      const error = validateField(field, formData[field.name] || '');
      newErrors[field.name] = error;
      if (error) hasError = true;
    }

    setErrors(newErrors);
    return !hasError;
  }, [selectedType, formData]);

  // Generate QR code (navigate to download step)
  const handleGenerate = useCallback(async () => {
    if (!selectedType || !validateAll()) return;

    let content: string;
    try {
      content = selectedType.encodeData(formData);
    } catch {
      setErrors((prev) => ({ ...prev, _general: 'Failed to encode form data. Please check your inputs.' }));
      return;
    }
    if (!content.trim()) return;

    // If QR already generated by live preview with same content, just navigate
    if (qrGenerated && encodedContent === content) {
      setStep('download');
      return;
    }

    // Otherwise generate fresh
    setQRGenerating(true);
    setEncodedContent(content);

    try {
      const store = useCustomizeStore.getState();
      const options: CustomQROptions = {
        data: content,
        errorCorrectionLevel,
        size: downloadSize,
        foregroundColor, backgroundColor,
        dotStyle: store.dotStyle, dotSizeRatio: store.dotSizeRatio, dotGapSize: store.dotGapSize, dotCornerRadius: store.dotCornerRadius,
        finderStyle: store.finderStyle, finderInnerStyle: store.finderInnerStyle, finderScale: store.finderScale,
        fgGradientEnabled: store.fgGradientEnabled, fgGradientType: store.fgGradientType,
        fgGradientStartColor: store.fgGradientStartColor, fgGradientEndColor: store.fgGradientEndColor,
        fgGradientAngle: store.fgGradientAngle, fgGradientMidColor: store.fgGradientMidColor,
        bgGradientEnabled: store.bgGradientEnabled, bgGradientType: store.bgGradientType,
        bgGradientStartColor: store.bgGradientStartColor, bgGradientEndColor: store.bgGradientEndColor,
        bgPattern: store.bgPattern, bgPatternColor: store.bgPatternColor,
        bgPatternOpacity: store.bgPatternOpacity, bgPatternScale: store.bgPatternScale,
        logoEnabled: store.logoEnabled, logoDataUrl: store.logoDataUrl,
        logoSize: store.logoSize, logoPadding: store.logoPadding,
        logoBgColor: store.logoBgColor, logoRounded: store.logoRounded,
        logoBgShape: store.logoBgShape, logoBorderEnabled: store.logoBorderEnabled,
        logoBorderColor: store.logoBorderColor, logoBorderWidth: store.logoBorderWidth,
        logoOpacity: store.logoOpacity, logoShadowEnabled: store.logoShadowEnabled,
        frameEnabled: store.frameEnabled, frameStyle: store.frameStyle,
        frameColor: store.frameColor, frameTextColor: store.frameTextColor,
        frameText: store.frameText, framePadding: store.framePadding,
        frameBorderWidth: store.frameBorderWidth, frameCornerRadius: store.frameCornerRadius,
        shadowEnabled: store.shadowEnabled, shadowColor: store.shadowColor,
        shadowBlur: store.shadowBlur, shadowOffsetX: store.shadowOffsetX, shadowOffsetY: store.shadowOffsetY,
        glowEnabled: store.glowEnabled, glowColor: store.glowColor,
        glowIntensity: store.glowIntensity, glowSpread: store.glowSpread,
        embossEnabled: store.embossEnabled, embossDepth: store.embossDepth,
        noiseEnabled: store.noiseEnabled, noiseIntensity: store.noiseIntensity,
      };
      const result = await generateCustomQR(options);

      if (result.success && result.dataUrl) {
        // If an SVG template frame is enabled, wrap the raw QR in the frame
        if (store.frameEnabled && store.frameStyle && isSvgTemplateFrame(store.frameStyle)) {
          try {
            const { generateFramedQR, rasterizeSvgToCanvas } = await import('@/lib/qr-custom-renderer');
            const template = QR_FRAME_TEMPLATES.find(t => t.id === store.frameStyle);
            if (template) {
              // Convert the raw QR data URL to a canvas
              const qrImg = document.createElement('img');
              qrImg.crossOrigin = 'anonymous';
              qrImg.src = result.dataUrl;
              await new Promise<void>((resolve, reject) => {
                qrImg.onload = () => resolve();
                qrImg.onerror = () => reject(new Error('Failed to load QR image'));
              });
              const qrCanvas = document.createElement('canvas');
              qrCanvas.width = qrImg.naturalWidth;
              qrCanvas.height = qrImg.naturalHeight;
              const qrCtx = qrCanvas.getContext('2d');
              if (qrCtx) {
                qrCtx.drawImage(qrImg, 0, 0);
              }

              // Inject QR into SVG template
              // Pass frameText as-is (including empty string) so the renderer can
              // keep baked CTA text as default when no custom text is provided.
              const framedSvg = await generateFramedQR(
                qrCanvas, template, store.frameColor, store.backgroundColor, store.frameTextColor, store.frameText
              );

              // Rasterize the framed SVG back to a canvas
              const finalCanvas = await rasterizeSvgToCanvas(framedSvg, store.downloadSize * 2);
              const framedDataUrl = finalCanvas.toDataURL('image/png');

              setQRResult({
                dataUrl: framedDataUrl,
                svgString: framedSvg,
                generated: true,
                generationTime: 0,
                version: 0,
                moduleCount: 0,
                dataLength: 0,
              });
              setStep('download');
              return;
            }
          } catch (frameErr) {
            // If frame rendering fails, fall through to raw QR display
            logger.warn('SVG frame rendering failed, showing raw QR:', frameErr);
          }
        }

        setQRResult({
          dataUrl: result.dataUrl,
          svgString: '',
          generated: true,
          generationTime: 0,
          version: 0,
          moduleCount: 0,
          dataLength: 0,
        });
        setStep('download');
      } else {
        setQRGenerating(false);
        setErrors((prev) => ({
          ...prev,
          _general: result.error || 'Failed to generate QR code',
        }));
      }
    } catch (err) {
      setQRGenerating(false);
      setErrors((prev) => ({
        ...prev,
        _general: err instanceof Error ? err.message : 'Unexpected error',
      }));
    }
  }, [selectedType, formData, errorCorrectionLevel, foregroundColor, backgroundColor, downloadSize, validateAll, setQRGenerating, setQRResult, setStep, setEncodedContent, qrGenerated, encodedContent]);

  // NOTE: Live preview rendering is handled centrally by `useLiveQRRegeneration`
  // in CustomizeQRApp.tsx, which fires during both the `enter-data` and
  // `download` steps with a single 150ms-debounced render loop. This form
  // previously had its own duplicate render loop — removed to avoid double
  // canvas draws on every keystroke. See §10 of CUSTOMIZE-QR-ARCHITECTURE.md.

  // Initialize default values from type definition on mount
  const defaultsInitialized = useRef<number | null>(null);
  useEffect(() => {
    if (!selectedType) return;
    if (defaultsInitialized.current === selectedType.id) return;
    defaultsInitialized.current = selectedType.id;

    const defaults: Record<string, string> = {};
    for (const field of selectedType.formFields) {
      if (field.defaultValue) {
        defaults[field.name] = field.defaultValue;
      }
    }
    if (Object.keys(defaults).length > 0) {
      setFormData(defaults);
    }
  }, [selectedType, setFormData]);

  if (!selectedType) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-muted-foreground">No QR type selected</p>
        <Button variant="outline" onClick={goBack} className="mt-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Choose a Type
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-4">
      {/* Back + Type Header */}
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={goBack}
          className="w-fit gap-1 sm:gap-1.5 text-muted-foreground hover:text-foreground -ml-2 min-h-[44px] text-xs sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          Choose Type
        </Button>
        {Object.keys(formData).some(key => formData[key]?.trim()) && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="w-fit gap-1 text-muted-foreground hover:text-destructive -ml-1 h-9 text-xs sm:text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear all form data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will reset all fields to their default values. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => resetFormData()}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  Clear
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* Type Header — compact inline */}
      <div className="flex items-center gap-2.5 sm:gap-2.5">
        <span className="text-2xl sm:text-2xl shrink-0" role="img" aria-label={selectedType.name}>
          {selectedType.icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base sm:text-base font-semibold leading-tight truncate">
            {selectedType.name}
          </h2>
          <p className="text-xs sm:text-xs text-muted-foreground leading-snug line-clamp-1">
            {selectedType.description}
          </p>
        </div>
      </div>

      <Separator />

      {/* General Error */}
      <AnimatePresence>
        {errors._general && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 p-3"
          >
            <p className="text-sm text-red-600 dark:text-red-400">{errors._general}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Form Fields */}
      <div className="space-y-4 sm:space-y-3">
        {sectionGroups.map((group) => (
          <div key={group.name || '_default'} className="space-y-4 sm:space-y-3">
            {group.name && (
              <div className="flex items-center gap-2 sm:gap-3">
                <h3 className="text-[11px] sm:text-xs font-semibold text-foreground whitespace-nowrap">
                  {group.name}
                </h3>
                <div className="h-px flex-1 bg-border" />
              </div>
            )}
            <div className="space-y-4 sm:space-y-3">
              {group.fields.map((field) => (
                <FormFieldRenderer
                  key={field.name}
                  field={field}
                  value={formData[field.name] || ''}
                  error={errors[field.name] ?? null}
                  isValid={
                    !errors[field.name] &&
                    !!formData[field.name]?.trim() &&
                    // Only show as valid if the field has been blurred (touched)
                    field.name in errors
                  }
                  onChange={handleChange}
                  onBlur={handleBlur}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Live Preview of Encoded Content */}
      <Collapsible open={previewOpen} onOpenChange={setPreviewOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-between text-muted-foreground hover:text-foreground min-h-[44px]"
          >
            <span className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5" />
              Encoded Content Preview
            </span>
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ${
                previewOpen ? 'rotate-180' : ''
              }`}
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="mt-2 rounded-lg border bg-muted/50 p-3 max-h-40 overflow-y-auto overscroll-y-contain">
            {(() => {
              // v55: Show CLEAN, human-readable data instead of raw URL.
              // Same logic as DynamicForm.tsx
              try {
                if (encodedContent && encodedContent.includes('?')) {
                  const url = new URL(encodedContent);
                  const params = url.searchParams;
                  const decoded: Record<string, string> = {};
                  params.forEach((v, k) => { decoded[k] = v; });
                  const decodedEntries = Object.entries(decoded);
                  const pathname = url.pathname;
                  const protocol = url.protocol;

                  // WhatsApp
                  if (encodedContent.includes('wa.me')) {
                    const phone = pathname.replace('/', '');
                    return (
                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">WhatsApp QR — when scanned:</p>
                        <p className="text-xs text-foreground"><span className="font-medium">Phone:</span> {phone}</p>
                        {decoded.text && <p className="text-xs text-foreground"><span className="font-medium">Message:</span> {decoded.text}</p>}
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">Opens WhatsApp chat automatically</p>
                      </div>
                    );
                  }

                  // Email
                  if (protocol === 'mailto:') {
                    return (
                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">Email QR — when scanned:</p>
                        <p className="text-xs text-foreground"><span className="font-medium">To:</span> {url.pathname}</p>
                        {decoded.subject && <p className="text-xs text-foreground"><span className="font-medium">Subject:</span> {decoded.subject}</p>}
                        {decoded.body && <p className="text-xs text-foreground"><span className="font-medium">Body:</span> {decoded.body}</p>}
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">Opens email app with pre-filled content</p>
                      </div>
                    );
                  }

                  // SMS
                  if (protocol === 'sms:' || protocol === 'smsto:') {
                    return (
                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">SMS QR — when scanned:</p>
                        <p className="text-xs text-foreground"><span className="font-medium">Phone:</span> {url.pathname}</p>
                        {decoded.body && <p className="text-xs text-foreground"><span className="font-medium">Message:</span> {decoded.body}</p>}
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1">Opens SMS app with pre-filled message</p>
                      </div>
                    );
                  }

                  // Generic URL with params
                  if (decodedEntries.length > 0) {
                    return (
                      <div className="space-y-1">
                        <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">QR Data — when scanned:</p>
                        {decodedEntries.map(([k, v]) => (
                          <p key={k} className="text-xs text-foreground"><span className="font-medium">{k}:</span> {v}</p>
                        ))}
                      </div>
                    );
                  }
                }
              } catch {
                // Not a URL
              }

              // Default: show raw content (plain text, vCard, WiFi, pipe-separated)
              return (
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap break-all font-mono">
                  {encodedContent || '(fill in the form to see encoded content)'}
                </pre>
              );
            })()}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Data capacity warning */}
      {encodedContent && allRequiredFilled && (() => {
        const dataBytes = new TextEncoder().encode(encodedContent).length;
        const limits = { L: 2953, M: 2331, Q: 1663, H: 1273 };
        const limit = limits[errorCorrectionLevel];
        const practicalLimit = Math.floor(limit * 0.7); // 70% is practical limit
        const isOverCapacity = dataBytes > limit;
        const isNearCapacity = dataBytes > practicalLimit;

        if (isOverCapacity) {
          return (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 p-2.5 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-red-600 dark:text-red-400">Data too large for QR code</p>
                <p className="text-[11px] sm:text-[10px] text-red-500/80 dark:text-red-400/70">
                  {dataBytes} bytes exceeds {limit} byte limit (ECC {errorCorrectionLevel}).
                  Reduce data or lower error correction.
                </p>
              </div>
            </div>
          );
        }
        if (isNearCapacity) {
          return (
            <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-2.5 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Near QR capacity limit</p>
                <p className="text-[11px] sm:text-[10px] text-amber-500/80 dark:text-amber-400/70">
                  {dataBytes}/{limit} bytes used. QR may be hard to scan.
                </p>
              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* Generate Button */}
      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          onClick={handleGenerate}
          disabled={!allRequiredFilled || qrGenerating}
          data-generate-btn
          className="w-full h-[48px] sm:h-[44px] rounded-xl text-base font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          size="lg"
        >
          {qrGenerating ? (
            <span className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Generating...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Customize QR Code
            </span>
          )}
        </Button>
      </motion.div>

      {/* Helper text under button */}
      {!allRequiredFilled && selectedType && (
        <p className="text-xs sm:text-xs text-center text-muted-foreground">
          Fill in all required fields to customize your QR code
        </p>
      )}
    </div>
  );
}
