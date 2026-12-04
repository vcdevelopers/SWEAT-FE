import React, { useState } from 'react';
import { Utensils, AlertTriangle, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  assessmentApi,
  type AllergiesStatus,
  type AssessmentSession,
  type DietaryPreference,
} from '@/api/endpoints/assessmentApi';

interface AssessmentNutritionSectionProps {
  session: AssessmentSession | null;
  dietaryPreference: DietaryPreference;
  setDietaryPreference: (val: DietaryPreference) => void;
  allergiesStatus: AllergiesStatus;
  setAllergiesStatus: (val: AllergiesStatus) => void;
  foodAllergiesText: string;
  setFoodAllergiesText: (val: string) => void;
  foodsToAvoid: string;
  setFoodsToAvoid: (val: string) => void;
  mealTimingNotes: string;
  setMealTimingNotes: (val: string) => void;
  onSessionUpdated: (updated: AssessmentSession) => void;
}

const DIETARY_OPTIONS: Array<{ value: DietaryPreference; label: string }> = [
  { value: 'VEGETARIAN', label: 'Vegetarian' },
  { value: 'NON_VEGETARIAN', label: 'Non-Vegetarian' },
  { value: 'EGGETARIAN', label: 'Eggetarian' },
  { value: 'VEGAN', label: 'Vegan' },
  { value: 'OTHER', label: 'Other' },
];

const ALLERGY_STATUS_OPTIONS: Array<{ value: AllergiesStatus; label: string }> = [
  { value: 'UNKNOWN', label: 'Not confirmed (Review required)' },
  { value: 'NONE_REPORTED', label: 'No known allergies' },
  { value: 'HAS_ALLERGIES', label: 'Has food allergies' },
];

function extractApiError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: { detail?: string; error?: string } } }).response;
    if (res?.data?.detail) return res.data.detail;
    if (res?.data?.error) return res.data.error;
  }
  return err instanceof Error ? err.message : fallback;
}

