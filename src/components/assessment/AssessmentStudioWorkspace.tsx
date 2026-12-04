import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  assessmentApi,
  type AllergiesStatus,
  type AssessmentSession,
  type DietaryPreference,
  type GoalDiscoveryAnswers,
  type HealthScreeningData,
  type FunctionalTestsPayload,
  type PrimaryObjection,
  type ProvenanceTag,
  type ReadinessStage,
  type SymptomRecord,
} from '@/api/endpoints/assessmentApi';

import { AssessmentIntakeStep } from './steps/AssessmentIntakeStep';
import type { SelectedMember } from './shared/MemberPicker';
import { AssessmentSafetyGateStep } from './steps/AssessmentSafetyGateStep';
import { AssessmentVitalsStep } from './steps/AssessmentVitalsStep';
import { AssessmentMovementStep } from './steps/AssessmentMovementStep';
import { AssessmentGoalsStep } from './steps/AssessmentGoalsStep';
import { AssessmentReviewSignOffStep } from './steps/AssessmentReviewSignOffStep';
import { AssessmentTvDisplayStep } from './steps/AssessmentTvDisplayStep';

export type AssessmentStep = 'intake' | 'safety_gate' | 'vitals' | 'movement' | 'goals' | 'review' | 'tv_display';

// The whole intake lives in memory, so a refresh or an accidental navigation used to wipe it.
// We keep a local draft so a coach can pick up exactly where they left off.
const ASSESSMENT_DRAFT_KEY = 'sweat_assessment_draft_v1';

const normalizeSex = (gender?: string | null): string => {
  if (!gender) return '';
  const s = String(gender).trim().toUpperCase();
  if (s === 'M' || s === 'MALE') return 'MALE';
  if (s === 'F' || s === 'FEMALE') return 'FEMALE';
  if (s === 'OTHER') return 'OTHER';
  return 'UNDISCLOSED';
};

type ApiErrorShape = {
  data?: Record<string, unknown> & { error?: string; detail?: string };
  response?: { data?: Record<string, unknown> & { error?: string; detail?: string } };
};

