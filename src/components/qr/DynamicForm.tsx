'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQRStore } from '@/lib/qr-store';
import { getTypeById } from '@/lib/qr-types';
import type { FormField, QRType } from '@/lib/qr-types';
import { generateQR } from '@/lib/qr-generator';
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
  CheckCircle2,
  ChevronDown,
  Code2,
  RotateCcw,
  AlertTriangle,
} from '@/components/shared/sprite-icons';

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
      } catch (error) {
        console.warn('[DynamicForm] URL validation failed:', error);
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

// ─── Field Component (React.memo prevents re-renders when props haven't changed) ──

const FormFieldRenderer = React.memo(function FormFieldRenderer({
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

  const inputClasses = `h-12 sm:h-10 rounded-lg text-sm transition-all duration-200 ${
    error
      ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20'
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
                  ? 'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20'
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
                className={`w-full h-12 sm:h-10 rounded-lg text-sm ${inputClasses}`}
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
              className="h-6 w-6 rounded"
            />
            <Label htmlFor={field.name} className="text-[15px] font-normal cursor-pointer leading-snug">
              {field.placeholder || field.label}
            </Label>
          </div>
        );

      case 'file':
        return (
          <div
            className={`border-2 border-dashed rounded-lg p-6 sm:p-6 min-h-[100px] text-center transition-colors duration-200 flex flex-col items-center justify-center ${
              error ? 'border-destructive' : 'border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/10'
            }`}
          >
            <AlertTriangle className="h-7 w-7 mx-auto mb-2 text-amber-500" />
            <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-1">
              QR codes cannot store files
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">
              Upload your file to Google Drive, Dropbox, or any cloud storage, then paste the <strong>shareable URL link</strong> instead.
              QR codes can only hold text/URLs (max ~4,000 chars), not file data.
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
            className="mt-1 text-xs text-destructive flex items-center gap-1"
          >
            <AlertTriangle className="h-3 w-3 shrink-0" />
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
});

// ─── Main DynamicForm Component ──────────────────────────────────────────────

export default function DynamicForm() {
  const selectedTypeId = useQRStore((s) => s.selectedTypeId);
  const formData = useQRStore((s) => s.formData);
  const updateFormField = useQRStore((s) => s.updateFormField);
  const resetFormData = useQRStore((s) => s.resetFormData);
  const setFormData = useQRStore((s) => s.setFormData);
  const errorCorrectionLevel = useQRStore((s) => s.errorCorrectionLevel);
  const foregroundColor = useQRStore((s) => s.foregroundColor);
  const backgroundColor = useQRStore((s) => s.backgroundColor);
  const downloadSize = useQRStore((s) => s.downloadSize);
  const setQRGenerating = useQRStore((s) => s.setQRGenerating);
  const setQRResult = useQRStore((s) => s.setQRResult);
  const setStep = useQRStore((s) => s.setStep);
  const setEncodedContent = useQRStore((s) => s.setEncodedContent);
  const clearQRResult = useQRStore((s) => s.clearQRResult);
  const goBack = useQRStore((s) => s.goBack);

  const qrGenerating = useQRStore((s) => s.qrGenerating);
  const qrGenerated = useQRStore((s) => s.qrGenerated);
  const step = useQRStore((s) => s.step);

  const [errors, setErrors] = useState<FieldError>({});
  const [previewOpen, setPreviewOpen] = useState(false);

  // Auto-generate QR preview when encoded content changes (debounced)
  const generateTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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

  // Maximum practical QR content length (QR spec max ~4296 alphanumeric; 4000 is safe limit)
  const MAX_QR_CONTENT_LENGTH = 4000;

  /**
   * Smart QR Content Processor
   * 
   * RULES:
   * 1. Pure URL types (categoryId 1 = Website URL): Pass through as-is — already a URL.
   * 2. Native protocol formats (vCard, WiFi, mailto:, tel:, sms:, geo:): Leave untouched — already scannable.
   * 3. Types with a URL field + other structured data: Keep the pipe-delimited format as-is.
   *    When scanned, phones show ALL fields as readable text (model, registration, etc.).
   *    Converting to just a URL loses the structured data — scanners only open the URL
   *    and the user can't see the vehicle info, registration, etc.
   */
  const smartEncodeContent = useCallback((raw: string, type: QRType | null, _data: Record<string, string>): string => {
    if (!raw || !type) return raw;

    // Pure URL types — already properly encoded as a URL, pass through
    if (type.categoryId === 1) return raw;

    // Native protocol formats — already properly structured for scanners
    if (/^(https?:\/\/|mailto:|tel:|smsto:|WIFI:|BEGIN:VCARD|BEGIN:VEVENT|geo:)/i.test(raw.trim())) {
      return raw;
    }

    // All other types (Vehicle, Event, Social, etc.) — keep pipe-delimited text as-is.
    // This ensures ALL fields are visible when scanned, not just the URL.
    return raw;
  }, []);

  // Compute encoded content live, truncated at MAX_QR_CONTENT_LENGTH
  const encodedContent = useMemo(() => {
    if (!selectedType) return '';
    try {
      const raw = selectedType.encodeData(formData);
      // Smart process: convert pipe-delimited text with URLs to proper URLs
      const processed = smartEncodeContent(raw, selectedType, formData);
      // Truncate if content exceeds maximum safe QR data length
      return processed.length > MAX_QR_CONTENT_LENGTH ? processed.slice(0, MAX_QR_CONTENT_LENGTH) : processed;
    } catch (error) {
      console.warn('[DynamicForm] encode failed:', error);
      return '';
    }
  }, [selectedType, formData, smartEncodeContent]);

  // Check if all required fields are filled
  const allRequiredFilled = useMemo(() => {
    if (!selectedType) return false;
    return selectedType.formFields
      .filter((f) => f.required)
      .every((f) => formData[f.name]?.trim());
  }, [selectedType, formData]);

  // ── Memoized capacity warning (replaces IIFE in JSX) ──
  const capacityWarning = useMemo(() => {
    if (!encodedContent || !allRequiredFilled || !selectedType) return null;
    const rawContent = (() => { try { return selectedType.encodeData(formData); } catch (error) { console.warn('[DynamicForm] encode for capacity check failed:', error); return ''; } })();
    const dataBytes = new TextEncoder().encode(rawContent).length;
    const isTruncated = rawContent.length > MAX_QR_CONTENT_LENGTH;
    const limits = { L: 2953, M: 2331, Q: 1663, H: 1273 } as const;
    const limit = limits[errorCorrectionLevel];
    const practicalLimit = Math.floor(limit * 0.7);
    const isOverCapacity = dataBytes > limit;
    const isNearCapacity = dataBytes > practicalLimit;

    if (isTruncated) return { type: 'truncated' as const, dataBytes, limit };
    if (isOverCapacity) return { type: 'over' as const, dataBytes, limit, ecc: errorCorrectionLevel };
    if (isNearCapacity) return { type: 'near' as const, dataBytes, limit };
    return null;
  }, [encodedContent, allRequiredFilled, selectedType, formData, errorCorrectionLevel]);

  // Handle field change — auto-save to store
  // Uses functional setErrors to avoid depending on `errors` object (prevents callback churn)
  const handleChange = useCallback(
    (name: string, value: string) => {
      updateFormField(name, value);
      // Clear the error for this field when the user starts typing
      setErrors((prev) => prev[name] ? { ...prev, [name]: null } : prev);
    },
    [updateFormField],
  );

  // Handle blur — validate the field
  // Uses store.getState() to read current formData without depending on it (prevents callback churn)
  const handleBlur = useCallback(
    (name: string) => {
      const currentType = selectedType;
      if (!currentType) return;
      const field = currentType.formFields.find((f) => f.name === name);
      if (!field) return;
      const currentFormData = useQRStore.getState().formData;
      const error = validateField(field, currentFormData[name] || '');
      setErrors((prev) => ({ ...prev, [name]: error }));
    },
    [selectedType],
  );

  // Generate QR code (navigate to download step)
  const handleGenerate = useCallback(async () => {
    if (!selectedType) return;

    // Validate all fields
    const newErrors: FieldError = {};
    let hasError = false;
    let firstErrorField: string | null = null;

    for (const field of selectedType.formFields) {
      const error = validateField(field, formData[field.name] || '');
      newErrors[field.name] = error;
      if (error) {
        hasError = true;
        if (!firstErrorField) firstErrorField = field.name;
      }
    }

    setErrors(newErrors);

    if (hasError) {
      // Scroll to and focus the first field with an error for better UX
      if (firstErrorField) {
        requestAnimationFrame(() => {
          const el = document.getElementById(firstErrorField!);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el?.focus();
        });
      }
      return;
    }

    let content: string;
    try {
      content = selectedType.encodeData(formData);
    } catch (error) {
      console.warn('[DynamicForm] encode form data failed:', error);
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
      const result = await generateQR(content, { errorCorrectionLevel, width: downloadSize, color: { dark: foregroundColor, light: backgroundColor } });

      if (result.success && result.dataUrl && result.svgString) {
        setQRResult({
          dataUrl: result.dataUrl,
          svgString: result.svgString,
          generated: true,
          generationTime: result.generationTime ?? 0,
          version: result.version ?? 1,
          moduleCount: result.moduleCount ?? 0,
          dataLength: result.dataLength ?? 0,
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
  }, [selectedType, formData, errorCorrectionLevel, foregroundColor, backgroundColor, downloadSize, setQRGenerating, setQRResult, setStep, setEncodedContent, qrGenerated, encodedContent]);

  // Auto-generate QR preview with debounce
  const qrGeneratedRef = useRef(qrGenerated);
  qrGeneratedRef.current = qrGenerated;
  // Use generation counter to prevent race conditions when switching sizes rapidly
  const previewGenerationRef = useRef(0);
  // Track both content AND visual settings to ensure preview updates
  // when colors/ECC/size change even if encoded content stays the same
  const lastPreviewKeyRef = useRef('');

  useEffect(() => {
    // Skip auto-preview in download step — useLiveQRRegeneration handles it
    if (step === 'download') return;

    if (!encodedContent || !encodedContent.trim() || !allRequiredFilled) {
      // Clear preview if no valid content, content is only whitespace, or required fields not filled
      if (qrGeneratedRef.current) {
        clearQRResult();
      }
      return;
    }

    // Build a composite key that includes content AND visual settings
    // so changes to colors/ECC/size also trigger preview regeneration
    const previewKey = `${encodedContent}|${errorCorrectionLevel}|${foregroundColor}|${backgroundColor}|${downloadSize}`;

    // Skip if nothing actually changed (prevents unnecessary regeneration)
    if (lastPreviewKeyRef.current === previewKey) return;
    lastPreviewKeyRef.current = previewKey;

    // Increment generation counter — any in-flight async work from a previous
    // effect will see a stale value and discard its result
    const thisGeneration = ++previewGenerationRef.current;

    // Debounce: wait 200ms after last change before generating
    if (generateTimeoutRef.current) {
      clearTimeout(generateTimeoutRef.current);
    }

    generateTimeoutRef.current = setTimeout(async () => {
      // Check if a newer effect has started since we were scheduled
      if (previewGenerationRef.current !== thisGeneration) return;
      try {
        const result = await generateQR(encodedContent, { errorCorrectionLevel, width: downloadSize, color: { dark: foregroundColor, light: backgroundColor } });
        // Check again after async operation — a newer effect may have started
        if (previewGenerationRef.current !== thisGeneration) return;
        if (result.success && result.dataUrl && result.svgString) {
          // Update the store with preview data (but don't navigate to download step)
          setQRResult({
            dataUrl: result.dataUrl,
            svgString: result.svgString,
            generated: true,
            generationTime: result.generationTime ?? 0,
            version: result.version ?? 1,
            moduleCount: result.moduleCount ?? 0,
            dataLength: result.dataLength ?? 0,
          });
          setEncodedContent(encodedContent);
        }
      } catch (error) {
        console.warn('[DynamicForm] preview generation failed:', error);
        // Silently fail for preview - don't show errors
      }
    }, 200);

    return () => {
      if (generateTimeoutRef.current) {
        clearTimeout(generateTimeoutRef.current);
      }
    };
  }, [step, encodedContent, errorCorrectionLevel, foregroundColor, backgroundColor, downloadSize, allRequiredFilled, setQRResult, setEncodedContent, clearQRResult]);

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
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFormData}
            className="w-fit gap-1 text-muted-foreground hover:text-destructive -ml-1 h-9 text-xs sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Clear
          </Button>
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
              // Users don't want to see https://wa.me/123?text=hello how are you
              // They want to see: Phone: 123, Message: hello how are you
              // The QR code still encodes the correct URL internally.
              try {
                if (encodedContent && encodedContent.includes('?')) {
                  const url = new URL(encodedContent);
                  const params = url.searchParams;
                  const decoded: Record<string, string> = {};
                  params.forEach((v, k) => { decoded[k] = v; });
                  const decodedEntries = Object.entries(decoded);

                  // Build clean display: show action + key data
                  const pathname = url.pathname;
                  const protocol = url.protocol;

                  // WhatsApp: show phone + message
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

                  // Email: show email + subject + body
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

                  // SMS: show phone + message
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

                  // Generic URL with params: show decoded params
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
                // Not a URL — show raw content below
              }

              // Default: show raw content (for plain text, vCard, WiFi, pipe-separated types)
              return (
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap break-all font-mono">
                  {encodedContent || '(fill in the form to see encoded content)'}
                </pre>
              );
            })()}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {/* Data capacity warning — also warns about truncation at 4000 chars */}
      {capacityWarning?.type === 'truncated' && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-2.5 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Content truncated</p>
            <p className="text-[11px] sm:text-[10px] text-amber-500/80 dark:text-amber-400/70">
              Encoded content exceeds {MAX_QR_CONTENT_LENGTH} characters and has been truncated to fit QR code limits.
            </p>
          </div>
        </div>
      )}
      {capacityWarning?.type === 'over' && (
        <div className="rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 p-2.5 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">Data too large for QR code</p>
            <p className="text-[11px] sm:text-[10px] text-red-500/80 dark:text-red-400/70">
              {capacityWarning.dataBytes} bytes exceeds {capacityWarning.limit} byte limit (ECC {capacityWarning.ecc}).
              Reduce data or lower error correction.
            </p>
          </div>
        </div>
      )}
      {capacityWarning?.type === 'near' && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 p-2.5 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">Near QR capacity limit</p>
            <p className="text-[11px] sm:text-[10px] text-amber-500/80 dark:text-amber-400/70">
              {capacityWarning.dataBytes}/{capacityWarning.limit} bytes used. QR may be hard to scan.
            </p>
          </div>
        </div>
      )}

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
              Generate QR Code
            </span>
          )}
        </Button>
      </motion.div>

      {/* Helper text under button */}
      {!allRequiredFilled && selectedType && (
        <p className="text-xs sm:text-xs text-center text-muted-foreground">
          Fill in all required fields to generate your QR code
        </p>
      )}
    </div>
  );
}