export const AssessmentNutritionSection: React.FC<AssessmentNutritionSectionProps> = ({
  session,
  dietaryPreference,
  setDietaryPreference,
  allergiesStatus,
  setAllergiesStatus,
  foodAllergiesText,
  setFoodAllergiesText,
  foodsToAvoid,
  setFoodsToAvoid,
  mealTimingNotes,
  setMealTimingNotes,
  onSessionUpdated,
}) => {
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [reviewNotes, setReviewNotes] = useState<string>(session?.nutrition_plan_review_notes ?? '');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!session?.id) {
    return (
      <div className="p-5 rounded-xl bg-card border border-border space-y-2">
        <div className="flex items-center gap-2 text-foreground">
          <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider">15-Day Starter Nutrition</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Save the assessment session first to generate and review the 15-day nutrition onboarding plan.
        </p>
      </div>
    );
  }

  const parsedAllergies = foodAllergiesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const plan = session.fifteen_day_nutrition_plan;
  const planStatus = session.nutrition_plan_status ?? 'NOT_GENERATED';
  const activeDayPlan = plan?.days?.find((d) => d.day === selectedDay) ?? plan?.days?.[0];

  const handleGenerate = async (useAi: boolean) => {
    setBusyAction('generate');
    setErrorMsg(null);
    try {
      await assessmentApi.updateAssessment(session.id, {
        dietary_preference: dietaryPreference,
        allergies_status: allergiesStatus,
        food_allergies: parsedAllergies,
        foods_to_avoid: foodsToAvoid,
        meal_timing_notes: mealTimingNotes,
      });
      const updated = await assessmentApi.generateNutrition(session.id, { use_ai: useAi });
      onSessionUpdated(updated);
      setSelectedDay(1);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not generate 15-day nutrition draft.'));
    } finally {
      setBusyAction(null);
    }
  };

  const handleReview = async (decision: 'APPROVED' | 'NEEDS_CHANGES') => {
    setBusyAction(`review-${decision}`);
    setErrorMsg(null);
    try {
      const updated = await assessmentApi.reviewNutrition(session.id, {
        decision,
        review_notes: reviewNotes,
      });
      onSessionUpdated(updated);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not submit nutrition review.'));
    } finally {
      setBusyAction(null);
    }
  };

  const isApproved = planStatus === 'APPROVED';

  return (
    <div className="p-5 rounded-xl bg-card border border-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-foreground">
          <Utensils className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider">15-Day Starter Nutrition</h3>
        </div>
        <span className="px-2 py-0.5 rounded bg-muted border border-border text-[11px] font-semibold text-foreground">
          Plan: {planStatus}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
          {errorMsg}
        </div>
      )}

      {/* Intake Preferences & Allergies */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Dietary preference</label>
          <select
            value={dietaryPreference}
            onChange={(e) => setDietaryPreference(e.target.value as DietaryPreference)}
            className="w-full h-9 rounded bg-muted border border-border px-2.5 text-xs text-foreground"
          >
            {DIETARY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Allergy status</label>
          <select
            value={allergiesStatus}
            onChange={(e) => setAllergiesStatus(e.target.value as AllergiesStatus)}
            className="w-full h-9 rounded bg-muted border border-border px-2.5 text-xs text-foreground"
          >
            {ALLERGY_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {allergiesStatus === 'HAS_ALLERGIES' && (
          <div className="sm:col-span-2">
            <label className="block text-xs text-muted-foreground mb-1">
              Food allergies (comma-separated)
            </label>
            <input
              value={foodAllergiesText}
              onChange={(e) => setFoodAllergiesText(e.target.value)}
              placeholder="e.g. peanuts, dairy, shellfish"
              className="w-full h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
            />
          </div>
        )}

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Foods to avoid</label>
          <input
            value={foodsToAvoid}
            onChange={(e) => setFoodsToAvoid(e.target.value)}
            placeholder="e.g. mushroom, eggplant"
            className="w-full h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Meal timing notes</label>
          <input
            value={mealTimingNotes}
            onChange={(e) => setMealTimingNotes(e.target.value)}
            placeholder="e.g. early lunch, post-workout at 7pm"
            className="w-full h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busyAction !== null}
          onClick={() => handleGenerate(false)}
          className="text-xs gap-1.5"
        >
          {busyAction === 'generate' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          <span>{plan ? 'Regenerate 15-Day Draft' : 'Generate 15-Day Draft'}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={busyAction !== null}
          onClick={() => handleGenerate(true)}
          className="text-xs gap-1.5 text-muted-foreground"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI-Assisted Meal Selection</span>
        </Button>
      </div>

      {/* Review Required Warning */}
      {plan && (plan.review_reasons?.length ?? 0) > 0 && !isApproved && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Staff review required before publication</p>
            <p className="mt-0.5 opacity-90">{(plan.review_reasons ?? []).join(' • ')}</p>
          </div>
        </div>
      )}

      {/* Generated 15-Day Plan Preview */}
      {plan && (
        <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              <span className="font-bold text-foreground">
                Target: {plan.daily_target?.calories ?? '—'} kcal/day
              </span>
              <span className="text-muted-foreground ml-2">
                P {plan.daily_target?.protein_g ?? '—'}g • C {plan.daily_target?.carbs_g ?? '—'}g • F{' '}
                {plan.daily_target?.fat_g ?? '—'}g • Water {plan.daily_target?.hydration_liters ?? '—'} L
              </span>
            </div>
            {(plan.days?.length ?? 0) > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                {plan.days?.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDay(d.day)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                      activeDayPlan?.day === d.day
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-muted-foreground border-border hover:text-foreground'
                    }`}
                  >
                    D{d.day}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeDayPlan && (
            <div className="space-y-1.5">
              {activeDayPlan.meals.map((meal) => {
                const item = meal.items?.[0];
                return (
                  <div
                    key={`${activeDayPlan.day}-${meal.slot}-${item?.food_item_id ?? meal.slot}`}
                    className="flex items-center justify-between text-xs rounded bg-background/80 border border-border/60 px-2.5 py-1.5"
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
              <div className="text-[11px] text-muted-foreground pt-1 flex justify-between">
                <span>
                  Day {activeDayPlan.day} total: {activeDayPlan.day_totals.calories} kcal (P{' '}
                  {activeDayPlan.day_totals.protein_g}g / C {activeDayPlan.day_totals.carbs_g}g / F{' '}
                  {activeDayPlan.day_totals.fat_g}g)
                </span>
              </div>
            </div>
          )}

          {plan.disclaimer && (
            <p className="text-[11px] text-muted-foreground border-t border-border/60 pt-2">
              {plan.disclaimer}
            </p>
          )}

          {/* Staff Review Controls */}
          <div className="pt-2 border-t border-border/60 space-y-2">
            <label className="block text-xs text-muted-foreground">Coach / Nutritionist review notes</label>
            <input
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Optional notes or requested adjustments"
              className="w-full h-8 rounded bg-background border border-border px-2.5 text-xs text-foreground"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={busyAction !== null}
                onClick={() => handleReview('APPROVED')}
                className="text-xs gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isApproved ? 'Re-Approve Plan' : 'Approve 15-Day Plan'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busyAction !== null}
                onClick={() => handleReview('NEEDS_CHANGES')}
                className="text-xs"
              >
                Request Changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
