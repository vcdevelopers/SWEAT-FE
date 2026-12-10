import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Upload,
  Video,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  X,
  Download,
} from 'lucide-react';
import { classesApi } from '@/api/endpoints/classesApi';
import { toast } from 'sonner';
import { saveBlob } from './BulkScheduleImportModal';

type Action = 'create' | 'update' | 'unchanged' | null;

interface PreviewRow {
  row: number;
  ok: boolean;
  errors: string[];
  date: string;
  program: string;
  class_type: string;
  url: string;
  old_url: string;
  action: Action;
  classes: number;
  classes_to_change: number;
}
interface PreviewResp {
  summary: {
    total: number;
    ready: number;
    errors: number;
    to_create: number;
    to_update: number;
    unchanged: number;
    classes_to_change: number;
  };
  rows: PreviewRow[];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone?: () => void;
}

const shortUrl = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '');

export const BulkVideoImportModal: React.FC<Props> = ({
  open,
  onOpenChange,
  onDone,
}) => {
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<PreviewResp | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [committing, setCommitting] = React.useState(false);
  const [downloading, setDownloading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const reset = () => {
    setFile(null);
    setPreview(null);
    setError(null);
    setLoading(false);
    setCommitting(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const downloadSample = async () => {
    setDownloading(true);
    try {
      const blob = await classesApi.downloadVideoSample();
      saveBlob(blob, 'class_video_upload_sample.xlsx');
    } catch (err: any) {
      toast.error(err?.message || 'Could not download the sample file.');
    } finally {
      setDownloading(false);
    }
  };

  const handleFile = async (f: File | null) => {
    if (!f) return;
    setFile(f);
    setPreview(null);
    setError(null);
    setLoading(true);
    try {
      const res = await classesApi.bulkImportVideoPreview(f);
      setPreview(res);
    } catch (err: any) {
      setError(
        err?.response?.data?.error || err?.message || 'Could not read the file.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!file) return;
    setCommitting(true);
    try {
      const res = await classesApi.bulkImportVideoCommit(file);
      const r = res.result;
      const parts = [
        r.created ? `${r.created} added` : '',
        r.updated ? `${r.updated} replaced` : '',
        r.unchanged ? `${r.unchanged} unchanged` : '',
        `${r.classes_updated} class${r.classes_updated === 1 ? '' : 'es'} updated`,
        r.errors ? `${r.errors} skipped (errors)` : '',
      ].filter(Boolean);
      toast.success(`Videos saved · ${parts.join(' · ')}`);
      onDone?.();
      reset();
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Upload failed.');
    } finally {
      setCommitting(false);
    }
  };

  const s = preview?.summary;
  const changes = s ? s.to_create + s.to_update : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent className="w-[calc(100vw-1.5rem)] sm:max-w-3xl max-h-[92vh] overflow-y-auto p-0 border border-border shadow-2xl rounded-2xl bg-card">
        <DialogHeader className="p-4 pb-2 text-left">
          <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
            <Video className="size-4 text-primary" />
            Upload Class Videos (Excel)
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            One row per date, program and class type. If a video already exists
            for that day it is <b>replaced</b>, not added again, and every class
            of that type on that day gets the new link. Classes where the video
            was removed on purpose are left alone.
          </p>
          <div>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 mt-1"
              onClick={downloadSample}
              disabled={downloading}
            >
              {downloading ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Download className="size-3.5" />
              )}
              Download sample Excel
            </Button>
          </div>
        </DialogHeader>

        <div className="px-4 pb-4 space-y-3">
          <div
            className="rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center cursor-pointer hover:bg-muted/70 transition-colors"
            onClick={() => inputRef.current?.click()}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0] || null)}
            />
            <Upload className="size-6 text-muted-foreground mx-auto mb-1.5" />
            <p className="text-sm font-medium text-foreground">
              {file ? file.name : 'Click to choose your .xlsx file'}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Columns: Date, Program, Class Type, Video Link (Video Name,
              Volume, Muscles, Equipment optional)
            </p>
          </div>

          {loading && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground py-3">
              <Loader2 className="size-4 animate-spin" /> Reading &amp; validating…
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {preview && s && (
            <>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-muted font-semibold">
                  {s.total} rows
                </span>
                {s.to_create > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {s.to_create} new
                  </span>
                )}
                {s.to_update > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-700 dark:text-sky-300 font-semibold">
                    {s.to_update} to replace
                  </span>
                )}
                {s.unchanged > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-muted text-muted-foreground font-semibold">
                    {s.unchanged} no change
                  </span>
                )}
                {s.classes_to_change > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-700 dark:text-violet-300 font-semibold">
                    {s.classes_to_change} classes get a new link
                  </span>
                )}
                {s.errors > 0 && (
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold">
                    {s.errors} with errors
                  </span>
                )}
              </div>

              <div className="max-h-72 overflow-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="bg-muted sticky top-0">
                    <tr className="text-left text-muted-foreground">
                      <th className="px-2 py-1.5 font-semibold">Date</th>
                      <th className="px-2 py-1.5 font-semibold">Program</th>
                      <th className="px-2 py-1.5 font-semibold">Type</th>
                      <th className="px-2 py-1.5 font-semibold">Video link</th>
                      <th className="px-2 py-1.5 font-semibold">Classes</th>
                      <th className="px-2 py-1.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {preview.rows.map((r) => (
                      <tr key={r.row} className={!r.ok ? 'bg-rose-500/5' : undefined}>
                        <td className="px-2 py-1.5 tabular-nums whitespace-nowrap">{r.date}</td>
                        <td className="px-2 py-1.5">{r.program}</td>
                        <td className="px-2 py-1.5 font-medium text-foreground">{r.class_type}</td>
                        <td className="px-2 py-1.5 max-w-[220px]">
                          <span className="block truncate" title={r.url}>
                            {shortUrl(r.url)}
                          </span>
                          {r.action === 'update' && r.old_url && (
                            <span
                              className="block truncate text-[10px] text-muted-foreground line-through"
                              title={r.old_url}
                            >
                              {shortUrl(r.old_url)}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 tabular-nums whitespace-nowrap">
                          {r.ok ? `${r.classes_to_change}/${r.classes}` : '—'}
                        </td>
                        <td className="px-2 py-1.5">
                          {r.ok ? (
                            r.action === 'update' ? (
                              <span className="text-sky-600 dark:text-sky-400">Replace</span>
                            ) : r.action === 'unchanged' ? (
                              <span className="text-muted-foreground whitespace-nowrap">No change</span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                                <CheckCircle2 className="size-3" /> New
                              </span>
                            )
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400">
                              {r.errors.join(', ')}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-muted-foreground">
                  Classes = classes getting the new link / classes of that type
                  that day. Rows with errors are skipped.
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      reset();
                      onOpenChange(false);
                    }}
                  >
                    <X className="size-3.5 mr-1" /> Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleCommit}
                    disabled={committing || s.ready === 0 || (changes === 0 && s.classes_to_change === 0)}
                  >
                    {committing ? (
                      <Loader2 className="size-4 animate-spin mr-1" />
                    ) : (
                      <CheckCircle2 className="size-4 mr-1" />
                    )}
                    Save {s.ready} video{s.ready === 1 ? '' : 's'}
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default BulkVideoImportModal;
