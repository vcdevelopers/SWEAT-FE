import { api } from '../client';

export type ProvenanceTag = 'MEASURED' | 'CALCULATED' | 'ESTIMATED' | 'MEMBER_REPORTED' | 'UNAVAILABLE';

export interface HealthScreeningData {
  heart_condition: boolean;
  chest_pain_activity: boolean;
  chest_pain_rest: boolean;
  dizziness_loss_of_balance: boolean;
  bone_joint_problem: boolean;
  blood_pressure_medication: boolean;
  unexplained_shortness_of_breath: boolean;
  recent_surgery_injury: boolean;
  pregnancy_or_postpartum: boolean;
  other_medical_condition: boolean;
  details?: Record<string, string>;
}

export interface VitalsData {
  height_cm?: number | null;
  weight_kg?: number | null;
  waist_cm?: number | null;
  resting_hr?: number | null;
  resting_bp?: string;
  bmi?: number | null;
  rmr_kcal?: number | null;
  tdee_kcal?: number | null;
  daily_calorie_target?: number | null;
  macros?: {
    protein_g?: number;
    carbs_g?: number;
    fat_g?: number;
    fiber_g?: number;
    hydration_liters?: number;
    meal_guidance?: string;
  };
  provenance?: Record<string, ProvenanceTag>;
  disclaimers?: {
    bmi?: string;
    rmr?: string;
  };
}

export interface FunctionalTestItem {
  // Balance is timed per side and records whether support was used; the capability
  // evaluator reads these exact names.
  single_leg_left_sec?: number | null;
  single_leg_right_sec?: number | null;
  support_used?: string;
  protocol_version?: string;
  test_name?: string;
  variation?: string;
  reps?: number | null;
  load_kg?: number | null;
  hold_seconds?: number | null;
  movement_quality?: string;
  status?: 'VALID' | 'MODIFIED' | 'INCOMPLETE' | 'NOT_ASSESSED';
  symptoms?: string;
}

/** Section 4: how the member moves before any test is scored. */
export interface WarmUpObservation {
  walking?: string;
  sit_to_stand?: string;
  squat_pattern?: string;
  overhead_reach?: string;
  step_up?: string;
  warm_up_minutes?: number | null;
  symptoms?: string;
  status?: TestResultStatus;
}

/** Section 9. Screens are judgements; the two distances are optional measurements. */
export interface MobilityTests {
  shoulder_mobility?: string;
  ankle_knee_to_wall?: string;
  hamstring_reach?: string;
  overhead_reach?: string;
  squat_pattern?: string;
  ankle_left_cm?: number | null;
  ankle_right_cm?: number | null;
  sit_and_reach_cm?: number | null;
  symptoms?: string;
  protocol_version?: string;
  status?: TestResultStatus;
}

/** Section 10. A cardio result only means something beside the protocol that produced it. */
export interface CardiovascularTest {
  protocol?: string;
  duration_minutes?: number | null;
  speed_kmh?: number | null;
  incline_pct?: number | null;
  distance_m?: number | null;
  repetitions?: number | null;
  hr_before_bpm?: number | null;
  hr_after_bpm?: number | null;
  recovery_hr_bpm?: number | null;
  perceived_exertion?: number | null;
  talk_test?: string;
  stopping_reason?: string;
  symptoms?: string;
  protocol_version?: string;
  status?: TestResultStatus;
}

/** One input on a catalogue test. Drives a tablet form, so the kinds are deliberately few. */
/** One generated milestone, with the verification that let it be shown. */
export interface TimelineCheckpoint {
  id: string;
  order: number;
  offset_days: number;
  label: string;
}

export interface TimelineEstimate {
  status?: 'ESTIMATED' | 'INSUFFICIENT_DATA' | 'ALREADY_ACHIEVED' | 'REVIEW_REQUIRED';
  is_estimate: boolean;
  basis: string;
  estimation_method?: string | null;
  goal: string;
  goal_metric?: string;
  weeks_low: number | null;
  weeks_high: number | null;
  days_low: number | null;
  days_high: number | null;
  planning_duration_days: number | null;
  estimated_days_display: string | null;
  illustrative_range_display?: string | null;
  planned_deficit_kcal?: number | null;
  committed_weeks?: number | null;
  assumptions: string[];
  missing_inputs?: string[];
  limitations?: string[];
  warnings?: string[];
  milestones: TimelineCheckpoint[];
  calculation_version?: string;
  disclosure: string;
  driver?: string;
  change_required?: number;
  unit?: string;
}

export type TransformationStatus =
  | 'NOT_REQUESTED'
  | 'NOT_GENERATED'
  | 'QUEUED'
  | 'GENERATING'
  | 'PROCESSING'
  | 'REVIEW_REQUIRED'
  | 'APPROVED'
  | 'COMPLETED'
  | 'PARTIAL'
  | 'FAILED'
  | 'STALE'
  | 'REFUSED_NO_CONSENT';

