import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  assessmentApi,
  type AssessmentSession,
  type CommitmentStatus,
} from '@/api/endpoints/assessmentApi';

interface AssessmentCommitmentReviewSectionProps {
  session: AssessmentSession | null;
  onSessionUpdated: (updated: AssessmentSession) => void;
}

function extractApiError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: { detail?: string; error?: string } } }).response;
    if (res?.data?.detail) return res.data.detail;
    if (res?.data?.error) return res.data.error;
  }
  return err instanceof Error ? err.message : fallback;
}

export const AssessmentCommitmentReviewSection: React.FC<AssessmentCommitmentReviewSectionProps> = ({
  session,
  onSessionUpdated,
}) => {
  const summary = session?.commitment_summary;
  const status: CommitmentStatus = session?.commitment_status ?? 'NOT_GENERATED';

  const [headline, setHeadline] = useState(summary?.personalized_headline ?? '');
  const [whyMsg, setWhyMsg] = useState(summary?.personal_why?.message ?? '');
  const [visionMsg, setVisionMsg] = useState(summary?.transformation_vision?.message ?? '');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setHeadline(summary?.personalized_headline ?? '');
    setWhyMsg(summary?.personal_why?.message ?? '');
    setVisionMsg(summary?.transformation_vision?.message ?? '');
  }, [
    summary?.source_hash,
    summary?.personalized_headline,
    summary?.personal_why?.message,
    summary?.transformation_vision?.message,
  ]);

  if (!session?.id) {
    return null;
  }

  const isStale = status === 'STALE';
  const isApproved = status === 'APPROVED';

  const handleGenerate = async (useAi: boolean) => {
    setBusyAction(useAi ? 'generate-ai' : 'generate');
    setErrorMsg(null);
    try {
      const updated = await assessmentApi.generateCommitment(session.id, { use_ai: useAi });
      onSessionUpdated(updated);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not generate commitment preview.'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleReview = async (decision: 'APPROVED' | 'DRAFT') => {
    setBusyAction(`review-${decision}`);
    setErrorMsg(null);
    try {
      const updated = await assessmentApi.reviewCommitment(session.id, {
        decision,
        personalized_headline: headline,
        personal_why_message: whyMsg,
        transformation_vision_message: visionMsg,
      });
      onSessionUpdated(updated);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not save commitment review.'));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="p-5 rounded-xl bg-card border border-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-foreground">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <h3 className="text-xs font-bold uppercase tracking-wider">
            Transformation Commitment Preview & Approval
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded bg-muted border border-border text-[11px] font-semibold text-foreground">
          Status: {status}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
          {errorMsg}
        </div>
      )}

      {isStale && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Commitment summary is out of date</p>
            <p className="mt-0.5 opacity-90">
              Goals, package entitlements, or nutrition approval changed since this draft was generated. Refresh before approving.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busyAction !== null}
          onClick={() => handleGenerate(false)}
          className="text-xs gap-1.5"
        >
          {busyAction === 'generate' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          <span>{summary ? 'Refresh Commitment Draft' : 'Generate Commitment Preview'}</span>
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={busyAction !== null}
          onClick={() => handleGenerate(true)}
          className="text-xs gap-1.5 text-muted-foreground"
        >
          {busyAction === 'generate-ai' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          <span>AI-Assisted Polish</span>
        </Button>
      </div>

      {summary && (
        <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Personalized headline</label>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full h-8 rounded bg-background border border-border px-2.5 text-xs text-foreground"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Your Reason to Start</label>
              <textarea
                rows={2}
                value={whyMsg}
                onChange={(e) => setWhyMsg(e.target.value)}
                className="w-full rounded bg-background border border-border p-2 text-xs text-foreground"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Your Transformation Vision</label>
              <textarea
                rows={2}
                value={visionMsg}
                onChange={(e) => setVisionMsg(e.target.value)}
                className="w-full rounded bg-background border border-border p-2 text-xs text-foreground"
              />
            </div>
          </div>

          {summary.membership?.package_name && (
            <div className="text-[11px] text-muted-foreground pt-1 border-t border-border/60">
              <span className="font-semibold text-foreground">
                Verified benefits ({summary.membership.package_name}):
              </span>{' '}
              {(summary.membership.verified_benefits ?? []).length > 0
                ? summary.membership.verified_benefits.join(' • ')
                : 'No active entitlements configured on selected package version'}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              disabled={busyAction !== null || isStale}
              onClick={() => handleReview('APPROVED')}
              className="text-xs gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isApproved ? 'Re-Approve Commitment' : 'Approve Commitment for Studio TV & Portal'}</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busyAction !== null || isStale}
              onClick={() => handleReview('DRAFT')}
              className="text-xs"
            >
              Save Edits as Draft
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
