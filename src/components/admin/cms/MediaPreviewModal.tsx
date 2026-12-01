import { Music } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { resolveMediaUrl } from "@/api/endpoints/assessmentApi";

export interface PreviewMediaTarget {
  url: string;
  type: "VIDEO" | "AUDIO";
  title: string;
}

interface MediaPreviewModalProps {
  target: PreviewMediaTarget | null;
  onClose: () => void;
}

export function MediaPreviewModal({ target, onClose }: MediaPreviewModalProps) {
  return (
    <Dialog open={!!target} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-black text-white">
        <div className="p-4 flex items-center justify-between border-b border-white/10">
          <h4 className="text-sm font-semibold truncate">{target?.title}</h4>
          <Badge variant="outline" className="text-xs text-white border-white/20">
            {target?.type}
          </Badge>
        </div>
        <div className="p-4 flex items-center justify-center min-h-[300px]">
          {target?.type === "VIDEO" && (
            <video src={resolveMediaUrl(target.url)} controls autoPlay className="w-full max-h-[420px] rounded" />
          )}
          {target?.type === "AUDIO" && (
            <div className="w-full p-6 text-center space-y-4">
              <Music className="w-16 h-16 text-indigo-400 mx-auto animate-pulse" />
              <audio src={resolveMediaUrl(target.url)} controls autoPlay className="w-full" />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
