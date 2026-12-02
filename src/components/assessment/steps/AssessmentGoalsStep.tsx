import React, { useEffect, useRef, useState } from 'react';
import { Target, ArrowRight, ArrowLeft, Calendar, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { assessmentApi, type HealthScreeningData, type TimelineEstimate } from '@/api/endpoints/assessmentApi';

interface AssessmentGoalsStepProps {
  targetGoal: string;
  setTargetGoal: (val: string) => void;
  customGoalOutcome: string;
  setCustomGoalOutcome: (val: string) => void;
  durationWeeks: number;
  setDurationWeeks: (val: number) => void;
  weeklyFrequency: number;
  setWeeklyFrequency: (val: number) => void;
  perceivedBarrier: string;
  setPerceivedBarrier: (val: string) => void;
  confidenceScore: number;
  setConfidenceScore: (val: number) => void;
  weightKg?: number | null | undefined;
  heightCm?: number | null | undefined;
  waistCm?: number | null | undefined;
  activityLevel?: string | undefined;
  memberSex?: string | undefined;
  screeningOutcome?: string | undefined;
  healthScreening?: HealthScreeningData | undefined;
  targetWeightKg?: number | null | undefined;
  setTargetWeightKg?: ((val: number | null) => void) | undefined;
  targetMetric?: string | undefined;
  setTargetMetric?: ((val: string) => void) | undefined;
  baselineValue?: number | null | undefined;
  setBaselineValue?: ((val: number | null) => void) | undefined;
  targetValue?: number | null | undefined;
  setTargetValue?: ((val: number | null) => void) | undefined;
  targetUnit?: string | undefined;
  setTargetUnit?: ((val: string) => void) | undefined;
  onPrev: () => void;
  onNext: () => void;
}

const GOALS = [
  { id: 'FAT_LOSS', label: 'Fat Loss & Leanness', desc: 'Sustainable fat reduction with lean mass preservation.' },
  { id: 'ABDOMINAL_DEFINITION', label: 'Abdominal Definition / Core', desc: 'Midsection fat reduction and core conditioning.' },
  { id: 'BODY_RECOMPOSITION', label: 'Body Recomposition', desc: 'Reduce fat mass while building lean muscle tone.' },
  { id: 'WEIGHT_GAIN', label: 'Weight Gain', desc: 'Structured calorie surplus with strength progression.' },
  { id: 'MUSCLE_BUILDING', label: 'Muscle Building & Hypertrophy', desc: 'Progressive resistance training for muscle growth.' },
  { id: 'STRENGTH_CONDITIONING', label: 'Strength & Conditioning', desc: 'Progressive overload across primary movement patterns.' },
  { id: 'ENDURANCE', label: 'Endurance & Stamina', desc: 'Aerobic capacity and sustained work output.' },
  { id: 'POSTURE_ALIGNMENT', label: 'Posture & Spinal Alignment', desc: 'Pilates reform, core de-rotation, and pelvic neutral.' },
  { id: 'MOBILITY_LONGEVITY', label: 'Mobility & Longevity', desc: 'Joint range, balance, and pain-free daily movement.' },
  { id: 'HYPERTROPHY_GLUTES', label: 'Lower Body & Glutes', desc: 'Targeted resistance training for lower body development.' },
  { id: 'CUSTOM', label: 'Custom Measurable Goal', desc: 'Coach-defined target metric and milestone.' },
];

const WEIGHT_GOALS = new Set(['FAT_LOSS', 'WEIGHT_GAIN', 'MUSCLE_BUILDING', 'HYPERTROPHY_GLUTES']);
const RECOMP_GOALS = new Set(['ABDOMINAL_DEFINITION', 'BODY_RECOMPOSITION']);

export const AssessmentGoalsStep: React.FC<AssessmentGoalsStepProps> = ({
  targetGoal,
  setTargetGoal,
  customGoalOutcome,
  setCustomGoalOutcome,
  durationWeeks,
  setDurationWeeks,
  weeklyFrequency,
  setWeeklyFrequency,
  perceivedBarrier,
  setPerceivedBarrier,
  confidenceScore,
  setConfidenceScore,
  weightKg = null,
  heightCm = null,
  waistCm = null,
  activityLevel = 'MODERATELY_ACTIVE',
  memberSex = '',
  screeningOutcome = '',
  healthScreening,
  targetWeightKg = null,
  setTargetWeightKg,
  targetMetric = '',
  setTargetMetric,
  baselineValue = null,
  setBaselineValue,
  targetValue = null,
  setTargetValue,
  targetUnit = '',
  setTargetUnit,
  onPrev,
  onNext,
}) => {
  const [estimate, setEstimate] = useState<TimelineEstimate | null>(null);
  const [estimating, setEstimating] = useState(false);
  const reqSeqRef = useRef(0);

  const showWeightTarget = WEIGHT_GOALS.has(targetGoal) || (RECOMP_GOALS.has(targetGoal) && (!targetMetric || targetMetric === 'weight_kg'));
  const showCustomMetric = !WEIGHT_GOALS.has(targetGoal);

  const validationError = React.useMemo(() => {
    if (showWeightTarget && targetWeightKg != null) {
      if (!Number.isFinite(targetWeightKg) || targetWeightKg < 20 || targetWeightKg > 350) {
        return 'Target weight must be between 20 and 350 kg.';
      }
    }
    if (weightKg != null && (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 350)) {
      return 'Current weight must be between 20 and 350 kg to estimate.';
    }
    if (heightCm != null && (!Number.isFinite(heightCm) || heightCm < 80 || heightCm > 260)) {
      return 'Height must be between 80 and 260 cm to estimate.';
    }
    if (waistCm != null && (!Number.isFinite(waistCm) || waistCm < 30 || waistCm > 250)) {
      return 'Waist measurement must be between 30 and 250 cm to estimate.';
    }
    if (baselineValue != null && !Number.isFinite(baselineValue)) {
      return 'Baseline value must be a valid number.';
    }
    if (targetValue != null && !Number.isFinite(targetValue)) {
      return 'Target value must be a valid number.';
    }
    return null;
  }, [showWeightTarget, targetWeightKg, weightKg, heightCm, waistCm, baselineValue, targetValue]);

  useEffect(() => {
    if (validationError) {
      setEstimating(false);
      return;
    }
    const seq = ++reqSeqRef.current;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setEstimating(true);
      assessmentApi
        .estimateTimeline(
          {
            target_goal: targetGoal,
            ...(weightKg != null ? { current_weight_kg: weightKg } : {}),
            ...(heightCm != null ? { current_height_cm: heightCm } : {}),
            ...(showWeightTarget && targetWeightKg != null ? { target_weight_kg: targetWeightKg } : {}),
            ...(waistCm != null ? { current_waist_cm: waistCm } : {}),
            ...(activityLevel ? { activity_level: activityLevel } : {}),
            ...(memberSex ? { member_sex: memberSex } : {}),
            ...(screeningOutcome ? { screening_outcome: screeningOutcome } : {}),
            ...(healthScreening ? { health_screening: healthScreening } : {}),
            ...(targetMetric ? { target_metric: targetMetric } : {}),
            ...(baselineValue != null ? { baseline_value: baselineValue } : {}),
            ...(targetValue != null ? { target_value: targetValue } : {}),
            ...(targetUnit ? { target_unit: targetUnit } : {}),
            weekly_frequency_days: weeklyFrequency,
            committed_weeks: durationWeeks,
          },
          { signal: controller.signal },
        )
        .then((res) => {
          if (reqSeqRef.current === seq) setEstimate(res);
        })
        .catch(() => {
          // Ignore aborted/transient preview errors
        })
        .finally(() => {
          if (reqSeqRef.current === seq) setEstimating(false);
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [validationError, showWeightTarget, targetGoal, weightKg, heightCm, targetWeightKg, waistCm, activityLevel, memberSex, screeningOutcome, healthScreening, targetMetric, baselineValue, targetValue, targetUnit, weeklyFrequency, durationWeeks]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              Step 5 of 6
            </span>
            <h2 className="text-lg font-bold text-foreground">Goals & Roadmap</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            What they want, the measurable target, and how many days it realistically takes.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Target className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <span>Goals</span>
        </div>
      </div>

      {/* Primary Goal Selector */}
      <div className="space-y-2.5">
        <label className="block text-xs font-semibold text-muted-foreground">
          Primary goal strategy <span className="text-amber-600 dark:text-amber-400">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {GOALS.map((g) => {
            const isSelected = targetGoal === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setTargetGoal(g.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'bg-amber-500/10 border-amber-500 text-foreground shadow-md shadow-amber-500/5'
                    : 'bg-card border-border text-muted-foreground hover:border-border'
                }`}
              >
                <div className={`text-xs font-bold ${isSelected ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'} mb-0.5`}>
                  {g.label}
                </div>
                <div className="text-[11px] text-muted-foreground leading-snug">{g.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Measurable Target & Baseline */}
      <div className="p-4 rounded-xl bg-card border border-border space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-semibold text-foreground">Measurable target / proxy</span>
          <span className="text-[11px] text-muted-foreground">
            Current baseline: {weightKg != null ? `${weightKg} kg` : 'Weight not set'}
            {waistCm != null ? ` · ${waistCm} cm waist` : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {showWeightTarget && setTargetWeightKg && (
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Target weight (kg)
              </label>
              <Input
                type="number"
                step="0.5"
                min="25"
                max="300"
                value={targetWeightKg ?? ''}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  if (!raw) {
                    setTargetWeightKg(null);
                    return;
                  }
                  const parsed = parseFloat(raw);
                  setTargetWeightKg(Number.isFinite(parsed) ? parsed : null);
                }}
                placeholder={weightKg ? `Current: ${weightKg} kg` : 'e.g. 68'}
                className="h-10 bg-muted border-border text-xs text-foreground"
              />
              {validationError && showWeightTarget && (
                <p className="mt-1 text-[11px] text-destructive">{validationError}</p>
              )}
            </div>
          )}

          {showCustomMetric && setTargetMetric && (
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Target metric
              </label>
              <select
                value={targetMetric}
                onChange={(e) => {
                  const m = e.target.value;
                  setTargetMetric(m);
                  if (setTargetUnit) {
                    const unitMap: Record<string, string> = {
                      weight_kg: 'kg',
                      waist_cm: 'cm',
                      body_fat_pct: '%',
                      reps: 'reps',
                      duration_sec: 'sec',
                      distance_km: 'km',
                    };
                    setTargetUnit(unitMap[m] || '');
                  }
                }}
                className="w-full h-10 rounded-md bg-muted border border-border px-3 text-xs text-foreground"
              >
                <option value="">None (use capability progression)</option>
                <option value="weight_kg">Body weight (kg)</option>
                <option value="waist_cm">Waist circumference (cm)</option>
                <option value="body_fat_pct">Body fat (%)</option>
                <option value="reps">Repetitions (reps)</option>
                <option value="duration_sec">Hold / plank duration (sec)</option>
                <option value="distance_km">Endurance distance (km)</option>
                <option value="custom">Custom metric</option>
              </select>
            </div>
          )}
        </div>

        {showCustomMetric && targetMetric && targetMetric !== 'weight_kg' && setTargetValue && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {setBaselineValue && (
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Baseline value
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={baselineValue ?? (targetMetric === 'waist_cm' && waistCm != null ? waistCm : '')}
                  onChange={(e) => setBaselineValue(e.target.value ? parseFloat(e.target.value) : null)}
                  placeholder="Current"
                  className="h-9 bg-muted border-border text-xs text-foreground"
                />
              </div>
            )}
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Target value
              </label>
              <Input
                type="number"
                step="0.1"
                value={targetValue ?? ''}
                onChange={(e) => setTargetValue(e.target.value ? parseFloat(e.target.value) : null)}
                placeholder="Goal target"
                className="h-9 bg-muted border-border text-xs text-foreground"
              />
            </div>
            {setTargetUnit && (
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Unit
                </label>
                <Input
                  value={targetUnit}
                  onChange={(e) => setTargetUnit(e.target.value)}
                  placeholder="cm / reps / sec"
                  className="h-9 bg-muted border-border text-xs text-foreground"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Estimated Days-to-Goal & 3-Checkpoint Roadmap Card */}
      <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Estimated Goal Roadmap</span>
          </div>
          {estimating && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
        </div>

        {estimate?.estimated_days_display ? (
          <>
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-2xl font-black text-foreground">{estimate.estimated_days_display}</span>
              {estimate.illustrative_range_display && (
                <span className="text-xs text-muted-foreground">
                  Illustrative planning range: {estimate.illustrative_range_display}
                </span>
              )}
            </div>
            {estimate.estimation_method && (
              <div className="text-[11px] text-muted-foreground">
                Method: <span className="font-medium text-foreground">{estimate.estimation_method.replace(/_/g, ' ')}</span>
                {estimate.planned_deficit_kcal ? ` · Planned deficit: ${estimate.planned_deficit_kcal} kcal/day` : ''}
              </div>
            )}

            {estimate.milestones && estimate.milestones.length > 0 && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {estimate.milestones.map((cp) => (
                  <div key={cp.id} className="rounded-lg bg-background/80 border border-border px-3 py-2 text-center">
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                      Checkpoint {cp.order}
                    </span>
                    <span className="text-xs font-bold text-foreground">{cp.label}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                {estimate?.status === 'ALREADY_ACHIEVED'
                  ? 'Target already reached relative to baseline.'
                  : 'More baseline or target detail needed for a personalized day range.'}
              </p>
              {estimate?.limitations?.map((l, idx) => (
                <p key={idx} className="text-[11px] text-muted-foreground mt-0.5">{l}</p>
              ))}
            </div>
          </div>
        )}

        {estimate?.assumptions && estimate.assumptions.length > 0 && (
          <ul className="text-[11px] text-muted-foreground space-y-0.5 list-disc list-inside">
            {estimate.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        )}
        {estimate?.disclosure && (
          <p className="text-[10px] text-muted-foreground italic">{estimate.disclosure}</p>
        )}
      </div>

      {/* Stated Goal in Member's Own Words */}
      <div>
        <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
          In the member's words
        </label>
        <Textarea
          value={customGoalOutcome}
          onChange={(e) => setCustomGoalOutcome(e.target.value)}
          rows={2}
          placeholder="e.g. Relieve neck and shoulder stiffness, tone core, and feel energized without fatigue."
          className="bg-card border-border text-sm text-foreground"
        />
      </div>

      {/* Desired Timeframe & Commitment Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-4 rounded-xl bg-card border border-border">
        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
            Member's desired timeframe (weeks)
          </label>
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <select
              value={durationWeeks}
              onChange={(e) => setDurationWeeks(parseInt(e.target.value, 10))}
              className="w-full h-10 rounded-md bg-muted border border-border pl-9 pr-3 text-xs text-foreground"
            >
              <option value={6}>6 Weeks (Kickstart)</option>
              <option value={12}>12 Weeks (Quarterly)</option>
              <option value={24}>24 Weeks (6 Months)</option>
              <option value={36}>36 Weeks (9 Months)</option>
              <option value={52}>52 Weeks (12 Months)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
            Sessions per week
          </label>
          <div className="flex gap-2">
            {[2, 3, 4, 5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setWeeklyFrequency(d)}
                className={`flex-1 h-10 rounded-md text-xs font-bold border transition-all ${
                  weeklyFrequency === d
                    ? 'bg-amber-500 text-foreground border-amber-500'
                    : 'bg-muted text-muted-foreground border-border hover:border-border-strong'
                }`}
              >
                {d}x / week
              </button>
            ))}
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
            Main barrier
          </label>
          <Input
            value={perceivedBarrier}
            onChange={(e) => setPerceivedBarrier(e.target.value)}
            placeholder="e.g. Busy work schedule, travel, or past knee injury"
            className="h-10 bg-muted border-border text-xs text-foreground"
          />
        </div>

        <div className="sm:col-span-2">
          <div className="flex justify-between items-center mb-1">
            <label className="text-xs font-semibold text-muted-foreground">
              Confidence (1–10)
            </label>
            <span className="text-xs font-bold text-amber-600 dark:text-amber-400">{confidenceScore} / 10</span>
          </div>
          <input
            type="range"
            min="1"
            max="10"
            value={confidenceScore}
            onChange={(e) => setConfidenceScore(parseInt(e.target.value, 10))}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-border">
        <Button variant="ghost" onClick={onPrev} className="text-xs text-muted-foreground gap-1.5">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Button>
        <Button
          onClick={onNext}
          disabled={Boolean(validationError)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-6 h-10 gap-2"
        >
          <span>Continue</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};
