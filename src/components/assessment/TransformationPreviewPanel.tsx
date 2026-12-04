import React from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  assessmentApi,
  resolveMediaUrl,
  type ProjectionMetric,
  type TransformationPreview,
  type TransformationStatus,
} from '@/api/endpoints/assessmentApi';

interface TransformationPreviewPanelProps {
  assessmentId: string;
  baselineUrl?: string | null | undefined;
  consentGiven: boolean;
  readOnly?: boolean;
  onRequestConsent?: (() => void) | undefined;
}

const STATUS_DISPLAY: Record<TransformationStatus, string> = {
  NOT_REQUESTED: 'Generate your preview',
  NOT_GENERATED: 'Generate your preview',
  QUEUED: 'Waiting to generate',
  GENERATING: 'Creating illustrations',
  PROCESSING: 'Creating illustrations',
  PARTIAL: 'Some milestones need attention',
  REVIEW_REQUIRED: 'Ready for review',
  APPROVED: 'Approved illustration',
  COMPLETED: 'Preview generated',
  FAILED: 'Generation unsuccessful',
  STALE: 'Assessment updated — regenerate preview',
  REFUSED_NO_CONSENT: 'Consent not provided',
};

const ILLUSTRATIVE_DISCLAIMER =
  'AI-generated visualization for illustrative purposes only. Actual fitness results and appearance may vary.';

