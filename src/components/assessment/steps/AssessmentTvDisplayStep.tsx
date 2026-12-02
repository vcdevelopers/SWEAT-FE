import React from 'react';
import { Tv, Sparkles, CheckCircle2, RotateCcw, Package as PackageIcon, Target, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TransformationPreviewPanel } from '../TransformationPreviewPanel';
import type { AssessmentSession } from '@/api/endpoints/assessmentApi';

interface AssessmentTvDisplayStepProps {
  session: AssessmentSession | null;
  onNewSession: () => void;
  onReturnToSafetyGate?: (() => void) | undefined;
}

export const AssessmentTvDisplayStep: React.FC<AssessmentTvDisplayStepProps> = ({
  session,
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

      {/* Presentation Summary Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Member Outcome Summary */}
        <div className="p-5 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <Target className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Member Roadmap</h3>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Member Name</span>
            <div className="text-base font-bold text-foreground">{session?.member_name || 'Member'}</div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Primary Target</span>
            <div className="text-sm font-semibold text-amber-600 dark:text-amber-400">{session?.target_goal || 'Posture Alignment'}</div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Estimated Roadmap</span>
            <div className="text-sm font-bold text-foreground">
              {session?.timeline_estimate?.estimated_days_display ||
                `${session?.target_timeline_weeks || 12} Weeks (${session?.weekly_frequency_days || 3}x weekly)`}
            </div>
            {session?.timeline_estimate?.illustrative_range_display && (
              <div className="text-[11px] text-muted-foreground">
                Illustrative range: {session.timeline_estimate.illustrative_range_display}
              </div>
            )}
            {session?.timeline_estimate?.milestones && session.timeline_estimate.milestones.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {session.timeline_estimate.milestones.map((cp) => (
                  <span key={cp.id} className="text-[10px] px-2 py-0.5 rounded bg-muted border border-border text-foreground font-medium">
                    {cp.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Tailored Studio Package */}
        <div className="p-5 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2 text-foreground">
            <PackageIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Programme</h3>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Package</span>
            <div className="text-base font-bold text-foreground">{recPkg?.name || 'Studio Program'}</div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Sessions</span>
            <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{recPkg?.session_units || 72} Sessions</div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Price</span>
            <div className="text-xs text-muted-foreground">₹{recPkg?.price ? recPkg.price.toLocaleString('en-IN') : 'Custom'}</div>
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

      {/* Member-facing Commitment & Transformation Impact */}
      {!isHalted && session && (() => {
        const gd = session.goal_discovery_answers || {};
        const desiredOutcome = gd.desired_outcome_change?.trim();
        const tryingDuration = gd.trying_duration?.trim();
        const preferredFormat = gd.preferred_format?.trim();
        const timePref = gd.time_preference?.trim();
        const pastTried = session.past_attempts_summary?.trim();
        const barrier = session.perceived_barrier?.trim();
        return (
          <div className="p-5 rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-card to-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-xs font-bold uppercase tracking-wider">
                  Your Commitment & What Changes
                </h3>
              </div>
              {desiredOutcome && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                  Target Outcome: {desiredOutcome}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-background/80 border border-border space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Your Why & Starting Point
                </span>
                <p className="text-xs font-semibold text-foreground leading-relaxed">
                  {session.motivation_why?.trim()
                    ? session.motivation_why
                    : session.stated_goal_outcome?.trim() ||
                      `Build momentum toward ${session.target_goal || 'your goal'}`}
                </p>
                {(tryingDuration || desiredOutcome) && (
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {tryingDuration ? `After ${tryingDuration.toLowerCase()} of trying, ` : ''}
                    {desiredOutcome
                      ? `achieving this delivers lasting ${desiredOutcome.toLowerCase()}.`
                      : 'your plan is now built around measurable progress.'}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-lg bg-background/80 border border-border space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  What Changes With Consistency
                </span>
                <p className="text-xs text-foreground leading-relaxed">
                  Committing to{' '}
                  <span className="font-semibold">
                    {session.weekly_frequency_days || 3} coached sessions/week
                  </span>
                  {preferredFormat ? ` (${preferredFormat}${timePref ? `, ${timePref}` : ''})` : ''}
                  {session.timeline_estimate?.estimated_days_display
                    ? ` puts you on track for ${session.timeline_estimate.estimated_days_display}`
                    : ' builds measurable strength, posture, and energy week by week'}
                  {session.timeline_estimate?.milestones?.[0]?.label
                    ? ` — hitting Checkpoint 1 at ${session.timeline_estimate.milestones[0].label}.`
                    : '.'}
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-background/80 border border-border space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  How Your Team Supports You
                </span>
                <p className="text-xs text-foreground leading-relaxed">
                  {barrier
                    ? `Instead of ${pastTried ? `${pastTried.toLowerCase()} ` : 'going it alone '}getting derailed by ${barrier.toLowerCase()}, we structure your sessions with coach accountability${recPkg?.name ? ` inside ${recPkg.name}` : ''}.`
                    : `Structured coaching, clear checkpoints, and accountability${recPkg?.name ? ` inside ${recPkg.name}` : ''} keep you consistent.`}
                </p>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Starting point beside the illustrated milestones, labelled as a simulation. */}
      {session?.id && (
        <div className="p-5 rounded-xl bg-card border border-border">
          <TransformationPreviewPanel
            assessmentId={session.id}
            baselineUrl={(session as any)?.photos?.front || session.photo_front_url}
            consentGiven={!!(session as any)?.consent_image_generation}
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
