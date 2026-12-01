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
import { ProgramCategoryMedia } from "@/types/cms";
import { MediaUploadField } from "./MediaUploadField";

interface CategoryFormModalProps {
  open: boolean;
  category: ProgramCategoryMedia | null;
  onChange: (next: ProgramCategoryMedia) => void;
  onClose: () => void;
  onSave: () => void;
}

export function CategoryFormModal({
  open,
  category,
  onChange,
  onClose,
  onSave,
}: CategoryFormModalProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Visual Identity: {category?.category_name}</DialogTitle>
        </DialogHeader>
        {category && (
          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs">Tagline / Subheading</Label>
              <Input
                value={category.tagline || ""}
                onChange={(e) => onChange({ ...category, tagline: e.target.value })}
                placeholder="e.g. Core Strength & Sculpting"
                className="mt-1"
              />
            </div>

            <MediaUploadField
              label="Navigation / Filter Icon (Square / Circle)"
              value={category.icon_url || ""}
              accept="image/png,image/jpeg,image/webp,image/gif"
              placeholder="https://... png or webp icon"
              mediaKind="IMAGE"
              hint="Supports PNG, JPG, WebP, GIF"
              onUpload={(file) => cmsApi.uploadCategoryMedia(file)}
              onChange={(url) => onChange({ ...category, icon_url: url })}
            />

            <MediaUploadField
              label="Hero Banner Image (Wide Landscape)"
              value={category.banner_url || ""}
              accept="image/png,image/jpeg,image/webp,image/gif"
              placeholder="https://... hero header image"
              mediaKind="IMAGE"
              hint="Supports PNG, JPG, WebP, GIF"
              onUpload={(file) => cmsApi.uploadCategoryMedia(file)}
              onChange={(url) => onChange({ ...category, banner_url: url })}
            />

            <MediaUploadField
              label="Teaser / Overview Video"
              value={category.video_url || ""}
              accept="video/mp4,video/quicktime,video/webm,video/m4v"
              placeholder="https://... mp4 video teaser"
              mediaKind="VIDEO"
              hint="Supports MP4, MOV, WebM (up to 150MB)"
              onUpload={(file) => cmsApi.uploadCategoryMedia(file)}
              onChange={(url) => onChange({ ...category, video_url: url })}
            />

            <div>
              <Label className="text-xs">Rich Marketing Description</Label>
              <Textarea
                value={category.content_description || ""}
                onChange={(e) => onChange({ ...category, content_description: e.target.value })}
                placeholder="Detailed breakdown of the discipline for members..."
                rows={3}
                className="mt-1 text-xs"
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" onClick={onSave}>
            Save Category Assets
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
