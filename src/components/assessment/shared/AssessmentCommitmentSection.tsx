import React from 'react';
import {
  Calendar,
  CheckCircle2,
  Package as PackageIcon,
  ShieldCheck,
  Sparkles,
  Target,
  Utensils,
} from 'lucide-react';
import type { CommitmentSummary } from '@/api/endpoints/assessmentApi';

interface AssessmentCommitmentSectionProps {
  summary: CommitmentSummary;
  variant: 'studio-tv' | 'member-portal';
}

export const AssessmentCommitmentSection: React.FC<AssessmentCommitmentSectionProps> = ({
  summary,
  variant,
}) => {
  const isTv = variant === 'studio-tv';
  const benefits = summary.membership?.verified_benefits ?? [];
  const hasPackage = Boolean(summary.membership?.package_name);

  return (
    <div className="space-y-4">
      {/* 1. Hero */}
      <div className="p-5 sm:p-6 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-card to-card space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {summary.headline || 'Your Transformation Starts Here'}
            </span>
          </div>
          {summary.transformation_vision?.desired_outcome && (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/20">
              {summary.transformation_vision.desired_outcome}
            </span>
          )}
        </div>

        <h3
          className={`${
            isTv ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
          } font-extrabold text-foreground leading-snug line-clamp-2`}
        >
          {summary.personalized_headline}
        </h3>
        {summary.subtitle && (
          <p className="text-xs text-muted-foreground">{summary.subtitle}</p>
        )}
      </div>

      {/* 2. Personal Vision (Reason to Start + Transformation Vision) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-1.5">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Target className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {summary.personal_why?.title || 'Your Reason to Start'}
            </span>
          </div>
          <p className={`${isTv ? 'text-sm' : 'text-xs'} text-foreground leading-relaxed`}>
            {summary.personal_why?.message}
          </p>
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Sparkles className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              Your Transformation Vision
            </span>
          </div>
          <p className={`${isTv ? 'text-sm' : 'text-xs'} text-foreground leading-relaxed`}>
            {summary.transformation_vision?.message}
          </p>
          {!isTv && (summary.movement_priorities?.length ?? 0) > 0 && (
            <p className="text-[11px] text-muted-foreground pt-1">
              Movement priorities: {summary.movement_priorities.join(', ')}
            </p>
          )}
        </div>
      </div>

      {/* 3. Two-Sided Commitment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Your Commitment
          </h4>
          <ul className="space-y-1.5">
            {(summary.member_commitments ?? []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-foreground">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Our Commitment to You
          </h4>
          <ul className="space-y-1.5">
            {(summary.service_commitments ?? []).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-foreground">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* 4. Verified Membership Value + Separate Approved Nutrition Note */}
      {(hasPackage || summary.starter_nutrition?.approved_plan_available) && (
        <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
          {hasPackage && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                  <PackageIcon className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Your Recommended Fitness Membership
                  </h4>
                </div>
                {summary.membership.duration_label && (
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {summary.membership.duration_label}
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-foreground">
                {summary.membership.package_name}
              </p>
              {benefits.length > 0 ? (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {benefits.map((b, idx) => (
                    <li
                      key={idx}
                      className="flex items-center gap-2 text-xs text-foreground rounded-lg bg-muted/60 border border-border/60 px-2.5 py-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Verified studio access and entitlements are confirmed at enrolment.
                </p>
              )}
            </div>
          )}

          {summary.starter_nutrition?.approved_plan_available && (
            <div className="pt-2 border-t border-border/60 flex items-start gap-2 text-xs text-emerald-700 dark:text-emerald-400">
              <Utensils className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Your Approved 15-Day Starter Nutrition Plan:</span>{' '}
                <span>{summary.starter_nutrition.note}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Starting Roadmap (First 15 Days & Progress Milestone) */}
      <div className="p-4 sm:p-5 rounded-xl bg-card border border-border space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-foreground">
            <Calendar className="w-4 h-4 text-sky-500" />
            <h4 className="text-xs font-bold uppercase tracking-wider">
              Your First 15 Days & Progress Milestone
            </h4>
          </div>
          <span className="text-[11px] font-medium text-muted-foreground">
            {summary.progress_milestone?.reassessment_due_date
              ? `Next review: ${new Date(
                  summary.progress_milestone.reassessment_due_date
                ).toLocaleDateString()}`
              : `Review cycle: every ${
                  summary.progress_milestone?.reassessment_interval_weeks || 6
                } weeks`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
          {(summary.starter_journey ?? []).map((step, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-muted/50 border border-border/70 space-y-1"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                {step.period}
              </span>
              <p className="text-xs font-semibold text-foreground">{step.title}</p>
              {!isTv && step.focus && (
                <p className="text-[11px] text-muted-foreground leading-relaxed">{step.focus}</p>
              )}
            </div>
          ))}
        </div>

        {!isTv && summary.weekly_commitment && (
          <p className="text-[11px] text-muted-foreground pt-1">
            Weekly schedule: {summary.weekly_commitment.sessions_per_week} sessions/week •{' '}
            {summary.weekly_commitment.preferred_format} •{' '}
            {summary.weekly_commitment.preferred_time}
          </p>
        )}
      </div>
    </div>
  );
};
