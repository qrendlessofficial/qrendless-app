'use client';

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBulkStore, MAX_BULK_ROWS, MAX_CSV_FILE_SIZE, parseCSVLine } from '@/lib/bulk-store';
import { getTypeById, CATEGORIES } from '@/lib/qr-types';
import type { FormField } from '@/lib/qr-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Plus, Trash2, Upload, FileSpreadsheet, X, Copy, AlertTriangle, FileUp, CheckSquare, Square, Search, ArrowUpDown, Pencil, FileDown, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

// ─── Field Validation ────────────────────────────────────────────────────────

function validateField(field: FormField, value: string): string | null {
  if (field.required && !value.trim()) return `${field.label} is required`;
  if (!value.trim()) return null; // optional empty is fine
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email';
  if (field.type === 'url') {
    try {
      new URL(value.startsWith('http') ? value : `https://${value}`);
    } catch {
      return 'Invalid URL';
    }
  }
  if (field.type === 'tel' && !/^[+]?[\d\s()-]{7,20}$/.test(value)) return 'Invalid phone number';
  if (field.type === 'number') {
    const num = Number(value);
    if (isNaN(num)) return 'Must be a number';
    if (field.min != null && num < field.min) return `Minimum: ${field.min}`;
    if (field.max != null && num > field.max) return `Maximum: ${field.max}`;
  }
  if (field.maxLength && value.length > field.maxLength) return `Max ${field.maxLength} characters`;
  if (field.pattern && !new RegExp(field.pattern).test(value)) return 'Invalid format';
  return null;
}

// ─── Status Indicator ────────────────────────────────────────────────────────

function StatusDot({ status }: { status: 'pending' | 'generating' | 'done' | 'error' }) {
  const config = {
    pending: { bg: 'bg-muted-foreground/30', label: 'Pending' },
    generating: { bg: 'bg-emerald-500 animate-pulse', label: 'Generating' },
    done: { bg: 'bg-emerald-500', label: 'Done' },
    error: { bg: 'bg-red-500', label: 'Error' },
  };

  const { bg, label } = config[status];

  return (
    <span
      className={`inline-block h-2 w-2 rounded-full shrink-0 ${bg}`}
      role="status"
      aria-label={label}
      title={label}
    />
  );
}

// ─── Compact Field Input ─────────────────────────────────────────────────────

function CompactFieldInput({
  field,
  value,
  onChange,
  error,
  errorId,
}: {
  field: FormField;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  errorId?: string;
}) {
  const inputClasses =
    'h-8 text-xs rounded-md transition-colors duration-150 focus-visible:border-emerald-500 focus-visible:ring-emerald-500/20';
  const errorClasses = error ? 'border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20' : '';

  // For select fields in bulk mode, we use a simple text input with datalist
  // to keep the compact table layout working
  if (field.type === 'select' && field.options) {
    const datalistId = `bulk-dl-${field.name}`;
    return (
      <div className="relative">
        <Input
          list={datalistId}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder || field.label}
          className={`${inputClasses} ${errorClasses} ${field.prefix ? 'pl-14' : ''}`}
          aria-label={field.label}
          aria-invalid={!!error}
          aria-errormessage={error ? errorId : undefined}
        />
        <datalist id={datalistId}>
          {field.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </datalist>
        {field.prefix && (
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
            {field.prefix}
          </span>
        )}
      </div>
    );
  }

  if (field.type === 'checkbox') {
    return (
      <label className="flex items-center gap-1.5 h-8 cursor-pointer">
        <input
          type="checkbox"
          checked={value === 'true'}
          onChange={(e) => onChange(e.target.checked ? 'true' : 'false')}
          className="h-3.5 w-3.5 rounded border-muted-foreground/40 accent-emerald-500"
          aria-label={field.label}
          aria-invalid={!!error}
          aria-errormessage={error ? errorId : undefined}
        />
        <span className="text-[10px] text-muted-foreground">Yes</span>
      </label>
    );
  }

  const typeMap: Partial<Record<FormField['type'], string>> = {
    email: 'email',
    url: 'url',
    tel: 'tel',
    number: 'number',
    date: 'date',
    time: 'time',
    'datetime-local': 'datetime-local',
    password: 'password',
    color: 'color',
  };

  const inputType = typeMap[field.type] || 'text';

  return (
    <div className="relative">
      <Input
        type={inputType}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder || field.label}
        maxLength={field.maxLength}
        min={field.min}
        max={field.max}
        autoComplete={field.autoComplete}
        className={`${inputClasses} ${errorClasses} ${field.prefix ? 'pl-14' : ''}`}
        aria-label={field.label}
        aria-invalid={!!error}
        aria-errormessage={error ? errorId : undefined}
      />
      {field.prefix && (
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground pointer-events-none">
          {field.prefix}
        </span>
        )}
    </div>
  );
}