export interface TransformationMilestone {
  id?: string;
  order?: number;
  offset_days?: number;
  label?: string;
  title?: string;
  visual_stage?: 'EARLY' | 'DEVELOPING' | 'TARGET' | string;
  goal?: string;
  training_focus?: string[];
  image_type?: string;
  is_prediction?: boolean;
  badge_label?: string;
  attempt?: number;
  attempts_used?: number;
  url: string;
  waist_reduction_pct?: number;
  review_status?: string;
  verification?: {
    accepted: boolean;
    worst_joint?: string;
    worst_drift_ratio?: number;
    threshold?: number;
    requires_human_review?: boolean;
  };
}

export interface TransformationPreview {
  status: TransformationStatus;
  baseline_url?: string | null;
  generated_at?: string | null;
  reviewed_at?: string | null;
  renderer?: string;
  provider?: string;
  model?: string;
  prompt_version?: string;
  source_hash?: string;
  generation_request_id?: string;
  generation_attempt?: number;
  expected_milestones?: number;
  total_cost_usd?: number;
  milestone_progress?: Record<string, { status: string; attempts?: number; error?: string }>;
  review_status?: string;
  is_generative?: boolean;
  cost_per_image_usd?: number;
  is_simulation?: boolean;
  cached?: boolean;
  disclosure?: string;
  disclaimer?: string;
  accepted_count?: number;
  planning_duration_days?: number;
  milestones?: Record<string, TransformationMilestone>;
  rejected?: Record<string, string>;
  sequence_review_warning?: string;
  review_checklist?: string[];
  sequence_validation?: {
    status?: string;
    passed?: boolean;
    warnings?: Array<{ milestone_id: string; from_id?: string; classification: string; reason: string }>;
  };
  error?: string;
  projection?: TransformationProjection;
}

export interface ProjectionMetric {
  current: number;
  target: number;
  unit: string;
  months?: Record<string, number>;
}

export interface TransformationProjection {
  goal?: string;
  waist?: ProjectionMetric;
  weight?: ProjectionMetric;
  body_fat?: ProjectionMetric;
}

export interface AssessmentTestField {
  key: string;
  label: string;
  type: 'number' | 'seconds' | 'select' | 'text' | 'bool';
  options?: string[];
  placeholder?: string;
  default?: string;
}

/** A test the battery can run, as served by the catalogue. */
export interface AssessmentTestDefinition {
  code: string;
  domain: string;
  name: string;
  section: string;
  difficulty: 'accessible' | 'scaled' | 'advanced';
  variations?: string[];
  fields: AssessmentTestField[];
  note?: string;
}

export interface AssessmentTestDomain {
  key: string;
  label: string;
  optional: boolean;
  tests: AssessmentTestDefinition[];
}

export interface AssessmentTestLibrary {
  protocol_version: string;
  status_options: string[];
  domains: AssessmentTestDomain[];
}

export type TestResultStatus = 'VALID' | 'MODIFIED' | 'INCOMPLETE' | 'NOT_ASSESSED';

export interface FunctionalTestsPayload {
  warm_up_observation?: WarmUpObservation;
  lower_body?: FunctionalTestItem | { assessed_tests?: FunctionalTestItem[] };
  upper_body?: FunctionalTestItem | { assessed_tests?: FunctionalTestItem[] };
  core?: FunctionalTestItem | { assessed_tests?: FunctionalTestItem[] };
  balance?: FunctionalTestItem | { assessed_tests?: FunctionalTestItem[] };
  mobility?: MobilityTests;
  cardiovascular?: CardiovascularTest;
}

export interface CapabilityMatrix {
  lower_body?: string;
  upper_body?: string;
  core?: string;
  balance?: string;
  mobility?: string;
  cardiovascular?: string;
  functional_movement?: string;
}

