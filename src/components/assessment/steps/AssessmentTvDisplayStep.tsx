import React from 'react';
import {
  Sparkles,
  CheckCircle2,
  Package as PackageIcon,
  Target,
  AlertTriangle,
  ShieldCheck,
  Calendar,
  Flag,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TransformationPreviewPanel } from '../TransformationPreviewPanel';
import { AssessmentCommitmentSection } from '../shared/AssessmentCommitmentSection';
import type { AssessmentSession } from '@/api/endpoints/assessmentApi';

const GOAL_DISPLAY_LABELS: Record<string, string> = {
  POSTURE_ALIGNMENT: 'Posture & Alignment',
  MOBILITY_LONGEVITY: 'Mobility & Longevity',
  FAT_LOSS: 'Fat Loss & Conditioning',
  ABDOMINAL_DEFINITION: 'Core & Abdominal Definition',
  BODY_RECOMPOSITION: 'Body Recomposition',
  ENDURANCE: 'Stamina & Endurance',
  STRENGTH_CONDITIONING: 'Strength & Conditioning',
  MUSCLE_BUILDING: 'Muscle Building',
  WEIGHT_GAIN: 'Healthy Weight Gain',
  HYPERTROPHY_GLUTES: 'Glute & Lower-Body Strength',
  CUSTOM: 'Custom Transformation Goal',
};