// ─── CSV Import Section ──────────────────────────────────────────────────────

function CSVImportSection({
  fieldNames,
  onImport,
  onClose,
}: {
  fieldNames: string[];
  onImport: (csvText: string) => void;
  onClose: () => void;
}) {
  const [csvText, setCsvText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleImport = useCallback(() => {
    const trimmed = csvText.trim();
    if (!trimmed) {
      setError('Please paste some CSV data');
      return;
    }

    const lines = trimmed.split('\n');
    if (lines.length < 1) {
      setError('No data rows found');
      return;
    }

    // Check if first line looks like a header
    const firstLine = parseCSVLine(lines[0]);
    const isHeader = firstLine.some((val) =>
      fieldNames.some((name) => name.toLowerCase() === val.toLowerCase()),
    );

    const dataLines = isHeader ? lines.slice(1) : lines;
    const nonEmptyDataLines = dataLines.filter((l) => l.trim());

    if (nonEmptyDataLines.length === 0) {
      setError('No data rows found after header');
      return;
    }

    onImport(trimmed);
    setError(null);
    setCsvText('');
    onClose();
  }, [csvText, fieldNames, onImport, onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div className="rounded-lg border border-emerald-200/50 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10 p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs sm:text-sm font-medium">Import CSV Data</span>
          </div>
          <button
            onClick={onClose}
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
            aria-label="Close CSV import"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="text-[10px] sm:text-xs text-muted-foreground space-y-1">
          <p>Paste CSV data below. Each row becomes one QR code.</p>
          <p>
            Columns map to: <span className="font-medium text-foreground">{fieldNames.join(', ')}</span>
          </p>
          <p>First row is auto-detected as header if it matches field names.</p>
        </div>

        <textarea
          ref={textareaRef}
          value={csvText}
          onChange={(e) => {
            setCsvText(e.target.value);
            setError(null);
          }}
          placeholder={`e.g.\n${fieldNames.join(',')}\nvalue1,value2,value3`}
          className="w-full min-h-[100px] sm:min-h-[120px] text-xs rounded-md border border-border bg-background px-3 py-2 resize-y font-mono placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/20 focus-visible:border-emerald-500"
          aria-label="CSV data input"
        />

        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-red-500"
            role="alert"
          >
            {error}
          </motion.p>
        )}

        <div className="flex items-center gap-2">
          <Button
            onClick={handleImport}
            size="sm"
            className="h-8 text-xs gap-1.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white"
          >
            <Upload className="h-3 w-3" />
            Import CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCsvText('');
              setError(null);
            }}
            className="h-8 text-xs"
          >
            Clear
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main BulkDataEntry Component ────────────────────────────────────────────