/** A row in the assessment register. Compact: the full record comes from retrieve. */
export interface AssessmentListRow {
  id: string;
  member_name: string;
  member_phone: string | null;
  member_id: string | null;
  lead_id: string | null;
  assessment_type: string;
  assessment_type_display: string;
  status: 'DRAFT' | 'TESTING' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
  status_display: string;
  screening_outcome: string;
  scan_status: ScanStatus;
  captures_taken: number;
  posture_score: number | null;
  branch: { id: string; name: string } | null;
  conducted_by: string | null;
  recommended_package: string | null;
  reviewed_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AssessmentRegisterSummary {
  total?: number;
  in_progress?: number;
  needs_review?: number;
  approved?: number;
  scan_failed?: number;
}

export interface AssessmentListResponse {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: AssessmentListRow[];
  summary?: AssessmentRegisterSummary;
}

export interface AssessmentListParams {
  page?: number;
  page_size?: number;
  search?: string;
  user_profile_id?: string;
  bucket?: 'needs_review' | 'in_progress' | 'approved';
  status?: string;
  scan_status?: string;
  assessment_type?: string;
  branch_id?: string;
  date_from?: string;
  date_to?: string;
  ordering?: string;
}

/** One view's verdict from the capture quality gate. */
export interface CaptureQualityVerdict {
  usable: boolean;
  reason?: string;
  warnings?: string[];
  person_count?: number;
  frame_coverage?: number;
}

export type ScanStatus =
  | 'NOT_STARTED'
  | 'QUEUED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'PARTIAL'
  | 'FAILED'
  | 'UNAVAILABLE'
  | 'SKIPPED_NO_CONSENT';

/**
 * Result of the four-view body scan.
 *
 * Every posture value is nullable on purpose: null means that angle was not measurable from
 * the captures provided, which is a different statement from a measured zero.
 */
export interface AssessmentScanState {
  assessment_id: string;
  status: ScanStatus;
  is_terminal: boolean;
  provider: string | null;
  model: string | null;
  error: string | null;
  started_at: string | null;
  completed_at: string | null;
  views_submitted: string[];
  views_usable: string[];
  capture_quality: Partial<Record<'front' | 'back' | 'left' | 'right', CaptureQualityVerdict>>;
  warnings: string[];
  per_view: Record<string, Record<string, number>>;
  posture: {
    posture_score: number | null;
    shoulder_tilt_degrees: number | null;
    hip_tilt_degrees: number | null;
    forward_head_angle_degrees: number | null;
    lateral_shift_degrees: number | null;
    breakdown?: {
      score: number;
      method: string;
      scale: string;
      components: Array<{
        metric: string;
        value_degrees: number | null;
        penalty: number;
        status: 'within_tolerance' | 'outside_tolerance' | 'not_assessed';
      }>;
      interpretation_note: string;
    } | null;
  };
  circumference_estimates: {
    method?: string;
    confidence?: 'low' | 'medium' | 'high';
    source?: string;
    assumptions?: string[];
    unavailable_reason?: string;
    values?: Record<string, number>;
  };
  capture_conditions: Record<string, string>;
  measurement_metadata: Record<string, { source: string; method: string; confidence: string; note?: string }>;
}

export interface SymptomRecord {
  symptom_type: string;
  body_location: string;
  severity_scale: number; // 1-10
  stopping_reason?: string;
  timestamp?: string;
}

export interface AssessmentSession {
  id: string;
  pairing_code: string;
  status: 'DRAFT' | 'TESTING' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'DEFERRED' | 'CANCELLED';
  user_profile_id?: string | null;
  member_name: string;
  member_phone: string;
  masked_phone?: string;
  consent_image_generation?: boolean;
  measured_height_cm?: number | null;
  measured_weight_kg?: number | null;
  waist_circumference_cm?: number | null;
  resting_heart_rate_bpm?: number | null;
  resting_blood_pressure?: string | null;
  branch?: string | {
    id: string;
    name: string;
  } | null;
  branch_detail?: {
    id: string;
    name: string;
  } | null;
  previous_assessment?: string | null;

  // Section 1: Profile & Goals
  assessment_type: string;
  training_experience: string;
  current_activity_level: string;
  preferred_training_style: string;
  target_goal: string;
  stated_goal_outcome?: string;
  target_weight_kg?: number | null;
  target_metric?: string;
  baseline_value?: number | null;
  target_value?: number | null;
  target_unit?: string;
  timeline_estimate?: TimelineEstimate | null;
  target_timeline_months: number;
  target_timeline_weeks: number;
  weekly_frequency_days: number;
  perceived_barrier?: string;
  member_confidence_score?: number;
  user_notes?: string;

  // Section 2: Health Screening (PAR-Q)
  health_screening?: HealthScreeningData;
  screening_outcome: string;
  screening_coach_notes?: string;
  medical_clearance_reason?: string;
  medical_clearance_document_url?: string | null;
  medical_clearance_updated_at?: string | null;
  medical_clearance_updated_by_name?: string;

  // Section 3: Vitals & Body Composition
  vitals?: VitalsData;

  // Sections 4-11: Movement Tests & Capability Matrix
  functional_tests?: FunctionalTestsPayload;
  capability_matrix?: CapabilityMatrix;
  symptoms_and_safety_events?: Record<string, SymptomRecord>;

  // Catalog Recommendation
  recommended_package?: {
    id?: string;
    name?: string;
    session_units?: number;
    price?: number;
    reason?: string;
  } | null;
  alternatives?: Array<{
    id: string;
    name: string;
    sessions: number;
    price: number;
  }>;

  // Consents (Section 16 - Default False)
  consent_body_measurements: boolean;
  consent_movement_photos: boolean;
  consent_ai_analysis: boolean;
  consent_secondary_use: boolean;
  consent_notice_version: string;

  // Governance & Sign-Offs
  member_acknowledged_at?: string | null;
  coach_signed_off_at?: string | null;
  coach_signed_off_by?: string | null;
  signed_off_by_name?: string;
  reassessment_due_date?: string | null;

  // Coach Prescriptions
  coach_strengths?: string;
  coach_areas_to_develop?: string;
  workout_prescription?: string;
  diet_prescription?: string;
  reassessment_interval_weeks?: number;

  // Phase 2: Reviewed 15-Day Nutrition Onboarding
  dietary_preference?: DietaryPreference;
  allergies_status?: AllergiesStatus;
  food_allergies?: string[];
  foods_to_avoid?: string;
  meal_timing_notes?: string;
  nutrition_plan_status?: NutritionPlanStatus;
  fifteen_day_nutrition_plan?: FifteenDayNutritionPlan | null;
  nutrition_plan_reviewed_by?: string | null;
  nutrition_plan_reviewed_by_name?: string;
  nutrition_plan_reviewed_at?: string | null;
  nutrition_plan_review_notes?: string;
  nutrition_onboarding_status?: NutritionOnboardingStatus;
  nutrition_onboarding_started_at?: string | null;
  nutrition_onboarding_end_date?: string | null;
  nutrition_onboarding_checkins?: NutritionCheckin[];
  nutrition_followup_opt_in?: boolean;
  nutrition_followup_task_id?: string | null;
  nutrition_consultation_booked?: boolean;
  nutrition_paid_membership?: string | null;

