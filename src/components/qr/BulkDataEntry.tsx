'use client';

import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useBulkStore, MAX_BULK_ROWS, MAX_CSV_FILE_SIZE, MAX_FIELD_LENGTH, parseCSVLine, type BulkRow } from '@/lib/bulk-store';
import { useShallow } from 'zustand/react/shallow';
// ✅ Performance: Import lightweight CATEGORIES from qr-categories (5KB).
// getTypeById needs the full QR_TYPES array — acceptable since BulkDataEntry
// only renders in Step 2 (after BulkTypeList already loaded the 800KB).
import { CATEGORIES } from '@/lib/qr-categories';
import { getTypeById } from '@/lib/qr-types';
import type { FormField } from '@/lib/qr-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import {
  ArrowLeft, Plus, Trash2, Upload, FileSpreadsheet, X, Copy, AlertTriangle,
  FileUp, CheckSquare, Square, Search, ArrowUpDown, Pencil, FileDown,
  CheckCircle2, XCircle, Clock, Repeat, Link2, ListOrdered, Merge,
  Keyboard, Undo2, Redo2, Type, ExternalLink, Globe, Zap, HelpCircle,
  LayoutGrid
} from '@/components/shared/sprite-icons';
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

// ─── Enhanced Status Icon (Feature #8) ────────────────────────────────────

function StatusIcon({
  status,
  hasErrors,
  hasRequiredMissing,
  isQueued,
}: {
  status: 'pending' | 'generating' | 'done' | 'error';
  hasErrors?: boolean;
  hasRequiredMissing?: boolean;
  isQueued?: boolean;
}) {
  // Priority: error > done > generating > queued > incomplete > pending
  if (status === 'error' || hasErrors) {
    return <span role="status" aria-label="Error" title="Error" className="shrink-0"><XCircle className="h-4 w-4 text-red-500" /></span>;
  }
  if (status === 'done') {
    return <span role="status" aria-label="Done" title="Valid" className="shrink-0"><CheckCircle2 className="h-4 w-4 text-emerald-500" /></span>;
  }
  if (status === 'generating') {
    return <span role="status" aria-label="Generating" title="Generating" className="shrink-0"><Clock className="h-4 w-4 text-muted-foreground animate-pulse" /></span>;
  }
  if (hasRequiredMissing) {
    return <span role="status" aria-label="Incomplete" title="Missing required fields" className="shrink-0"><AlertTriangle className="h-4 w-4 text-amber-500" /></span>;
  }
  // ✅ Enterprise: "Queued" badge for rows beyond the 50-row live preview limit
  // When a user adds >50 rows, rows 51+ show "⏳ Queued" instead of "Pending"
  // so they understand live preview is capped, not broken.
  if (isQueued) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span role="status" aria-label="Queued" className="shrink-0 cursor-help">
            <Badge variant="outline" className="text-blue-600 border-blue-200 bg-blue-50 dark:text-blue-400 dark:border-blue-800 dark:bg-blue-950/30 text-[11px] px-1.5 py-0 gap-0.5 font-medium">
              <Clock className="h-2.5 w-2.5" />
              Queued
            </Badge>
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          Will be generated on the Download step
        </TooltipContent>
      </Tooltip>
    );
  }
  return <span role="status" aria-label="Pending" title="Pending" className="shrink-0"><Clock className="h-4 w-4 text-muted-foreground/40" /></span>;
}


// ─── Compact Field Input ─────────────────────────────────────────────────────

function CompactFieldInput({
  field,
  value,
  onChange,
  error,
  errorId,
  onKeyDown,
  onPaste,
}: {
  field: FormField;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  errorId?: string;
  onKeyDown?: (e: React.KeyboardEvent) => void;
  onPaste?: (e: React.ClipboardEvent) => void;
}) {
  // 🛡️ Truncation Detection: Visual warning when user hits MAX_FIELD_LENGTH cap
  const isAtCap = typeof value === 'string' && value.length >= MAX_FIELD_LENGTH;

  const inputClasses =
    'h-10 text-sm rounded-md transition-colors duration-150 focus-visible:border-primary focus-visible:ring-primary/20';
  const errorClasses = error ? 'border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20' : '';
  // 🛡️ Red border + red ring when at field cap (truncation imminent/occurred)
  const capClasses = isAtCap ? 'border-red-500 bg-red-50 dark:bg-red-950/20 focus-visible:border-red-500 focus-visible:ring-red-500/20' : '';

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
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          placeholder={field.placeholder || field.label}
          className={`${inputClasses} ${errorClasses} ${capClasses} ${field.prefix ? 'pl-14' : ''}`}
          aria-label={field.label}
          aria-invalid={!!error || isAtCap}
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
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
            {field.prefix}
          </span>
        )}
        {isAtCap && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-red-500 pointer-events-none bg-red-50 dark:bg-red-950/40 px-1 rounded">
            MAX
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
          className="h-3.5 w-3.5 rounded border-muted-foreground/40 accent-primary"
          aria-label={field.label}
          aria-invalid={!!error}
          aria-errormessage={error ? errorId : undefined}
        />
        <span className="text-xs text-muted-foreground">Yes</span>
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
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        placeholder={field.placeholder || field.label}
        maxLength={field.maxLength}
        min={field.min}
        max={field.max}
        autoComplete={field.autoComplete}
        className={`${inputClasses} ${errorClasses} ${capClasses} ${field.prefix ? 'pl-14' : ''} ${isAtCap ? 'pr-10' : ''}`}
        aria-label={field.label}
        aria-invalid={!!error || isAtCap}
        aria-errormessage={error ? errorId : undefined}
      />
      {field.prefix && (
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
          {field.prefix}
        </span>
      )}
      {isAtCap && (
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-red-500 pointer-events-none bg-red-50 dark:bg-red-950/40 px-1 rounded">
          MAX
        </span>
      )}
    </div>
  );
}

// ─── CSV Import Section (Enhanced with Feature #3 Smart Column Picker, Feature #4 Filename Column) ──────

