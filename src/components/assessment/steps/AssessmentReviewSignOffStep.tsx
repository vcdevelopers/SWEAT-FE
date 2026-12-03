import React from 'react';
import { Package as PackageIcon, CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type {
  AllergiesStatus,
  AssessmentSession,
  DietaryPreference,
} from '@/api/endpoints/assessmentApi';
import { AssessmentNutritionSection } from './AssessmentNutritionSection';
import { AssessmentCommitmentReviewSection } from './AssessmentCommitmentReviewSection';

interface AssessmentReviewSignOffStepProps {
  session: AssessmentSession | null;
  consentBody: boolean;
  setConsentBody: (val: boolean) => void;
  consentPhotos: boolean;
  setConsentPhotos: (val: boolean) => void;
  consentAi: boolean;
  setConsentAi: (val: boolean) => void;
  reassessmentWeeks: number;
  setReassessmentWeeks: (val: number) => void;
  consentImageGeneration: boolean;
  setConsentImageGeneration: (val: boolean) => void;
  memberAcknowledgementName: string;
  setMemberAcknowledgementName: (val: string) => void;
  coachSignOffName: string;
  setCoachSignOffName: (val: string) => void;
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
  isApproving: boolean;
  onApproveAndSignOff: () => void;
  onPrev: () => void;
}

export const AssessmentReviewSignOffStep: React.FC<AssessmentReviewSignOffStepProps> = ({
  session,
  consentBody,
  setConsentBody,
  consentPhotos,
  setConsentPhotos,
  consentAi,
  setConsentAi,
  reassessmentWeeks,
  setReassessmentWeeks,
  consentImageGeneration,
  setConsentImageGeneration,
  memberAcknowledgementName,
  setMemberAcknowledgementName,
  coachSignOffName,
  setCoachSignOffName,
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
  isApproving,
  onApproveAndSignOff,
  onPrev,
}) => {
  const recPkg = session?.recommended_package;
  const matrix = session?.capability_matrix || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              Sections 13-17
            </span>
            <h2 className="text-lg font-bold text-foreground">Review & Sign-Off</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Confirm the plan with the member, then sign off.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Needs sign-off</span>
        </div>
      </div>

      {/* Movement baseline */}
      <div className="p-5 rounded-xl bg-card border border-border space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Movement baseline</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
          {Object.entries({
            'Lower Body': matrix.lower_body,
            'Upper Body': matrix.upper_body,
            'Core': matrix.core,
            'Balance': matrix.balance,
            'Mobility': matrix.mobility,
            'Cardio': matrix.cardiovascular,
            'Functional': matrix.functional_movement,
          }).map(([k, v]) => {
            const assessed = !!v && v !== 'Not assessed';
            return (
              <div key={k} className="p-2.5 rounded-lg bg-muted border border-border text-center">
                <span className="text-[10px] text-muted-foreground block uppercase font-bold">{k}</span>
                <span className={`text-xs font-semibold ${assessed ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
                  {v || 'Not assessed'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Goal Roadmap & Calorie Summary */}
      {(session?.timeline_estimate || session?.vitals?.daily_calorie_target) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {session?.timeline_estimate && (
            <div className="p-4 rounded-xl bg-card border border-border space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Goal Roadmap
              </div>
              <div className="text-xl font-black text-foreground">
                {session.timeline_estimate.estimated_days_display || 'Needs measurable target'}
              </div>
              {session.timeline_estimate.illustrative_range_display && (
                <div className="text-[11px] text-muted-foreground">
                  Illustrative planning range: {session.timeline_estimate.illustrative_range_display}
                  {session.timeline_estimate.estimation_method
                    ? ` · ${session.timeline_estimate.estimation_method.replace(/_/g, ' ')}`
                    : ''}
                </div>
              )}
              {session.timeline_estimate.milestones && session.timeline_estimate.milestones.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {session.timeline_estimate.milestones.map((cp) => (
                    <div key={cp.id} className="rounded-lg bg-muted/70 border border-border px-2 py-1.5 text-center">
                      <span className="text-[10px] text-muted-foreground block">Checkpoint {cp.order}</span>
                      <span className="text-xs font-bold text-foreground">{cp.label}</span>
                    </div>
                  ))}
                </div>
              )}
              {session.timeline_estimate.disclosure && (
                <p className="text-[10px] text-muted-foreground italic">{session.timeline_estimate.disclosure}</p>
              )}
            </div>
          )}

          {session?.vitals?.daily_calorie_target && (
            <div className="p-4 rounded-xl bg-card border border-border space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Daily Nutrition Targets
              </div>
              <div className="text-xl font-black text-foreground">
                {session.vitals.daily_calorie_target} kcal / day
              </div>
              {session.vitals.macros && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                    <span className="text-[10px] text-muted-foreground block">Protein</span>
                    <span className="text-xs font-bold text-foreground">{session.vitals.macros.protein_g ?? '—'}g</span>
                  </div>
                  <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                    <span className="text-[10px] text-muted-foreground block">Carbs</span>
                    <span className="text-xs font-bold text-foreground">{session.vitals.macros.carbs_g ?? '—'}g</span>
                  </div>
                  <div className="rounded-lg bg-muted/70 border border-border px-2 py-1.5">
                    <span className="text-[10px] text-muted-foreground block">Fat</span>
                    <span className="text-xs font-bold text-foreground">{session.vitals.macros.fat_g ?? '—'}g</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Recommended Catalog Package Card */}
      {recPkg && (
        <div className="p-5 rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-card to-card space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <PackageIcon className="w-5 h-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Recommended package</span>
            </div>
            <span className="text-xs font-bold text-foreground px-2.5 py-1 rounded bg-muted border border-border">
              ₹{recPkg.price ? recPkg.price.toLocaleString('en-IN') : 'Custom'}
            </span>
          </div>
          <div>
            <h4 className="text-base font-bold text-foreground">{recPkg.name || 'Studio Program'}</h4>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {recPkg.reason || 'Matched directly to member commitment and goal profile.'}
            </p>
          </div>
        </div>
      )}

      {/* Phase 2: Reviewed 15-Day Starter Nutrition & Onboarding */}
      <AssessmentNutritionSection
        session={session}
        dietaryPreference={dietaryPreference}
        setDietaryPreference={setDietaryPreference}
        allergiesStatus={allergiesStatus}
        setAllergiesStatus={setAllergiesStatus}
        foodAllergiesText={foodAllergiesText}
        setFoodAllergiesText={setFoodAllergiesText}
        foodsToAvoid={foodsToAvoid}
        setFoodsToAvoid={setFoodsToAvoid}
        mealTimingNotes={mealTimingNotes}
        setMealTimingNotes={setMealTimingNotes}
        onSessionUpdated={onSessionUpdated}
      />

      {/* Step 6 of 6: Explicit Opt-In Consents (Default False) */}
      <div className="p-5 rounded-xl bg-card border border-border space-y-3.5">
        <div className="flex items-center gap-2 text-foreground">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider">Consents</h3>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Ask the member for each one. Nothing is assumed.
        </p>

        <div className="space-y-2.5">
          <label className="flex items-start gap-3 p-3 rounded-lg bg-muted/60 border border-border/50 cursor-pointer hover:bg-muted transition-colors">
            <input
              type="checkbox"
              checked={consentBody}
              onChange={(e) => setConsentBody(e.target.checked)}
              className="mt-0.5 accent-amber-500 rounded"
            />
            <div className="text-xs">
              <span className="font-semibold text-foreground">Body measurements</span>
              <p className="text-muted-foreground mt-0.5">Height, weight, waist and blood pressure.</p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg bg-muted/60 border border-border/50 cursor-pointer hover:bg-muted transition-colors">
            <input
              type="checkbox"
              checked={consentPhotos}
              onChange={(e) => setConsentPhotos(e.target.checked)}
              className="mt-0.5 accent-amber-500 rounded"
            />
            <div className="text-xs">
              <span className="font-semibold text-foreground">Movement photos</span>
              <p className="text-muted-foreground mt-0.5">Baseline photos, stored encrypted.</p>
            </div>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-lg bg-muted/60 border border-border/50 cursor-pointer hover:bg-muted transition-colors">
            <input
              type="checkbox"
              checked={consentAi}
              onChange={(e) => setConsentAi(e.target.checked)}
              className="mt-0.5 accent-amber-500 rounded"
            />
            <div className="text-xs">
              <span className="font-semibold text-foreground">Automated analysis</span>
              <p className="text-muted-foreground mt-0.5">Estimates calorie needs and posture angles.</p>
            </div>
          </label>

          {/* Generating a picture of a member's future body is a separate act from
              analysing their posture, so it carries its own opt-in. */}
          <label className="flex items-start gap-3 p-3 rounded-lg bg-muted/60 border border-border/50 cursor-pointer hover:bg-muted transition-colors">
            <input
              type="checkbox"
              checked={consentImageGeneration}
              onChange={(e) => setConsentImageGeneration(e.target.checked)}
              className="mt-0.5 accent-amber-500 rounded"
            />
            <div className="text-xs">
              <span className="font-semibold text-foreground">Transformation preview</span>
              <p className="text-muted-foreground mt-0.5">
                Optional. An illustrated preview built from their own photo, labelled as a simulation.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Phase 4 Enhancement: Commitment Preview & Approval */}
      <AssessmentCommitmentReviewSection
        session={session}
        onSessionUpdated={onSessionUpdated}
      />

      {/* Reassessment & Sign-off */}
      <div className="p-4 rounded-xl bg-card border border-border space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Reassessment & Sign-Off</h3>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Reassess in (weeks)</label>
          <select
            value={reassessmentWeeks}
            onChange={(e) => setReassessmentWeeks(parseInt(e.target.value, 10))}
            className="w-48 h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
          >
            <option value={4}>4 Weeks</option>
            <option value={6}>6 Weeks (Recommended)</option>
            <option value={8}>8 Weeks</option>
            <option value={12}>12 Weeks</option>
          </select>
        </div>

        {/* Section 16 sign-off. Typed confirmations, stamped server-side at approval. */}
        <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-3 mt-2">
          <p className="text-xs font-semibold text-foreground">Sign-off</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Member name</label>
              <input
                value={memberAcknowledgementName}
                onChange={(e) => setMemberAcknowledgementName(e.target.value)}
                placeholder="Typed by the member"
                className="w-full h-9 rounded bg-background border border-border px-3 text-xs text-foreground"
              />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground mb-1">Coach name</label>
              <input
                value={coachSignOffName}
                onChange={(e) => setCoachSignOffName(e.target.value)}
                placeholder="Assessing coach"
                className="w-full h-9 rounded bg-background border border-border px-3 text-xs text-foreground"
              />
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Recorded with the time of approval and the account that approved it.
          </p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-border">
        <Button variant="ghost" onClick={onPrev} className="text-xs text-muted-foreground gap-1.5">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Goals</span>
        </Button>
        <Button
          onClick={onApproveAndSignOff}
          disabled={isApproving}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-6 h-10 gap-2 shadow-lg shadow-primary/20"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isApproving ? 'Submitting Sign-Off...' : 'Coach Approve & Unlock Screen'}</span>
        </Button>
      </div>
    </div>
  );
};
