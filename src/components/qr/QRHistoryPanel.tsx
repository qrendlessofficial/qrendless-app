'use client';

import { useState, useCallback } from 'react';
import { useQRStore } from '@/lib/qr-store';
import { getTypeById } from '@/lib/qr-types';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bookmark, Trash2, Download, Copy, Clock, QrCode, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

interface HistoryItem {
  id: string;
  typeId: number;
  typeName: string;
  typeIcon: string;
  encodedContent: string;
  dataUrl: string;
  createdAt: string;
  formData?: Record<string, string>;
}

function getHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem('qrendless-history') || '[]');
  } catch {
    return [];
  }
}

export default function QRHistoryPanel() {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  // Refresh history when panel opens (via handler, not effect)
  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      setHistory(getHistory());
    }
  }, []);

  const handleDelete = useCallback((id: string) => {
    const updated = getHistory().filter(item => item.id !== id);
    localStorage.setItem('qrendless-history', JSON.stringify(updated));
    setHistory(updated);
    toast.success('Removed from history');
  }, []);

  const handleClearAll = useCallback(() => {
    localStorage.setItem('qrendless-history', '[]');
    setHistory([]);
    toast.success('History cleared');
  }, []);

  const handleCopy = useCallback(async (encodedContent: string) => {
    try {
      await navigator.clipboard.writeText(encodedContent);
      toast.success('Copied data to clipboard');
    } catch {
      toast.error('Copy failed');
    }
  }, []);

  const handleDownload = useCallback((dataUrl: string, typeName: string) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qrendless-${typeName.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  }, []);

  const handleRestore = useCallback((item: HistoryItem) => {
    const typeData = getTypeById(item.typeId);
    if (!typeData) {
      toast.error('Type no longer available', { description: 'This QR type was removed in a recent update.' });
      return;
    }
    const store = useQRStore.getState();
    store.setSelectedType(item.typeId);
    store.setEncodedContent(item.encodedContent);
    if (item.formData) {
      store.setFormData(item.formData);
    }
    store.setStep('enter-data');
    setOpen(false);
  }, []);

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
        >
          <Bookmark className="h-4 w-4" />
          <span className="sr-only">QR History</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col" side="right">
        <SheetHeader className="px-4 pt-4 pb-2 border-b border-border/40">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-sm font-bold flex items-center gap-2">
              <Bookmark className="h-4 w-4 text-primary dark:text-foreground" />
              QR History
              {history.length > 0 && (
                <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                  {history.length}
                </Badge>
              )}
            </SheetTitle>
            {history.length > 0 && !confirmClear && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmClear(true)}
                className="h-7 text-[10px] gap-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
                Clear All
              </Button>
            )}
            {confirmClear && (
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-muted-foreground">Are you sure?</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { handleClearAll(); setConfirmClear(false); }}
                  className="h-7 text-[10px] gap-1 text-destructive hover:text-destructive"
                >
                  Yes
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmClear(false)}
                  className="h-7 text-[10px] gap-1 text-muted-foreground"
                >
                  No
                </Button>
              </div>
            )}
          </div>
        </SheetHeader>

        <ScrollArea className="flex-1">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="h-16 w-16 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                <QrCode className="h-8 w-8 text-muted-foreground/30" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">No saved QR codes</p>
              <p className="text-xs text-muted-foreground">QR codes you save will appear here</p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-lg border border-border/50 bg-background p-2.5 transition-colors hover:bg-muted/30"
                >
                  {/* QR Thumbnail */}
                  <div className="w-12 h-12 shrink-0 rounded-md border border-border/50 bg-white dark:bg-slate-900 overflow-hidden">
                    <img
                      src={item.dataUrl}
                      alt={`${item.typeName} QR Code`}
                      className="w-full h-full object-contain p-1"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="text-xs">{item.typeIcon}</span>
                      <span className="text-xs font-semibold text-foreground truncate">
                        {item.typeName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Clock className="h-2.5 w-2.5 text-muted-foreground/50" />
                      <span className="text-[10px] text-muted-foreground">
                        {formatTime(item.createdAt)}
                      </span>
                    </div>
                    {/* Quick actions */}
                    <div className="flex items-center gap-1 mt-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRestore(item)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                        aria-label="Restore to editor"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownload(item.dataUrl, item.typeName)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                      >
                        <Download className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(item.encodedContent)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                        className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
