import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Columns3,
  Loader2,
  Package as PackageIcon,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  assessmentApi,
  type AssessmentSession,
  type PackageRecommendationCandidate,
  type PackageRecommendationMode,
  type PackageRecommendationsResponse,
} from '@/api/endpoints/assessmentApi';
import { RecommendedPackageCard } from './RecommendedPackageCard';
import { PackageComparisonTable } from './PackageComparisonTable';

interface RecommendationSectionProps {
  session: AssessmentSession | null;
  onSessionUpdated: (updated: AssessmentSession) => void;
}

function getApiError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: { detail?: string; error?: string } } }).response;
    if (res?.data?.error) return res.data.error;
    if (res?.data?.detail) return res.data.detail;
  }
  return err instanceof Error ? err.message : fallback;
}

export const RecommendationSection: React.FC<RecommendationSectionProps> = ({
  session,
  onSessionUpdated,
}) => {
  const [data, setData] = useState<PackageRecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(false);
  const [selectionReason, setSelectionReason] = useState(session?.package_selection_reason || '');

  // Prevents stale network responses from overwriting newer selections or refreshed facts
  const requestSeqRef = useRef(0);

  const sessionId = session?.id;
  const mode: PackageRecommendationMode = session?.package_recommendation_mode || 'AUTO';
  const selectedPkgId = session?.recommended_package?.id || null;

  useEffect(() => {
    setSelectionReason(session?.package_selection_reason || '');
  }, [session?.id, session?.package_selection_reason]);

  const fetchRecommendations = useCallback(async () => {
    if (!sessionId) return;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await assessmentApi.getRecommendations(sessionId);
      if (seq !== requestSeqRef.current) return;
      setData(res);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setErrorMsg(getApiError(err, 'Failed to load package recommendations.'));
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [sessionId]);

  // Refresh when relevant assessment facts change
  useEffect(() => {
    void fetchRecommendations();
  }, [
    fetchRecommendations,
    session?.target_goal,
    session?.preferred_training_style,
    session?.weekly_frequency_days,
    session?.target_timeline_months,
    session?.screening_outcome,
    session?.package_recommendation_mode,
    selectedPkgId,
  ]);

  const handleSelectMode = async (
    nextMode: PackageRecommendationMode,
    candidate?: PackageRecommendationCandidate
  ) => {
    if (!sessionId) return;
    // Invalidate any in-flight recommendation fetch so it cannot race with selection
    requestSeqRef.current += 1;
    setSelecting(true);
    setErrorMsg(null);
    try {
      const updated = await assessmentApi.selectPackage(sessionId, {
        mode: nextMode,
        package_id: candidate ? candidate.package_id : null,
        selection_reason: nextMode === 'MANUAL' ? selectionReason.trim() : '',
      });
      onSessionUpdated(updated);
      await fetchRecommendations();
    } catch (err) {
      setErrorMsg(getApiError(err, 'Could not update package selection.'));
    } finally {
      setSelecting(false);
    }
  };

  if (!sessionId) {
    return null;
  }

  const recommendations = data?.recommendations || [];
  const primaryCandidate = recommendations[0] || null;
  const alternativeCandidates = recommendations.slice(1);

  return (
    <div className="p-5 rounded-xl bg-card border border-border space-y-4">
      {/* Header + Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <PackageIcon className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Recommended Membership &amp; Alternatives
            </h3>
            <span className="px-2 py-0.5 rounded bg-muted border border-border text-[10px] font-bold uppercase text-foreground">
              Mode: {mode}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            {mode === 'MANUAL' && session?.recommended_package?.name
              ? `Coach selected: ${session.recommended_package.name}${
                  session.package_selected_by_name ? ` (by ${session.package_selected_by_name})` : ''
                }`
              : mode === 'NONE'
                ? 'No membership package currently attached to this assessment.'
                : 'Ranked automatically from eligibility, verified entitlements, safety clearance, and goal fit.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recommendations.length > 1 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setShowCompare((prev) => !prev)}
            >
              <Columns3 className="w-3.5 h-3.5 mr-1.5" />
              {showCompare ? 'Card View' : 'Compare Options'}
            </Button>
          )}
          {mode !== 'AUTO' && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={selecting}
              onClick={() => void handleSelectMode('AUTO')}
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
              Reset to Auto
            </Button>
          )}
          {mode !== 'NONE' && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={selecting}
              onClick={() => void handleSelectMode('NONE')}
            >
              <XCircle className="w-3.5 h-3.5 mr-1.5" />
              No Package
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={loading}
            onClick={() => void fetchRecommendations()}
            aria-label="Refresh recommendations"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Coach selection note for manual overrides */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <label htmlFor="coach-pkg-note" className="text-[11px] font-semibold text-muted-foreground shrink-0">
          Coach selection note (optional):
        </label>
        <input
          id="coach-pkg-note"
          type="text"
          value={selectionReason}
          onChange={(e) => setSelectionReason(e.target.value)}
          placeholder="e.g. Member prefers 30-day starter block before committing"
          className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
        />
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 flex items-center justify-between gap-2 text-xs text-destructive">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => void fetchRecommendations()}>
            Retry
          </Button>
        </div>
      )}

      {/* Loading State */}
      {loading && !data && (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Evaluating eligible studio packages...</span>
        </div>
      )}

      {/* No Match State */}
      {!loading && data?.status === 'NO_MATCH' && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs space-y-1">
          <div className="font-bold text-foreground">No Eligible Paid Membership Available</div>
          <p className="text-muted-foreground">
            {data.recommendation_reason ||
              'No suitable membership package is currently available for the selected branch, safety clearance, and requirements.'}
          </p>
        </div>
      )}

      {/* Comparison or Card View */}
      {recommendations.length > 0 && (
        showCompare ? (
          <PackageComparisonTable
            candidates={recommendations}
            selectedPackageId={mode === 'NONE' ? null : selectedPkgId}
            busy={selecting}
            onSelect={(c) => void handleSelectMode('MANUAL', c)}
          />
        ) : (
          <div className="space-y-4">
            {primaryCandidate && (
              <RecommendedPackageCard
                candidate={primaryCandidate}
                isPrimary
                isSelected={mode !== 'NONE' && selectedPkgId === primaryCandidate.package_id}
                busy={selecting}
                onSelect={(c) => void handleSelectMode('MANUAL', c)}
              />
            )}

            {alternativeCandidates.length > 0 && (
              <div className="space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Qualified Alternatives ({alternativeCandidates.length})
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {alternativeCandidates.map((alt) => (
                    <RecommendedPackageCard
                      key={alt.package_id}
                      candidate={alt}
                      isSelected={mode !== 'NONE' && selectedPkgId === alt.package_id}
                      busy={selecting}
                      onSelect={(c) => void handleSelectMode('MANUAL', c)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
};