  // Phase 3: Motivational Discovery, Objection Guide & CRM Sales Outcomes
  motivation_why?: string;
  past_attempts_summary?: string;
  readiness_stage?: ReadinessStage | '';
  goal_discovery_answers?: GoalDiscoveryAnswers;
  primary_objection?: PrimaryObjection;
  objection_notes?: string;
  objection_guide?: ObjectionGuideCard[];
  sales_outcome?: SalesOutcome;
  sales_outcome_notes?: string;
  sales_outcome_recorded_by_name?: string;
  sales_outcome_recorded_at?: string | null;
  sales_followup_date?: string | null;
  sales_followup_task_id?: string | null;

  // Phase 4 Enhancement: Commitment Engine
  commitment_status?: CommitmentStatus;
  commitment_summary?: CommitmentSummary | null;
  commitment_reviewed_by_name?: string;
  commitment_reviewed_at?: string | null;

  // R2-R6 Package Recommendation Engine
  package_recommendation_mode?: PackageRecommendationMode;
  package_selected_by_name?: string;
  package_selected_at?: string | null;
  package_selection_reason?: string;

  // Media
  photo_front_url?: string;
  photo_side_url?: string;

  reviewed_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export type PackageRecommendationMode = 'AUTO' | 'MANUAL' | 'NONE';

export interface PackageCoverageSummary {
  access_type: 'UNLIMITED' | 'FIXED_SESSIONS' | 'CREDIT_WALLET' | 'NONE';
  validity_days: number;
  weekly_capacity: string;
  journey_coverage_weeks: number | null;
  supports_weekly_frequency: boolean;
  total_usable_sessions: number | null;
}

export interface PackageRecommendationStaffDetails {
  suitability_score: number;
  score_breakdown: {
    goal_program_alignment: number;
    training_style_compatibility: number;
    session_access_capacity: number;
    coaching_support_compatibility: number;
    duration_suitability: number;
    training_format_compatibility: number;
    affordability_fit: number | null;
  };
}

export interface PackageRecommendationCandidate {
  rank: number;
  category: string;
  package_id: string;
  package_version_id: string;
  name: string;
  program_name: string;
  price: number;
  currency: string;
  price_source: 'branch' | 'organization_default' | string;
  validity_days: number;
  duration_label: string;
  verified_benefits: string[];
  coverage_summary: PackageCoverageSummary;
  reasons: string[];
  limitations: string[];
  staff_details?: PackageRecommendationStaffDetails;
}

export interface PackageRecommendationsResponse {
  schema_version: number;
  scoring_version: string;
  generated_at: string;
  source_hash: string;
  status: 'MATCHED' | 'NO_MATCH';
  recommended_package: string | null;
  recommended_package_version: string | null;
  recommended_program: string | null;
  recommendation_reason: string;
  recommendations: PackageRecommendationCandidate[];
  alternatives: PackageRecommendationCandidate[];
}

export interface SelectPackagePayload {
  mode: PackageRecommendationMode;
  package_id?: string | null;
  selection_reason?: string;
}

export interface ReassessmentComparison {
  has_baseline: boolean;
  current_assessment_id?: string;
  previous_assessment_id?: string;
  previous_date?: string | null;
  current_date?: string | null;
  vitals_comparison: Record<string, { previous?: number | null; current?: number | null; delta?: number | null }>;
  movement_comparisons: Array<{
    domain: string;
    test_title: string;
    previous_variation?: string | null;
    current_variation: string;
    non_equivalent_comparison: boolean;
    comparison_note: string;
    previous_reps?: number | null;
    current_reps?: number | null;
    reps_delta?: number | null;
    previous_load_kg?: number | null;
    current_load_kg?: number | null;
    load_delta?: number | null;
    previous_quality?: string | null;
    current_quality?: string | null;
  }>;
  capability_comparison: Record<string, { previous: string; current: string }>;
}

export interface TestProgressionRecord {
  id: string;
  assessment?: string | null;
  user_profile: string;
  exercise_name: string;
  current_variation: string;
  current_load_kg?: number | null;
  current_assistance?: string;
  current_reps_or_duration?: string;
  movement_quality?: string;
  reported_symptoms?: string;
  next_progression_target?: string;
  progression_criteria?: string;
  review_date?: string | null;
  coach_approved_by?: string | null;
  coach_approved_by_name?: string;
  created_at: string;
  updated_at: string;
}

export type DietaryPreference =
  | 'VEGETARIAN'
  | 'NON_VEGETARIAN'
  | 'VEGAN'
  | 'EGGETARIAN'
  | 'OTHER';

export type AllergiesStatus = 'UNKNOWN' | 'NONE_REPORTED' | 'HAS_ALLERGIES';

export type NutritionPlanStatus =
  | 'NOT_GENERATED'
  | 'DRAFT'
  | 'REVIEW_REQUIRED'
  | 'APPROVED'
  | 'NEEDS_CHANGES';

export type NutritionOnboardingStatus =
  | 'NOT_OFFERED'
  | 'OFFERED'
  | 'ACCEPTED'
  | 'ACTIVE'
  | 'COMPLETED'
  | 'DECLINED'
  | 'CANCELLED';

export type ReadinessStage =
  | 'EXPLORING'
  | 'READY_THIS_WEEK'
  | 'NEEDS_TIME'
  | 'PRICE_SENSITIVE';

export type PrimaryObjection =
  | 'NONE'
  | 'PRICE'
  | 'TIME'
  | 'COMMITMENT'
  | 'PAST_INJURY'
  | 'NEEDS_SPOUSE_APPROVAL'
  | 'OTHER';

export type SalesOutcome =
  | 'PENDING'
  | 'CONVERTED_MEMBERSHIP'
  | 'PAYMENT_PENDING'
  | 'TRIAL_OR_CONSULT_BOOKED'
  | 'FOLLOW_UP_SCHEDULED'
  | 'DECLINED_PRICE'
  | 'DECLINED_TIMING'
  | 'NOT_INTERESTED';

export interface GoalDiscoveryAnswers {
  trying_duration?: string;
  desired_outcome_change?: string;
  preferred_format?: string;
  time_preference?: string;
  budget_comfort?: string;
}

export type CommitmentStatus = 'NOT_GENERATED' | 'DRAFT' | 'APPROVED' | 'STALE';

export interface CommitmentSummary {
  schema_version: number;
  rules_version: string;
  source_hash: string;
  generation_source: string;
  headline: string;
  subtitle?: string;
  personalized_headline: string;
  personal_why: {
    title: string;
    message: string;
  };
  transformation_vision: {
    primary_goal: string;
    desired_outcome: string;
    focus_areas?: string[];
    message: string;
  };
  weekly_commitment: {
    sessions_per_week: number;
    preferred_time: string;
    preferred_format: string;
  };
  starter_journey: Array<{
    period: string;
    title: string;
    focus?: string;
  }>;
  movement_priorities: string[];
  member_commitments: string[];
  service_commitments: string[];
  membership: {
    package_id?: string | null;
    package_name: string;
    package_version_id?: string | null;
    version_source?: string;
    duration_label?: string;
    verified_benefits: string[];
    nutrition_service_included?: boolean;
  };
  starter_nutrition: {
    approved_plan_available: boolean;
    onboarding_status?: string;
    note?: string;
  };
  progress_milestone: {
    title: string;
    reassessment_due_date?: string | null;
    reassessment_interval_weeks?: number;
    movement_priorities?: string[];
  };
  next_step: {
    label: string;
    action: string;
  };
}

export interface MemberPortalAssessmentReport {
  id: string;
  status: string;
  assessment_type: string;
  assessment_type_display: string;
  member_name: string;
  branch_name: string;
  conducted_by_name: string;
  reviewed_at: string | null;
  created_at: string;
  vitals: {
    height_cm: number | null;
    weight_kg: number | null;
    waist_cm: number | null;
    bmi: number | null;
    resting_hr_bpm: number | null;
    resting_bp: string;
  };
  posture_score: number | null;
  capability_matrix: CapabilityMatrix;
  target_goal: string;
  target_goal_display: string;
  stated_goal_outcome?: string;
  weekly_frequency_days: number;
  target_timeline_weeks?: number | null;
  timeline_estimate?: TimelineEstimate | null;
  consent_image_generation: boolean;
  transformation_status?: string;
  transformation?: {
    status: string;
    generated_at: string | null;
    disclaimer: string;
    milestones: Record<
      string,
      {
        url?: string;
        label?: string;
        month?: number;
        waist_cm?: number | null;
      }
    >;
  } | null;
  dietary_preference?: string;
  daily_calorie_target?: number | null;
  nutrition_macros?: {
    protein_g?: number | null;
    carbs_g?: number | null;
    fat_g?: number | null;
    fiber_g?: number | null;
    hydration_liters?: number | null;
  } | null;
  nutrition_plan_status?: string;
  fifteen_day_nutrition_plan?: FifteenDayNutritionPlan | null;
  motivation_why?: string;
  perceived_barrier?: string;
  past_attempts_summary?: string;
  goal_discovery_answers?: Omit<GoalDiscoveryAnswers, 'budget_comfort'>;
  agreed_first_milestone?: string;
  goal_review_date?: string | null;
  recommended_package?: {
    id: string;
    name: string;
    reason?: string;
  } | null;
  reassessment_interval_weeks: number;
  reassessment_due_date: string | null;
  commitment_status?: CommitmentStatus;
  commitment_summary?: CommitmentSummary | null;
}

export interface ObjectionGuideCard {
  key: string;
  title: string;
  acknowledge: string;
  reframe: string;
  next_step: string;
}

export interface NutritionMealItem {
  food_item_id: string;
  name: string;
  portion_g: number;
  serving_label: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  provenance: string;
}

export interface NutritionMealSlot {
  slot: string;
  slot_label: string;
  items: NutritionMealItem[];
  slot_totals: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
}

export interface NutritionDayPlan {
  day: number;
  meals: NutritionMealSlot[];
  day_totals: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
}

export interface FifteenDayNutritionPlan {
  plan_version?: string;
  status?: string;
  reason?: string;
  generated_at?: string;
  generation_source?: string;
  dietary_preference?: string;
  allergies_status?: string;
  daily_target?: {
    calories: number;
    protein_g?: number | null;
    carbs_g?: number | null;
    fat_g?: number | null;
    fiber_g?: number | null;
    hydration_liters?: number | null;
  };
  review_reasons?: string[];
  disclaimer?: string;
  days?: NutritionDayPlan[];
}

export interface NutritionCheckin {
  day: number;
  note: string;
  logged_at: string;
  logged_by?: string;
}

export interface FoodSearchItem {
  id: string;
  name: string;
  category: string;
  dietary_tags: string[];
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  provenance: string;
}

export interface DisplayScreenSummary {
  id: string;
  status: string;
  member_name: string;
  is_approved: boolean;
  connected: boolean;
  target_goal?: string;
  stated_goal_outcome?: string;
  timeline_weeks?: number;
  timeline_months?: number;
  timeline_estimate?: TimelineEstimate | null;
  capability_matrix?: CapabilityMatrix;
  recommended_package?: {
    name: string;
    session_units: number;
    price: number;
    reason?: string;
  };
  nutrition_summary?: {
    status: string;
    dietary_preference?: string;
    daily_target?: {
      calories?: number;
      protein_g?: number | null;
      carbs_g?: number | null;
      fat_g?: number | null;
      fiber_g?: number | null;
      hydration_liters?: number | null;
    };
    disclaimer?: string;
  } | null;
  commitment_status?: CommitmentStatus;
  commitment_summary?: CommitmentSummary | null;
}

/**
 * Uploaded media is served behind a signed URL by the API host, but the API returns it as a
 * root-relative "/media/..." path. In an <img> on the CRM host that path resolves to the
 * frontend origin (which does not serve media) and 404s, so point root-relative media at the
 * API backend. Blob/data/absolute URLs pass through untouched.
 */
export const resolveMediaUrl = (url?: string | null): string => {
  if (!url) return '';
  if (url.startsWith('/')) {
    const base = (import.meta.env['VITE_BACKEND_URL'] as string | undefined) || '';
    return `${base}${url}`;
  }
  return url;
};

export interface RegisteredAssessmentLead {
  lead_id: string;
  name: string;
  phone: string;
  email: string;
  gender: string;
  date_of_birth: string | null;
  branch_id: string | null;
  current_status: string;
  converted_user_profile_id: string | null;
}

export const assessmentApi = {
  async registerLead(payload: {
    full_name: string;
    phone: string;
    email?: string;
    gender?: string;
    date_of_birth?: string;
    branch_id?: string;
    fitness_goal?: string;
    notes?: string;
  }): Promise<RegisteredAssessmentLead> {
    const res = await api.post<RegisteredAssessmentLead>('/tenant/assessments/register-lead/', payload);
    return res.data;
  },

  async startAssessment(payload: {
    user_profile_id?: string;
    lead_id?: string;
    member_date_of_birth?: string;
    member_sex?: string;
    member_name?: string;
    member_phone?: string;
    branch_id?: string;
    previous_assessment_id?: string;
    assessment_type?: string;
    training_experience?: string;
    current_activity_level?: string;
    preferred_training_style?: string;
    target_goal: string;
    stated_goal_outcome?: string;
    target_timeline_weeks?: number;
    target_timeline_months?: number;
    weekly_frequency_days: number;
    perceived_barrier?: string;
    member_confidence_score?: number;
    user_notes?: string;
    health_screening?: HealthScreeningData;
    screening_outcome?: string;
    screening_coach_notes?: string;
    measured_height_cm?: number | null;
    measured_weight_kg?: number | null;
    waist_circumference_cm?: number | null;
    resting_heart_rate_bpm?: number | null;
    resting_blood_pressure?: string;
    functional_tests_payload?: FunctionalTestsPayload;
    symptoms_and_safety_events?: Record<string, SymptomRecord>;
    package_id?: string;
    consent_body_measurements?: boolean;
    consent_movement_photos?: boolean;
    consent_ai_analysis?: boolean;
    consent_secondary_use?: boolean;
    consent_notice_version?: string;
    consent_image_generation?: boolean;
    target_weight_kg?: number | null;
    target_metric?: string;
    baseline_value?: number | null;
    target_value?: number | null;
    target_unit?: string;
    agreed_first_milestone?: string;
    goal_review_date?: string;
  }): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>('/tenant/assessments/', payload);
    return res.data;
  },

