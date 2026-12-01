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
import { Switch } from "@/components/ui/switch";
import { CMSBranchOption, cmsApi } from "@/api/endpoints/cmsApi";
import { CMSBanner } from "@/types/cms";
import { MediaUploadField } from "./MediaUploadField";

interface BannerFormModalProps {
  open: boolean;
  editing: CMSBanner | null;
  form: Partial<CMSBanner>;
  branches: CMSBranchOption[];
  onChange: (next: Partial<CMSBanner>) => void;
  onClose: () => void;
  onSave: () => void;
}

function toDatetimeLocal(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocal(val: string): string | null {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function BannerFormModal({
  open,
  editing,
  form,
  branches,
  onChange,
  onClose,
  onSave,
}: BannerFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Banner" : "New App Banner"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="text-xs">Banner Headline / Title *</Label>
            <Input
              placeholder="e.g. Sweat Bootcamp: Core & Conditioning"
              value={form.title || ""}
              onChange={(e) => onChange({ ...form, title: e.target.value })}
              className="mt-1"
            />
          </div>
          <div>
            <Label className="text-xs">Subtitle / Call to Action</Label>
            <Input
              placeholder="e.g. Book your trial session today"
              value={form.subtitle || ""}
              onChange={(e) => onChange({ ...form, subtitle: e.target.value })}
              className="mt-1"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Placement</Label>
              <select
                value={form.placement || "HOME_HERO"}
                onChange={(e) => onChange({ ...form, placement: e.target.value as CMSBanner["placement"] })}
                className="w-full mt-1 border border-input rounded-md h-9 px-3 text-xs bg-background"
              >
                <option value="HOME_HERO">Home Screen Hero</option>
                <option value="HOME_PROMO">Home Promo Card</option>
                <option value="CATEGORY_HEADER">Category Header</option>
                <option value="OFFERS_SLIDER">Offers Slider</option>
              </select>
            </div>
            <div>
              <Label className="text-xs">Media Type</Label>
              <select
                value={form.media_type || "IMAGE"}
                onChange={(e) => onChange({ ...form, media_type: e.target.value as CMSBanner["media_type"] })}
                className="w-full mt-1 border border-input rounded-md h-9 px-3 text-xs bg-background"
              >
                <option value="IMAGE">Image</option>
                <option value="VIDEO">Video</option>
              </select>
            </div>
          </div>

          <MediaUploadField
            label="Banner Media (Video or Image) *"
            value={form.media_url || ""}
            accept="video/mp4,video/quicktime,video/webm,video/m4v,image/png,image/jpeg,image/webp,image/gif"
            placeholder="https://... image or video mp4"
            mediaKind={form.media_type ?? "IMAGE"}
            onUpload={(file) => cmsApi.uploadBannerMedia(file)}
            onChange={(url, uploaded) =>
              onChange({
                ...form,
                media_url: url,
                media_type:
                  uploaded?.media_type === "VIDEO" || uploaded?.media_type === "IMAGE"
                    ? uploaded.media_type
                    : (form.media_type ?? "IMAGE"),
              })
            }
          />

          {form.media_type === "VIDEO" && (
            <MediaUploadField
              label="Video Thumbnail / Poster Image"
              value={form.thumbnail_url || ""}
              accept="image/png,image/jpeg,image/webp,image/gif"
              placeholder="https://... poster still image"
              mediaKind="IMAGE"
              hint="Supports PNG, JPG, WebP, GIF"
              onUpload={(file) => cmsApi.uploadBannerMedia(file, "IMAGE")}
              onChange={(url) => onChange({ ...form, thumbnail_url: url })}
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Branch Scope</Label>
              <select
                value={form.branch || ""}
                onChange={(e) => onChange({ ...form, branch: e.target.value || null })}
                className="w-full mt-1 border border-input rounded-md h-9 px-3 text-xs bg-background"
              >
                <option value="">All Branches</option>
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label className="text-xs">Display Order</Label>
              <Input
                type="number"
                placeholder="Order"
                value={form.display_order ?? 0}
                onChange={(e) => onChange({ ...form, display_order: parseInt(e.target.value, 10) || 0 })}
                className="mt-1 h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Tap Action Type</Label>
              <select
                value={form.link_type || "NONE"}
                onChange={(e) => onChange({ ...form, link_type: e.target.value as CMSBanner["link_type"] })}
                className="w-full mt-1 border border-input rounded-md h-9 px-3 text-xs bg-background"
              >
                <option value="NONE">None (Static)</option>
                <option value="CATEGORY">Open Category</option>
                <option value="PACKAGE">Open Membership Plan</option>
                <option value="BOOKING">Open Class Booking</option>
                <option value="SCREEN">App Screen Route</option>
                <option value="EXTERNAL_URL">External Website</option>
              </select>
            </div>
            <div>
              <Label className="text-xs">Action Target / ID</Label>
              <Input
                placeholder="Target ID, slug, route or URL"
                value={form.link_target || ""}
                onChange={(e) => onChange({ ...form, link_target: e.target.value })}
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Schedule Start (Optional)</Label>
              <Input
                type="datetime-local"
                value={toDatetimeLocal(form.start_date)}
                onChange={(e) => onChange({ ...form, start_date: fromDatetimeLocal(e.target.value) })}
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Schedule End (Optional)</Label>
              <Input
                type="datetime-local"
                value={toDatetimeLocal(form.end_date)}
                onChange={(e) => onChange({ ...form, end_date: fromDatetimeLocal(e.target.value) })}
                className="mt-1 text-xs"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 border-t pt-3">
            <Switch
              checked={Boolean(form.is_active)}
              onCheckedChange={(checked) => onChange({ ...form, is_active: checked })}
            />
            <Label className="text-xs">Active & Visible in App</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={onSave}>
            Save Banner
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
