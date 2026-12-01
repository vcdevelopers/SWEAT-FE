import { Edit2, Film, Layers, Play, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { resolveMediaUrl } from "@/api/endpoints/assessmentApi";
import { ProgramCategoryMedia } from "@/types/cms";
import { PreviewMediaTarget } from "./MediaPreviewModal";

interface CategoriesTabProps {
  categories: ProgramCategoryMedia[];
  onSync: () => void;
  onEdit: (category: ProgramCategoryMedia) => void;
  onPreview: (target: PreviewMediaTarget) => void;
}

export function CategoriesTab({
  categories,
  onSync,
  onEdit,
  onPreview,
}: CategoriesTabProps) {
  return (
    <div className="space-y-6">
      <div className="bg-muted/40 rounded-xl p-4 border border-border flex items-center justify-between">
        <div>
          <h4 className="font-medium text-sm">Visual Identity per Discipline</h4>
          <p className="text-xs text-muted-foreground">
            Attach navigation icons, hero category banners, teaser preview videos, and descriptions for Sweat Pilates & Sweat Bootcamp.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={onSync}>
          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
          Sync with Classes
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {categories.map((c) => (
          <div key={c.id} className="rounded-xl border bg-card overflow-hidden shadow-sm flex flex-col">
            <div className="relative aspect-[21/9] w-full bg-zinc-900 overflow-hidden">
              {c.banner_url ? (
                <img src={resolveMediaUrl(c.banner_url)} alt={c.category_name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                  No Banner Image Set
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-3 left-4 flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl border-2 border-white/80 bg-zinc-950 overflow-hidden shadow-lg flex items-center justify-center shrink-0">
                  {c.icon_url ? (
                    <img src={resolveMediaUrl(c.icon_url)} alt="icon" className="w-full h-full object-cover" />
                  ) : (
                    <Layers className="w-6 h-6 text-white/50" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white leading-tight">{c.category_name}</h3>
                  <p className="text-xs text-white/80 font-medium">{c.tagline || c.category_code}</p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div>
                <Label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Marketing Overview
                </Label>
                <p className="text-sm text-foreground/90 mt-1 line-clamp-3">
                  {c.content_description || "No description set yet. Provide a compelling overview for members."}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs bg-muted/50 p-2.5 rounded-lg border border-border">
                <span className="flex items-center gap-1.5 font-medium">
                  <Film className="w-4 h-4 text-primary" />
                  {c.video_url ? "Teaser Video Attached" : "No Preview Video"}
                </span>
                {c.video_url && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() =>
                      onPreview({ url: resolveMediaUrl(c.video_url!), type: "VIDEO", title: `${c.category_name} Teaser` })
                    }
                  >
                    <Play className="w-3 h-3 mr-1" />
                    Watch Preview
                  </Button>
                )}
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-border">
                <Button size="sm" onClick={() => onEdit(c)}>
                  <Edit2 className="w-3.5 h-3.5 mr-1.5" />
                  Edit Category Assets
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