function CSVImportSection({
  fieldNames,
  formFields,
  onImport,
  onImportWithMapping,
  onClose,
}: {
  fieldNames: string[];
  formFields: FormField[];
  onImport: (csvText: string) => void;
  onImportWithMapping: (csvText: string, columnMapping: Record<string, string>, filenameColumn?: string | null) => void;
  onClose: () => void;
}) {
  const [csvText, setCsvText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showColumnMapper, setShowColumnMapper] = useState(false);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [filenameColumn, setFilenameColumn] = useState<string | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Detect CSV headers and check if they match field names
  const detectHeaders = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const lines = trimmed.split('\n');
    if (lines.length === 0) return;
    const headers = parseCSVLine(lines[0]).map(h => h.trim());
    setCsvHeaders(headers);

    // Check if headers match field names
    const fieldNamesLower = fieldNames.map(f => f.toLowerCase());
    const headersLower = headers.map(h => h.toLowerCase());
    const hasMatch = headersLower.some(h => fieldNamesLower.includes(h));

    // Auto-generate initial mapping
    const initialMapping: Record<string, string> = {};
    headers.forEach(header => {
      const headerLower = header.toLowerCase();
      const matchingField = fieldNames.find(fn => fn.toLowerCase() === headerLower);
      if (matchingField) {
        initialMapping[header] = matchingField;
      } else {
        initialMapping[header] = '';
      }
    });
    setColumnMapping(initialMapping);

    // If headers don't fully match, show column mapper
    const allMatch = headersLower.length > 0 && headersLower.every(h => fieldNamesLower.includes(h));
    if (!allMatch && hasMatch) {
      setShowColumnMapper(true);
    } else {
      setShowColumnMapper(false);
    }
  }, [fieldNames]);

  const handleTextChange = useCallback((text: string) => {
    setCsvText(text);
    setError(null);
    if (text.trim()) {
      detectHeaders(text);
    } else {
      setCsvHeaders([]);
      setShowColumnMapper(false);
    }
  }, [detectHeaders]);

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

    // If column mapper is visible, use mapped import
    if (showColumnMapper) {
      // Validate that at least one column is mapped
      const hasMappedField = Object.values(columnMapping).some(v => v);
      if (!hasMappedField) {
        setError('Please map at least one CSV column to a form field');
        return;
      }
      onImportWithMapping(trimmed, columnMapping, filenameColumn);
    } else {
      onImport(trimmed);
    }
    setError(null);
    setCsvText('');
    onClose();
  }, [csvText, fieldNames, onImport, onImportWithMapping, onClose, showColumnMapper, columnMapping, filenameColumn]);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden"
    >
      <div className="rounded-lg border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-primary dark:text-foreground" />
            <span className="text-xs sm:text-sm font-medium">Import CSV Data</span>
            {showColumnMapper && (
              <Badge variant="outline" className="text-[11px] px-1 py-0 border-amber-400 text-amber-600 dark:border-amber-600 dark:text-amber-400">
                Column Mapping
              </Badge>
            )}
          </div>
          <button
            onClick={onClose}
            className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
            aria-label="Close CSV import"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="text-xs sm:text-xs text-muted-foreground space-y-1">
          <p>Paste CSV data below. Each row becomes one QR code.</p>
          <p>
            Columns map to: <span className="font-medium text-foreground">{fieldNames.join(', ')}</span>
          </p>
          <p>First row is auto-detected as header if it matches field names.</p>
        </div>

        <textarea
          ref={textareaRef}
          value={csvText}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={`e.g.\n${fieldNames.join(',')}\nvalue1,value2,value3`}
          className="w-full min-h-[100px] sm:min-h-[120px] text-xs rounded-md border border-border bg-background px-3 py-2 resize-y font-mono placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary"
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

        {/* Feature #3: Smart Column Mapper */}
        {showColumnMapper && csvHeaders.length > 0 && (
          <div className="rounded-md border border-amber-200/50 dark:border-amber-800/40 bg-amber-50/30 dark:bg-amber-950/10 p-3 space-y-2">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
              <span className="text-xs sm:text-xs font-medium text-amber-700 dark:text-amber-400">
                Column Mapping Required
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Some CSV columns don&apos;t match form fields. Map them below:
            </p>
            <div className="space-y-1.5 max-h-48 overflow-y-auto overscroll-y-contain">
              {csvHeaders.map(header => (
                <div key={header} className="flex items-center gap-2">
                  <span className="text-xs font-mono text-foreground min-w-[100px] truncate" title={header}>
                    {header}
                  </span>
                  <span className="text-xs text-muted-foreground">→</span>
                  <select
                    value={columnMapping[header] || ''}
                    onChange={(e) => setColumnMapping(prev => ({ ...prev, [header]: e.target.value }))}
                    className="h-10 text-sm rounded-md border border-border bg-background px-3 flex-1"
                    aria-label={`Map ${header} to field`}
                  >
                    <option value="">— Skip —</option>
                    {formFields.map(f => (
                      <option key={f.name} value={f.name}>{f.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {/* Feature #4: Filename Column Picker */}
            <div className="flex items-center gap-2 pt-1 border-t border-border/40">
              <span className="text-xs text-muted-foreground whitespace-nowrap">Filename from:</span>
              <select
                value={filenameColumn || ''}
                onChange={(e) => setFilenameColumn(e.target.value || null)}
                className="h-10 text-sm rounded-md border border-border bg-background px-3 flex-1"
                aria-label="Select column for filenames"
              >
                <option value="">— None —</option>
                {csvHeaders.map(h => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Feature #4: Filename Column Picker (always visible when headers present, even without mapper) */}
        {!showColumnMapper && csvHeaders.length > 0 && (
          <div className="flex items-center gap-2">
            <Type className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground whitespace-nowrap">Filename from column:</span>
            <select
              value={filenameColumn || ''}
              onChange={(e) => setFilenameColumn(e.target.value || null)}
              className="h-10 text-sm rounded-md border border-border bg-background px-3 flex-1"
              aria-label="Select column for filenames"
            >
              <option value="">— Auto —</option>
              {csvHeaders.map(h => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            onClick={handleImport}
            size="sm"
            className="h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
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
              setCsvHeaders([]);
              setShowColumnMapper(false);
            }}
            className="h-10 text-sm"
          >
            Clear
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Enterprise: Virtualized Desktop Table ──────────────────────────────────

function DesktopVirtualizedTable({
  displayRows,
  formFields,
  selectedRowIds,
  toggleRowSelection,
  validationErrors,
  hasRowRequiredMissing,
  handleFieldChange,
  handleFieldKeyDown,
  duplicateRow,
  removeRow,
  _pushUndoSnapshot,
  isAllSelected,
  isSomeSelected,
  selectAllRows,
  deselectAllRows,
  filenameColumn,
  getFieldErrorId,
  handleSmartAutoAdd,
}: {
  displayRows: BulkRow[];
  formFields: FormField[];
  selectedRowIds: Set<string>;
  toggleRowSelection: (id: string) => void;
  validationErrors: Record<string, Record<string, string | null>>;
  hasRowRequiredMissing: (row: BulkRow) => boolean;
  handleFieldChange: (rowId: string, fieldName: string, value: string) => void;
  handleFieldKeyDown: (e: React.KeyboardEvent, rowId: string, fieldName: string) => void;
  duplicateRow: (id: string) => void;
  removeRow: (id: string) => void;
  _pushUndoSnapshot: () => void;
  isAllSelected: boolean;
  isSomeSelected: boolean;
  selectAllRows: () => void;
  deselectAllRows: () => void;
  filenameColumn: string | null;
  getFieldErrorId: (rowId: string, fieldName: string) => string;
  handleSmartAutoAdd: (rowId: string, fieldName: string) => void;
}) {
  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: displayRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48, // Estimated height of each row in px
    overscan: 5, // Render 5 rows above/below viewport
  });

  return (
    <div className="hidden sm:block rounded-lg border border-border/60 overflow-hidden">
      {/* Fixed header */}
      <div className="overflow-x-auto overscroll-x-contain" style={{ overscrollBehaviorY: 'none' }}>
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
                    <div className="h-3.5 w-3.5 rounded border-2 border-primary bg-primary/10 flex items-center justify-center">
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
              <th className="p-2 w-7" scope="col">
                <span className="sr-only">Status</span>
              </th>
              {filenameColumn && (
                <th className="p-2 text-left font-medium text-muted-foreground whitespace-nowrap" scope="col">
                  Filename
                </th>
              )}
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
        </table>
      </div>

      {/* Virtualized scrollable body */}
      <div
        ref={parentRef}
        className="overflow-auto overscroll-contain"
        style={{ maxHeight: displayRows.length > 20 ? '480px' : 'auto' }}
      >
        <div
          style={{
            height: `${rowVirtualizer.getTotalSize()}px`,
            width: '100%',
            position: 'relative',
          }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualRow) => {
            const row = displayRows[virtualRow.index];
            if (!row) return null;
            const idx = virtualRow.index;

            return (
              <div
                key={row.id}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualRow.size}px`,
                  transform: `translateY(${virtualRow.start}px)`,
                }}
                className={`flex items-center border-b border-border/20 px-2 ${selectedRowIds.has(row.id) ? 'bg-primary/10 dark:bg-primary/15' : 'hover:bg-muted/20'}`}
              >
                {/* Checkbox */}
                <div className="w-8 shrink-0 flex items-center justify-center">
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
                </div>
                {/* Row number */}
                <div className="w-10 shrink-0 text-muted-foreground tabular-nums font-medium text-center">
                  {idx + 1}
                </div>
                {/* Status icon */}
                <div className="w-7 shrink-0 flex items-center justify-center">
                  <StatusIcon
                    status={row.status}
                    hasErrors={!!validationErrors[row.id] && Object.values(validationErrors[row.id]).some(e => e)}
                    hasRequiredMissing={hasRowRequiredMissing(row)}
                    isQueued={row.status === 'pending' && !row.encodedContent && idx >= 50}
                  />
                </div>
                {/* Filename cell */}
                {filenameColumn && (
                  <div className="shrink-0 w-[120px] text-xs text-muted-foreground truncate pr-2" title={row._filename}>
                    {row._filename || '—'}
                  </div>
                )}
                {/* Field inputs */}
                {formFields.map((field) => {
                  const fieldError = validationErrors[row.id]?.[field.name] || null;
                  const errorId = getFieldErrorId(row.id, field.name);
                  return (
                    <div key={field.name} className="flex-1 min-w-[120px] px-0.5">
                      <CompactFieldInput
                        field={field}
                        value={row.data[field.name] || ''}
                        onChange={(value) =>
                          handleFieldChange(row.id, field.name, value)
                        }
                        onKeyDown={(e) => handleFieldKeyDown(e, row.id, field.name)}
                        onPaste={() => handleSmartAutoAdd(row.id, field.name)}
                        error={fieldError}
                        errorId={errorId}
                      />
                      {fieldError && (
                        <p id={errorId} className="text-[11px] text-red-500 mt-0.5 leading-tight truncate" role="alert" title={fieldError}>
                          {fieldError}
                        </p>
                      )}
                    </div>
                  );
                })}
                {/* Actions */}
                <div className="w-16 shrink-0 flex items-center gap-0.5 justify-center">
                  <button
                    onClick={() => { _pushUndoSnapshot(); duplicateRow(row.id); }}
                    className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                    aria-label={`Duplicate row ${idx + 1}`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => { _pushUndoSnapshot(); removeRow(row.id); }}
                    className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    aria-label={`Remove row ${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {displayRows.length === 0 && (
          <div className="p-8 text-center text-muted-foreground/50 text-xs">
            Click &quot;Add Row&quot;, Power Paste, or drag & drop CSV to get started
          </div>
        )}
      </div>
      {/* Row count indicator */}
      {displayRows.length > 20 && (
        <div className="border-t border-border/30 px-3 py-1.5 text-[11px] text-muted-foreground/50 text-center bg-muted/20">
          Showing {rowVirtualizer.getVirtualItems().length} of {displayRows.length} rows (virtualized)
        </div>
      )}
    </div>
  );
}

// ─── Main BulkDataEntry Component ────────────────────────────────────────────

export default function BulkDataEntry() {
  const {
    selectedTypeId, rows, addRowWithDefaults, addMultipleRows, addMultipleRowsWithDifferentData, duplicateRow, duplicateRows,
    removeRow, removeSelectedRows, updateRowData, importCSV, importCSVWithMapping, clearRows,
    setStep, goBack, selectedRowIds, toggleRowSelection, selectAllRows, deselectAllRows,
    // New store methods
    mixedMode, setMixedMode, setRowType,
    sequentialConfig, setSequentialConfig, applySequentialNumbering,
    columnMerge, setColumnMerge, applyColumnMerge,
    undo, redo, canUndo, canRedo, _pushUndoSnapshot,
    filenameColumn, setFilenameColumn,
    liveEncodeRows,
  } = useBulkStore(useShallow((s) => ({
    selectedTypeId: s.selectedTypeId, rows: s.rows,
    addRowWithDefaults: s.addRowWithDefaults, addMultipleRows: s.addMultipleRows,
    addMultipleRowsWithDifferentData: s.addMultipleRowsWithDifferentData,
    duplicateRow: s.duplicateRow, duplicateRows: s.duplicateRows,
    removeRow: s.removeRow, removeSelectedRows: s.removeSelectedRows,
    updateRowData: s.updateRowData, importCSV: s.importCSV,
    importCSVWithMapping: s.importCSVWithMapping, clearRows: s.clearRows,
    setStep: s.setStep, goBack: s.goBack,
    selectedRowIds: s.selectedRowIds, toggleRowSelection: s.toggleRowSelection,
    selectAllRows: s.selectAllRows, deselectAllRows: s.deselectAllRows,
    mixedMode: s.mixedMode, setMixedMode: s.setMixedMode, setRowType: s.setRowType,
    sequentialConfig: s.sequentialConfig, setSequentialConfig: s.setSequentialConfig,
    applySequentialNumbering: s.applySequentialNumbering,
    columnMerge: s.columnMerge, setColumnMerge: s.setColumnMerge,
    applyColumnMerge: s.applyColumnMerge,
    undo: s.undo, redo: s.redo, canUndo: s.canUndo, canRedo: s.canRedo,
    _pushUndoSnapshot: s._pushUndoSnapshot,
    filenameColumn: s.filenameColumn, setFilenameColumn: s.setFilenameColumn,
    liveEncodeRows: s.liveEncodeRows,
  })));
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
  const [sortField, setSortField] = useState<string>('#');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [validationResults, setValidationResults] = useState<Record<string, Record<string, string | null>>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Feature #1: Repeat ×N state
  const [showRepeatInput, setShowRepeatInput] = useState(false);
  const [repeatCount, setRepeatCount] = useState(10);

  // Feature #2: Paste URLs state
  const [showPasteURLs, setShowPasteURLs] = useState(false);
  const [pasteURLsText, setPasteURLsText] = useState('');

  // Feature #13: Sequential numbering panel
  const [showSequentialPanel, setShowSequentialPanel] = useState(false);

  // Feature #16: Google Sheets import
  const [showGoogleSheets, setShowGoogleSheets] = useState(false);
  const [googleSheetsUrl, setGoogleSheetsUrl] = useState('');
  const [googleSheetsLoading, setGoogleSheetsLoading] = useState(false);

  // Feature #17: Keyboard shortcuts
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Feature #18: Column merge panel
  const [showColumnMergePanel, setShowColumnMergePanel] = useState(false);

  // Feature: URL Sequencer (UTM Builder)
  // 🔴 FIX U2: These sequencer fields are intentionally COMPONENT-LOCAL state (not in
  // the Zustand store / IndexedDB session). They are transient tool configuration —
  // the user sets them, generates rows once, and the config is no longer needed.
  // Persisting them would clutter the session save and add restore complexity for no
  // benefit. If a user refreshes mid-config, they re-enter the 5 values (<10 seconds).
  const [showURLSequencer, setShowURLSequencer] = useState(false);
  const [sequencerBaseURL, setSequencerBaseURL] = useState('');
  const [sequencerParam, setSequencerParam] = useState('?id=');
  const [sequencerStart, setSequencerStart] = useState(1);
  const [sequencerEnd, setSequencerEnd] = useState(10);
  const [sequencerStep, setSequencerStep] = useState(1);
  const [sequencerPad, setSequencerPad] = useState(0);

  // Feature #6: Drag-drop state
  const [isDragOver, setIsDragOver] = useState(false);

  // Feature #11: Sort dropdown
  const [showSortDropdown, setShowSortDropdown] = useState(false);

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

  // ─── Live Preview: Auto-encode rows as data is entered (debounced 300ms) ───
  // ✅ Enterprise: ONLY auto-encode for small batches (≤50 rows).
  // Large imports (100+ rows) would freeze the UI on Step 2.
  // Step 3 (BulkDownloadPanel) handles heavy generation with chunked batches.
  useEffect(() => {
    if (!selectedTypeId) return;
    // Don't auto-encode while generation is in progress
    if (useBulkStore.getState().isGenerating) return;
    // ✅ Cap: Skip live encoding for large datasets — Step 3 will do the heavy lifting
    if (rows.length > 50) return;

    const timer = setTimeout(() => {
      liveEncodeRows();
    }, 300);
    return () => clearTimeout(timer);
  }, [rows, selectedTypeId, liveEncodeRows]);

  // Feature #17: Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle shortcuts when typing in input/textarea
      const target = e.target as HTMLElement;
      const isInputFocused = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';

      // Ctrl+Z: Undo (Feature #20)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        if (canUndo()) {
          e.preventDefault();
          undo();
          toast.info('Undo');
        }
        return;
      }

      // Ctrl+Shift+Z: Redo (Feature #20)
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
        if (canRedo()) {
          e.preventDefault();
          redo();
          toast.info('Redo');
        }
        return;
      }

      // Ctrl+Shift+Delete: Clear All (Feature #9)
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Delete') {
        e.preventDefault();
        if (rows.length > 0) {
          _pushUndoSnapshot();
          clearRows();
          setTouchedFields({});
          toast.success('All rows cleared');
        }
        return;
      }

      // Ctrl+A: Select all rows (Feature #17) — only when not in input
      if ((e.ctrlKey || e.metaKey) && e.key === 'a' && !isInputFocused) {
        e.preventDefault();
        selectAllRows();
        return;
      }

      // Delete: Delete selected rows (Feature #17)
      if (e.key === 'Delete' && !isInputFocused && selectedRowIds.size > 0) {
        e.preventDefault();
        _pushUndoSnapshot();
        removeSelectedRows();
        toast.success(`Deleted ${selectedRowIds.size} rows`);
        return;
      }

      // Escape: Close panels / deselect
      if (e.key === 'Escape') {
        if (showPasteURLs) { setShowPasteURLs(false); return; }
        if (showRepeatInput) { setShowRepeatInput(false); return; }
        if (showSequentialPanel) { setShowSequentialPanel(false); return; }
        if (showColumnMergePanel) { setShowColumnMergePanel(false); return; }
        if (showURLSequencer) { setShowURLSequencer(false); return; }
        if (showGoogleSheets) { setShowGoogleSheets(false); return; }
        if (showShortcuts) { setShowShortcuts(false); return; }
        if (selectedRowIds.size > 0) { deselectAllRows(); return; }
        return;
      }

      // ?: Show shortcuts (Feature #17) — only when not in input
      if (e.key === '?' && !isInputFocused) {
        e.preventDefault();
        setShowShortcuts(prev => !prev);
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo, rows, clearRows, setTouchedFields, _pushUndoSnapshot, selectAllRows, deselectAllRows, removeSelectedRows, selectedRowIds, showPasteURLs, showRepeatInput, showSequentialPanel, showColumnMergePanel, showURLSequencer, showGoogleSheets, showShortcuts]);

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

  // Feature #19: Live size estimate
  const sizeEstimate = useMemo(() => {
    const format = useBulkStore.getState().downloadFormat;
    let sizePerQR: number;
    switch (format) {
      case 'svg': sizePerQR = 2; break;   // ~2KB per SVG
      case 'pdf': sizePerQR = 15; break;   // ~15KB per PDF
      case 'eps': sizePerQR = 5; break;    // ~5KB per EPS
      default: sizePerQR = 3; break;       // ~3KB per PNG/JPG
    }
    const totalKB = validRowCount * sizePerQR;
    if (totalKB < 1024) return `~${totalKB.toFixed(1)}KB`;
    return `~${(totalKB / 1024).toFixed(1)}MB`;
  }, [rows, validRowCount]);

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
    } else {
      // Feature #11: Sort by any field
      const fieldName = sortField;
      sorted.sort((a, b) => {
        const av = a.data[fieldName] || '';
        const bv = b.data[fieldName] || '';
        const diff = av.localeCompare(bv);
        return sortDir === 'asc' ? diff : -diff;
      });
    }
    return sorted;
  }, [rows, searchFilter, sortField, sortDir]);

  // Is select-all checked?
  const isAllSelected = rows.length > 0 && selectedRowIds.size === rows.length;
  const isSomeSelected = selectedRowIds.size > 0 && !isAllSelected;

  // Feature #8: Check if a row has missing required fields
  const hasRowRequiredMissing = useCallback((row: typeof rows[0]) => {
    if (!selectedType) return false;
    return selectedType.formFields.some(f => f.required && !row.data[f.name]?.trim());
  }, [selectedType]);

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
    _pushUndoSnapshot();
    duplicateRows(allIds);
    toast.success(`Duplicated ${allIds.length} rows`);
  }, [rows, duplicateRows, _pushUndoSnapshot]);

  // ⚡ Smart Auto-Add: When user pastes into an empty field, auto-spawn next row
  const handleSmartAutoAdd = useCallback((rowId: string, fieldName: string) => {
    const currentRow = rows.find(r => r.id === rowId);
    if (!currentRow) return;
    // Only auto-add if this is the last row and the field was empty before paste
    const isLastRow = rows[rows.length - 1]?.id === rowId;
    const fieldWasEmpty = !currentRow.data[fieldName]?.trim();
    if (isLastRow && fieldWasEmpty) {
      // Spawn a new empty row after a tiny delay so paste completes first
      setTimeout(() => {
        addRowWithDefaults({});
      }, 50);
    }
  }, [rows, addRowWithDefaults]);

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
      _pushUndoSnapshot();
      const fieldNames = selectedType.formFields.map((f) => f.name);
      const result = importCSV(csvText, fieldNames);
      if (result.skipped > 0) {
        toast.info(`Imported ${result.imported} rows, skipped ${result.skipped} (limit: ${MAX_BULK_ROWS})`);
      } else {
        toast.success(`Imported ${result.imported} rows`);
      }
    },
    [selectedType, importCSV, _pushUndoSnapshot],
  );

  // Feature #3: Handle CSV import with column mapping
  const handleCSVImportWithMapping = useCallback(
    (csvText: string, columnMapping: Record<string, string>, filenameCol?: string | null) => {
      if (!selectedType) return;
      _pushUndoSnapshot();
      setFilenameColumn(filenameCol ?? null);
      const result = importCSVWithMapping(csvText, columnMapping, filenameCol);
      if (result.skipped > 0) {
        toast.info(`Imported ${result.imported} rows, skipped ${result.skipped} (limit: ${MAX_BULK_ROWS})`);
      } else {
        toast.success(`Imported ${result.imported} rows with column mapping`);
      }
    },
    [selectedType, importCSVWithMapping, _pushUndoSnapshot, setFilenameColumn],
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
      e.target.value = '';
    },
    [handleCSVImport],
  );

  // Feature #6: Handle drag-drop CSV
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length === 0) return;

    const file = files[0];
    if (file.size > MAX_CSV_FILE_SIZE) {
      toast.error(`File too large. Maximum size is ${Math.round(MAX_CSV_FILE_SIZE / 1024 / 1024)}MB`);
      return;
    }
    if (!file.name.endsWith('.csv') && !file.type.includes('text') && !file.type.includes('csv')) {
      toast.error('Please drop a CSV file');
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
  }, [handleCSVImport]);

  // Add multiple rows with defaults (using batch operation)
  const handleAddRows = useCallback(
    (count: number = 1) => {
      const defaults: Record<string, string> = {};
      selectedType?.formFields.forEach((f) => {
        if (f.defaultValue) defaults[f.name] = f.defaultValue;
      });
      _pushUndoSnapshot();
      if (count === 1) {
        addRowWithDefaults(defaults);
      } else {
        addMultipleRows(defaults, count);
      }
    },
    [addRowWithDefaults, addMultipleRows, selectedType, _pushUndoSnapshot],
  );

  // Feature #1: Repeat ×N
  const handleRepeatN = useCallback(() => {
    if (repeatCount < 1 || repeatCount > 500) {
      toast.error('Count must be between 1 and 500');
      return;
    }
    // Get source row data: selected row, or first row, or empty
    let sourceData: Record<string, string> = {};
    if (selectedRowIds.size === 1) {
      const selectedRow = rows.find(r => selectedRowIds.has(r.id));
      if (selectedRow) sourceData = { ...selectedRow.data };
    } else if (rows.length > 0) {
      sourceData = { ...rows[0].data };
    }
    _pushUndoSnapshot();
    addMultipleRows(sourceData, repeatCount);
    toast.success(`Added ${repeatCount} repeated rows`);
    setShowRepeatInput(false);
    setRepeatCount(10);
  }, [repeatCount, rows, selectedRowIds, addMultipleRows, _pushUndoSnapshot]);

  // Feature #2: Paste URLs
  const handlePasteURLs = useCallback(() => {
    const lines = pasteURLsText.trim().split('\n').filter(l => l.trim());
    if (lines.length === 0) {
      toast.error('No URLs found');
      return;
    }

    _pushUndoSnapshot();

    // Determine the first field to fill
    const firstField = selectedType?.formFields[0]?.name;
    if (!firstField) {
      toast.error('No fields available');
      return;
    }

    // ✅ PERF FIX: Use batch add (single Zustand set() call) instead of O(N²) individual calls
    const count = Math.min(lines.length, MAX_BULK_ROWS - rows.length);
    const rowsData = lines.slice(0, count).map(l => ({ [firstField]: l.trim() }));
    addMultipleRowsWithDifferentData(rowsData);

    toast.success(`Added ${count} rows from pasted data`);
    setShowPasteURLs(false);
    setPasteURLsText('');
  }, [pasteURLsText, selectedType, rows.length, addMultipleRowsWithDifferentData, _pushUndoSnapshot]);

  // Feature #15: Quick Start examples
  const handleQuickStart = useCallback(() => {
    if (!selectedType) return;
    _pushUndoSnapshot();
    const examples: Record<string, string>[] = [];
    for (let i = 1; i <= 3; i++) {
      const data: Record<string, string> = {};
      selectedType.formFields.forEach((f) => {
        if (f.type === 'url') data[f.name] = `https://example${i}.com`;
        else if (f.type === 'email') data[f.name] = `user${i}@example.com`;
        else if (f.type === 'tel') data[f.name] = `+1-555-000${i}`;
        else if (f.type === 'number') data[f.name] = `${i * 10}`;
        else data[f.name] = `Sample ${f.label} ${i}`;
      });
      examples.push(data);
    }
    examples.forEach(data => addRowWithDefaults(data));
    toast.success('Added 3 example rows');
  }, [selectedType, addRowWithDefaults, _pushUndoSnapshot]);

  // Feature #16: Google Sheets import
  const handleGoogleSheetsImport = useCallback(async () => {
    if (!googleSheetsUrl.trim()) {
      toast.error('Please enter a Google Sheets CSV URL');
      return;
    }

    // Validate it looks like a CSV URL
    if (!googleSheetsUrl.includes('docs.google.com') && !googleSheetsUrl.startsWith('https://')) {
      toast.error('Please enter a valid published CSV URL');
      return;
    }

    setGoogleSheetsLoading(true);
    try {
      const response = await fetch(googleSheetsUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const csvText = await response.text();
      if (!csvText.trim()) {
        toast.error('Empty response from Google Sheets');
        return;
      }
      _pushUndoSnapshot();
      const fieldNames = selectedType?.formFields.map((f) => f.name) || [];
      const result = importCSV(csvText, fieldNames);
      if (result.skipped > 0) {
        toast.info(`Imported ${result.imported} rows, skipped ${result.skipped}`);
      } else {
        toast.success(`Imported ${result.imported} rows from Google Sheets`);
      }
      setShowGoogleSheets(false);
      setGoogleSheetsUrl('');
    } catch (_err) {
      toast.error('Failed to fetch Google Sheets data. Make sure the sheet is published as CSV.');
    } finally {
      setGoogleSheetsLoading(false);
    }
  }, [googleSheetsUrl, selectedType, importCSV, _pushUndoSnapshot]);

  // Feature #13: Apply sequential numbering
  const handleApplySequential = useCallback(() => {
    if (!sequentialConfig.field) {
      toast.error('Please select a field to number');
      return;
    }
    _pushUndoSnapshot();
    applySequentialNumbering();
    toast.success(`Applied sequential numbering to ${rows.length} rows`);
    setShowSequentialPanel(false);
  }, [sequentialConfig, applySequentialNumbering, rows.length, _pushUndoSnapshot]);

  // Feature #18: Apply column merge
  const handleApplyColumnMerge = useCallback(() => {
    if (columnMerge.fields.length < 2) {
      toast.error('Select at least 2 fields to merge');
      return;
    }
    if (!columnMerge.targetField) {
      toast.error('Select a target field for the merged value');
      return;
    }
    _pushUndoSnapshot();
    applyColumnMerge();
    toast.success(`Merged columns applied to ${rows.length} rows`);
    setShowColumnMergePanel(false);
  }, [columnMerge, applyColumnMerge, rows.length, _pushUndoSnapshot]);

  // URL Sequencer: Generate rows with sequential URLs/UTM parameters
  const handleURLSequence = useCallback(() => {
    if (!sequencerBaseURL.trim()) {
      toast.error('Please enter a base URL');
      return;
    }
    if (sequencerEnd < sequencerStart) {
      toast.error('End number must be ≥ start number');
      return;
    }
    const count = Math.floor((sequencerEnd - sequencerStart) / sequencerStep) + 1;
    // 🔴 FIX U4: Guard against 0-row generation (e.g. step larger than range, or step ≤ 0).
    // Previously the loop would silently produce 0 rows with no error message.
    if (count <= 0 || sequencerStep <= 0) {
      toast.error('No rows generated', {
        description: 'Check start/end/step values — step must be ≥ 1 and end must be ≥ start.',
        duration: 5000,
      });
      return;
    }
    if (count > MAX_BULK_ROWS - rows.length) {
      toast.error(`Not enough room. Only ${MAX_BULK_ROWS - rows.length} rows available.`);
      return;
    }

    _pushUndoSnapshot();

    // 🔴 FIX U3: Resolve the primary field dynamically instead of hardcoding formFields[0].
    // Prefer a URL/website/link field; fallback to first field. Previously the sequencer
    // always mapped to formFields[0], which is wrong for non-URL QR types or types where
    // the URL field isn't first (e.g. vCard where 'website' is the 5th field).
    const urlField = selectedType?.formFields.find(f =>
      f.name === 'url' || f.name === 'website' || f.name === 'link'
    )?.name || selectedType?.formFields[0]?.name;
    if (!urlField) {
      toast.error('No fields available for this QR type');
      return;
    }

    for (let i = sequencerStart; i <= sequencerEnd; i += sequencerStep) {
      const numStr = String(i).padStart(sequencerPad, '0');
      const url = `${sequencerBaseURL}${sequencerParam}${numStr}`;
      addRowWithDefaults({ [urlField]: url });
    }

    toast.success(`Generated ${count} sequential URLs`);
    setShowURLSequencer(false);
    // Reset state
    setSequencerBaseURL('');
    setSequencerParam('?id=');
    setSequencerStart(1);
    setSequencerEnd(10);
    setSequencerStep(1);
    setSequencerPad(0);
  }, [sequencerBaseURL, sequencerParam, sequencerStart, sequencerEnd, sequencerStep, sequencerPad, rows.length, selectedType, addRowWithDefaults, _pushUndoSnapshot]);

  // Feature #17: Keyboard nav for field input
  const handleFieldKeyDown = useCallback((e: React.KeyboardEvent, rowId: string, fieldName: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // Move to next row same field
      const currentIdx = rows.findIndex(r => r.id === rowId);
      if (currentIdx < rows.length - 1) {
        const nextRow = rows[currentIdx + 1];
        const nextInput = document.querySelector<HTMLInputElement>(
          `input[aria-label="${fieldName}"][data-row-id="${nextRow.id}"]`
        );
        if (nextInput) nextInput.focus();
      }
    }
  }, [rows]);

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
    <div
      className="flex flex-col gap-3 sm:gap-4 relative"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Feature #6: Drag-drop overlay */}
      <AnimatePresence>
        {isDragOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-emerald-500/10 border-2 border-dashed border-emerald-500 rounded-xl flex items-center justify-center backdrop-blur-sm"
          >
            <div className="text-center p-6">
              <FileUp className="h-10 w-10 text-emerald-500 mx-auto mb-2 animate-bounce" />
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Drop CSV to auto-import</p>
              <p className="text-xs text-muted-foreground mt-1">Release to import instantly</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={goBack}
        className="w-fit gap-1 sm:gap-1.5 text-muted-foreground hover:text-foreground -ml-2 h-11 sm:h-9 text-sm sm:text-sm"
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
              <Badge variant="outline" className="shrink-0 text-[11px] sm:text-xs px-1 sm:px-1.5 py-0 gap-0.5">
                <span className="text-xs">{selectedCategory.icon}</span>
                {selectedCategory.name}
              </Badge>
            )}
            {/* Feature #5: Mixed Mode Toggle */}
            <button
              onClick={() => setMixedMode(!mixedMode)}
              className={`shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] sm:text-xs font-medium border transition-colors ${
                mixedMode
                  ? 'border-primary/40 bg-primary/5 text-primary dark:border-primary dark:bg-primary/10 dark:text-foreground'
                  : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
              }`}
              title="Mixed Mode: Different QR types per row"
            >
              <LayoutGrid className="h-3 w-3" />
              <span className="hidden sm:inline">Mixed</span>
            </button>
          </div>
          <p className="text-xs sm:text-xs text-muted-foreground leading-snug line-clamp-1">
            {selectedType.description}
          </p>
        </div>
        {/* Feature #19: Live row count + size estimate */}
        <div className="flex flex-col items-end gap-0.5 shrink-0">
          <Badge
            variant="secondary"
            className="tabular-nums text-xs sm:text-xs px-1.5 sm:px-2 py-0.5"
          >
            {rows.length} row{rows.length !== 1 ? 's' : ''}
          </Badge>
          {rows.length > 0 && (
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {validRowCount} valid · {sizeEstimate}
            </span>
          )}
        </div>
        {rows.length >= 450 && (
          <Badge
            variant="outline"
            className="text-xs sm:text-xs shrink-0 px-1.5 sm:px-2 py-0.5 border-amber-400 text-amber-600 dark:border-amber-600 dark:text-amber-400 gap-1"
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
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Row
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddRows(5)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <Plus className="h-3 w-3" />
          Add 5
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddRows(20)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 hidden sm:inline-flex"
        >
          <Plus className="h-3 w-3" />
          Add 20
        </Button>
        {/* Feature #7: Add 100 button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleAddRows(100)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 hidden sm:inline-flex"
        >
          <Plus className="h-3 w-3" />
          Add 100
        </Button>

        <Separator orientation="vertical" className="h-6 mx-0.5" />

        {/* Feature #1: Repeat ×N */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRepeatInput(!showRepeatInput)}
            disabled={rows.length >= MAX_BULK_ROWS}
            className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
          >
            <Repeat className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Repeat ×N</span>
            <span className="sm:hidden">×N</span>
          </Button>
          <AnimatePresence>
            {showRepeatInput && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute top-full left-0 mt-1 z-20 bg-background border border-border rounded-lg shadow-lg p-2 flex items-center gap-2"
              >
                <Input
                  type="number"
                  value={repeatCount}
                  onChange={(e) => setRepeatCount(Math.max(1, Math.min(500, parseInt(e.target.value) || 1)))}
                  min={1}
                  max={500}
                  className="h-11 w-20 text-sm"
                  aria-label="Repeat count"
                />
                <Button
                  size="sm"
                  onClick={handleRepeatN}
                  className="h-10 text-sm bg-primary hover:bg-primary text-primary-foreground"
                >
                  Go
                </Button>
                <button
                  onClick={() => setShowRepeatInput(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Feature #2: Power Paste */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowPasteURLs(!showPasteURLs)}
          className={`h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 transition-colors ${
            showPasteURLs
              ? 'border-primary/30 bg-primary/5 text-primary dark:border-primary dark:bg-primary/10 dark:text-foreground'
              : ''
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Power Paste</span>
          <span className="sm:hidden">Paste</span>
        </Button>

        <Separator orientation="vertical" className="h-6 mx-0.5" />

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowCSVImport(!showCSVImport)}
          className={`h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 transition-colors ${
            showCSVImport
              ? 'border-primary/30 bg-primary/5 text-primary dark:border-primary dark:bg-primary/10 dark:text-foreground'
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
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <FileUp className="h-3.5 w-3.5" />
          Upload .csv
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleCSVTemplateDownload}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <FileDown className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Template</span>
          <span className="sm:hidden">TPL</span>
        </Button>

        {/* Feature #16: Google Sheets import */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowGoogleSheets(!showGoogleSheets)}
          className={`h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 transition-colors ${
            showGoogleSheets
              ? 'border-primary/30 bg-primary/5 text-primary dark:border-primary dark:bg-primary/10 dark:text-foreground'
              : ''
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sheets</span>
        </Button>

        <Separator orientation="vertical" className="h-6 mx-0.5" />

        {/* Feature #20: Undo/Redo */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => { _pushUndoSnapshot(); undo(); }}
          disabled={!canUndo()}
          className="h-10 sm:h-9 text-xs gap-0.5 px-1.5"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={redo}
          disabled={!canRedo()}
          className="h-10 sm:h-9 text-xs gap-0.5 px-1.5"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-0.5" />

        <Button
          variant="outline"
          size="sm"
          onClick={handleValidateAll}
          disabled={rows.length === 0}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Validate
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowRenameDialog(!showRenameDialog)}
          disabled={rows.length === 0}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <Pencil className="h-3.5 w-3.5" />
          Rename
        </Button>

        {/* Feature #13: Sequential Numbering */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowSequentialPanel(!showSequentialPanel)}
          disabled={rows.length === 0}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <ListOrdered className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Numbering</span>
          <span className="sm:hidden">Seq</span>
        </Button>

        {/* Feature #18: Column Merge */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowColumnMergePanel(!showColumnMergePanel)}
          disabled={rows.length === 0}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <Merge className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Merge</span>
        </Button>

        {/* URL Sequencer (UTM Builder) */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowURLSequencer(!showURLSequencer)}
          disabled={rows.length >= MAX_BULK_ROWS}
          className={`h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 transition-colors ${
            showURLSequencer
              ? 'border-primary/30 bg-primary/5 text-primary dark:border-primary dark:bg-primary/10 dark:text-foreground'
              : ''
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">URL Seq</span>
          <span className="sm:hidden">Seq</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={handleDuplicateAll}
          disabled={rows.length === 0 || rows.length * 2 > MAX_BULK_ROWS}
          className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
        >
          <Copy className="h-3.5 w-3.5" />
          Duplicate All
        </Button>

        {/* Feature #17: Keyboard shortcuts help */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowShortcuts(!showShortcuts)}
          className="h-11 sm:h-9 text-sm px-1.5"
          title="Keyboard shortcuts (?)"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </Button>

        {/* Bulk selection actions */}
        {selectedRowIds.size > 0 && (
          <>
            <Separator orientation="vertical" className="h-6 mx-0.5" />
            <Button
              variant="outline"
              size="sm"
              onClick={() => { _pushUndoSnapshot(); duplicateRows([...selectedRowIds]); }}
              disabled={rows.length + selectedRowIds.size > MAX_BULK_ROWS}
              className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
            >
              <Copy className="h-3 w-3" />
              Duplicate ({selectedRowIds.size})
            </Button>
            {/* Feature #10: Enhanced Delete with row count */}
            <Button
              variant="destructive"
              size="sm"
              onClick={() => { _pushUndoSnapshot(); removeSelectedRows(); toast.success(`Deleted ${selectedRowIds.size} rows`); }}
              className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5"
            >
              <Trash2 className="h-3 w-3" />
              Delete ({selectedRowIds.size})
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={deselectAllRows}
              className="h-10 sm:h-10 text-sm"
            >
              Deselect
            </Button>
          </>
        )}

        {/* Feature #9: Enhanced Clear All with keyboard shortcut */}
        {rows.length > 0 && selectedRowIds.size === 0 && (
          showClearConfirm ? (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                _pushUndoSnapshot();
                clearRows();
                setTouchedFields({});
                setShowClearConfirm(false);
                toast.success('All rows cleared');
              }}
              className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 animate-pulse"
            >
              <Trash2 className="h-3 w-3" />
              Confirm Clear?
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowClearConfirm(true)}
              className="h-11 sm:h-9 text-sm sm:text-sm gap-1 sm:gap-1.5 text-muted-foreground hover:text-destructive"
              title="Clear all (Ctrl+Shift+Delete)"
            >
              <Trash2 className="h-3 w-3" />
              Clear All
            </Button>
          )
        )}
      </div>

      {/* Search/Filter + Sort (Feature #11: Enhanced with sort dropdown) */}
      {rows.length > 1 && (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Filter rows..."
              className="h-10 text-sm pl-8"
              aria-label="Filter rows"
            />
          </div>
          <div className="flex items-center gap-1 relative">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSortDropdown(!showSortDropdown)}
              className="h-10 text-sm gap-1.5 px-2.5"
            >
              <ArrowUpDown className="h-3 w-3" />
              {sortField === '#' ? '#' : sortField === 'status' ? 'Status' : formFields.find(f => f.name === sortField)?.label || sortField}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSortDir(sortDir === 'asc' ? 'desc' : 'asc')}
              className="h-10 text-sm px-2"
            >
              {sortDir === 'asc' ? '↑' : '↓'}
            </Button>
            {/* Sort dropdown */}
            <AnimatePresence>
              {showSortDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute top-full right-0 mt-1 z-20 bg-background border border-border rounded-lg shadow-lg py-1 min-w-[140px]"
                >
                  <button
                    onClick={() => { setSortField('#'); setShowSortDropdown(false); }}
                    className={`w-full text-left text-xs px-3 py-1.5 hover:bg-muted/80 ${sortField === '#' ? 'text-primary font-medium' : ''}`}
                  >
                    # Row Order
                  </button>
                  <button
                    onClick={() => { setSortField('status'); setShowSortDropdown(false); }}
                    className={`w-full text-left text-xs px-3 py-1.5 hover:bg-muted/80 ${sortField === 'status' ? 'text-primary font-medium' : ''}`}
                  >
                    Status
                  </button>
                  {formFields.map(f => (
                    <button
                      key={f.name}
                      onClick={() => { setSortField(f.name); setShowSortDropdown(false); }}
                      className={`w-full text-left text-xs px-3 py-1.5 hover:bg-muted/80 ${sortField === f.name ? 'text-primary font-medium' : ''}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* 🔹 POWER PASTE SECTION */}
      <AnimatePresence>
        {showPasteURLs && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mb-3"
          >
            <div className="border border-primary/30 rounded-lg p-3 bg-primary/10 dark:bg-primary/15 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-primary dark:text-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5" />
                  Power Paste (One item per line)
                </h4>
                <Button variant="ghost" size="sm" onClick={() => { setShowPasteURLs(false); setPasteURLsText(''); }} className="h-10 text-sm">Cancel</Button>
              </div>
              <textarea
                value={pasteURLsText}
                onChange={(e) => setPasteURLsText(e.target.value)}
                placeholder={`https://example1.com\nhttps://example2.com\nhttps://example3.com`}
                className="w-full h-28 p-2 text-sm border border-border/50 rounded-md bg-background focus:ring-2 focus:ring-primary/20 resize-none font-mono placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:border-primary"
                aria-label="Power Paste URLs or data"
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handlePasteURLs}
                  disabled={!pasteURLsText.trim()}
                  className="flex-1 h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add {pasteURLsText.split('\n').filter(l => l.trim()).length || 0} Rows
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
            <div className="rounded-lg border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <Pencil className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                  Batch Rename
                </span>
                <button
                  onClick={() => setShowRenameDialog(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Set a naming pattern for download filenames. Use {'{number}'} as placeholder.
              </p>
              <div className="flex items-center gap-2">
                <Input
                  type="text"
                  value={renamePrefix}
                  onChange={(e) => setRenamePrefix(e.target.value)}
                  placeholder="QR-{number}"
                  className="h-10 text-sm flex-1"
                />
                <span className="text-xs text-muted-foreground tabular-nums">-{rows.length > 0 ? '1' : '?'}-{rows.length > 0 ? rows.length : '?'}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleBatchRename}
                  className="h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
                >
                  Apply
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowRenameDialog(false)}
                  className="h-10 text-sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feature #13: Sequential Numbering Panel */}
      <AnimatePresence>
        {showSequentialPanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <ListOrdered className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                  Sequential Numbering
                </span>
                <button
                  onClick={() => setShowSequentialPanel(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Fill a field with sequential values like TICKET-001, TICKET-002, TICKET-003.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Field to fill</Label>
                  <select
                    value={sequentialConfig.field}
                    onChange={(e) => setSequentialConfig({ field: e.target.value })}
                    className="w-full h-10 text-sm rounded-md border border-border bg-background px-3 mt-0.5"
                  >
                    <option value="">— Select field —</option>
                    {formFields.map(f => (
                      <option key={f.name} value={f.name}>{f.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-xs">Prefix</Label>
                  <Input
                    type="text"
                    value={sequentialConfig.prefix}
                    onChange={(e) => setSequentialConfig({ prefix: e.target.value })}
                    placeholder="TICKET-"
                    className="h-10 text-sm mt-0.5"
                  />
                </div>
                <div>
                  <Label className="text-xs">Start number</Label>
                  <Input
                    type="number"
                    value={sequentialConfig.start}
                    onChange={(e) => setSequentialConfig({ start: parseInt(e.target.value) || 1 })}
                    min={0}
                    className="h-10 text-sm mt-0.5"
                  />
                </div>
                <div>
                  <Label className="text-xs">Step</Label>
                  <Input
                    type="number"
                    value={sequentialConfig.step}
                    onChange={(e) => setSequentialConfig({ step: parseInt(e.target.value) || 1 })}
                    min={1}
                    className="h-10 text-sm mt-0.5"
                  />
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                Preview: {sequentialConfig.prefix}{String(sequentialConfig.start).padStart(3, '0')}, {sequentialConfig.prefix}{String(sequentialConfig.start + sequentialConfig.step).padStart(3, '0')}, {sequentialConfig.prefix}{String(sequentialConfig.start + sequentialConfig.step * 2).padStart(3, '0')}...
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleApplySequential}
                  disabled={!sequentialConfig.field}
                  className="h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
                >
                  Apply Numbering
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSequentialPanel(false)}
                  className="h-10 text-sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feature #18: Column Merge Panel */}
      <AnimatePresence>
        {showColumnMergePanel && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <Merge className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                  Merge Columns
                </span>
                <button
                  onClick={() => setShowColumnMergePanel(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Combine multiple fields into one with a separator.
              </p>
              <div className="space-y-2">
                <div>
                  <Label className="text-xs">Fields to merge</Label>
                  <div className="flex flex-wrap gap-1 mt-0.5">
                    {formFields.map(f => {
                      const isSelected = columnMerge.fields.includes(f.name);
                      return (
                        <button
                          key={f.name}
                          onClick={() => {
                            setColumnMerge({
                              fields: isSelected
                                ? columnMerge.fields.filter(n => n !== f.name)
                                : [...columnMerge.fields, f.name]
                            });
                          }}
                          className={`text-xs px-2 py-0.5 rounded-md border transition-colors ${
                            isSelected
                              ? 'border-primary/40 bg-primary/5 text-primary dark:border-primary dark:bg-primary/10 dark:text-foreground'
                              : 'border-border text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Separator</Label>
                    <Input
                      type="text"
                      value={columnMerge.separator}
                      onChange={(e) => setColumnMerge({ separator: e.target.value })}
                      placeholder=" - "
                      className="h-10 text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Target field</Label>
                    <select
                      value={columnMerge.targetField}
                      onChange={(e) => setColumnMerge({ targetField: e.target.value })}
                      className="w-full h-10 text-sm rounded-md border border-border bg-background px-3 mt-0.5"
                    >
                      <option value="">— Select —</option>
                      {formFields.map(f => (
                        <option key={f.name} value={f.name}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                {columnMerge.fields.length >= 2 && (
                  <div className="text-xs text-muted-foreground">
                    Preview: {columnMerge.fields.map(f => `[${formFields.find(ff => ff.name === f)?.label}]`).join(columnMerge.separator)}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleApplyColumnMerge}
                  disabled={columnMerge.fields.length < 2 || !columnMerge.targetField}
                  className="h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
                >
                  Merge Fields
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowColumnMergePanel(false)}
                  className="h-10 text-sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* URL Sequencer (UTM Builder) Panel */}
      <AnimatePresence>
        {showURLSequencer && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                  URL Sequencer (UTM Builder)
                </span>
                <button
                  onClick={() => setShowURLSequencer(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Generate sequential URLs with auto-incrementing counters. Perfect for campaign tracking, UTM tags, and numbered pages.
              </p>
              <div className="space-y-2">
                <div>
                  <Label className="text-xs">Base URL</Label>
                  <Input
                    type="url"
                    value={sequencerBaseURL}
                    onChange={(e) => setSequencerBaseURL(e.target.value)}
                    placeholder="https://mywebsite.com/promo"
                    className="h-10 text-sm mt-0.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-xs">Append Counter</Label>
                    <Input
                      type="text"
                      value={sequencerParam}
                      onChange={(e) => setSequencerParam(e.target.value)}
                      placeholder="?id="
                      className="h-10 text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Zero-pad</Label>
                    <select
                      value={sequencerPad}
                      onChange={(e) => setSequencerPad(parseInt(e.target.value) || 0)}
                      className="w-full h-10 text-sm rounded-md border border-border bg-background px-3 mt-0.5"
                    >
                      <option value="0">None (1, 2, 3)</option>
                      <option value="2">2 digits (01, 02)</option>
                      <option value="3">3 digits (001, 002)</option>
                      <option value="4">4 digits (0001, 0002)</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">From</Label>
                    <Input
                      type="number"
                      value={sequencerStart}
                      onChange={(e) => setSequencerStart(parseInt(e.target.value) || 1)}
                      min={0}
                      className="h-10 text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">To</Label>
                    <Input
                      type="number"
                      value={sequencerEnd}
                      onChange={(e) => setSequencerEnd(parseInt(e.target.value) || 10)}
                      min={1}
                      className="h-10 text-sm mt-0.5"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Step</Label>
                    <Input
                      type="number"
                      value={sequencerStep}
                      onChange={(e) => setSequencerStep(Math.max(1, parseInt(e.target.value) || 1))}
                      min={1}
                      className="h-10 text-sm mt-0.5"
                    />
                  </div>
                </div>
                {/* Live Preview */}
                {sequencerBaseURL.trim() && (
                  <div className="text-xs text-muted-foreground bg-muted/30 rounded-md px-2 py-1.5 space-y-0.5">
                    <span className="font-medium text-foreground">Preview:</span>
                    {Array.from({ length: Math.min(3, Math.floor((sequencerEnd - sequencerStart) / sequencerStep) + 1) }, (_, idx) => {
                      const num = sequencerStart + idx * sequencerStep;
                      if (num > sequencerEnd) return null;
                      return (
                        <div key={idx} className="font-mono text-[11px] truncate">
                          {sequencerBaseURL}{sequencerParam}{String(num).padStart(sequencerPad, '0')}
                        </div>
                      );
                    })}
                    {(() => {
                      const count = Math.floor((sequencerEnd - sequencerStart) / sequencerStep) + 1;
                      if (count > 3) {
                        return <div className="text-[11px] text-muted-foreground/70">... and {count - 3} more URLs</div>;
                      }
                      return null;
                    })()}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={handleURLSequence}
                  disabled={!sequencerBaseURL.trim() || sequencerEnd < sequencerStart}
                  className="h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
                >
                  <Link2 className="h-3 w-3" />
                  Generate URLs
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowURLSequencer(false)}
                  className="h-10 text-sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feature #16: Google Sheets Import Panel */}
      <AnimatePresence>
        {showGoogleSheets && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-primary/30 dark:border-primary/20 bg-primary/10 dark:bg-primary/15 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-primary dark:text-foreground" />
                  Google Sheets Import
                </span>
                <button
                  onClick={() => setShowGoogleSheets(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="text-xs text-muted-foreground space-y-1">
                <p className="font-medium text-foreground">How to get the CSV URL:</p>
                <ol className="list-decimal ml-3 space-y-0.5">
                  <li>Open your Google Sheet</li>
                  <li>Go to <strong>File → Share → Publish to web</strong></li>
                  <li>Select the sheet tab and &quot;Comma-separated values (.csv)&quot;</li>
                  <li>Click <strong>Publish</strong>, then copy the link</li>
                </ol>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  type="url"
                  value={googleSheetsUrl}
                  onChange={(e) => setGoogleSheetsUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                  className="h-10 text-sm flex-1"
                />
                <Button
                  size="sm"
                  onClick={handleGoogleSheetsImport}
                  disabled={googleSheetsLoading || !googleSheetsUrl.trim()}
                  className="h-10 text-sm gap-1.5 bg-primary text-primary-foreground"
                >
                  {googleSheetsLoading ? (
                    <Clock className="h-3 w-3 animate-spin" />
                  ) : (
                    <ExternalLink className="h-3 w-3" />
                  )}
                  Import
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Feature #17: Keyboard Shortcuts Panel */}
      <AnimatePresence>
        {showShortcuts && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-lg border border-border/60 bg-muted/30 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium flex items-center gap-1.5">
                  <Keyboard className="h-3.5 w-3.5" />
                  Keyboard Shortcuts
                </span>
                <button
                  onClick={() => setShowShortcuts(false)}
                  className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Undo</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Ctrl+Z</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Redo</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Ctrl+Shift+Z</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Select All</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Ctrl+A</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Delete Selected</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Delete</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Clear All</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Ctrl+Shift+Del</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Next Row</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Enter</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Shortcuts</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">?</kbd>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Close/Cancel</span>
                  <kbd aria-hidden="true" className="px-1 py-0.5 bg-background rounded text-[11px] font-mono border border-border">Esc</kbd>
                </div>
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
            formFields={formFields}
            onImport={handleCSVImport}
            onImportWithMapping={handleCSVImportWithMapping}
            onClose={() => setShowCSVImport(false)}
          />
        )}
      </AnimatePresence>

      {/* Status Summary (Feature #8: Enhanced, Feature #19: Size estimate) */}
      {rows.length > 0 && (
        <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            {validRowCount} valid
          </span>
          <span className="flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-amber-500" />
            {rows.length - validRowCount} incomplete
          </span>
          {requiredFields.length > 0 && (
            <span className="text-muted-foreground/60">
              Required: {requiredFields.map((f) => f.label).join(', ')}
            </span>
          )}
          <span className="ml-auto tabular-nums text-muted-foreground/50">
            Max: {MAX_BULK_ROWS} · {sizeEstimate} est.
          </span>
        </div>
      )}

      {/* Empty State (Feature #6: Drag-drop zone, Feature #15: Quick Start) */}
      {rows.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-8 sm:py-12 text-center gap-2 sm:gap-3 border-2 border-dashed border-border/40 rounded-xl transition-colors"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-muted/50 flex items-center justify-center">
            <Plus className="h-5 w-5 sm:h-6 sm:w-6 text-muted-foreground/50" />
          </div>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground">
            No rows added yet
          </p>
          <p className="text-xs sm:text-xs text-muted-foreground/70 max-w-[280px]">
            Click &quot;Add Row&quot;, use Power Paste, or drag & drop a CSV file here.
          </p>
          {/* Feature #15: Quick Start */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleQuickStart}
            className="h-10 text-sm gap-1.5 mt-1"
          >
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            Quick Start — Add 3 Examples
          </Button>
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
              className={`rounded-lg border border-border/60 bg-background p-2.5 space-y-2 ${selectedRowIds.has(row.id) ? 'ring-1 ring-primary/40 border-primary/30 dark:border-primary' : ''}`}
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
                      <CheckSquare className="h-3.5 w-3.5 text-primary" />
                    ) : (
                      <Square className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {/* Feature #8: Enhanced status icons */}
                  <StatusIcon
                    status={row.status}
                    hasErrors={!!validationErrors[row.id] && Object.values(validationErrors[row.id]).some(e => e)}
                    hasRequiredMissing={hasRowRequiredMissing(row)}
                    isQueued={row.status === 'pending' && !row.encodedContent && idx >= 50}
                  />
                  <span className="text-xs font-medium text-muted-foreground">
                    #{idx + 1}
                  </span>
                  {/* Feature #5: Mixed mode type indicator */}
                  {mixedMode && row._typeId && (
                    <Badge variant="outline" className="text-[11px] px-1 py-0 gap-0.5">
                      {getTypeById(row._typeId)?.icon} {getTypeById(row._typeId)?.name}
                    </Badge>
                  )}
                  {/* Feature #4: Filename indicator */}
                  {row._filename && (
                    <span className="text-[11px] text-muted-foreground/60 truncate max-w-[80px]" title={row._filename}>
                      📄{row._filename}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-0.5">
                  <button
                    onClick={() => { _pushUndoSnapshot(); duplicateRow(row.id); }}
                    className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                    aria-label={`Duplicate row ${idx + 1}`}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => { _pushUndoSnapshot(); removeRow(row.id); }}
                    className="h-11 w-11 inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    aria-label={`Remove row ${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Feature #5: Mixed mode type selector */}
              {mixedMode && (
                <div className="flex items-center gap-2">
                  <Label className="text-xs">QR Type:</Label>
                  <select
                    value={row._typeId || selectedTypeId || ''}
                    onChange={(e) => setRowType(row.id, parseInt(e.target.value))}
                    className="h-10 text-sm rounded-md border border-border bg-background px-3 flex-1"
                  >
                    {CATEGORIES.flatMap(_cat =>
                      // Just show a few popular types for simplicity
                      []
                    ).length === 0 && (
                      <option value={selectedTypeId || ''}>{selectedType?.name || 'Select type'}</option>
                    )}
                  </select>
                </div>
              )}

              {/* Card Fields */}
              <div className="space-y-1.5">
                {formFields.map((field) => {
                  const fieldError = validationErrors[row.id]?.[field.name] || null;
                  const errorId = getFieldErrorId(row.id, field.name);
                  return (
                    <div key={field.name}>
                      <Label className="text-xs mb-0.5 block">
                        {field.label}
                        {field.required && (
                          <span className="text-red-500 ml-0.5">*</span>
                        )}
                      </Label>
                      <CompactFieldInput
                        field={field}
                        value={row.data[field.name] || ''}
                        onChange={(value) => handleFieldChange(row.id, field.name, value)}
                        onKeyDown={(e) => handleFieldKeyDown(e, row.id, field.name)}
                        onPaste={() => handleSmartAutoAdd(row.id, field.name)}
                        error={fieldError}
                        errorId={errorId}
                      />
                      {fieldError && (
                        <p id={errorId} className="text-[11px] text-red-500 mt-0.5 leading-tight" role="alert">
                          {fieldError}
                        </p>
                      )}
                      {!fieldError && field.helperText && (
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">
                          {field.helperText}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Row Error */}
              {row.status === 'error' && row.error && (
                <p className="text-xs text-red-500">{row.error}</p>
              )}
              {/* Validation warning */}
              {validationResults[row.id] && Object.keys(validationResults[row.id]).length > 0 && row.status !== 'error' && (
                <div className="flex items-center gap-1">
                  <span className="text-xs text-amber-500">⚠️</span>
                  <span className="text-[11px] text-amber-600 dark:text-amber-400">{Object.keys(validationResults[row.id]).length} field(s) need attention</span>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ─── Desktop: Virtualized Table Layout ──────────────────────────────── */}
      <DesktopVirtualizedTable
        displayRows={displayRows}
        formFields={formFields}
        selectedRowIds={selectedRowIds}
        toggleRowSelection={toggleRowSelection}
        validationErrors={validationErrors}
        hasRowRequiredMissing={hasRowRequiredMissing}
        handleFieldChange={handleFieldChange}
        handleFieldKeyDown={handleFieldKeyDown}
        duplicateRow={duplicateRow}
        removeRow={removeRow}
        _pushUndoSnapshot={_pushUndoSnapshot}
        isAllSelected={isAllSelected}
        isSomeSelected={isSomeSelected}
        selectAllRows={selectAllRows}
        deselectAllRows={deselectAllRows}
        filenameColumn={filenameColumn}
        getFieldErrorId={getFieldErrorId}
        handleSmartAutoAdd={handleSmartAutoAdd}
      />

      {/* Quick Add Row at Bottom */}
      {rows.length > 0 && (
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleAddRows(1)}
            disabled={rows.length >= MAX_BULK_ROWS}
            className="h-10 text-sm gap-1 text-muted-foreground hover:text-foreground"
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
          className="w-full h-[44px] rounded-lg text-base font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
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
