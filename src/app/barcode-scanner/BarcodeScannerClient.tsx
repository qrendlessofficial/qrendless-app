'use client';

import { useState, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  ArrowLeft,
  Upload,
  ScanLine,
  Download,
  Trash2,
  FileImage,
  Check,
  X,
  Loader2,
} from 'lucide-react';

const PremiumFooter = dynamic(() => import('@/components/shared/PremiumFooter'));

interface ScanResult {
  filename: string;
  format: string;
  text: string | null;
  status: 'success' | 'error' | 'pending';
}

export default function BarcodeScannerClient() {
  const [results, setResults] = useState<ScanResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Decode barcodes using @zxing/library (already installed)
  const decodeImage = useCallback(async (file: File): Promise<ScanResult> => {
    const result: ScanResult = {
      filename: file.name,
      format: 'Unknown',
      text: null,
      status: 'pending',
    };

    try {
      // Dynamic import of ZXing (keeps initial bundle small)
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      const reader = new BrowserMultiFormatReader();

      // Create image element from file
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.src = url;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      // Decode the barcode
      const decoded = await reader.decodeFromImageElement(img);
      URL.revokeObjectURL(url);

      result.format = decoded.getBarcodeFormat?.() || 'Unknown';
      result.text = decoded.getText();
      result.status = 'success';
    } catch {
      result.status = 'error';
      result.text = null;
    }

    return result;
  }, []);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (fileArray.length === 0) return;

    setIsProcessing(true);
    // Add pending results
    const pending: ScanResult[] = fileArray.map(f => ({
      filename: f.name,
      format: '...',
      text: null,
      status: 'pending' as const,
    }));
    setResults(prev => [...pending, ...prev]);

    // Process each file
    for (let i = 0; i < fileArray.length; i++) {
      const result = await decodeImage(fileArray[i]);
      setResults(prev => {
        const updated = [...prev];
        const pendingIdx = updated.length - (pending.length - i);
        if (pendingIdx >= 0 && updated[pendingIdx]?.status === 'pending') {
          updated[pendingIdx] = result;
        }
        return updated;
      });
    }
    setIsProcessing(false);
  }, [decodeImage]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const exportCSV = useCallback(() => {
    const headers = ['Filename', 'Format', 'Decoded Data', 'Status'];
    const rows = results.map(r => [
      r.filename,
      r.format,
      r.text || '',
      r.status,
    ].map(c => `"${c.replace(/"/g, '""')}"`).join(','));
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `barcode-scan-results-${Date.now()}.csv`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, [results]);

  const clearResults = useCallback(() => {
    setResults([]);
  }, []);

  const successCount = results.filter(r => r.status === 'success').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="shrink-0 border-b border-border/40 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-4xl flex items-center gap-3 px-4 sm:px-6 h-14 sm:h-16">
          <Button variant="ghost" size="sm" asChild className="gap-1.5 text-muted-foreground hover:text-foreground shrink-0 -ml-1">
            <a href="/"><ArrowLeft className="h-4 w-4" /> Home</a>
          </Button>
          <div className="flex-1 text-center">
            <span className="text-xs sm:text-sm font-semibold text-foreground">Barcode Scanner</span>
          </div>
          <Badge variant="secondary" className="text-[9px] sm:text-[10px]">Free</Badge>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative bg-gradient-to-br from-slate-800 via-slate-900 to-black">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-12 text-center">
            <Badge variant="secondary" className="mb-3 text-[10px] sm:text-xs bg-white/10 text-white border-white/20">
              <ScanLine className="h-3 w-3 mr-1.5" aria-hidden="true" />
              Free · 1D + 2D · No Signup
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-3">
              Free Barcode Scanner
            </h1>
            <p className="text-sm text-white/70 max-w-2xl mx-auto leading-relaxed">
              Upload barcode images to decode Code128, EAN-13, UPC-A, Data Matrix, PDF417, QR codes, and more. Batch scan multiple images. Export results to CSV. 100% browser-based.
            </p>
          </div>
        </section>

        <section className="py-6 sm:py-10">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">

            {/* Upload area */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-6 sm:p-10 text-center cursor-pointer transition-all ${
                dragOver
                  ? 'border-primary bg-primary/5 scale-[1.01]'
                  : 'border-border/60 hover:border-border hover:bg-accent/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => e.target.files && handleFiles(e.target.files)}
              />
              <Upload className="h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground mx-auto mb-3" aria-hidden="true" />
              <p className="text-sm font-semibold text-foreground mb-1">
                {isProcessing ? 'Processing...' : 'Drop barcode images here or click to upload'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                PNG, JPG, WebP, GIF, BMP — multiple files supported
              </p>
            </div>

            {/* Stats + actions */}
            {results.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-semibold text-foreground">{results.length} images</span>
                  <span className="text-emerald-600">{successCount} decoded</span>
                  {errorCount > 0 && <span className="text-rose-600">{errorCount} failed</span>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={exportCSV} className="gap-1.5">
                    <Download className="h-3.5 w-3.5" /> CSV
                  </Button>
                  <Button size="sm" variant="ghost" onClick={clearResults} className="gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </Button>
                </div>
              </div>
            )}

            {/* Results */}
            {results.length > 0 && (
              <div className="mt-4 space-y-2 max-h-[500px] overflow-y-auto">
                {results.map((r, i) => (
                  <Card key={i} className={r.status === 'success' ? 'border-emerald-300/40' : r.status === 'error' ? 'border-rose-300/40' : ''}>
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="shrink-0">
                        {r.status === 'pending' ? (
                          <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" aria-hidden="true" />
                        ) : r.status === 'success' ? (
                          <div className="h-8 w-8 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
                            <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                          </div>
                        ) : (
                          <div className="h-8 w-8 rounded-full bg-rose-100 dark:bg-rose-950 flex items-center justify-center">
                            <X className="h-4 w-4 text-rose-600" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <FileImage className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
                          <span className="text-[11px] sm:text-xs font-mono text-foreground truncate">{r.filename}</span>
                          {r.format && r.format !== '...' && r.format !== 'Unknown' && (
                            <Badge variant="secondary" className="text-[8px] sm:text-[9px]">{r.format}</Badge>
                          )}
                        </div>
                        {r.text && (
                          <p className="mt-1 text-[10px] sm:text-[11px] font-mono text-muted-foreground truncate">
                            {r.text}
                          </p>
                        )}
                        {r.status === 'error' && (
                          <p className="mt-1 text-[10px] text-muted-foreground/60">No barcode found or unreadable</p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Info */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Card>
                <CardContent className="p-4 text-center">
                  <ScanLine className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-foreground">1D + 2D Barcodes</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Code128, EAN, UPC, Data Matrix, PDF417, QR, Aztec, and more.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Upload className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-foreground">Batch Upload</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Upload 100+ images at once. All decoded in your browser.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4 text-center">
                  <Download className="h-5 w-5 text-primary mx-auto mb-2" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-foreground">CSV Export</h4>
                  <p className="text-[10px] text-muted-foreground mt-1">Export all decoded results to CSV for Excel or Sheets.</p>
                </CardContent>
              </Card>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-muted-foreground">
                Need to generate barcodes? Visit our <a href="/barcode-generator/" className="text-primary underline underline-offset-2">Barcode Generator</a> for 100+ types.
              </p>
            </div>
          </div>
        </section>
      </main>

      <PremiumFooter />
    </div>
  );
}
