import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cmsApi } from "@/api/endpoints/cmsApi";
import { CMSMediaAsset } from "@/types/cms";
import { MediaUploadField } from "./MediaUploadField";

interface MediaAssetFormModalProps {
  open: boolean;
  editing: CMSMediaAsset | null;
  form: Partial<CMSMediaAsset>;
  onChange: (next: Partial<CMSMediaAsset>) => void;
  onClose: () => void;
  onSave: () => void;
}

export function MediaAssetFormModal({
  open,
  editing,
  form,
  onChange,
  onClose,
  onSave,
}: MediaAssetFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Media Asset" : "Add App Media Asset"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="text-xs">Asset Title *</Label>
            <Input
              placeholder="e.g. Pilates Reformer Movement Reel"
              value={form.title || ""}
              onChange={(e) => onChange({ ...form, title: e.target.value })}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Media Type</Label>
            <select
              value={form.media_type || "IMAGE"}
              onChange={(e) => onChange({ ...form, media_type: e.target.value as CMSMediaAsset["media_type"] })}
              className="w-full mt-1 border border-input rounded-md h-9 px-3 text-xs bg-background"
            >
              <option value="IMAGE">Image</option>
              <option value="VIDEO">Video Clip</option>
              <option value="AUDIO">Audio Track</option>
            </select>
          </div>

          <MediaUploadField
            label="Media File / Stream URL *"
            value={form.media_url || ""}
            accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/quicktime,video/webm,video/m4v,audio/mpeg,audio/wav,audio/ogg,audio/mp4,audio/aac"
            placeholder="https://..."
            mediaKind={form.media_type ?? "IMAGE"}
            hint="Supports Image, Video, or Audio (up to 150MB)"
            onUpload={(file) => cmsApi.uploadLibraryMedia(file)}
            onChange={(url, uploaded) =>
              onChange({
                ...form,
                media_url: url,
                media_type: uploaded?.media_type ?? form.media_type ?? "IMAGE",
                file_size_bytes: uploaded?.file_size ?? form.file_size_bytes ?? null,
                mime_type: uploaded?.mime_type ?? form.mime_type ?? "",
              })
            }
          />

          {form.media_type === "VIDEO" && (
            <MediaUploadField
              label="Poster Still Thumbnail"
              value={form.thumbnail_url || ""}
              accept="image/png,image/jpeg,image/webp,image/gif"
              placeholder="https://..."
              mediaKind="IMAGE"
              hint="Supports PNG, JPG, WebP, GIF"
              onUpload={(file) => cmsApi.uploadLibraryMedia(file)}
              onChange={(url) => onChange({ ...form, thumbnail_url: url })}
            />
          )}

          <div>
            <Label className="text-xs">Description</Label>
            <Textarea
              placeholder="Brief summary of where this is used..."
              value={form.description || ""}
              onChange={(e) => onChange({ ...form, description: e.target.value })}
              rows={2}
              className="mt-1 text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={onSave}>
            {editing ? "Save Changes" : "Save Asset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
