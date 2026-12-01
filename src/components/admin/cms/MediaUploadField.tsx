import * as React from "react";
import { ExternalLink, RefreshCw, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resolveMediaUrl } from "@/api/endpoints/assessmentApi";
import { CMSUploadResponse } from "@/api/endpoints/cmsApi";

const MAX_FILE_BYTES = 150 * 1024 * 1024;

interface MediaUploadFieldProps {
  label: string;
  value: string;
  accept: string;
  placeholder: string;
  hint?: string;
  mediaKind?: "IMAGE" | "VIDEO" | "AUDIO";
  onUpload: (file: File) => Promise<CMSUploadResponse>;
  onChange: (url: string, uploaded?: CMSUploadResponse) => void;
}

export function MediaUploadField({
  label,
  value,
  accept,
  placeholder,
  hint = "Supports PNG, JPG, WebP, MP4, MOV (up to 150MB)",
  mediaKind,
  onUpload,
  onChange,
}: MediaUploadFieldProps) {
  const [mode, setMode] = React.useState<"upload" | "url">(
    value && (value.startsWith("http://") || value.startsWith("https://")) ? "url" : "upload"
  );
  const [uploading, setUploading] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const isVideo =
    mediaKind === "VIDEO" || Boolean(value.match(/\.(mp4|mov|webm|m4v)(\?.*)?$/i));
  const isAudio =
    mediaKind === "AUDIO" || Boolean(value.match(/\.(mp3|wav|ogg|m4a|aac)(\?.*)?$/i));

  const canPreviewUrl = React.useMemo(() => {
    const trimmed = value.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith("/media/")) return trimmed.length > "/media/".length;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
      return parsed.hostname === "localhost" || parsed.hostname.includes(".");
    } catch {
      return false;
    }
  }, [value]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error("File is too large. Maximum size is 150MB.");
      e.target.value = "";
      return;
    }
    try {
      setUploading(true);
      const res = await onUpload(file);
      onChange(res.url, res);
      toast.success(`Uploaded ${file.name}`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        "Failed to upload media file";
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-xs font-semibold">{label}</Label>
        <div className="flex items-center gap-1 p-0.5 bg-muted rounded-md border border-border text-[11px]">
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={cn(
              "px-2 py-0.5 rounded transition-colors flex items-center gap-1",
              mode === "upload" ? "bg-background font-semibold text-foreground shadow-xs" : "text-muted-foreground"
            )}
          >
            <UploadCloud className="size-3" />
            <span>Upload</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("url")}
            className={cn(
              "px-2 py-0.5 rounded transition-colors flex items-center gap-1",
              mode === "url" ? "bg-background font-semibold text-foreground shadow-xs" : "text-muted-foreground"
            )}
          >
            <ExternalLink className="size-3" />
            <span>Direct Link</span>
          </button>
        </div>
      </div>

      {mode === "upload" ? (
        <div>
          <input
            type="file"
            ref={inputRef}
            accept={accept}
            onChange={handleFileChange}
            className="hidden"
          />
          {uploading ? (
            <div className="h-24 border border-dashed border-primary rounded-lg flex flex-col items-center justify-center gap-1.5 bg-primary/5 text-primary text-xs">
              <RefreshCw className="size-4 animate-spin" />
              <span className="font-semibold">Uploading media...</span>
            </div>
          ) : value ? (
            <div className="space-y-2 border border-border rounded-lg p-2 bg-muted/20">
              {isVideo ? (
                <video src={resolveMediaUrl(value)} controls className="w-full max-h-36 bg-black rounded object-contain" />
              ) : isAudio ? (
                <audio src={resolveMediaUrl(value)} controls className="w-full" />
              ) : (
                <img src={resolveMediaUrl(value)} alt="Preview" className="w-full max-h-36 object-cover rounded" />
              )}
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[11px] text-muted-foreground truncate max-w-[220px]">
                  {value}
                </span>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => inputRef.current?.click()}>
                    Change
                  </Button>
                  <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={() => onChange("")}>
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="w-full border-2 border-dashed border-border hover:border-primary/50 hover:bg-muted/40 transition-colors rounded-lg p-4 flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center"
            >
              <UploadCloud className="size-5 text-primary" />
              <span className="text-xs font-semibold text-foreground">Click to upload file</span>
              <span className="text-[11px] text-muted-foreground">{hint}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <Input
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="font-mono text-xs"
          />
          {canPreviewUrl && (
            <div className="rounded overflow-hidden border border-border p-1 bg-muted/20">
              {isVideo ? (
                <video src={resolveMediaUrl(value)} controls className="w-full max-h-32 bg-black rounded object-contain" />
              ) : isAudio ? (
                <audio src={resolveMediaUrl(value)} controls className="w-full" />
              ) : (
                <img src={resolveMediaUrl(value)} alt="Preview" className="w-full max-h-32 rounded object-cover" />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