export const TransformationPreviewPanel: React.FC<TransformationPreviewPanelProps> = ({
  assessmentId,
  baselineUrl,
  consentGiven,
  readOnly = false,
  onRequestConsent,
}) => {
  const [selectedRenderer, setSelectedRenderer] = React.useState<'replicate' | 'morph'>('replicate');
  const [activeMilestoneId, setActiveMilestoneId] = React.useState<string | null>(null);
  const actionSeqRef = React.useRef(0);
  const mediaRefreshCountRef = React.useRef(0);

  const { data: preview, refetch } = useQuery({
    queryKey: ['assessment-transformation', assessmentId],
    queryFn: () => assessmentApi.getTransformation(assessmentId),
    enabled: !!assessmentId,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => {
      const s = (query.state.data as TransformationPreview | undefined)?.status;
      return s === 'PROCESSING' || s === 'QUEUED' || s === 'GENERATING' ? 4000 : false;
    },
  });

  const effectiveBaselineUrl = preview?.baseline_url || baselineUrl || null;

  React.useEffect(() => {
    mediaRefreshCountRef.current = 0;
  }, [preview?.baseline_url, preview?.generated_at]);

  const handleMediaLoadError = () => {
    if (mediaRefreshCountRef.current >= 2) return;
    mediaRefreshCountRef.current += 1;
    void refetch();
  };

  const status: TransformationStatus = preview?.status || 'NOT_GENERATED';
  const isProcessing = status === 'PROCESSING' || status === 'QUEUED' || status === 'GENERATING';

  const build = useMutation({
    mutationFn: (opts: { renderer: 'replicate' | 'morph'; milestone_id?: string; milestone_ids?: string[]; force?: boolean }) => {
      const seq = ++actionSeqRef.current;
      return assessmentApi.buildTransformation(assessmentId, opts).then((res) => ({ res, seq }));
    },
    onSuccess: ({ res, seq }) => {
      if (seq !== actionSeqRef.current) return;
      setActiveMilestoneId(null);
      void refetch();
      if (res.status === 'PROCESSING' || res.status === 'QUEUED' || res.status === 'GENERATING') {
        toast.info('Generating AI preview — this may take up to a minute.');
      } else if (res.status === 'REVIEW_REQUIRED') {
        toast.success('AI preview ready for staff review.');
      } else if (res.status === 'COMPLETED' || res.status === 'APPROVED') {
        toast.success('Preview generated and verified.');
      } else if (res.status === 'PARTIAL') {
        toast.warning('Some milestones failed verification and need attention.');
      } else if (res.status === 'FAILED') {
        toast.error(res.error || 'Generation unsuccessful.');
      }
    },
    onError: (err: unknown) => {
      setActiveMilestoneId(null);
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : undefined;
      toast.error(msg || 'The preview could not be produced.');
    },
  });

  const review = useMutation({
    mutationFn: (decision: 'APPROVED' | 'REJECTED' | 'REMOVE') =>
      assessmentApi.reviewTransformation(assessmentId, { decision }),
    onSuccess: (_res, decision) => {
      void refetch();
      if (decision === 'APPROVED') {
        toast.success('Transformation preview approved for Studio TV & Member Portal.');
      } else {
        toast.info('Transformation preview removed.');
      }
    },
    onError: (err: unknown) => {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { error?: string } } }).response?.data?.error
          : undefined;
      toast.error(msg || 'Could not update preview review status.');
    },
  });

  const milestones = React.useMemo(() => preview?.milestones || {}, [preview?.milestones]);
  const rejected = React.useMemo(() => preview?.rejected || {}, [preview?.rejected]);
  const progressMap = React.useMemo(() => preview?.milestone_progress || {}, [preview?.milestone_progress]);
  const failedKeys = React.useMemo(() => Object.keys(rejected), [rejected]);
  const expectedCount = preview?.expected_milestones ?? 3;
  const acceptedCount = Object.keys(milestones).length;
  const hasAny = acceptedCount > 0;
  const canApprove = status === 'REVIEW_REQUIRED' && failedKeys.length === 0 && acceptedCount >= expectedCount;
  const isBusy = build.isPending || review.isPending || isProcessing;

  // On readOnly (Studio TV), hide unreviewed or stale generative illustrations
  const hideUnapprovedImages =
    readOnly &&
    Boolean(preview?.is_generative) &&
    status !== 'APPROVED';

  const checkpointSlots = React.useMemo(() => {
    const hasDynamic = ['checkpoint_1', 'checkpoint_2', 'checkpoint_3'].some(
      (k) => milestones[k] || rejected[k],
    );
    if (hasDynamic) {
      return [1, 2, 3].map((order) => {
        const key = `checkpoint_${order}`;
        const ms = milestones[key];
        return {
          key,
          label: ms?.label || `Checkpoint ${order}`,
        };
      });
    }
    return [1, 2, 3].map((m) => ({
      key: `month_${m}`,
      label: `Month ${m}`,
    }));
  }, [milestones, rejected]);

  const viewable = React.useMemo(() => {
    const list: Array<{ url: string; label: string; sub?: string }> = [];
    if (effectiveBaselineUrl) {
      list.push({ url: resolveMediaUrl(effectiveBaselineUrl), label: 'Starting point', sub: 'Measured today' });
    }
    if (!hideUnapprovedImages) {
      checkpointSlots.forEach(({ key, label }) => {
        const ms = milestones[key];
        if (ms?.url) {
          list.push({
            url: resolveMediaUrl(ms.url),
            label: ms.title ? `${label} · ${ms.title}` : label,
            sub: ms.badge_label || 'AI-generated visualization · Illustrative',
          });
        }
      });
    }
    return list;
  }, [effectiveBaselineUrl, milestones, checkpointSlots, hideUnapprovedImages]);

  const [zoomIndex, setZoomIndex] = React.useState<number | null>(null);
  const openZoom = (url?: string | null) => {
    if (!url) return;
    const resolved = resolveMediaUrl(url);
    const idx = viewable.findIndex((v) => v.url === resolved);
    if (idx >= 0) setZoomIndex(idx);
  };

  const rendererBadgeLabel =
    status === 'FAILED' && selectedRenderer === 'replicate'
      ? 'AI Generation Failed'
      : preview?.renderer
        ? preview.is_generative
          ? 'AI Preview · FLUX Kontext'
          : 'Quick Preview · Silhouette Morph'
        : null;

  return (
    <div className="space-y-4 pt-2">
      {/* Header & Staff Controls */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-bold text-foreground">Transformation Preview</h4>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted border border-border text-foreground">
              {STATUS_DISPLAY[status] || status}
            </span>
            {rendererBadgeLabel && (
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  rendererBadgeLabel === 'AI Generation Failed'
                    ? 'bg-destructive/10 text-destructive border-destructive/30'
                    : preview?.is_generative
                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                      : 'bg-muted text-muted-foreground border-border'
                }`}
              >
                {rendererBadgeLabel}
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {ILLUSTRATIVE_DISCLAIMER}
          </p>
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedRenderer('replicate')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  selectedRenderer === 'replicate'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                FLUX Kontext AI
              </button>
              <button
                type="button"
                onClick={() => setSelectedRenderer('morph')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  selectedRenderer === 'morph'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Quick Morph
              </button>
            </div>

            <Button
              size="sm"
              variant="default"
              className="h-8 text-[11px] gap-1.5"
              disabled={isBusy || !consentGiven}
              onClick={() => {
                setActiveMilestoneId(null);
                build.mutate({ renderer: selectedRenderer, force: hasAny });
              }}
            >
              {isBusy && !activeMilestoneId ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : selectedRenderer === 'replicate' ? (
                <Sparkles className="w-3.5 h-3.5" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" />
              )}
              {isProcessing
                ? 'Creating…'
                : selectedRenderer === 'replicate'
                  ? hasAny
                    ? 'Rebuild AI Preview'
                    : 'Generate AI Preview'
                  : 'Quick Morph Preview'}
            </Button>

            {failedKeys.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-[11px] gap-1.5 border-amber-500/40 text-amber-600 dark:text-amber-400"
                disabled={isBusy}
                onClick={() => {
                  setActiveMilestoneId(null);
                  build.mutate({ renderer: selectedRenderer, milestone_ids: failedKeys });
                }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retry Failed Stages ({failedKeys.length})
              </Button>
            )}

            {hasAny && status !== 'APPROVED' && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-[11px] gap-1.5 border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                disabled={isBusy || !canApprove}
                title={!canApprove ? 'All stages must succeed before approving.' : undefined}
                onClick={() => review.mutate('APPROVED')}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approve Preview
              </Button>
            )}

            {hasAny && (
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-[11px] gap-1 text-destructive hover:text-destructive"
                disabled={isBusy}
                onClick={() => review.mutate('REMOVE')}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Status Alerts */}
      {isProcessing && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
            <p className="text-[11px] text-foreground">
              {STATUS_DISPLAY[status]} — generating milestones in parallel from the baseline photo.
            </p>
          </div>
          <span className="text-[10px] font-semibold text-primary shrink-0">
            {Object.values(progressMap).filter((p) => p.status === 'VALIDATED').length} / {expectedCount} ready
          </span>
        </div>
      )}

      {status === 'STALE' && !readOnly && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Assessment goals, training focus, or roadmap changed. Regenerate before approving.</span>
          </div>
        </div>
      )}

      {status === 'REVIEW_REQUIRED' && preview?.sequence_review_warning && !readOnly && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Human Review Required — Borderline Stage Progression</p>
              <p className="text-[11px] opacity-90">{preview.sequence_review_warning}</p>
            </div>
          </div>
        </div>
      )}

      {(status === 'PARTIAL' || status === 'FAILED') && !readOnly && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                {status === 'FAILED'
                  ? 'Automatic retries exhausted — preview could not be generated.'
                  : 'Automatic retries completed with incomplete stages.'}
              </p>
              <p className="text-[11px] opacity-90">
                {preview?.error || 'Validated milestones are preserved. Retry failed stages or switch to the non-photographic roadmap; incomplete sequences cannot be published.'}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-[11px] border-amber-500/40"
            disabled={isBusy}
            onClick={() => review.mutate('REMOVE')}
          >
            Use Non-Photographic Roadmap
          </Button>
        </div>
      )}

      {/* Non-photographic fallback notice when consent is absent */}
      {!consentGiven ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
          <p className="text-xs font-semibold text-foreground">Non-Photographic Fitness Roadmap Active</p>
          <p className="text-[11px] text-amber-600 dark:text-amber-400">
            The member has not consented to AI transformation imagery. Quantitative targets and milestones remain available below without photographic generation.
          </p>
          {!readOnly && onRequestConsent && (
            <Button size="sm" variant="ghost" className="h-7 text-[11px] px-0" onClick={onRequestConsent}>
              Go to consents
            </Button>
          )}
        </div>
      ) : hideUnapprovedImages ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-300">
          AI transformation preview is <span className="font-semibold">{STATUS_DISPLAY[status]}</span>. Staff review &amp; approval is required before displaying on Studio TV or the Member Portal.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-card rounded-2xl p-3 border border-border text-center space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Starting point
            </span>
            <div className="aspect-3/4 rounded-xl overflow-hidden bg-muted flex items-center justify-center">
              {effectiveBaselineUrl ? (
                <img
                  src={resolveMediaUrl(effectiveBaselineUrl)}
                  alt="Baseline capture"
                  onClick={() => openZoom(effectiveBaselineUrl)}
                  onError={handleMediaLoadError}
                  className="w-full h-full object-cover cursor-zoom-in transition hover:opacity-90"
                />
              ) : (
                <span className="text-[10px] text-muted-foreground px-2">Not captured</span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground">Measured today</p>
          </div>

          {checkpointSlots.map(({ key, label }) => {
            const milestone = milestones[key];
            const rejection = rejected[key];
            const msProg = progressMap[key];
            const isRetryingThis =
              isBusy && (activeMilestoneId === key || msProg?.status === 'GENERATING');

            return (
              <div key={key} className="bg-card rounded-2xl p-3 border border-border text-center space-y-2 flex flex-col justify-between">
                <div className="space-y-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                      {label}
                    </span>
                    {milestone?.title && (
                      <span className="text-[10px] text-muted-foreground block truncate">
                        {milestone.title}
                      </span>
                    )}
                  </div>

                  <div className="aspect-3/4 rounded-xl overflow-hidden bg-muted flex items-center justify-center relative">
                    {isRetryingThis ? (
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    ) : milestone ? (
                      <img
                        src={resolveMediaUrl(milestone.url)}
                        alt={`Illustrative ${label}`}
                        onClick={() => openZoom(milestone.url)}
                        onError={handleMediaLoadError}
                        className="w-full h-full object-cover cursor-zoom-in transition hover:opacity-90"
                      />
                    ) : (
                      <span className="text-[10px] text-muted-foreground px-2">
                        {rejection ? 'Needs retry' : 'Not generated'}
                      </span>
                    )}
                  </div>

                  {milestone ? (
                    <div className="space-y-0.5">
                      {milestone.verification?.accepted && (
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
                          <ShieldCheck className="w-3 h-3" />
                          {milestone.badge_label ||
                            (status === 'APPROVED'
                              ? 'AI-generated illustration · Reviewed'
                              : 'Validated · Pending review')}
                        </p>
                      )}
                    </div>
                  ) : rejection ? (
                    <p className="text-[10px] text-destructive leading-tight">{rejection}</p>
                  ) : null}
                </div>

                {!readOnly && (milestone || rejection) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-[10px] w-full gap-1"
                    disabled={isBusy}
                    onClick={() => {
                      setActiveMilestoneId(key);
                      build.mutate({ renderer: selectedRenderer, milestone_id: key });
                    }}
                  >
                    <RefreshCw className={`w-3 h-3 ${isRetryingThis ? 'animate-spin' : ''}`} />
                    {rejection ? 'Retry Stage' : 'Regenerate Stage'}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Quantitative Projected Targets (independent of generated imagery) */}
      {preview?.projection && (preview.projection.waist || preview.projection.weight || preview.projection.body_fat) && (() => {
        const p = preview.projection!;
        const chip = (label: string, m?: ProjectionMetric) => m ? (
          <div key={label} className="rounded-xl border border-border bg-background/60 px-3 py-2 min-w-[106px]">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</div>
            <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
              <span className="text-xs text-muted-foreground line-through">{m.current}</span>
              <span className="text-lg font-bold text-foreground">{m.target}</span>
              <span className="text-[10px] text-muted-foreground">{m.unit}</span>
            </div>
            <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              ▼ {Math.round((m.current - m.target) * 10) / 10} {m.unit}
            </div>
          </div>
        ) : null;

        const series = p.waist?.months || p.weight?.months;
        let spark: React.ReactNode = null;
        if (series) {
          const base = p.waist?.current ?? p.weight?.current ?? 0;
          const vals: number[] = [base, ...Object.keys(series).sort().map((k) => series[k] ?? 0)];
          const min = Math.min(...vals), max = Math.max(...vals), rng = (max - min) || 1;
          const xy = (v: number, i: number): [number, number] => [8 + (i * 196) / (vals.length - 1), 6 + (1 - (v - min) / rng) * 42];
          const pts = vals.map((v, i) => xy(v, i).join(',')).join(' ');
          const [ex, ey] = xy(vals[vals.length - 1] ?? 0, vals.length - 1);
          spark = (
            <svg viewBox="0 0 212 56" className="w-[196px] max-w-full h-auto text-primary">
              <polyline fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={pts} />
              <circle cx={ex} cy={ey} r="3.5" fill="currentColor" />
            </svg>
          );
        }

        return (
          <div className="rounded-2xl border border-border bg-card/40 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Projected targets</span>
              {p.goal && <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-semibold">{p.goal}</span>}
            </div>
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex flex-wrap gap-2">
                {chip('Waist', p.waist)}
                {chip('Weight', p.weight)}
                {chip('Body fat', p.body_fat)}
              </div>
              {spark && (
                <div className="shrink-0 text-center">
                  {spark}
                  <div className="text-[10px] text-muted-foreground mt-0.5">Planning trajectory</div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Full-size lightbox comparison */}
      {zoomIndex !== null && viewable[zoomIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
          onClick={() => setZoomIndex(null)}
        >
          <div className="relative w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <img
              src={viewable[zoomIndex].url}
              alt={viewable[zoomIndex].label}
              className="w-full max-h-[78vh] object-contain rounded-xl bg-black"
            />
            <div className="mt-3 text-center text-white">
              <p className="text-sm font-semibold">{viewable[zoomIndex].label}</p>
              {viewable[zoomIndex].sub && <p className="text-xs text-white/70 mt-0.5">{viewable[zoomIndex].sub}</p>}
              <p className="text-[11px] text-white/50 mt-1">{zoomIndex + 1} / {viewable.length}</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => setZoomIndex(null)}
              className="absolute -top-3 -right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-lg hover:bg-white/90"
            >
              <X className="h-4 w-4" />
            </button>
            {zoomIndex > 0 && (
              <button
                type="button"
                aria-label="Previous"
                onClick={() => setZoomIndex(zoomIndex - 1)}
                className="absolute left-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-lg hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}
            {zoomIndex < viewable.length - 1 && (
              <button
                type="button"
                aria-label="Next"
                onClick={() => setZoomIndex(zoomIndex + 1)}
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-lg hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
