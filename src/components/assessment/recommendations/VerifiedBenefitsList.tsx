import React from 'react';
import { CheckCircle2, Calendar, Clock } from 'lucide-react';
import type { PackageCoverageSummary } from '@/api/endpoints/assessmentApi';

interface VerifiedBenefitsListProps {
  benefits: string[];
  coverage?: PackageCoverageSummary;
  compact?: boolean;
}

export const VerifiedBenefitsList: React.FC<VerifiedBenefitsListProps> = ({
  benefits,
  coverage,
  compact = false,
}) => {
  return (
    <div className="space-y-2">
      {coverage && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted border border-border font-medium text-foreground">
            <Clock className="w-3 h-3 text-amber-500" />
            {coverage.validity_days} days validity
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted border border-border font-medium text-foreground">
            <Calendar className="w-3 h-3 text-emerald-500" />
            {coverage.weekly_capacity}
          </span>
          {coverage.journey_coverage_weeks !== null && (
            <span className="px-2 py-0.5 rounded-md bg-muted/70 border border-border text-muted-foreground">
              ~{coverage.journey_coverage_weeks} wks coverage
            </span>
          )}
        </div>
      )}

      {benefits.length > 0 ? (
        <ul className={compact ? 'space-y-1' : 'space-y-1.5'}>
          {benefits.map((b, idx) => (
            <li key={`${idx}-${b}`} className="flex items-start gap-2 text-xs text-foreground">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">Standard studio access entitlements apply.</p>
      )}
    </div>
  );
};