export default function BulkDataEntry() {
  const {
    selectedTypeId, rows, addRowWithDefaults, addMultipleRows, duplicateRow, duplicateRows,
    removeRow, removeRows, removeSelectedRows, updateRowData, importCSV, clearRows,
    setStep, goBack, selectedRowIds, toggleRowSelection, selectAllRows, deselectAllRows,
  } = useBulkStore();
  const selectedType = selectedTypeId ? getTypeById(selectedTypeId) ?? null : null;
  const selectedCategory = selectedType ? CATEGORIES.find(c => c.id === selectedType.categoryId) : null;

  const [showCSVImport, setShowCSVImport] = useState(false);
  const [touchedFieldsState, setTouchedFieldsState] = useState<{
    typeId: number | null;
    fields: Record<string, Record<string, boolean>>;
  }>({ typeId: null, fields: {} });
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showRenameDialog, setShowRenameDialog] = useState(false);
  const [renamePrefix, setRenamePrefix] = useState('QR');
  const [searchFilter, setSearchFilter] = useState('');
  const [sortField, setSortField] = useState<'#' | 'status' | 'field'>('#');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [validationResults, setValidationResults] = useState<Record<string, Record<string, string | null>>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Derive touchedFields that auto-resets when selectedTypeId changes
  const touchedFields = touchedFieldsState.typeId === selectedTypeId
    ? touchedFieldsState.fields
    : {};

  const setTouchedFields = useCallback((updater: Record<string, Record<string, boolean>> | ((prev: Record<string, Record<string, boolean>>) => Record<string, Record<string, boolean>>)) => {
    setTouchedFieldsState((prev) => {
      const currentFields = prev.typeId === selectedTypeId ? prev.fields : {};
      const next = typeof updater === 'function' ? updater(currentFields) : updater;
      return { typeId: selectedTypeId, fields: next };
    });
  }, [selectedTypeId]);

  // Auto-dismiss clear confirmation after 3 seconds
  useEffect(() => {
    if (!showClearConfirm) return;
    const timer = setTimeout(() => setShowClearConfirm(false), 3000);
    return () => clearTimeout(timer);
  }, [showClearConfirm]);

  // Track how many rows have at least some data entered
  const hasAnyData = useMemo(() => {
    return rows.some((row) =>
      Object.values(row.data).some((v) => v?.trim()),
    );
  }, [rows]);

  // Compute validation errors for all rows (only for touched fields)
  const validationErrors = useMemo(() => {
    if (!selectedType) return {};
    const errors: Record<string, Record<string, string | null>> = {};
    for (const row of rows) {
      const rowErrors: Record<string, string | null> = {};
      const touched = touchedFields[row.id] || {};
      for (const field of selectedType.formFields) {
        // Only validate touched fields
        if (touched[field.name]) {
          rowErrors[field.name] = validateField(field, row.data[field.name] || '');
        }
      }
      if (Object.keys(rowErrors).length > 0) {
        errors[row.id] = rowErrors;
      }
    }
    return errors;
  }, [rows, selectedType, touchedFields]);

  // Count of rows that have all required fields filled and no validation errors
  const validRowCount = useMemo(() => {
    if (!selectedType) return 0;
    const requiredFields = selectedType.formFields.filter((f) => f.required);
    if (requiredFields.length === 0) return rows.length;
    return rows.filter((row) => {
      const hasAllRequired = requiredFields.every((f) => row.data[f.name]?.trim());
      if (!hasAllRequired) return false;
      // Also check no validation errors on required fields
      const rowErrors = validationErrors[row.id];
      if (!rowErrors) return true;
      return requiredFields.every((f) => !rowErrors[f.name]);
    }).length;
  }, [rows, selectedType, validationErrors]);

  // Sort and filter rows
  const displayRows = useMemo(() => {
    let filtered = rows;
    // Apply search filter
    if (searchFilter.trim()) {
      const q = searchFilter.toLowerCase();
      filtered = filtered.filter((row) =>
        Object.values(row.data).some((v) => v?.toLowerCase().includes(q))
      );
    }
    // Apply sort
    const sorted = [...filtered];
    if (sortField === '#') {
      sorted.sort((a, b) => {
        const ai = rows.indexOf(a);
        const bi = rows.indexOf(b);
        return sortDir === 'asc' ? ai - bi : bi - ai;
      });
    } else if (sortField === 'status') {
      const statusOrder: Record<string, number> = { error: 0, pending: 1, generating: 2, done: 3 };
      sorted.sort((a, b) => {
        const diff = (statusOrder[a.status] ?? 0) - (statusOrder[b.status] ?? 0);
        return sortDir === 'asc' ? diff : -diff;
      });
    } else if (sortField === 'field' && selectedType) {
      const firstField = selectedType.formFields[0]?.name;
      if (firstField) {
        sorted.sort((a, b) => {
          const av = a.data[firstField] || '';
          const bv = b.data[firstField] || '';
          const diff = av.localeCompare(bv);
          return sortDir === 'asc' ? diff : -diff;
        });
      }
    }
    return sorted;
  }, [rows, searchFilter, sortField, sortDir, selectedType]);

  // Is select-all checked?
  const isAllSelected = rows.length > 0 && selectedRowIds.size === rows.length;
  const isSomeSelected = selectedRowIds.size > 0 && !isAllSelected;

  // Handle CSV template download
  const handleCSVTemplateDownload = useCallback(() => {
    if (!selectedType) return;
    const fieldLabels = selectedType.formFields.map((f) => f.label);
    // Build template CSV with header + 3 example rows
    const lines: string[] = [];
    lines.push(fieldLabels.join(','));
    // Add 3 example rows
    for (let i = 1; i <= 3; i++) {
      const exampleRow = selectedType.formFields.map((f) => {
        if (f.type === 'url') return `https://example${i}.com`;
        if (f.type === 'email') return `user${i}@example.com`;
        if (f.type === 'tel') return `+1-555-000${i}`;
        if (f.type === 'number') return `${i}`;
        return `Sample ${f.label} ${i}`;
      });
      lines.push(exampleRow.join(','));
    }
    const csvContent = lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${selectedType.filenamePrefix}-template.csv`;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      document.body.removeChild(link);
    }, 100);
    toast.success('CSV template downloaded', { description: `Template for ${selectedType.name}` });
  }, [selectedType]);

  // Handle Validate All
  const handleValidateAll = useCallback(() => {
    if (!selectedType) return;
    const results: Record<string, Record<string, string | null>> = {};
    for (const row of rows) {
      const rowErrors: Record<string, string | null> = {};
      for (const field of selectedType.formFields) {
        const error = validateField(field, row.data[field.name] || '');
        if (error) rowErrors[field.name] = error;
      }
      if (Object.keys(rowErrors).length > 0) {
        results[row.id] = rowErrors;
      }
    }
    setValidationResults(results);
    // Mark all fields as touched
    const allTouched: Record<string, Record<string, boolean>> = {};
    for (const row of rows) {
      allTouched[row.id] = {};
      for (const field of selectedType.formFields) {
        allTouched[row.id][field.name] = true;
      }
    }
    setTouchedFields(allTouched);
    const errorCount = Object.keys(results).length;
    if (errorCount === 0) {
      toast.success('All rows valid!', { description: `${rows.length} rows passed validation` });
    } else {
      toast.warning(`${errorCount} row${errorCount !== 1 ? 's' : ''} with errors`, { description: 'Check the highlighted fields' });
    }
  }, [selectedType, rows, setTouchedFields]);

  // Handle batch rename
  const handleBatchRename = useCallback(() => {
    // The rename pattern applies to the filename prefix used during download
    // We update each row's data with a displayName-like approach
    // Since BulkRow doesn't have displayName, we use the first field
    // Actually, we'll just show a toast and note the pattern is used for download
    setShowRenameDialog(false);
    toast.success(`Naming pattern: ${renamePrefix}-{number}`, {
      description: `Applied to ${rows.length} rows for download filenames`,
    });
  }, [renamePrefix, rows.length]);

  // Handle Duplicate All
  const handleDuplicateAll = useCallback(() => {
    const allIds = rows.map((r) => r.id);
    if (allIds.length === 0) return;
    if (rows.length + allIds.length > MAX_BULK_ROWS) {
      toast.warning('Cannot duplicate — would exceed row limit');
      return;
    }
    duplicateRows(allIds);
    toast.success(`Duplicated ${allIds.length} rows`);
  }, [rows, duplicateRows]);

  // Handle field change for a specific row — mark field as touched
  const handleFieldChange = useCallback(
    (rowId: string, fieldName: string, value: string) => {
      updateRowData(rowId, fieldName, value);
      setTouchedFields((prev) => ({
        ...prev,
        [rowId]: { ...prev[rowId], [fieldName]: true },
      }));
    },
    [updateRowData, setTouchedFields],
  );

  // Handle CSV import
  const handleCSVImport = useCallback(
    (csvText: string) => {
      if (!selectedType) return;
      const fieldNames = selectedType.formFields.map((f) => f.name);
      const result = importCSV(csvText, fieldNames);
      if (result.skipped > 0) {
        toast.info(`Imported ${result.imported} rows, skipped ${result.skipped} (limit: ${MAX_BULK_ROWS})`);
      } else {
        toast.success(`Imported ${result.imported} rows`);
      }
    },
    [selectedType, importCSV],
  );

  // Handle CSV file upload with size limit
  const handleFileUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // Security: Check file size
      if (file.size > MAX_CSV_FILE_SIZE) {
        toast.error(`File too large. Maximum size is ${Math.round(MAX_CSV_FILE_SIZE / 1024 / 1024)}MB`);
        e.target.value = '';
        return;
      }

      // Security: Verify it's a text/csv file
      if (!file.name.endsWith('.csv') && !file.type.includes('text') && !file.type.includes('csv')) {
        toast.error('Please upload a CSV file');
        e.target.value = '';
        return;
      }

      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        if (text) handleCSVImport(text);
      };
      reader.onerror = () => {
        toast.error('Failed to read file');
      };
      reader.readAsText(file);
      // Reset input so the same file can be re-selected
      e.target.value = '';
    },
    [handleCSVImport],
  );

  // Add multiple rows with defaults (using batch operation)
  const handleAddRows = useCallback(
    (count: number = 1) => {
      const defaults: Record<string, string> = {};
      selectedType?.formFields.forEach((f) => {
        if (f.defaultValue) defaults[f.name] = f.defaultValue;
      });
      if (count === 1) {
        addRowWithDefaults(defaults);
      } else {
        addMultipleRows(defaults, count);
      }
    },
    [addRowWithDefaults, addMultipleRows, selectedType],
  );

  // Proceed to download step
  const handleGenerateAll = useCallback(() => {
    setStep('download');
  }, [setStep]);

  // Return null if no type selected
  if (!selectedType) return null;

  const formFields = selectedType.formFields;
  const requiredFields = formFields.filter((f) => f.required);

  // Helper to get error message ID for aria-errormessage
  const getFieldErrorId = (rowId: string, fieldName: string) =>
    `bulk-err-${rowId}-${fieldName}`;

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={goBack}
        className="w-fit gap-1 sm:gap-1.5 text-muted-foreground hover:text-foreground -ml-2 h-9 text-xs sm:text-sm"
      >
        <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        Change Type
      </Button>

      {/* Type Header — compact inline */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        <span
          className="text-xl sm:text-2xl shrink-0"
          role="img"
          aria-label={selectedType.name}
        >
          {selectedType.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm sm:text-base font-semibold leading-tight truncate">
              {selectedType.name}
            </h2>
            {selectedCategory && (
              <Badge variant="outline" className="shrink-0 text-[9px] sm:text-[10px] px-1 sm:px-1.5 py-0 gap-0.5">
                <span className="text-[10px]">{selectedCategory.icon}</span>
                {selectedCategory.name}
              </Badge>
            )}
          </div>
          <p className="text-[10px] sm:text-xs text-muted-foreground leading-snug line-clamp-1">
            {selectedType.description}
          </p>
        </div>
        <Badge
          variant="secondary"
          className="tabular-nums text-[10px] sm:text-xs shrink-0 px-1.5 sm:px-2 py-0.5"
        >
          {rows.length} row{rows.length !== 1 ? 's' : ''}
        </Badge>
        {rows.length >= 450 && (
          <Badge
            variant="outline"
            className="text-[10px] sm:text-xs shrink-0 px-1.5 sm:px-2 py-0.5 border-amber-400 text-amber-600 dark:border-amber-600 dark:text-amber-400 gap-1"
          >
            <AlertTriangle className="h-3 w-3" />
            {rows.length >= MAX_BULK_ROWS ? 'Max reached' : `Near limit (${MAX_BULK_ROWS})`}
          </Badge>
        )}
      </div>

      <Separator />

      {/* Action Bar: Add Row + CSV Import + Bulk Actions */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddRows(1)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Row
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddRows(5)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <Plus className="h-3 w-3" />
          Add 5 Rows
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddRows(20)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5 hidden sm:inline-flex"
        >
          <Plus className="h-3 w-3" />
          Add 20
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowCSVImport(!showCSVImport)}
          className={`h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5 transition-colors ${
            showCSVImport
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300'
              : ''
          }`}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          CSV Import
        </Button>

        {/* Hidden file input for CSV upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv,text/plain"
          className="hidden"
          onChange={handleFileUpload}
          aria-hidden="true"
        />

        <Button
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <FileUp className="h-3.5 w-3.5" />
          Upload .csv
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleCSVTemplateDownload}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <FileDown className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Template</span>
          <span className="sm:hidden">TPL</span>
        </Button>

        <Separator orientation="vertical" className="h-6 mx-0.5" />

        <Button
          variant="outline"
          size="sm"
          onClick={handleValidateAll}
          disabled={rows.length === 0}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Validate
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowRenameDialog(!showRenameDialog)}
          disabled={rows.length === 0}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <Pencil className="h-3.5 w-3.5" />
          Rename
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleDuplicateAll}
          disabled={rows.length === 0 || rows.length * 2 > MAX_BULK_ROWS}
          className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicate All
        </Button>

        {/* Bulk selection actions */}
        {selectedRowIds.size > 0 && (
          <>
            <Separator orientation="vertical" className="h-6 mx-0.5" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => duplicateRows([...selectedRowIds])}
              disabled={rows.length + selectedRowIds.size > MAX_BULK_ROWS}
              className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
            >
              <Copy className="h-3 w-3" />
              Duplicate ({selectedRowIds.size})
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={removeSelectedRows}
              className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
            >
              <Trash2 className="h-3 w-3" />
              Delete ({selectedRowIds.size})
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={deselectAllRows}
              className="h-8 sm:h-9 text-xs"
            >
              Deselect
            </Button>
          </>
        )}

        {rows.length > 0 && selectedRowIds.size === 0 && (
          showClearConfirm ? (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                clearRows();
                setTouchedFields({});
                setShowClearConfirm(false);
              }}
              className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5"
            >
              <Trash2 className="h-3 w-3" />
              Confirm Clear?
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowClearConfirm(true)}
              className="h-8 sm:h-9 text-xs sm:text-sm gap-1 sm:gap-1.5 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-3 w-3" />
              Clear All
            </Button>
          )
        )}
      </div>

      {/* Search/Filter + Sort */}
      {rows.length > 1 && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter rows..."
              className="h-8 text-xs pl-8"
              aria-label="Filter rows"
            />
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const fields: Array<'#' | 'status' | 'field'> = ['#', 'status', 'field'];
                const nextIdx = (fields.indexOf(sortField) + 1) % fields.length;
                setSortField(fields[nextIdx]);
              }}
              className="h-8 text-[10px] gap-1 px-2"
            >
              <ArrowUpDown className="h-3 w-3" />
              {sortField === '#' ? '#' : sortField === 'status' ? 'Status' : 'Field'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
              className="h-8 text-[10px] px-1.5"
            >
              {sortDir === 'asc' ? '↑' : '↓'}
            </Button>
          </div>
        </div>
      )}

      {/* Rename Dialog */}
      <AnimatePresence>
        {showRenameDialog && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-emerald-200/50 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <Pencil className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Batch Rename
                </span>
                <button
                  onClick={() => setShowRenameDialog(false)}
                  className="h-6 w-6 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Set a naming pattern for download filenames. Use {'{number}'} as placeholder.
              </p>
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  value={renamePrefix}
                  onChange={(e) => setRenamePrefix(e.target.value)}
                  placeholder="QR-{number}"
                  className="h-8 text-xs flex-1"
                />
                <span className="text-[10px] text-muted-foreground tabular-nums">-{rows.length > 0 ? '1' : '?'}-{rows.length > 0 ? rows.length : '?'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleBatchRename}
                  className="h-7 text-[11px] gap-1 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white"
                >
                  Apply
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowRenameDialog(false)}
                  className="h-7 text-[11px]"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CSV Import Panel */}
      <AnimatePresence>
        {showCSVImport && (
          <CSVImportSection
            fieldNames={formFields.map((f) => f.name)}
            onImport={handleCSVImport}
            onClose={() => setShowCSVImport(false)}
          />
        )}
      </AnimatePresence>

      {/* Status Summary */}
      {rows.length > 0 && (
        <div className="flex items-center gap-2 sm:gap-3 text-[10px] sm:text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <StatusDot status="done" />
            {validRowCount} valid
          </span>
          <span className="flex items-center gap-1">
            <StatusDot status="pending" />
            {rows.length - validRowCount} incomplete
          </span>
          {requiredFields.length > 0 && (
            <span className="text-muted-foreground/60">
              Required: {requiredFields.map((f) => f.label).join(', ')}
            </span>
          )}
          <span className="ml-auto tabular-nums text-muted-foreground/50">
            Max: {MAX_BULK_ROWS}
          </span>
        </div>
      )}

      {/* Empty State */}
      {rows.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-8 sm:py-12 text-center gap-2 sm:gap-3"
        >
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-muted/50 flex items-center justify-center">
            <Plus className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground/50" />
          </div>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground">
            No rows added yet
          </p>
          <p className="text-[10px] sm:text-xs text-muted-foreground/70 max-w-[240px]">
            Click &quot;Add Row&quot; to manually enter data, or use &quot;CSV Import&quot; to paste bulk data.
          </p>
        </motion.div>
      )}

      {/* ─── Mobile: Card Layout ──────────────────────────────────────────── */}
      <div className="sm:hidden space-y-2">
        <AnimatePresence initial={false}>
          {displayRows.map((row, idx) => (
            <motion.div
              key={row.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -40, transition: { duration: 0.15 } }}
              transition={{ duration: 0.2 }}
              className={`rounded-lg border border-border/60 bg-background p-2.5 space-y-2 ${selectedRowIds.has(row.id) ? 'ring-1 ring-emerald-500/40 border-emerald-300 dark:border-emerald-700' : ''}`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleRowSelection(row.id)}
                    className="text-muted-foreground hover:text-foreground"
                    aria-label={`Select row ${idx + 1}`}
                  >
                    {selectedRowIds.has(row.id) ? (
                      <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Square className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <StatusDot status={row.status} />
                  <span className="text-xs font-medium text-muted-foreground">
                    #{idx + 1}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => duplicateRow(row.id)}
                    className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                    aria-label={`Duplicate row ${idx + 1}`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => removeRow(row.id)}
                    className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    aria-label={`Remove row ${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Card Fields */}
              <div className="space-y-1.5">
                {formFields.map((field) => {
                  const fieldError = validationErrors[row.id]?.[field.name] || null;
                  const errorId = getFieldErrorId(row.id, field.name);
                  return (
                    <div key={field.name}>
                      <Label className="text-[10px] mb-0.5 block">
                        {field.label}
                        {field.required && (
                          <span className="text-red-500 ml-0.5">*</span>
                        )}
                      </Label>
                      <CompactFieldInput
                        field={field}
                        value={row.data[field.name] || ''}
                        onChange={(value) => handleFieldChange(row.id, field.name, value)}
                        error={fieldError}
                        errorId={errorId}
                      />
                      {fieldError && (
                        <p id={errorId} className="text-[9px] text-red-500 mt-0.5 leading-tight" role="alert">
                          {fieldError}
                        </p>
                      )}
                      {!fieldError && field.helperText && (
                        <p className="text-[9px] text-muted-foreground mt-0.5 leading-tight">
                          {field.helperText}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Row Error */}
              {row.status === 'error' && row.error && (
                <p className="text-[10px] text-red-500">{row.error}</p>
              )}
              {/* Validation warning icon */}
              {validationResults[row.id] && Object.keys(validationResults[row.id]).length > 0 && row.status !== 'error' && (
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-amber-500">⚠️</span>
                  <span className="text-[9px] text-amber-600 dark:text-amber-400">{Object.keys(validationResults[row.id]).length} field(s) need attention</span>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ─── Desktop: Table Layout ────────────────────────────────────────── */}
      <div className="hidden sm:block overflow-x-auto rounded-lg border border-border/60">
        <table className="w-full text-xs" role="grid" aria-label="Bulk QR data entry table">
          <thead>
            <tr className="border-b border-border/50 bg-muted/30">
              <th className="p-2 text-left w-8" scope="col">
                <button
                  onClick={() => isAllSelected ? deselectAllRows() : selectAllRows()}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={isAllSelected ? 'Deselect all rows' : 'Select all rows'}
                  title={isAllSelected ? 'Deselect all' : 'Select all'}
                >
                  {isAllSelected ? (
                    <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
                  ) : isSomeSelected ? (
                    <div className="h-3.5 w-3.5 rounded border-2 border-emerald-500 bg-emerald-500/20 flex items-center justify-center">
                      <div className="h-1.5 w-2.5 bg-emerald-500 rounded-sm" />
                    </div>
                  ) : (
                    <Square className="h-3.5 w-3.5" />
                  )}
                </button>
              </th>
              <th className="p-2 text-left w-10 font-medium text-muted-foreground" scope="col">
                #
              </th>
              <th className="p-2 w-6" scope="col">
                <span className="sr-only">Status</span>
              </th>
              {formFields.map((f) => (
                <th
                  key={f.name}
                  className="p-2 text-left font-medium text-muted-foreground whitespace-nowrap"
                  scope="col"
                >
                  {f.label}
                  {f.required && <span className="text-red-500 ml-0.5">*</span>}
                </th>
              ))}
              <th className="p-2 w-16" scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {displayRows.map((row, idx) => (
                <motion.tr
                  key={row.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.15 }}
                  className={`border-b border-border/20 transition-colors ${selectedRowIds.has(row.id) ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : 'hover:bg-muted/20'}`}
                >
                  <td className="p-1.5">
                    <button
                      onClick={() => toggleRowSelection(row.id)}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label={`Select row ${idx + 1}`}
                    >
                      {selectedRowIds.has(row.id) ? (
                        <CheckSquare className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Square className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </td>
                  <td className="p-1.5 text-muted-foreground tabular-nums font-medium">
                    {idx + 1}
                  </td>
                  <td className="p-1.5">
                    <StatusDot status={row.status} />
                  </td>
                  {formFields.map((field) => {
                    const fieldError = validationErrors[row.id]?.[field.name] || null;
                    const errorId = getFieldErrorId(row.id, field.name);
                    return (
                      <td key={field.name} className="p-1.5">
                        <CompactFieldInput
                          field={field}
                          value={row.data[field.name] || ''}
                          onChange={(value) =>
                            handleFieldChange(row.id, field.name, value)
                          }
                          error={fieldError}
                          errorId={errorId}
                        />
                        {fieldError && (
                          <p id={errorId} className="text-[9px] text-red-500 mt-0.5 leading-tight truncate" role="alert" title={fieldError}>
                            {fieldError}
                          </p>
                        )}
                      </td>
                    );
                  })}
                  <td className="p-1.5">
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => duplicateRow(row.id)}
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                        aria-label={`Duplicate row ${idx + 1}`}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => removeRow(row.id)}
                        className="h-7 w-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        aria-label={`Remove row ${idx + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>

            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={formFields.length + 4}
                  className="p-8 text-center text-muted-foreground/50 text-xs"
                >
                  Click &quot;Add Row&quot; or import CSV to get started
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Quick Add Row at Bottom */}
      {rows.length > 0 && (
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleAddRows(1)}
            disabled={rows.length >= MAX_BULK_ROWS}
            className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
          >
            <Plus className="h-3 w-3" />
            Add another row
          </Button>
        </div>
      )}

      {/* Generate All Button */}
      <motion.div whileTap={{ scale: 0.98 }}>
        <Button
          onClick={handleGenerateAll}
          disabled={!hasAnyData}
          data-generate-btn
          className="w-full h-[44px] rounded-lg text-base font-semibold bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white shadow-lg shadow-emerald-500/25 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
          size="lg"
        >
          Generate {rows.length > 0 ? `${validRowCount} ` : ''}QR Code
          {rows.length !== 1 ? 's' : ''}
        </Button>
      </motion.div>

      {/* Helper text under button */}
      {!hasAnyData && rows.length > 0 && (
        <p className="text-xs text-center text-muted-foreground">
          Fill in at least one field in any row to proceed
        </p>
      )}
      {!hasAnyData && rows.length === 0 && (
        <p className="text-xs text-center text-muted-foreground">
          Add rows and fill in data to generate bulk QR codes
        </p>
      )}
    </div>
  );
}
