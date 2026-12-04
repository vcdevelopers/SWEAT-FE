import React from 'react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PackageRecommendationCandidate } from '@/api/endpoints/assessmentApi';

interface PackageComparisonTableProps {
  candidates: PackageRecommendationCandidate[];
  selectedPackageId: string | null;
  busy?: boolean;
  onSelect: (candidate: PackageRecommendationCandidate) => void;
}

export const PackageComparisonTable: React.FC<PackageComparisonTableProps> = ({
  candidates,
  selectedPackageId,
  busy = false,
  onSelect,
}) => {
  if (candidates.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="px-4 py-3 border-b border-border bg-muted/40">
        <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
          Side-by-Side Package Comparison
        </h4>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-muted/30 border-b border-border text-[10px] uppercase text-muted-foreground">
            <tr>
              <th className="py-2.5 px-3">Option</th>
              <th className="py-2.5 px-3">Price</th>
              <th className="py-2.5 px-3">Validity</th>
              <th className="py-2.5 px-3">Capacity</th>
              <th className="py-2.5 px-3">Key Limitations</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {candidates.map((c) => {
              const isSelected = selectedPackageId === c.package_id;
              return (
                <tr key={c.package_id} className={isSelected ? 'bg-amber-500/5' : ''}>
                  <td className="py-3 px-3 align-top">
                    <div className="font-bold text-foreground">{c.name}</div>
                    <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                      {c.category}
                    </div>
                  </td>
                  <td className="py-3 px-3 align-top font-bold text-foreground whitespace-nowrap">
                    {c.currency === 'INR' ? '₹' : `${c.currency} `}
                    {c.price.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 align-top text-muted-foreground whitespace-nowrap">
                    {c.validity_days} days
                  </td>
                  <td className="py-3 px-3 align-top text-foreground">
                    {c.coverage_summary.weekly_capacity}
                  </td>
                  <td className="py-3 px-3 align-top text-muted-foreground">
                    {c.limitations[0] || 'None noted'}
                  </td>
                  <td className="py-3 px-3 align-top text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? 'secondary' : 'outline'}
                      disabled={busy || isSelected}
                      onClick={() => onSelect(c)}
                    >
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="w-3 h-3" /> Selected
                        </span>
                      ) : (
                        'Select'
                      )}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked comparison */}
      <div className="md:hidden divide-y divide-border">
        {candidates.map((c) => {
          const isSelected = selectedPackageId === c.package_id;
          return (
            <div key={c.package_id} className={`p-3.5 space-y-2 ${isSelected ? 'bg-amber-500/5' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                    {c.category}
                  </span>
                  <div className="text-sm font-bold text-foreground">{c.name}</div>
                </div>
                <div className="text-sm font-black text-foreground">
                  {c.currency === 'INR' ? '₹' : `${c.currency} `}
                  {c.price.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {c.validity_days} days · {c.coverage_summary.weekly_capacity}
              </div>
              {c.limitations[0] && (
                <div className="text-[11px] text-muted-foreground">Note: {c.limitations[0]}</div>
              )}
              <Button
                type="button"
                size="sm"
                className="w-full"
                variant={isSelected ? 'secondary' : 'outline'}
                disabled={busy || isSelected}
                onClick={() => onSelect(c)}
              >
                {isSelected ? 'Selected' : 'Select This Package'}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
