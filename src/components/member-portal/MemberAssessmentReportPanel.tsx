import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Award,
  Calendar,
  Loader2,
  Sparkles,
  Target,
  Utensils,
} from 'lucide-react';
import {
  assessmentApi,
  resolveMediaUrl,
  type MemberPortalAssessmentReport,
} from '@/api/endpoints/assessmentApi';

export const MemberAssessmentReportPanel: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedDay, setSelectedDay] = useState(1);

  const { data: reports = [], isLoading, isError } = useQuery({
    queryKey: ['member-portal-assessments'],
    queryFn: () => assessmentApi.getMyAssessmentReports(),
    staleTime: 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="p-8 rounded-2xl border border-border bg-card flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading your approved assessment report...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-6 rounded-2xl border border-destructive/30 bg-destructive/10 text-xs text-destructive">
        Could not load your assessment report right now. Please try again shortly.
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <div className="p-8 rounded-2xl border border-border bg-card text-center space-y-2">
        <Target className="w-8 h-8 text-amber-500 mx-auto" />
        <h3 className="text-sm font-bold text-foreground">No Approved Assessment Yet</h3>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          Once your coach completes and approves your studio assessment, your goal roadmap,
          movement results, nutrition plan, and reassessment date will appear here.
        </p>
      </div>
    );
  }

  const report = reports[selectedIdx] ?? reports[0];
  if (!report) return null;
  const matrix = report.capability_matrix || {};
  const gd = report.goal_discovery_answers || {};
  const nutritionPlan =
    report.nutrition_plan_status === 'APPROVED' ? report.fifteen_day_nutrition_plan : null;
  const activeDayPlan =
    nutritionPlan?.days?.find((d) => d.day === selectedDay) ?? nutritionPlan?.days?.[0];
  const milestoneEntries = Object.entries(report.transformation?.milestones ?? {}).filter(
    ([, val]) => Boolean(val?.url)
  );

  return (
    <div className="space-y-6">
      {/* Header & Upcoming Reassessment Date */}
      <div className="p-6 rounded-2xl border border-border bg-gradient-to-r from-card via-card to-amber-500/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Award className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">
              {report.assessment_type_display || 'Fitness Assessment Report'}
            </span>
          </div>
          <h2 className="text-xl font-extrabold text-foreground">
            {report.target_goal_display || report.target_goal}
          </h2>
          <p className="text-xs text-muted-foreground">
            {report.branch_name ? `${report.branch_name} • ` : ''}
            {report.conducted_by_name ? `Coach: ${report.conducted_by_name} • ` : ''}
            {report.reviewed_at
              ? `Approved ${new Date(report.reviewed_at).toLocaleDateString()}`
              : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {reports.length > 1 && (
            <select
              value={selectedIdx}
              onChange={(e) => {
                setSelectedIdx(Number(e.target.value));
                setSelectedDay(1);
              }}
              className="h-9 rounded-lg bg-background border border-border px-3 text-xs text-foreground"
            >
              {reports.map((r, idx) => (
                <option key={r.id} value={idx}>
                  {r.assessment_type_display} ({new Date(r.created_at).toLocaleDateString()})
                </option>
              ))}
            </select>
          )}
          <div className="px-3.5 py-2 rounded-xl bg-background border border-border flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-500" />
            <div className="text-xs">
              <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                Upcoming Reassessment
              </span>
              <span className="font-bold text-foreground">
                {report.reassessment_due_date
                  ? new Date(report.reassessment_due_date).toLocaleDateString()
                  : `Every ${report.reassessment_interval_weeks || 6} weeks`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Fitness Commitments */}
      <div className="p-5 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-card to-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Sparkles className="w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-wider">
              Your Commitment & What Changes
            </h3>
          </div>
          {gd.desired_outcome_change && (
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
              Target Outcome: {gd.desired_outcome_change}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-lg bg-background/80 border border-border space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Your Why
            </span>
            <p className="text-xs font-semibold text-foreground leading-relaxed">
              {report.motivation_why?.trim() ||
                report.stated_goal_outcome?.trim() ||
                `Build momentum toward ${report.target_goal_display}`}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-background/80 border border-border space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Weekly Commitment
            </span>
            <p className="text-xs text-foreground leading-relaxed">
              <span className="font-semibold">{report.weekly_frequency_days || 3} sessions/week</span>
              {gd.preferred_format
                ? ` (${gd.preferred_format}${gd.time_preference ? `, ${gd.time_preference}` : ''})`
                : ''}
              {report.agreed_first_milestone ? ` • First milestone: ${report.agreed_first_milestone}` : ''}
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-background/80 border border-border space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
              Your Coaching Plan
            </span>
            <p className="text-xs text-foreground leading-relaxed">
              {report.recommended_package?.name
                ? `${report.recommended_package.name}${report.perceived_barrier ? ` — structured around ${report.perceived_barrier.toLowerCase()}` : ''}`
                : report.perceived_barrier
                ? `Structured around ${report.perceived_barrier.toLowerCase()} with coach accountability.`
                : 'Structured coaching with regular progress checkpoints.'}
            </p>
          </div>
        </div>
      </div>

      {/* Personalized Goal Roadmap & Daily Nutrition Targets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {report.timeline_estimate && (
          <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Target className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-wider">Personalized Goal Roadmap</h3>
            </div>
            <div className="text-xl font-black text-foreground">
              {report.timeline_estimate.estimated_days_display || 'Personalised timeline'}
            </div>
            {report.timeline_estimate.illustrative_range_display && (
              <p className="text-[11px] text-muted-foreground">
                Illustrative planning range: {report.timeline_estimate.illustrative_range_display}
              </p>
            )}
            {(report.timeline_estimate.milestones?.length ?? 0) > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {report.timeline_estimate.milestones?.map((cp) => (
                  <div
                    key={cp.id}
                    className="rounded-lg bg-muted/70 border border-border px-2 py-1.5 text-center"
                  >
                    <span className="text-[10px] text-muted-foreground block">Checkpoint {cp.order}</span>
                    <span className="text-xs font-bold text-foreground">{cp.label}</span>
                  </div>
                ))}
              </div>
            )}
            {report.timeline_estimate.disclosure && (
              <p className="text-[10px] text-muted-foreground italic">{report.timeline_estimate.disclosure}</p>
            )}
          </div>
        )}

        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
            <Utensils className="w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Daily Nutrition Targets</h3>
          </div>
          <div className="text-xl font-black text-foreground">
            {report.daily_calorie_target ? `${report.daily_calorie_target} kcal / day` : 'Not set'}
          </div>
          {report.nutrition_macros && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                <span className="text-[10px] text-muted-foreground block">Protein</span>
                <span className="text-xs font-bold text-foreground">{report.nutrition_macros.protein_g ?? '—'}g</span>
              </div>
              <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                <span className="text-[10px] text-muted-foreground block">Carbs</span>
                <span className="text-xs font-bold text-foreground">{report.nutrition_macros.carbs_g ?? '—'}g</span>
              </div>
              <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                <span className="text-[10px] text-muted-foreground block">Fat</span>
                <span className="text-xs font-bold text-foreground">{report.nutrition_macros.fat_g ?? '—'}g</span>
              </div>
              <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                <span className="text-[10px] text-muted-foreground block">Water</span>
                <span className="text-xs font-bold text-foreground">
                  {report.nutrition_macros.hydration_liters ?? '—'} L
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fitness Assessment Results: Vitals & Movement Baseline */}
      <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
        <div className="flex items-center gap-2 text-foreground">
          <Activity className="w-4 h-4 text-sky-500" />
          <h3 className="text-xs font-bold uppercase tracking-wider">Fitness Assessment Results</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
          <div className="p-2.5 rounded-lg bg-muted border border-border">
            <span className="text-[10px] text-muted-foreground block uppercase font-bold">Weight</span>
            <span className="text-xs font-semibold text-foreground">
              {report.vitals.weight_kg != null ? `${report.vitals.weight_kg} kg` : '—'}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-muted border border-border">
            <span className="text-[10px] text-muted-foreground block uppercase font-bold">Height</span>
            <span className="text-xs font-semibold text-foreground">
              {report.vitals.height_cm != null ? `${report.vitals.height_cm} cm` : '—'}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-muted border border-border">
            <span className="text-[10px] text-muted-foreground block uppercase font-bold">Waist</span>
            <span className="text-xs font-semibold text-foreground">
              {report.vitals.waist_cm != null ? `${report.vitals.waist_cm} cm` : '—'}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-muted border border-border">
            <span className="text-[10px] text-muted-foreground block uppercase font-bold">Resting HR</span>
            <span className="text-xs font-semibold text-foreground">
              {report.vitals.resting_hr_bpm != null ? `${report.vitals.resting_hr_bpm} bpm` : '—'}
            </span>
          </div>
          <div className="p-2.5 rounded-lg bg-muted border border-border">
            <span className="text-[10px] text-muted-foreground block uppercase font-bold">Posture Score</span>
            <span className="text-xs font-semibold text-foreground">
              {report.posture_score != null ? `${report.posture_score}/100` : '—'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-7 gap-2 text-center">
          {Object.entries({
            'Lower Body': matrix.lower_body,
            'Upper Body': matrix.upper_body,
            Core: matrix.core,
            Balance: matrix.balance,
            Mobility: matrix.mobility,
            Cardio: matrix.cardiovascular,
            Functional: matrix.functional_movement,
          }).map(([label, val]) => (
            <div key={label} className="p-2 rounded-lg bg-muted/60 border border-border">
              <span className="text-[10px] text-muted-foreground block uppercase font-bold">{label}</span>
              <span className="text-xs font-semibold text-foreground">{val || 'Not assessed'}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Approved 15-Day Nutrition Plan */}
      {nutritionPlan && (nutritionPlan.days?.length ?? 0) > 0 && (
        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <Utensils className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-wider">
                Approved 15-Day Starter Nutrition Plan
              </h3>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {nutritionPlan.days?.map((d) => (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDay(d.day)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                    activeDayPlan?.day === d.day
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-muted text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  D{d.day}
                </button>
              ))}
            </div>
          </div>

          {activeDayPlan && (
            <div className="space-y-1.5">
              {activeDayPlan.meals.map((meal) => {
                const item = meal.items?.[0];
                return (
                  <div
                    key={`${activeDayPlan.day}-${meal.slot}-${item?.food_item_id ?? meal.slot}`}
                    className="flex items-center justify-between text-xs rounded-lg bg-muted/40 border border-border/60 px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold text-foreground">{meal.slot_label || meal.slot}:</span>{' '}
                      <span className="text-foreground">{item?.name ?? '—'}</span>{' '}
                      {item && <span className="text-muted-foreground">({item.serving_label})</span>}
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {meal.slot_totals.calories} kcal • P{meal.slot_totals.protein_g} C{meal.slot_totals.carbs_g} F
                      {meal.slot_totals.fat_g}
                    </span>
                  </div>
                );
              })}
              <p className="text-[11px] text-muted-foreground pt-1">
                Day {activeDayPlan.day} total: {activeDayPlan.day_totals.calories} kcal (P{' '}
                {activeDayPlan.day_totals.protein_g}g / C {activeDayPlan.day_totals.carbs_g}g / F{' '}
                {activeDayPlan.day_totals.fat_g}g)
              </p>
            </div>
          )}

          {nutritionPlan.disclaimer && (
            <p className="text-[11px] text-muted-foreground border-t border-border/60 pt-2">
              {nutritionPlan.disclaimer}
            </p>
          )}
        </div>
      )}

      {/* Transformation Preview */}
      {report.consent_image_generation && milestoneEntries.length > 0 && (
        <div className="p-5 rounded-2xl bg-card border border-border space-y-3">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Sparkles className="w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Transformation Preview</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {milestoneEntries.map(([key, item]) => (
              <div key={key} className="rounded-xl border border-border bg-muted/40 overflow-hidden">
                <img
                  src={resolveMediaUrl(item.url)}
                  alt={item.label || key}
                  className="w-full h-56 object-cover"
                />
                <div className="p-2.5 text-center text-xs font-semibold text-foreground">
                  {item.label || key}
                </div>
              </div>
            ))}
          </div>
          {report.transformation?.disclaimer && (
            <p className="text-[11px] text-muted-foreground italic">{report.transformation.disclaimer}</p>
          )}
        </div>
      )}
    </div>
  );
};
