import { Copy, Edit2, Film, Music, Play, Trash2, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveMediaUrl } from "@/api/endpoints/assessmentApi";
import { CMSMediaAsset } from "@/types/cms";
import { PreviewMediaTarget } from "./MediaPreviewModal";

interface MediaLibraryTabProps {
  assets: CMSMediaAsset[];
  typeFilter: string;
  search: string;
  onTypeFilterChange: (type: string) => void;
  onSearchChange: (search: string) => void;
  onCreate: () => void;
  onEdit: (asset: CMSMediaAsset) => void;
  onDelete: (asset: CMSMediaAsset) => void;
  onCopyUrl: (url: string) => void;
  onPreview: (target: PreviewMediaTarget) => void;
}

export function MediaLibraryTab({
  assets,
  typeFilter,
  search,
  onTypeFilterChange,
  onSearchChange,
  onCreate,
  onEdit,
  onDelete,
  onCopyUrl,
  onPreview,
}: MediaLibraryTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border">
        <div className="flex items-center gap-1.5 w-full md:w-auto">
          {["ALL", "IMAGE", "VIDEO", "AUDIO"].map((type) => (
            <Button
              key={type}
              size="sm"
              variant={typeFilter === type ? "default" : "outline"}
              onClick={() => onTypeFilterChange(type)}
              className="text-xs capitalize"
            >
              {type.toLowerCase()}
            </Button>
          ))}
        </div>
        <div className="w-full md:w-72">
          <Input
            placeholder="Search assets by title or tag..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-8 text-xs"
          />
        </div>
      </div>

      {assets.length === 0 ? (
        <div className="text-center py-12 border border-dashed rounded-xl bg-card">
          <Film className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <h3 className="text-lg font-semibold">No Media Assets Found</h3>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto mb-4">
            Upload promotional videos, workout background music, or high-res studio photography.
          </p>
          <Button onClick={onCreate}>
            <UploadCloud className="w-4 h-4 mr-2" />
            Upload First Asset
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {assets.map((m) => (
            <div key={m.id} className="rounded-xl border bg-card overflow-hidden shadow-sm group flex flex-col justify-between">
              <div className="relative aspect-video bg-zinc-950 flex items-center justify-center overflow-hidden">
                {m.media_type === "IMAGE" && (
                  <img
                    src={resolveMediaUrl(m.media_url)}
                    alt={m.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                )}
                {m.media_type === "VIDEO" && (
                  <div className="relative w-full h-full flex items-center justify-center">
                    {m.thumbnail_url ? (
                      <img src={resolveMediaUrl(m.thumbnail_url)} alt={m.title} className="w-full h-full object-cover" />
                    ) : (
                      <Film className="w-10 h-10 text-white/40" />
                    )}
                    <button
                      type="button"
                      onClick={() => onPreview({ url: resolveMediaUrl(m.media_url), type: "VIDEO", title: m.title })}
                      className="absolute inset-0 m-auto w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:scale-110 transition-transform"
                      aria-label={`Play ${m.title}`}
                    >
                      <Play className="w-4 h-4 ml-0.5" />
                    </button>
                  </div>
                )}
                {m.media_type === "AUDIO" && (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-indigo-950 to-zinc-900 text-white">
                    <Music className="w-8 h-8 text-indigo-400 mb-2" />
                    <button
                      type="button"
                      onClick={() => onPreview({ url: resolveMediaUrl(m.media_url), type: "AUDIO", title: m.title })}
                      className="px-3 py-1 bg-white/20 hover:bg-white/30 rounded-full text-xs flex items-center gap-1.5 transition-colors"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Play Audio
                    </button>
                  </div>
                )}

                <Badge className="absolute top-2 left-2 text-[10px] bg-black/70 text-white backdrop-blur">
                  {m.media_type}
                </Badge>
                {m.duration_seconds && (
                  <Badge className="absolute bottom-2 right-2 text-[10px] bg-black/70 text-white backdrop-blur">
                    {Math.floor(m.duration_seconds / 60)}:{(m.duration_seconds % 60).toString().padStart(2, "0")}
                  </Badge>
                )}
              </div>

              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-semibold text-sm line-clamp-1">{m.title}</h4>
                  {m.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{m.description}</p>
                  )}
                  {m.tags && m.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {m.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground font-mono">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border mt-3 text-xs">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onCopyUrl(m.media_url)}>
                    <Copy className="w-3 h-3 mr-1" />
                    Copy URL
                  </Button>
                  <div className="flex items-center gap-0.5">
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => onEdit(m)} aria-label={`Edit ${m.title}`}>
                      <Edit2 className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-destructive hover:text-destructive"
                      onClick={() => onDelete(m)}
                      aria-label={`Delete ${m.title}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
