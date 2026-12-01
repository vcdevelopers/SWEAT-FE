import { ArrowDown, ArrowUp, Edit2, Film, Image, Play, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { resolveMediaUrl } from "@/api/endpoints/assessmentApi";
import { CMSBanner } from "@/types/cms";
import { PreviewMediaTarget } from "./MediaPreviewModal";

interface BannersTabProps {
  banners: CMSBanner[];
  onCreate: () => void;
  onEdit: (banner: CMSBanner) => void;
  onDelete: (banner: CMSBanner) => void;
  onToggleActive: (banner: CMSBanner) => void;
  onMoveOrder: (index: number, direction: -1 | 1) => void;
  onPreview: (target: PreviewMediaTarget) => void;
}

export function BannersTab({
  banners,
  onCreate,
  onEdit,
  onDelete,
  onToggleActive,
  onMoveOrder,
  onPreview,
}: BannersTabProps) {
  if (banners.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed rounded-xl bg-card">
        <Image className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="text-lg font-semibold">No Banners Configured</h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
          Add promotional banners, class highlight sliders, or seasonal announcements for the mobile app.
        </p>
        <Button onClick={onCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Create First Banner
        </Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {banners.map((b, idx) => (
        <div
          key={b.id}
          className={cn(
            "group relative rounded-xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col",
            !b.is_active && "opacity-60 bg-muted/30"
          )}
        >
          <div className="relative aspect-[16/9] w-full bg-black/10 overflow-hidden">
            {b.media_type === "VIDEO" ? (
              <div className="relative w-full h-full flex items-center justify-center bg-zinc-900">
                {b.thumbnail_url ? (
                  <img src={resolveMediaUrl(b.thumbnail_url)} alt={b.title} className="w-full h-full object-cover" />
                ) : (
                  <Film className="w-10 h-10 text-white/50" />
                )}
                <button
                  type="button"
                  onClick={() => onPreview({ url: resolveMediaUrl(b.media_url), type: "VIDEO", title: b.title })}
                  className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/60 text-white flex items-center justify-center hover:scale-110 transition-transform"
                  aria-label={`Preview ${b.title}`}
                >
                  <Play className="w-5 h-5 ml-0.5" />
                </button>
              </div>
            ) : (
              <img
                src={resolveMediaUrl(b.media_url)}
                alt={b.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            )}
            <div className="absolute top-2 left-2 flex gap-1">
              <Badge variant="secondary" className="bg-black/60 text-white backdrop-blur text-[11px]">
                {b.placement_display || b.placement.replace("_", " ")}
              </Badge>
              <Badge variant="outline" className="bg-black/60 text-white backdrop-blur text-[11px]">
                Order: {b.display_order}
              </Badge>
            </div>
            <div className="absolute top-2 right-2">
              <Switch
                checked={b.is_active}
                onCheckedChange={() => onToggleActive(b)}
                className="data-[state=checked]:bg-emerald-500"
              />
            </div>
          </div>

          <div className="p-4 flex-1 flex flex-col justify-between">
            <div>
              <h4 className="font-semibold text-base line-clamp-1">{b.title}</h4>
              {b.subtitle && (
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{b.subtitle}</p>
              )}
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Action:</span>
                <span className="capitalize">{b.link_type.toLowerCase()}</span>
                {b.link_target && (
                  <span className="font-mono bg-muted px-1.5 py-0.5 rounded text-[11px] truncate max-w-[150px]">
                    {b.link_target}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border/60 pt-3 mt-4">
              <span className="text-[11px] text-muted-foreground">
                {b.branch_name || "All Branches"}
              </span>
              <div className="flex items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === 0}
                  onClick={() => onMoveOrder(idx, -1)}
                  aria-label="Move banner up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={idx === banners.length - 1}
                  onClick={() => onMoveOrder(idx, 1)}
                  aria-label="Move banner down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onEdit(b)} aria-label={`Edit ${b.title}`}>
                  <Edit2 className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDelete(b)}
                  className="text-destructive hover:text-destructive"
                  aria-label={`Delete ${b.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