function formatGoalLabel(raw?: string | null): string {
  if (!raw) return 'Posture & Alignment';
  return GOAL_DISPLAY_LABELS[raw.toUpperCase()] || raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

interface AssessmentTvDisplayStepProps {
  session: AssessmentSession | null;
  consentImageGeneration?: boolean;
  onNewSession: () => void;
  onReturnToSafetyGate?: (() => void) | undefined;
}

export const AssessmentTvDisplayStep: React.FC<AssessmentTvDisplayStepProps> = ({
  session,
  consentImageGeneration,
  onNewSession,
  onReturnToSafetyGate,
}) => {
  const recPkg = session?.recommended_package;
  const matrix = session?.capability_matrix || {};
  const isHalted = session?.status === 'DEFERRED' || session?.status === 'CANCELLED';

  return (
    <div className="space-y-6">
      {/* Mirror Mode Banner */}
      {isHalted ? (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-card via-card to-destructive/10 border border-destructive/30 text-center space-y-3 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-destructive/10 border border-destructive/20 text-destructive text-xs font-semibold">
            <AlertTriangle className="w-4 h-4" />
            <span>{session?.status === 'DEFERRED' ? 'Deferred — Medical Clearance Required' : 'Cancelled — Safety Concerns'}</span>
          </div>
          <h2 className="text-2xl font-black text-foreground tracking-tight">
            Physical testing halted
          </h2>
          <p className="text-xs text-muted-foreground max-w-lg mx-auto">
            Update the Health & Readiness decision with a clearance reason and optional doctor NOC or member agreement to resume testing.
          </p>
          {onReturnToSafetyGate && (
            <div className="pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={onReturnToSafetyGate}
                className="text-xs gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Update Safety & Clearance</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-card via-card to-amber-500/10 border border-amber-500/30 text-center space-y-3 shadow-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            <span>Approved</span>
          </div>
          <h2 className="text-2xl font-black text-foreground tracking-tight">
            Studio screen ready
          </h2>
          <p className="text-xs text-muted-foreground max-w-lg mx-auto">
            Enter this code on the studio screen to show the report.
          </p>

          {session?.pairing_code && (
            <div className="inline-block py-3 px-6 rounded-xl bg-background border border-border shadow-inner">
              <span className="text-xs text-muted-foreground block mb-1">Pairing code</span>
              <span className="text-3xl font-mono font-bold tracking-widest text-amber-600 dark:text-amber-400">
                {session.pairing_code}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Presentation Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Member Roadmap */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-card via-card to-amber-500/5 border border-border shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Target className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Member Roadmap</h3>
                <p className="text-[11px] text-muted-foreground">Personalised target &amp; milestones</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              <Calendar className="w-3 h-3" />
              {session?.weekly_frequency_days || 3}x / week
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-muted/50 border border-border/70">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Member
              </span>
              <div className="text-base font-bold text-foreground mt-0.5 truncate">
                {session?.member_name || 'Member'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-muted/50 border border-border/70">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Primary Focus
              </span>
              <div className="text-sm font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {formatGoalLabel(session?.target_goal)}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Estimated Journey Timeline
              </span>
              {session?.timeline_estimate?.illustrative_range_display && (
                <span className="text-[10px] text-muted-foreground">
                  Range: {session.timeline_estimate.illustrative_range_display}
                </span>
              )}
            </div>
            <div className="text-lg font-black text-foreground">
              {session?.timeline_estimate?.estimated_days_display ||
                `${session?.target_timeline_weeks || 12} Weeks (${session?.weekly_frequency_days || 3}x weekly)`}
            </div>
            {session?.timeline_estimate?.milestones && session.timeline_estimate.milestones.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {session.timeline_estimate.milestones.map((cp, idx) => (
                  <div
                    key={cp.id}
                    className="rounded-lg bg-card border border-border px-2.5 py-2 text-center space-y-0.5"
                  >
                    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground font-semibold">
                      <Flag className="w-2.5 h-2.5 text-amber-500" />
                      Step {idx + 1}
                    </span>
                    <div className="text-xs font-bold text-foreground truncate">{cp.label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recommended Programme */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-card via-card to-emerald-500/5 border border-border shadow-sm space-y-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <PackageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Recommended Programme</h3>
                  <p className="text-[11px] text-muted-foreground">Matched studio membership</p>
                </div>
              </div>
              {recPkg && session?.package_recommendation_mode !== 'NONE' && (
                <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-xs font-black text-emerald-700 dark:text-emerald-300">
                  {recPkg.price ? `₹${recPkg.price.toLocaleString('en-IN')}` : 'Custom'}
                </span>
              )}
            </div>

            {!recPkg || session?.package_recommendation_mode === 'NONE' ? (
              <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground">
                No membership package attached yet. You can select or adjust a package in Step 6.
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="text-lg font-black text-foreground">{recPkg.name || 'Studio Program'}</div>
                  {session?.commitment_status === 'APPROVED' &&
                  session?.commitment_summary?.recommended_membership?.duration_label ? (
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {session.commitment_summary.recommended_membership.duration_label} ·{' '}
                        {session.commitment_summary.recommended_membership.access_summary}
                      </span>
                    </div>
                  ) : recPkg.session_units ? (
                    <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      {recPkg.session_units} Included Sessions
                    </div>
                  ) : null}
                </div>

                {session?.commitment_status === 'APPROVED' &&
                session?.commitment_summary?.recommended_membership?.verified_benefits?.length ? (
                  <ul className="space-y-1.5 pt-1">
                    {session.commitment_summary.recommended_membership.verified_benefits.slice(0, 4).map((b, idx) => (
                      <li key={`${idx}-${b}`} className="flex items-start gap-2 text-xs text-foreground">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                ) : recPkg.reason ? (
                  <p className="text-xs text-muted-foreground leading-relaxed">{recPkg.reason}</p>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Approved 15-Day Nutrition Summary (privacy-safe: excludes allergies & review notes) */}
      {session?.nutrition_plan_status === 'APPROVED' && session?.fifteen_day_nutrition_plan && (
        <div className="p-5 rounded-xl bg-card border border-border space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
              15-Day Starter Nutrition Targets
            </h3>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
              {session.fifteen_day_nutrition_plan.dietary_preference}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="p-2.5 rounded-lg bg-muted border border-border text-center">
              <span className="text-[10px] text-muted-foreground block uppercase font-bold">Calories</span>
              <span className="text-xs font-semibold text-foreground">
                {session.fifteen_day_nutrition_plan.daily_target?.calories ?? '—'} kcal
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-muted border border-border text-center">
              <span className="text-[10px] text-muted-foreground block uppercase font-bold">Protein</span>
              <span className="text-xs font-semibold text-foreground">
                {session.fifteen_day_nutrition_plan.daily_target?.protein_g ?? '—'}g
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-muted border border-border text-center">
              <span className="text-[10px] text-muted-foreground block uppercase font-bold">Carbs</span>
              <span className="text-xs font-semibold text-foreground">
                {session.fifteen_day_nutrition_plan.daily_target?.carbs_g ?? '—'}g
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-muted border border-border text-center">
              <span className="text-[10px] text-muted-foreground block uppercase font-bold">Fat</span>
              <span className="text-xs font-semibold text-foreground">
                {session.fifteen_day_nutrition_plan.daily_target?.fat_g ?? '—'}g
              </span>
            </div>
            <div className="p-2.5 rounded-lg bg-muted border border-border text-center">
              <span className="text-[10px] text-muted-foreground block uppercase font-bold">Water</span>
              <span className="text-xs font-semibold text-foreground">
                {session.fifteen_day_nutrition_plan.daily_target?.hydration_liters ?? '—'} L
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Approved Personalized Transformation Commitment (Studio TV) */}
      {!isHalted && session?.commitment_status === 'APPROVED' && session.commitment_summary && (
        <AssessmentCommitmentSection
          summary={session.commitment_summary}
          variant="studio-tv"
        />
      )}
      {!isHalted && session && session.commitment_status !== 'APPROVED' && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-700 dark:text-amber-300">
          Transformation commitment summary is <span className="font-semibold">{session.commitment_status || 'NOT_GENERATED'}</span>. Generate and approve it in Step 6 to display it on Studio TV and the Member Portal.
        </div>
      )}

      {/* Starting point beside the illustrated milestones, labelled as a simulation. */}
      {session?.id && (
        <div className="p-5 rounded-xl bg-card border border-border">
          <TransformationPreviewPanel
            assessmentId={session.id}
            baselineUrl={(session as { photos?: { front?: string } })?.photos?.front || session.photo_front_url}
            consentGiven={Boolean(
              consentImageGeneration ?? (session as { consent_image_generation?: boolean })?.consent_image_generation
            )}
          />
        </div>
      )}

      {/* Action to Start New Session */}
      <div className="flex justify-end pt-4 border-t border-border">
        <Button
          onClick={onNewSession}
          variant="outline"
          className="text-xs border-border text-foreground hover:bg-muted gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>New assessment</span>
        </Button>
      </div>
    </div>
  );
};
