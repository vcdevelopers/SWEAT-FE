import React, { useState } from 'react';
import { Briefcase, Loader2, MessageSquareText, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  assessmentApi,
  type AssessmentSession,
  type PrimaryObjection,
  type SalesOutcome,
} from '@/api/endpoints/assessmentApi';

interface AssessmentSalesOutcomeSectionProps {
  session: AssessmentSession | null;
  primaryObjection: PrimaryObjection;
  setPrimaryObjection: (val: PrimaryObjection) => void;
  objectionNotes: string;
  setObjectionNotes: (val: string) => void;
  onSessionUpdated: (updated: AssessmentSession) => void;
}

const OBJECTION_OPTIONS: Array<{ value: PrimaryObjection; label: string }> = [
  { value: 'NONE', label: 'No objection raised' },
  { value: 'PRICE', label: 'Price / budget concern' },
  { value: 'TIME', label: 'Time / schedule constraint' },
  { value: 'COMMITMENT', label: 'Long-term commitment concern' },
  { value: 'PAST_INJURY', label: 'Fear of injury / past setback' },
  { value: 'NEEDS_SPOUSE_APPROVAL', label: 'Needs family / partner discussion' },
  { value: 'OTHER', label: 'Other objection' },
];

const OUTCOME_OPTIONS: Array<{ value: SalesOutcome; label: string }> = [
  { value: 'PENDING', label: 'Pending decision' },
  { value: 'CONVERTED_MEMBERSHIP', label: 'Converted to membership' },
  { value: 'PAYMENT_PENDING', label: 'Payment pending / link sent' },
  { value: 'TRIAL_OR_CONSULT_BOOKED', label: 'Trial or consultation booked' },
  { value: 'FOLLOW_UP_SCHEDULED', label: 'Follow-up scheduled' },
  { value: 'DECLINED_PRICE', label: 'Declined — price' },
  { value: 'DECLINED_TIMING', label: 'Declined — timing' },
  { value: 'NOT_INTERESTED', label: 'Not interested' },
];

const NEEDS_FOLLOWUP_OUTCOMES = new Set<SalesOutcome>([
  'FOLLOW_UP_SCHEDULED',
  'PAYMENT_PENDING',
  'TRIAL_OR_CONSULT_BOOKED',
]);

function extractApiError(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: { detail?: string; error?: string } } }).response;
    if (res?.data?.detail) return res.data.detail;
    if (res?.data?.error) return res.data.error;
  }
  return err instanceof Error ? err.message : fallback;
}

export const AssessmentSalesOutcomeSection: React.FC<AssessmentSalesOutcomeSectionProps> = ({
  session,
  primaryObjection,
  setPrimaryObjection,
  objectionNotes,
  setObjectionNotes,
  onSessionUpdated,
}) => {
  const [salesOutcome, setSalesOutcome] = useState<SalesOutcome>(
    session?.sales_outcome ?? 'PENDING'
  );
  const [outcomeNotes, setOutcomeNotes] = useState<string>(session?.sales_outcome_notes ?? '');
  const [followupDate, setFollowupDate] = useState<string>(session?.sales_followup_date ?? '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!session?.id) {
    return null;
  }

  const guideCards = session.objection_guide ?? [];

  const handleSaveOutcome = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSavedNotice(false);
    try {
      const updated = await assessmentApi.recordSalesOutcome(session.id, {
        sales_outcome: salesOutcome,
        primary_objection: primaryObjection,
        objection_notes: objectionNotes,
        sales_outcome_notes: outcomeNotes,
        followup_date: followupDate || null,
      });
      onSessionUpdated(updated);
      setSavedNotice(true);
    } catch (err) {
      setErrorMsg(extractApiError(err, 'Could not record CRM sales outcome.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-5 rounded-xl bg-card border border-border space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-foreground">
          <Briefcase className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h3 className="text-xs font-bold uppercase tracking-wider">Objection Guide & CRM Sales Outcome</h3>
        </div>
        <span className="px-2 py-0.5 rounded bg-muted border border-border text-[11px] font-semibold text-foreground">
          Outcome: {session.sales_outcome ?? 'PENDING'}
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Primary objection</label>
          <select
            value={primaryObjection}
            onChange={(e) => setPrimaryObjection(e.target.value as PrimaryObjection)}
            className="w-full h-9 rounded bg-muted border border-border px-2.5 text-xs text-foreground"
          >
            {OBJECTION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Sales outcome</label>
          <select
            value={salesOutcome}
            onChange={(e) => setSalesOutcome(e.target.value as SalesOutcome)}
            className="w-full h-9 rounded bg-muted border border-border px-2.5 text-xs text-foreground"
          >
            {OUTCOME_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Objection notes</label>
          <input
            value={objectionNotes}
            onChange={(e) => setObjectionNotes(e.target.value)}
            placeholder="e.g. Traveling next week, wants to start Monday"
            className="w-full h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
          />
        </div>

        <div>
          <label className="block text-xs text-muted-foreground mb-1">Sales outcome notes</label>
          <input
            value={outcomeNotes}
            onChange={(e) => setOutcomeNotes(e.target.value)}
            placeholder="e.g. Sent 12-session payment link"
            className="w-full h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
          />
        </div>

        {NEEDS_FOLLOWUP_OUTCOMES.has(salesOutcome) && (
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Follow-up date</label>
            <input
              type="date"
              value={followupDate}
              onChange={(e) => setFollowupDate(e.target.value)}
              className="w-full h-9 rounded bg-muted border border-border px-3 text-xs text-foreground"
            />
          </div>
        )}
      </div>

      {/* Tailored Coach Talk-Track Guide */}
      {guideCards.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>Coach Talk-Track</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {guideCards.map((card) => (
              <div
                key={card.key}
                className="rounded-lg border border-border bg-muted/30 p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-foreground">{card.title}</p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Acknowledge:</span> {card.acknowledge}
                </p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Reframe:</span> {card.reframe}
                </p>
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">Next step:</span> {card.next_step}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={saving}
          onClick={handleSaveOutcome}
          className="text-xs gap-1.5"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>Save CRM Outcome</span>
        </Button>

        {savedNotice && (
          <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
            CRM outcome saved{session.sales_followup_task_id ? ' & follow-up task scheduled' : ''}.
          </span>
        )}
      </div>
    </div>
  );
};
