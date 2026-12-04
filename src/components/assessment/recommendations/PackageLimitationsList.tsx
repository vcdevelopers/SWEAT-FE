import React from 'react';
import { AlertCircle } from 'lucide-react';

interface PackageLimitationsListProps {
  limitations: string[];
}

export const PackageLimitationsList: React.FC<PackageLimitationsListProps> = ({ limitations }) => {
  if (!limitations || limitations.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg bg-muted/50 border border-border/80 p-2.5 space-y-1">
      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        Coverage &amp; Limitations
      </div>
      <ul className="space-y-1">
        {limitations.map((lim, idx) => (
          <li key={`${idx}-${lim}`} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
            <span>{lim}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