const extractApiError = (err: unknown, fallback: string): string => {
  const e = err as ApiErrorShape | null | undefined;
  const d = e?.data ?? e?.response?.data;
  if (d?.error && typeof d.error === 'string') return d.error;
  if (d?.detail && typeof d.detail === 'string') return d.detail;
  if (d && typeof d === 'object') {
    const joined = Object.entries(d)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : String(v)}`)
      .join(' | ');
    if (joined) return joined;
  }
  return fallback;
};

interface AssessmentDraft {
  currentStep?: AssessmentStep;
  activeSession?: AssessmentSession | null;
  selectedMember?: SelectedMember | null;
  manualEntry?: boolean;
  leadId?: string | null;
  manualEmail?: string;
  manualGender?: string;
  manualDob?: string;
  memberName?: string;
  memberPhone?: string;
  assessmentType?: string;
  trainingExperience?: string;
  activityLevel?: string;
  preferredStyle?: string;
  userNotes?: string;
  screeningAnswers?: HealthScreeningData;
  screeningOutcome?: string;
  screeningCoachNotes?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  waistCm?: number | null;
  restingHr?: number | null;
  restingBp?: string;
  provenance?: Record<string, ProvenanceTag>;
  functionalTests?: FunctionalTestsPayload;
  symptoms?: Record<string, SymptomRecord>;
  targetGoal?: string;
  customGoalOutcome?: string;
  targetWeightKg?: number | null;
  targetMetric?: string;
  baselineValue?: number | null;
  targetValue?: number | null;
  targetUnit?: string;
  durationWeeks?: number;
  weeklyFrequency?: number;
  perceivedBarrier?: string;
  confidenceScore?: number;
  consentBody?: boolean;
  consentPhotos?: boolean;
  consentAi?: boolean;
  consentSecondary?: boolean;
  consentImageGeneration?: boolean;
  memberAcknowledged?: boolean;
  memberAcknowledgementName?: string;
  coachSignOffName?: string;
  agreedFirstMilestone?: string;
  goalReviewDate?: string;
  coachStrengths?: string;
  coachAreasToDevelop?: string;
  workoutPrescription?: string;
  dietPrescription?: string;
  reassessmentWeeks?: number;
}

interface AssessmentStudioWorkspaceProps {
  /** When set, open and continue this existing backend assessment instead of starting a new one. */
  resumeId?: string | null;
}

export const AssessmentStudioWorkspace: React.FC<AssessmentStudioWorkspaceProps> = ({ resumeId = null }) => {
  const queryClient = useQueryClient();
  const clearAssessmentDraft = React.useCallback(() => {
    try { localStorage.removeItem(ASSESSMENT_DRAFT_KEY); } catch { /* storage unavailable */ }
  }, []);
  const [currentStep, setCurrentStep] = useState<AssessmentStep>('intake');
  const [memberAcknowledgementName, setMemberAcknowledgementName] = useState('');
  const [coachSignOffName, setCoachSignOffName] = useState('');
  const [agreedFirstMilestone, setAgreedFirstMilestone] = useState('');
  const [goalReviewDate, setGoalReviewDate] = useState('');
  const [consentImageGeneration, setConsentImageGeneration] = useState(false);

  // Picking from the directory links the assessment to a real member and carries across the
  // details the record needs, including the date of birth and sex the metabolic equation
  // takes. Manual entry stays available for a walk-in who is not in the system.
  const [selectedMember, setSelectedMember] = useState<SelectedMember | null>(null);
  const [manualEntry, setManualEntry] = useState(false);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [manualEmail, setManualEmail] = useState('');
  const [manualGender, setManualGender] = useState('');
  const [manualDob, setManualDob] = useState('');

  const handleSelectMember = (member: SelectedMember | null) => {
    setSelectedMember(member);
    if (member) {
      setMemberName(member.name);
      setMemberPhone(member.phone || '');
      setLeadId(member.lead_id ?? null);
    } else {
      setLeadId(null);
    }
    if (!activeSession?.id) {
      setAssessmentType('INITIAL');
    }
  };
  const [activeSession, setActiveSession] = useState<AssessmentSession | null>(null);

  // Profile & Intake
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('+91');
  const [assessmentType, setAssessmentType] = useState('INITIAL');

  const { data: initialCheckData, isFetching: checkingInitialBaseline } = useQuery({
    queryKey: ['assessment-initial-check', selectedMember?.user_profile_id],
    queryFn: () =>
      assessmentApi.listAssessments({
        user_profile_id: selectedMember!.user_profile_id,
        assessment_type: 'INITIAL',
        status: 'APPROVED',
        page_size: 1,
      }),
    enabled: Boolean(selectedMember?.user_profile_id && !manualEntry && !activeSession?.id),
  });

  const hasCompletedInitialBaseline =
    !manualEntry &&
    !activeSession?.id &&
    Boolean(selectedMember?.user_profile_id) &&
    (initialCheckData?.count ?? initialCheckData?.results?.length ?? 0) > 0;

  useEffect(() => {
    if (hasCompletedInitialBaseline && assessmentType === 'INITIAL') {
      setAssessmentType('REASSESSMENT');
    }
  }, [hasCompletedInitialBaseline, assessmentType]);
  const [trainingExperience, setTrainingExperience] = useState('BEGINNER');
  const [activityLevel, setActivityLevel] = useState('MODERATELY_ACTIVE');
  const [preferredStyle, setPreferredStyle] = useState('PILATES');
  const [userNotes, setUserNotes] = useState('');

  // Health Screening (PAR-Q)
  const [screeningAnswers, setScreeningAnswers] = useState<HealthScreeningData>({
    heart_condition: false, chest_pain_activity: false, chest_pain_rest: false,
    dizziness_loss_of_balance: false, bone_joint_problem: false, blood_pressure_medication: false,
    unexplained_shortness_of_breath: false, recent_surgery_injury: false,
    pregnancy_or_postpartum: false, other_medical_condition: false,
  });
  const [screeningOutcome, setScreeningOutcome] = useState('CLEARED');
  const [screeningCoachNotes, setScreeningCoachNotes] = useState('');
  const [medicalClearanceReason, setMedicalClearanceReason] = useState('');
  const [medicalClearanceFile, setMedicalClearanceFile] = useState<File | null>(null);
  const [medicalClearanceDocUrl, setMedicalClearanceDocUrl] = useState<string | null>(null);
  const [isUpdatingSafetyGate, setIsUpdatingSafetyGate] = useState(false);

  // Vitals & Metrics (Empty Defaults)
  const [heightCm, setHeightCm] = useState<number | null>(null);
  const [weightKg, setWeightKg] = useState<number | null>(null);
  const [waistCm, setWaistCm] = useState<number | null>(null);
  const [restingHr, setRestingHr] = useState<number | null>(null);
  const [restingBp, setRestingBp] = useState<string>('');
  const [provenance, setProvenance] = useState<Record<string, ProvenanceTag>>({
    height: 'MEASURED', weight: 'MEASURED', waist: 'MEASURED', resting_hr: 'MEASURED', resting_bp: 'MEASURED',
  });

  // Movement & Decoupled Symptoms
  const [functionalTests, setFunctionalTests] = useState<FunctionalTestsPayload>({});
  const [symptoms, setSymptoms] = useState<Record<string, SymptomRecord>>({});

  // Goals
  const [targetGoal, setTargetGoal] = useState('POSTURE_ALIGNMENT');
  const [customGoalOutcome, setCustomGoalOutcome] = useState('');
  const [targetWeightKg, setTargetWeightKg] = useState<number | null>(null);
  const [targetMetric, setTargetMetric] = useState('');
  const [baselineValue, setBaselineValue] = useState<number | null>(null);
  const [targetValue, setTargetValue] = useState<number | null>(null);
  const [targetUnit, setTargetUnit] = useState('');
  const [durationWeeks, setDurationWeeks] = useState<number>(12);
  const [weeklyFrequency, setWeeklyFrequency] = useState<number>(3);
  const [perceivedBarrier, setPerceivedBarrier] = useState('');
  const [confidenceScore, setConfidenceScore] = useState<number>(8);

  // Consents & Sign-off
  const [consentBody, setConsentBody] = useState(false);

  // Phase 2: Nutrition Intake State
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>('NON_VEGETARIAN');
  const [allergiesStatus, setAllergiesStatus] = useState<AllergiesStatus>('UNKNOWN');
  const [foodAllergiesText, setFoodAllergiesText] = useState('');
  const [foodsToAvoid, setFoodsToAvoid] = useState('');
  const [mealTimingNotes, setMealTimingNotes] = useState('');

  // Phase 3: Motivational Discovery & Objection Guide
  const [motivationWhy, setMotivationWhy] = useState('');
  const [pastAttemptsSummary, setPastAttemptsSummary] = useState('');
  const [readinessStage, setReadinessStage] = useState<ReadinessStage | ''>('');
  const [goalDiscovery, setGoalDiscovery] = useState<GoalDiscoveryAnswers>({});
  const [primaryObjection, setPrimaryObjection] = useState<PrimaryObjection>('NONE');
  const [objectionNotes, setObjectionNotes] = useState('');
  const [consentPhotos, setConsentPhotos] = useState(false);
  const [consentAi, setConsentAi] = useState(false);
  const [consentSecondary, setConsentSecondary] = useState(false);

  // Consents are part of the record, not a local preference. Ticking one has to reach the
  // server, otherwise the transformation endpoint keeps refusing against the stored value
  // while the checkbox on screen says otherwise.
  const persistConsents = React.useCallback(
    (overrides: Record<string, boolean> = {}) => {
      if (!activeSession?.id) return;
      const payload = {
        consent_body_measurements: consentBody,
        consent_movement_photos: consentPhotos,
        consent_ai_analysis: consentAi,
        consent_secondary_use: consentSecondary,
        consent_image_generation: consentImageGeneration,
        ...overrides,
      };
      assessmentApi
        .updateAssessment(activeSession.id, payload)
        .then((fresh) => setActiveSession(fresh))
        .catch(() => toast.error('Could not save the consent change.'));
    },
    [activeSession?.id, consentBody, consentPhotos, consentAi, consentSecondary, consentImageGeneration],
  );

  const [memberAcknowledged, setMemberAcknowledged] = useState(false);
  const [coachStrengths, setCoachStrengths] = useState('');
  const [coachAreasToDevelop, setCoachAreasToDevelop] = useState('');
  const [workoutPrescription, setWorkoutPrescription] = useState('');
  const [dietPrescription, setDietPrescription] = useState('');
  const [reassessmentWeeks, setReassessmentWeeks] = useState(6);

  const syncAssessmentToServer = React.useCallback(
    async (extra: Record<string, unknown> = {}) => {
      if (!activeSession?.id) return null;
      try {
        const payload = {
          measured_height_cm: heightCm,
          measured_weight_kg: weightKg,
          waist_circumference_cm: waistCm,
          resting_heart_rate_bpm: restingHr,
          resting_blood_pressure: restingBp,
          functional_tests_payload: functionalTests,
          symptoms_and_safety_events: symptoms,
          target_goal: targetGoal,
          stated_goal_outcome: customGoalOutcome,
          target_weight_kg: targetWeightKg,
          target_metric: targetMetric,
          baseline_value: baselineValue,
          target_value: targetValue,
          target_unit: targetUnit,
          target_timeline_weeks: durationWeeks,
          target_timeline_months: Math.max(1, Math.round(durationWeeks / 4.33)),
          weekly_frequency_days: weeklyFrequency,
          perceived_barrier: perceivedBarrier,
          member_confidence_score: confidenceScore,
          motivation_why: motivationWhy,
          past_attempts_summary: pastAttemptsSummary,
          readiness_stage: readinessStage,
          goal_discovery_answers: goalDiscovery,
          primary_objection: primaryObjection,
          objection_notes: objectionNotes,
          ...extra,
        };
        const fresh = await assessmentApi.updateAssessment(activeSession.id, payload);
        setActiveSession(fresh);
        return fresh;
      } catch (err) {
        // Silently preserve local state so the coach flow is never blocked
        return null;
      }
    },
    [
      activeSession?.id,
      heightCm,
      weightKg,
      waistCm,
      restingHr,
      restingBp,
      functionalTests,
      symptoms,
      targetGoal,
      customGoalOutcome,
      targetWeightKg,
      targetMetric,
      baselineValue,
      targetValue,
      targetUnit,
      durationWeeks,
      weeklyFrequency,
      perceivedBarrier,
      confidenceScore,
      motivationWhy,
      pastAttemptsSummary,
      readinessStage,
      goalDiscovery,
      primaryObjection,
      objectionNotes,
    ],
  );

  // Auto-sync pending tests to backend if activeSession exists but capability_matrix is unassessed
  useEffect(() => {
    if (
      activeSession?.id &&
      (currentStep === 'review' || currentStep === 'tv_display') &&
      functionalTests &&
      Object.keys(functionalTests).length > 0
    ) {
      const matrix = activeSession.capability_matrix || {};
      const isUnassessed =
        Object.keys(matrix).length === 0 ||
        Object.values(matrix).every((v) => !v || v === 'Not assessed');
      if (isUnassessed) {
        syncAssessmentToServer();
      }
    }
  }, [currentStep, activeSession?.id, activeSession?.capability_matrix, functionalTests, syncAssessmentToServer]);

  const registerLeadMutation = useMutation({
    mutationFn: () =>
      assessmentApi.registerLead({
        full_name: memberName.trim(),
        phone: memberPhone.trim(),
        ...(manualEmail.trim() ? { email: manualEmail.trim() } : {}),
        ...(manualGender ? { gender: manualGender } : {}),
        ...(manualDob ? { date_of_birth: manualDob } : {}),
        ...(userNotes.trim() ? { notes: userNotes.trim() } : {}),
      }),
    onSuccess: (lead) => {
      setLeadId(lead.lead_id);
      if (lead.converted_user_profile_id) {
        setSelectedMember({
          user_profile_id: lead.converted_user_profile_id,
          name: lead.name,
          phone: lead.phone,
          ...(lead.branch_id ? { branch_id: lead.branch_id } : {}),
          ...(lead.date_of_birth ? { date_of_birth: lead.date_of_birth } : {}),
          ...(lead.gender ? { gender: lead.gender } : {}),
        });
        setManualEntry(false);
      }
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead created in CRM.');
      setCurrentStep('safety_gate');
    },
    onError: (err: unknown) => {
      toast.error(extractApiError(err, 'Could not register lead. Please check name and phone.'));
    },
  });

  const startSessionMutation = useMutation({
    mutationFn: () => assessmentApi.startAssessment({
      member_name: selectedMember?.name || memberName,
      member_phone: selectedMember?.phone || memberPhone,
      ...(selectedMember?.user_profile_id ? { user_profile_id: selectedMember.user_profile_id } : {}),
      ...(leadId ? { lead_id: leadId } : {}),
      ...(selectedMember?.branch_id ? { branch_id: selectedMember.branch_id } : {}),
      ...((selectedMember?.date_of_birth || manualDob) ? { member_date_of_birth: selectedMember?.date_of_birth || manualDob } : {}),
      ...((selectedMember?.gender || manualGender) ? { member_sex: normalizeSex(selectedMember?.gender || manualGender) } : {}),
      assessment_type: assessmentType,
      training_experience: trainingExperience, current_activity_level: activityLevel,
      preferred_training_style: preferredStyle, target_goal: targetGoal, stated_goal_outcome: customGoalOutcome,
      target_weight_kg: targetWeightKg, target_metric: targetMetric, baseline_value: baselineValue,
      target_value: targetValue, target_unit: targetUnit,
      target_timeline_weeks: durationWeeks, target_timeline_months: Math.max(1, Math.round(durationWeeks / 4.33)),
      weekly_frequency_days: weeklyFrequency, perceived_barrier: perceivedBarrier,
      member_confidence_score: confidenceScore, user_notes: userNotes, health_screening: screeningAnswers,
      screening_outcome: screeningOutcome, screening_coach_notes: screeningCoachNotes, measured_height_cm: heightCm,
      measured_weight_kg: weightKg, waist_circumference_cm: waistCm, resting_heart_rate_bpm: restingHr,
      resting_blood_pressure: restingBp, functional_tests_payload: functionalTests,
      symptoms_and_safety_events: symptoms, consent_body_measurements: consentBody,
      consent_movement_photos: consentPhotos, consent_ai_analysis: consentAi, consent_secondary_use: consentSecondary,
      consent_image_generation: consentImageGeneration,
    }),
    onSuccess: (data) => {
      setActiveSession(data);
      if (data.status === 'DEFERRED' || data.status === 'CANCELLED') {
        toast.error(`Assessment ${data.status}: Physical movement testing halted per Safety Gate.`);
        setCurrentStep('tv_display');
      } else {
        toast.success('Assessment intake initialized.');
        setCurrentStep('vitals');
      }
    },
    onError: (err: unknown) => {
      toast.error(extractApiError(err, 'Failed to initialize assessment session.'));
    },
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      if (!activeSession) throw new Error('No active session.');
      await syncAssessmentToServer();
      return assessmentApi.approveAndSend(activeSession.id, {
        coach_notes: `${coachStrengths} | ${coachAreasToDevelop}`.trim(),
        workout_prescription: workoutPrescription,
        diet_prescription: activeSession.diet_prescription || dietPrescription,
        reassessment_interval_weeks: reassessmentWeeks,
        member_acknowledgement_name: memberAcknowledgementName,
        coach_sign_off_name: coachSignOffName,
        agreed_first_milestone: agreedFirstMilestone,
        ...(goalReviewDate ? { goal_review_date: goalReviewDate } : {}),
      });
    },
    onSuccess: (data) => {
      setActiveSession(data);
      queryClient.invalidateQueries({ queryKey: ['assessments'] });
      clearAssessmentDraft();
      toast.success('Assessment approved. Studio TV display unlocked.');
      setCurrentStep('tv_display');
    },
    onError: (err: unknown) => {
      // Surface the server's real reason. Admin, trainer and staff are all allowed to approve
      // (only members are blocked), so a blanket "staff role required" was misleading and hid
      // the actual cause (usually a missing required field).
      toast.error(extractApiError(err, 'Approval failed. Please check the required fields and try again.'));
    },
  });

  const resetAll = () => {
    clearAssessmentDraft();
    setResumableDraft(null);
    setActiveSession(null); setCurrentStep('intake'); setSelectedMember(null); setManualEntry(false);
    setLeadId(null); setManualEmail(''); setManualGender(''); setManualDob('');
    setMemberName(''); setMemberPhone('+91');
    setHeightCm(null); setWeightKg(null); setWaistCm(null); setRestingHr(null); setRestingBp('');
    setTargetWeightKg(null); setTargetMetric(''); setBaselineValue(null); setTargetValue(null); setTargetUnit('');
    setMedicalClearanceReason(''); setMedicalClearanceFile(null); setMedicalClearanceDocUrl(null);
    setFunctionalTests({}); setSymptoms({}); setConsentBody(false); setConsentPhotos(false);
    setConsentAi(false); setConsentSecondary(false);
  };

  // A saved draft is OFFERED as an explicit "Resume", never auto-filled — otherwise opening
  // "New Assessment" would show the last member's data. A remount cannot tell "new" from
  // "returned after a refresh", so we always ask rather than guess.
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [resumableDraft, setResumableDraft] = useState<AssessmentDraft | null>(null);

  const applyDraft = (d: AssessmentDraft) => {
        if (d.currentStep) setCurrentStep(d.currentStep);
        if (d.activeSession) setActiveSession(d.activeSession);
        if (d.selectedMember) setSelectedMember(d.selectedMember);
        if (d.manualEntry != null) setManualEntry(d.manualEntry);
        if (d.leadId != null) setLeadId(d.leadId);
        if (d.manualEmail != null) setManualEmail(d.manualEmail);
        if (d.manualGender != null) setManualGender(d.manualGender);
        if (d.manualDob != null) setManualDob(d.manualDob);
        if (d.memberName != null) setMemberName(d.memberName);
        if (d.memberPhone != null) setMemberPhone(d.memberPhone);
        if (d.assessmentType) setAssessmentType(d.assessmentType);
        if (d.trainingExperience) setTrainingExperience(d.trainingExperience);
        if (d.activityLevel) setActivityLevel(d.activityLevel);
        if (d.preferredStyle) setPreferredStyle(d.preferredStyle);
        if (d.userNotes != null) setUserNotes(d.userNotes);
        if (d.screeningAnswers) setScreeningAnswers(d.screeningAnswers);
        if (d.screeningOutcome) setScreeningOutcome(d.screeningOutcome);
        if (d.screeningCoachNotes != null) setScreeningCoachNotes(d.screeningCoachNotes);
        if (d.heightCm !== undefined) setHeightCm(d.heightCm);
        if (d.weightKg !== undefined) setWeightKg(d.weightKg);
        if (d.waistCm !== undefined) setWaistCm(d.waistCm);
        if (d.restingHr !== undefined) setRestingHr(d.restingHr);
        if (d.targetWeightKg !== undefined) setTargetWeightKg(d.targetWeightKg ?? null);
        if (d.targetMetric != null) setTargetMetric(d.targetMetric);
        if (d.baselineValue !== undefined) setBaselineValue(d.baselineValue ?? null);
        if (d.targetValue !== undefined) setTargetValue(d.targetValue ?? null);
        if (d.targetUnit != null) setTargetUnit(d.targetUnit);
        if (d.restingBp != null) setRestingBp(d.restingBp);
        if (d.provenance) setProvenance(d.provenance);
        if (d.functionalTests) setFunctionalTests(d.functionalTests);
        if (d.symptoms) setSymptoms(d.symptoms);
        if (d.targetGoal) setTargetGoal(d.targetGoal);
        if (d.customGoalOutcome != null) setCustomGoalOutcome(d.customGoalOutcome);
        if (d.durationWeeks != null) setDurationWeeks(d.durationWeeks);
        if (d.weeklyFrequency != null) setWeeklyFrequency(d.weeklyFrequency);
        if (d.perceivedBarrier != null) setPerceivedBarrier(d.perceivedBarrier);
        if (d.confidenceScore != null) setConfidenceScore(d.confidenceScore);
        if (d.consentBody != null) setConsentBody(d.consentBody);
        if (d.consentPhotos != null) setConsentPhotos(d.consentPhotos);
        if (d.consentAi != null) setConsentAi(d.consentAi);
        if (d.consentSecondary != null) setConsentSecondary(d.consentSecondary);
        if (d.consentImageGeneration != null) setConsentImageGeneration(d.consentImageGeneration);
        if (d.memberAcknowledged != null) setMemberAcknowledged(d.memberAcknowledged);
        if (d.memberAcknowledgementName != null) setMemberAcknowledgementName(d.memberAcknowledgementName);
        if (d.coachSignOffName != null) setCoachSignOffName(d.coachSignOffName);
        if (d.agreedFirstMilestone != null) setAgreedFirstMilestone(d.agreedFirstMilestone);
        if (d.goalReviewDate != null) setGoalReviewDate(d.goalReviewDate);
        if (d.coachStrengths != null) setCoachStrengths(d.coachStrengths);
        if (d.coachAreasToDevelop != null) setCoachAreasToDevelop(d.coachAreasToDevelop);
        if (d.workoutPrescription != null) setWorkoutPrescription(d.workoutPrescription);
        if (d.dietPrescription != null) setDietPrescription(d.dietPrescription);
        if (d.reassessmentWeeks != null) setReassessmentWeeks(d.reassessmentWeeks);
  };

  // Opening an existing assessment from the register: load it and attach to it, so continuing
  // UPDATES that row instead of creating a brand-new one each time (which produced duplicate
  // draft rows). Loaded once per resumeId.
  const { data: resumeData, isError: resumeLoadError } = useQuery({
    queryKey: ['assessment-resume', resumeId],
    queryFn: () => assessmentApi.getAssessment(resumeId as string),
    enabled: !!resumeId,
    staleTime: 60 * 1000,
    retry: false,
  });
  useEffect(() => {
    if (resumeId && resumeLoadError) {
      toast.error('This assessment could not be opened — it may have been removed. Start a new assessment or pick another from the list.');
    }
  }, [resumeId, resumeLoadError]);
  const [resumeApplied, setResumeApplied] = useState(false);
  useEffect(() => {
    if (!resumeId || !resumeData || resumeApplied) return;
    const a = resumeData;
    setActiveSession(a);
    if (a.member_name) setMemberName(a.member_name);
    if (a.member_phone) setMemberPhone(a.member_phone);
    if (a.user_profile_id) {
      setSelectedMember({ user_profile_id: a.user_profile_id, name: a.member_name || '', phone: a.member_phone || '' });
    }
    if (a.assessment_type) setAssessmentType(a.assessment_type);
    if (a.target_goal) setTargetGoal(a.target_goal);
    if (a.stated_goal_outcome != null) setCustomGoalOutcome(a.stated_goal_outcome);
    if (a.target_weight_kg !== undefined) setTargetWeightKg(a.target_weight_kg ?? null);
    if (a.target_metric != null) setTargetMetric(a.target_metric);
    if (a.baseline_value !== undefined) setBaselineValue(a.baseline_value ?? null);
    if (a.target_value !== undefined) setTargetValue(a.target_value ?? null);
    if (a.target_unit != null) setTargetUnit(a.target_unit);
    if (a.consent_body_measurements != null) setConsentBody(a.consent_body_measurements);
    if (a.consent_movement_photos != null) setConsentPhotos(a.consent_movement_photos);
    if (a.consent_ai_analysis != null) setConsentAi(a.consent_ai_analysis);
    if (a.consent_secondary_use != null) setConsentSecondary(a.consent_secondary_use);
    if (a.consent_image_generation != null) setConsentImageGeneration(a.consent_image_generation);
    if (a.measured_height_cm != null) setHeightCm(a.measured_height_cm);
    if (a.measured_weight_kg != null) setWeightKg(a.measured_weight_kg);
    if (a.waist_circumference_cm != null) setWaistCm(a.waist_circumference_cm);
    if (a.resting_heart_rate_bpm != null) setRestingHr(a.resting_heart_rate_bpm);
    if (a.resting_blood_pressure) setRestingBp(a.resting_blood_pressure);
    if (a.screening_outcome) setScreeningOutcome(a.screening_outcome);
    if (a.screening_coach_notes != null) setScreeningCoachNotes(a.screening_coach_notes);
    if (a.medical_clearance_reason != null) setMedicalClearanceReason(a.medical_clearance_reason);
    setMedicalClearanceDocUrl(a.medical_clearance_document_url ?? null);
    setMedicalClearanceFile(null);
    if (a.health_screening) setScreeningAnswers(a.health_screening);
    if (a.dietary_preference) setDietaryPreference(a.dietary_preference);
    if (a.allergies_status) setAllergiesStatus(a.allergies_status);
    if (Array.isArray(a.food_allergies)) setFoodAllergiesText(a.food_allergies.join(', '));
    if (a.foods_to_avoid != null) setFoodsToAvoid(a.foods_to_avoid);
    if (a.meal_timing_notes != null) setMealTimingNotes(a.meal_timing_notes);
    if (a.motivation_why != null) setMotivationWhy(a.motivation_why);
    if (a.past_attempts_summary != null) setPastAttemptsSummary(a.past_attempts_summary);
    if (a.readiness_stage != null) setReadinessStage(a.readiness_stage);
    if (a.goal_discovery_answers) setGoalDiscovery(a.goal_discovery_answers);
    if (a.primary_objection) setPrimaryObjection(a.primary_objection);
    if (a.objection_notes != null) setObjectionNotes(a.objection_notes);
    const st = a.status;
    setCurrentStep(
      st === 'APPROVED' || st === 'CANCELLED' ? 'tv_display'
        : st === 'DEFERRED' ? 'safety_gate'
        : st === 'PENDING_REVIEW' ? 'review'
        : 'vitals',
    );
    clearAssessmentDraft();
    setResumeApplied(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resumeId, resumeData, resumeApplied]);

  useEffect(() => {
    // When opening a specific assessment, ignore any stale local form draft.
    if (resumeId) { setDraftHydrated(true); return; }
    try {
      const raw = localStorage.getItem(ASSESSMENT_DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        const meaningful = !!d && (d.selectedMember || d.activeSession || d.memberName
          || (d.currentStep && d.currentStep !== 'intake'));
        if (meaningful) setResumableDraft(d);
        else clearAssessmentDraft();
      }
    } catch { clearAssessmentDraft(); }
    setDraftHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResumeDraft = () => { if (resumableDraft) applyDraft(resumableDraft); setResumableDraft(null); };
  const handleDiscardDraft = () => { clearAssessmentDraft(); setResumableDraft(null); };

  useEffect(() => {
    if (!draftHydrated || resumableDraft) return;
    try {
      localStorage.setItem(ASSESSMENT_DRAFT_KEY, JSON.stringify({
        currentStep, activeSession, selectedMember, manualEntry, leadId, manualEmail, manualGender, manualDob,
        memberName, memberPhone,
        assessmentType, trainingExperience, activityLevel, preferredStyle, userNotes,
        screeningAnswers, screeningOutcome, screeningCoachNotes,
        heightCm, weightKg, waistCm, restingHr, restingBp, provenance,
        functionalTests, symptoms,
        targetGoal, customGoalOutcome, targetWeightKg, targetMetric, baselineValue, targetValue, targetUnit,
        durationWeeks, weeklyFrequency, perceivedBarrier, confidenceScore,
        consentBody, consentPhotos, consentAi, consentSecondary, consentImageGeneration,
        memberAcknowledged, memberAcknowledgementName, coachSignOffName, agreedFirstMilestone,
        goalReviewDate, coachStrengths, coachAreasToDevelop, workoutPrescription, dietPrescription,
        reassessmentWeeks,
      }));
    } catch { /* storage full/unavailable: progress simply is not persisted */ }
  });

  const stepsList: Array<{ id: AssessmentStep; label: string }> = [
    { id: 'intake', label: '1. Intake' }, { id: 'safety_gate', label: '2. Safety Gate' },
    { id: 'vitals', label: '3. Vitals' }, { id: 'movement', label: '4. Movement' },
    { id: 'goals', label: '5. Goals' }, { id: 'review', label: '6. Sign-Off' },
    { id: 'tv_display', label: '7. Studio TV' },
  ];

  return (
    <>
        {resumableDraft && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5">
            <p className="text-xs text-foreground">
              Unfinished assessment
              {resumableDraft.selectedMember?.name
                ? ` — ${resumableDraft.selectedMember.name}`
                : resumableDraft.memberName
                ? ` — ${resumableDraft.memberName}`
                : ''}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResumeDraft}
                className="text-xs font-semibold px-3 py-1 rounded-lg bg-amber-500 text-foreground"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="text-xs font-semibold px-3 py-1 rounded-lg text-muted-foreground hover:text-foreground"
              >
                Discard
              </button>
            </div>
          </div>
        )}
        <div className="mb-8">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-border">
            {stepsList.map((s, i) => {
              const activeIdx = stepsList.findIndex((x) => x.id === currentStep);
              const done = i < activeIdx;
              const active = s.id === currentStep;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentStep(s.id)}
                  className={`flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap px-3 py-1.5 rounded-lg transition-all ${
                    active
                      ? 'bg-amber-500 text-foreground shadow-sm'
                      : done
                      ? 'text-emerald-600 dark:text-emerald-400 hover:bg-card'
                      : 'text-muted-foreground hover:text-foreground hover:bg-card'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] ${
                      active ? 'bg-foreground/15' : done ? 'bg-emerald-500/15' : 'bg-muted'
                    }`}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <span>{s.label.replace(/^\d+\.\s*/, '')}</span>
                </button>
              );
            })}
          </div>
        </div>

        {currentStep === 'intake' && (
          <AssessmentIntakeStep
            selectedMember={selectedMember} onSelectMember={handleSelectMember}
            manualEntry={manualEntry} setManualEntry={setManualEntry}
            memberName={memberName} setMemberName={setMemberName} memberPhone={memberPhone} setMemberPhone={setMemberPhone}
            manualEmail={manualEmail} setManualEmail={setManualEmail}
            manualGender={manualGender} setManualGender={setManualGender}
            manualDob={manualDob} setManualDob={setManualDob}
            leadId={leadId}
            isSubmittingLead={registerLeadMutation.isPending}
            assessmentType={assessmentType} setAssessmentType={setAssessmentType}
            hasCompletedInitialBaseline={hasCompletedInitialBaseline}
            checkingInitialBaseline={checkingInitialBaseline && Boolean(selectedMember?.user_profile_id && !manualEntry && !activeSession?.id)}
            trainingExperience={trainingExperience}
            setTrainingExperience={setTrainingExperience} activityLevel={activityLevel} setActivityLevel={setActivityLevel}
            preferredStyle={preferredStyle} setPreferredStyle={setPreferredStyle} userNotes={userNotes} setUserNotes={setUserNotes}
            onNext={() => {
              if (manualEntry && !leadId && !activeSession?.id) {
                registerLeadMutation.mutate();
              } else {
                setCurrentStep('safety_gate');
              }
            }}
          />
        )}
        {currentStep === 'safety_gate' && (
          <AssessmentSafetyGateStep
            screeningAnswers={screeningAnswers} setScreeningAnswers={setScreeningAnswers}
            screeningOutcome={screeningOutcome} setScreeningOutcome={setScreeningOutcome}
            screeningCoachNotes={screeningCoachNotes} setScreeningCoachNotes={setScreeningCoachNotes}
            sessionStatus={activeSession?.status}
            medicalClearanceReason={medicalClearanceReason}
            setMedicalClearanceReason={setMedicalClearanceReason}
            medicalClearanceFile={medicalClearanceFile}
            setMedicalClearanceFile={setMedicalClearanceFile}
            medicalClearanceDocUrl={medicalClearanceDocUrl}
            isSaving={isUpdatingSafetyGate}
            onPrev={() => setCurrentStep('intake')}
            onNext={async () => {
              // The record is created once screening is done, whatever the outcome. It used
              // to be created only when screening deferred or stopped, so on the normal
              // cleared path there was no assessment to attach anything to: captures could
              // not upload and the body scan could never run.
              if (activeSession) {
                const halted = screeningOutcome === 'DEFER_MEDICAL_CLEARANCE'
                  || screeningOutcome === 'STOPPED_SAFETY_CONCERNS';
                const wasHalted = activeSession.status === 'DEFERRED' || activeSession.status === 'CANCELLED';
                setIsUpdatingSafetyGate(true);
                try {
                  let payload: Parameters<typeof assessmentApi.updateAssessment>[1];
                  if (medicalClearanceFile) {
                    const fd = new FormData();
                    fd.append('health_screening', JSON.stringify(screeningAnswers));
                    fd.append('screening_outcome', screeningOutcome);
                    fd.append('screening_coach_notes', screeningCoachNotes);
                    fd.append('medical_clearance_reason', medicalClearanceReason.trim());
                    fd.append('medical_clearance_document', medicalClearanceFile);
                    payload = fd;
                  } else {
                    payload = {
                      health_screening: screeningAnswers,
                      screening_outcome: screeningOutcome,
                      screening_coach_notes: screeningCoachNotes,
                      ...(medicalClearanceReason.trim()
                        ? { medical_clearance_reason: medicalClearanceReason.trim() }
                        : {}),
                    };
                  }
                  const fresh = await assessmentApi.updateAssessment(activeSession.id, payload);
                  setActiveSession(fresh);
                  setMedicalClearanceDocUrl(fresh.medical_clearance_document_url ?? null);
                  setMedicalClearanceFile(null);
                  queryClient.invalidateQueries({ queryKey: ['assessments'] });
                  if (wasHalted && !halted) {
                    toast.success('Medical clearance recorded. Assessment reopened for physical testing.');
                  }
                  setCurrentStep(halted ? 'tv_display' : 'vitals');
                } catch (err: unknown) {
                  toast.error(extractApiError(err, 'Could not update safety gate clearance.'));
                } finally {
                  setIsUpdatingSafetyGate(false);
                }
              } else {
                startSessionMutation.mutate();
              }
            }}
          />
        )}
        {currentStep === 'vitals' && (
          <AssessmentVitalsStep
            assessmentId={activeSession?.id ?? null}
            heightCm={heightCm} setHeightCm={setHeightCm} weightKg={weightKg} setWeightKg={setWeightKg}
            waistCm={waistCm} setWaistCm={setWaistCm} restingHr={restingHr} setRestingHr={setRestingHr}
            restingBp={restingBp} setRestingBp={setRestingBp} provenance={provenance} setProvenance={setProvenance}
            onPrev={() => setCurrentStep('safety_gate')}
            onNext={() => {
              syncAssessmentToServer();
              setCurrentStep('movement');
            }}
          />
        )}
        {currentStep === 'movement' && (
          <AssessmentMovementStep
            tests={functionalTests} setTests={setFunctionalTests} symptoms={symptoms} setSymptoms={setSymptoms}
            onPrev={() => setCurrentStep('vitals')}
            onNext={() => {
              syncAssessmentToServer();
              setCurrentStep('goals');
            }}
          />
        )}
        {currentStep === 'goals' && (
          <AssessmentGoalsStep
            targetGoal={targetGoal} setTargetGoal={setTargetGoal} customGoalOutcome={customGoalOutcome}
            setCustomGoalOutcome={setCustomGoalOutcome} durationWeeks={durationWeeks} setDurationWeeks={setDurationWeeks}
            weeklyFrequency={weeklyFrequency} setWeeklyFrequency={setWeeklyFrequency} perceivedBarrier={perceivedBarrier}
            setPerceivedBarrier={setPerceivedBarrier} confidenceScore={confidenceScore} setConfidenceScore={setConfidenceScore}
            motivationWhy={motivationWhy} setMotivationWhy={setMotivationWhy}
            pastAttemptsSummary={pastAttemptsSummary} setPastAttemptsSummary={setPastAttemptsSummary}
            readinessStage={readinessStage} setReadinessStage={setReadinessStage}
            goalDiscovery={goalDiscovery} setGoalDiscovery={setGoalDiscovery}
            weightKg={weightKg} heightCm={heightCm} waistCm={waistCm}
            activityLevel={activityLevel}
            memberSex={normalizeSex(selectedMember?.gender || manualGender)}
            screeningOutcome={screeningOutcome}
            healthScreening={screeningAnswers}
            targetWeightKg={targetWeightKg} setTargetWeightKg={setTargetWeightKg}
            targetMetric={targetMetric} setTargetMetric={setTargetMetric}
            baselineValue={baselineValue} setBaselineValue={setBaselineValue}
            targetValue={targetValue} setTargetValue={setTargetValue}
            targetUnit={targetUnit} setTargetUnit={setTargetUnit}
            onPrev={() => setCurrentStep('movement')}
            onNext={async () => {
              if (!activeSession) {
                startSessionMutation.mutate();
              } else {
                await syncAssessmentToServer();
              }
              setCurrentStep('review');
            }}
          />
        )}
        {currentStep === 'review' && (
          <AssessmentReviewSignOffStep
            session={activeSession}
            consentBody={consentBody} setConsentBody={setConsentBody} consentPhotos={consentPhotos} setConsentPhotos={setConsentPhotos}
            consentAi={consentAi} setConsentAi={setConsentAi}
            reassessmentWeeks={reassessmentWeeks} setReassessmentWeeks={setReassessmentWeeks}
            consentImageGeneration={consentImageGeneration}
            setConsentImageGeneration={(v: boolean) => { setConsentImageGeneration(v); persistConsents({ consent_image_generation: v }); }}
            memberAcknowledgementName={memberAcknowledgementName} setMemberAcknowledgementName={setMemberAcknowledgementName}
            coachSignOffName={coachSignOffName} setCoachSignOffName={setCoachSignOffName}
            dietaryPreference={dietaryPreference} setDietaryPreference={setDietaryPreference}
            allergiesStatus={allergiesStatus} setAllergiesStatus={setAllergiesStatus}
            foodAllergiesText={foodAllergiesText} setFoodAllergiesText={setFoodAllergiesText}
            foodsToAvoid={foodsToAvoid} setFoodsToAvoid={setFoodsToAvoid}
            mealTimingNotes={mealTimingNotes} setMealTimingNotes={setMealTimingNotes}
            onSessionUpdated={setActiveSession}
            isApproving={approveMutation.isPending} onApproveAndSignOff={() => approveMutation.mutate()} onPrev={() => setCurrentStep('goals')}
          />
        )}
        {currentStep === 'tv_display' && (
          <AssessmentTvDisplayStep
            session={activeSession}
            consentImageGeneration={consentImageGeneration}
            onNewSession={resetAll}
            onReturnToSafetyGate={() => setCurrentStep('safety_gate')}
          />
        )}
    </>
  );
};