  async updateAssessment(
    id: string,
    payload:
      | FormData
      | Partial<{
          stated_goal_outcome?: string;
          target_goal?: string;
          target_weight_kg?: number | null;
          target_metric?: string;
          baseline_value?: number | null;
          target_value?: number | null;
          target_unit?: string;
          target_timeline_weeks?: number;
          target_timeline_months?: number;
          weekly_frequency_days?: number;
          preferred_training_style?: string;
          health_screening?: HealthScreeningData;
          screening_outcome?: string;
          screening_coach_notes?: string;
          medical_clearance_reason?: string;
          measured_height_cm?: number | null;
          measured_weight_kg?: number | null;
          waist_circumference_cm?: number | null;
          resting_heart_rate_bpm?: number | null;
          resting_blood_pressure?: string;
          functional_tests_payload?: FunctionalTestsPayload;
          symptoms_and_safety_events?: Record<string, SymptomRecord>;
          package_id?: string;
          coach_strengths?: string;
          coach_areas_to_develop?: string;
          workout_prescription?: string;
          diet_prescription?: string;
          consent_body_measurements?: boolean;
          consent_movement_photos?: boolean;
          consent_ai_analysis?: boolean;
          consent_secondary_use?: boolean;
          consent_notice_version?: string;
          consent_image_generation?: boolean;
          member_acknowledged_at?: string;
          dietary_preference?: DietaryPreference;
          allergies_status?: AllergiesStatus;
          food_allergies?: string[];
          foods_to_avoid?: string;
          meal_timing_notes?: string;
          nutrition_followup_opt_in?: boolean;
          motivation_why?: string;
          past_attempts_summary?: string;
          readiness_stage?: ReadinessStage | '';
          goal_discovery_answers?: GoalDiscoveryAnswers;
          primary_objection?: PrimaryObjection;
          objection_notes?: string;
        }>
  ): Promise<AssessmentSession> {
    const res = await api.patch<AssessmentSession>(`/tenant/assessments/${id}/`, payload);
    return res.data;
  },

