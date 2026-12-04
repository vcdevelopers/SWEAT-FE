import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Sparkles, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PackageRecommendationCandidate } from '@/api/endpoints/assessmentApi';
import { VerifiedBenefitsList } from './VerifiedBenefitsList';
import { PackageLimitationsList } from './PackageLimitationsList';

interface RecommendedPackageCardProps {
  candidate: PackageRecommendationCandidate;
  isSelected: boolean;
  isPrimary?: boolean;
  busy?: boolean;
  onSelect: (candidate: PackageRecommendationCandidate) => void;
}

function formatCurrency(amount: number, currency: string): string {
  const symbol = currency === 'INR' ? '₹' : `${currency} `;
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

export const RecommendedPackageCard: React.FC<RecommendedPackageCardProps> = ({
  candidate,
  isSelected,
  isPrimary = false,
  busy = false,
  onSelect,
}) => {
  const [showScoreDetails, setShowScoreDetails] = useState(false);

  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 space-y-3.5 transition-colors ${
        isSelected
          ? 'border-amber-500/60 bg-gradient-to-br from-amber-500/10 via-card to-card'
          : isPrimary
            ? 'border-amber-500/30 bg-card'
            : 'border-border bg-card'
      }`}
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                isPrimary
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                  : 'bg-muted text-foreground border border-border'
              }`}
            >
              {isPrimary && <Sparkles className="w-3 h-3" />}
              {candidate.category}
            </span>
            {isSelected && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                <Check className="w-3 h-3" />
                Selected
              </span>
            )}
          </div>
          <h4 className="text-base font-bold text-foreground">{candidate.name}</h4>
          {candidate.program_name && (
            <p className="text-xs text-muted-foreground">
              Program: {candidate.program_name}
              {candidate.duration_label ? ` · ${candidate.duration_label}` : ''}
            </p>
          )}
        </div>

        <div className="text-right shrink-0">
          <div className="text-lg font-black text-foreground">
            {formatCurrency(candidate.price, candidate.currency)}
          </div>
          <div className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
            <Tag className="w-2.5 h-2.5" />
            {candidate.price_source === 'branch' ? 'Branch price' : 'Studio standard price'}
          </div>
        </div>
      </div>

      {/* Customer-specific explanations */}
      {candidate.reasons.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Why this fits
          </div>
          <ul className="space-y-1">
            {candidate.reasons.map((r, idx) => (
              <li key={`${idx}-${r}`} className="text-xs text-foreground leading-relaxed">
                • {r}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Verified Entitlements & Capacity */}
      <VerifiedBenefitsList
        benefits={candidate.verified_benefits}
        coverage={candidate.coverage_summary}
        compact={!isPrimary}
      />

      {/* Limitations */}
      <PackageLimitationsList limitations={candidate.limitations} />

      {/* Staff-only score breakdown (optional expandable) */}
      {candidate.staff_details && (
        <div className="pt-1 border-t border-border/60">
          <button
            type="button"
            onClick={() => setShowScoreDetails((prev) => !prev)}
            className="flex items-center justify-between w-full text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>
              Staff Suitability Score: {candidate.staff_details.suitability_score.toFixed(1)} / 100
            </span>
            {showScoreDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showScoreDetails && (
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
              {Object.entries(candidate.staff_details.score_breakdown).map(([factor, val]) => (
                <div key={factor} className="rounded bg-muted/70 border border-border px-2 py-1">
                  <span className="block text-muted-foreground capitalize">
                    {factor.replace(/_/g, ' ')}
                  </span>
                  <span className="font-bold text-foreground">
                    {val === null ? 'Skipped (normalized)' : val}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Selection CTA */}
      <div className="flex justify-end pt-1">
        <Button
          type="button"
          size="sm"
          variant={isSelected ? 'secondary' : 'default'}
          disabled={busy || isSelected}
          onClick={() => onSelect(candidate)}
        >
          {isSelected ? 'Currently Selected' : 'Select This Package'}
        </Button>
      </div>
    </div>
  );
};