  async getAssessment(id: string): Promise<AssessmentSession> {
    const res = await api.get<AssessmentSession>(`/tenant/assessments/${id}/`);
    return res.data;
  },

  async capturePhotos(id: string, formData: FormData): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/capture/`, formData);
    return res.data;
  },

  /** The served test catalogue: every test the battery can run, with its fields. */
  /** Builds the milestone previews. Refused without consent_image_generation. */
  async buildTransformation(
    id: string,
    options?:
      | 'morph'
      | 'fal'
      | 'replicate'
      | { renderer?: 'morph' | 'fal' | 'replicate'; milestone_id?: string; milestone_ids?: string[]; force?: boolean },
  ): Promise<TransformationPreview> {
    const payload = typeof options === 'string' ? { renderer: options } : (options ?? {});
    const res = await api.post<TransformationPreview>(`/tenant/assessments/${id}/transformation/`, payload);
    return res.data;
  },

  /** Staff review/approval/removal gate for generated transformation previews. */
  async reviewTransformation(
    id: string,
    payload: { decision: 'APPROVED' | 'REJECTED' | 'REMOVE'; review_notes?: string },
  ): Promise<TransformationPreview> {
    const res = await api.post<TransformationPreview>(`/tenant/assessments/${id}/transformation/review/`, payload);
    return res.data;
  },

  /** What was produced, and how it was verified. */
  async getTransformation(id: string): Promise<TransformationPreview> {
    const res = await api.get<TransformationPreview>(`/tenant/assessments/${id}/transformation/`);
    return res.data;
  },

  async getTestLibrary(): Promise<AssessmentTestLibrary> {
    const res = await api.get<AssessmentTestLibrary>('/tenant/assessments/test-library/');
    return res.data;
  },

  async estimateTimeline(
    payload: {
      target_goal: string;
      current_weight_kg?: number | null;
      target_weight_kg?: number | null;
      current_height_cm?: number | null;
      current_waist_cm?: number | null;
      activity_level?: string;
      member_sex?: string;
      screening_outcome?: string;
      health_screening?: HealthScreeningData;
      target_metric?: string;
      baseline_value?: number | null;
      target_value?: number | null;
      target_unit?: string;
      weekly_frequency_days?: number;
      committed_weeks?: number;
    },
    options?: { signal?: AbortSignal },
  ): Promise<TimelineEstimate> {
    const res = await api.post<TimelineEstimate>(
      '/tenant/assessments/estimate-timeline/',
      payload,
      options?.signal ? { signal: options.signal } : {},
    );
    return res.data;
  },

  /**
   * The assessment register: newest first, paged, filtered and searched server-side.
   */
  async listAssessments(params: AssessmentListParams = {}): Promise<AssessmentListResponse> {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') query.append(key, String(value));
    });
    const qs = query.toString();
    const res = await api.get<AssessmentListResponse | AssessmentListRow[]>(`/tenant/assessments/${qs ? `?${qs}` : ''}`);
    const data = res.data;
    // Tolerate an unpaginated array, so the UI does not depend on pagination being on.
    if (Array.isArray(data)) return { count: data.length, results: data };
    return {
      count: data?.count ?? 0,
      results: data?.results ?? [],
      ...(data?.summary !== undefined ? { summary: data.summary } : {}),
      ...(data?.next !== undefined ? { next: data.next } : {}),
      ...(data?.previous !== undefined ? { previous: data.previous } : {}),
    };
  },

  /**
   * Current state of the body scan. Poll while `is_terminal` is false.
   */
  async getScanStatus(id: string): Promise<AssessmentScanState> {
    const res = await api.get<AssessmentScanState>(`/tenant/assessments/${id}/scan/`);
    return res.data;
  },

  /** Re-runs the analysis against the captures already stored on the assessment. */
  async rescan(id: string): Promise<AssessmentScanState> {
    const res = await api.post<AssessmentScanState>(`/tenant/assessments/${id}/rescan/`, {});
    return res.data;
  },

  async approveAndSend(
    id: string,
    payload: {
      coach_notes?: string;
      workout_prescription?: string;
      diet_prescription?: string;
      reassessment_interval_weeks?: number;
      send_whatsapp?: boolean;
      member_acknowledgement_name?: string;
      coach_sign_off_name?: string;
      agreed_first_milestone?: string;
      goal_review_date?: string;
    }
  ): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/approve-and-send/`, {
      ...payload,
      send_whatsapp: payload.send_whatsapp ?? false,
    });
    return res.data;
  },

  async getComparison(id: string): Promise<ReassessmentComparison> {
    const res = await api.get<ReassessmentComparison>(`/tenant/assessments/${id}/comparison/`);
    return res.data;
  },

  async pairDisplayScreen(code: string): Promise<DisplayScreenSummary> {
    const res = await api.post<DisplayScreenSummary>('/tenant/assessments/pair/', { code });
    return res.data;
  },

  async getTestProgressions(params?: { user_profile_id?: string }): Promise<TestProgressionRecord[]> {
    const query = params?.user_profile_id ? `?user_profile_id=${encodeURIComponent(params.user_profile_id)}` : '';
    const res = await api.get<TestProgressionRecord[] | { results?: TestProgressionRecord[] }>(`/tenant/assessment-progressions/${query}`);
    const data = res.data;
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.results)) return data.results;
    return [];
  },

  async createTestProgression(payload: Partial<TestProgressionRecord>): Promise<TestProgressionRecord> {
    const res = await api.post<TestProgressionRecord>('/tenant/assessment-progressions/', payload);
    return res.data;
  },

  async approveTestProgression(
    id: string,
    payload: { next_variation: string; criteria_met_notes?: string | undefined; review_date?: string | undefined }
  ): Promise<TestProgressionRecord> {
    const res = await api.post<TestProgressionRecord>(`/tenant/assessment-progressions/${id}/approve/`, payload);
    return res.data;
  },

  async searchFoods(query = ''): Promise<{ results: FoodSearchItem[] }> {
    const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
    const res = await api.get<{ results: FoodSearchItem[] }>(`/tenant/assessments/food-search/${qs}`);
    return res.data;
  },

  async generateNutrition(id: string, payload: { use_ai?: boolean } = {}): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/nutrition/generate/`, payload);
    return res.data;
  },

  async reviewNutrition(
    id: string,
    payload: { decision: 'APPROVED' | 'NEEDS_CHANGES'; review_notes?: string }
  ): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/nutrition/review/`, payload);
    return res.data;
  },

  async transitionNutritionOnboarding(
    id: string,
    payload: {
      target_status?: Exclude<NutritionOnboardingStatus, 'NOT_OFFERED'>;
      checkin_note?: string;
      checkin_day?: number;
      followup_opt_in?: boolean;
      consultation_booked?: boolean;
      paid_membership_id?: string | null;
    }
  ): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/nutrition/lifecycle/`, payload);
    return res.data;
  },

  async recordSalesOutcome(
    id: string,
    payload: {
      sales_outcome: SalesOutcome;
      primary_objection?: PrimaryObjection;
      objection_notes?: string;
      sales_outcome_notes?: string;
      followup_date?: string | null;
    }
  ): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/sales-outcome/`, payload);
    return res.data;
  },

  async getMyAssessmentReports(): Promise<MemberPortalAssessmentReport[]> {
    const res = await api.get<{ results?: MemberPortalAssessmentReport[] }>('/tenant/assessments/my-report/');
    return res.data?.results ?? [];
  },

  async generateCommitment(id: string, payload: { use_ai?: boolean } = {}): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/commitment/generate/`, payload);
    return res.data;
  },

  async recordCommitmentEvent(
    id: string,
    payload: {
      event_type:
        | 'COMMITMENT_PRESENTED'
        | 'MEMBERSHIP_EXPLORED'
        | 'CONSULTATION_REQUESTED'
        | 'START_DATE_DISCUSSED';
      note?: string;
    }
  ): Promise<{ recorded: boolean; idempotent?: boolean; event_type: string; activity_id?: string }> {
    const res = await api.post<{
      recorded: boolean;
      idempotent?: boolean;
      event_type: string;
      activity_id?: string;
    }>(`/tenant/assessments/${id}/commitment/event/`, payload);
    return res.data;
  },

  async reviewCommitment(
    id: string,
    payload: {
      decision: 'APPROVED' | 'DRAFT';
      personalized_headline?: string;
      personal_why_message?: string;
      transformation_vision_message?: string;
    }
  ): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/commitment/review/`, payload);
    return res.data;
  },

  async getRecommendations(id: string): Promise<PackageRecommendationsResponse> {
    const res = await api.get<PackageRecommendationsResponse>(`/tenant/assessments/${id}/recommendations/`);
    return res.data;
  },

  async selectPackage(id: string, payload: SelectPackagePayload): Promise<AssessmentSession> {
    const res = await api.post<AssessmentSession>(`/tenant/assessments/${id}/select-package/`, payload);
    return res.data;
  },
};
