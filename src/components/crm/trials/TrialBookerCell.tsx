import { User } from 'lucide-react';
import { formatCrmLabel } from '@/lib/crmLabels';
import type { TrialBooking } from '@/types/crm';
import { getTrialBookerLabel } from './trialFormatters';

interface TrialBookerCellProps {
  trial: Pick<TrialBooking, 'booked_by_name' | 'booking_source'>;
  compact?: boolean;
}

/**
 * Displays the executive who booked a trial, falling back to the booking source
 * for self-service or automated bookings.
 */
export function TrialBookerCell({ trial, compact = false }: TrialBookerCellProps) {
  const bookerLabel = getTrialBookerLabel(trial);
  const hasNamedBooker = Boolean(trial.booked_by_name?.trim());
  const sourceLabel = trial.booking_source ? formatCrmLabel(trial.booking_source) : null;

  if (compact) {
    return (
      <div className="text-[11px] text-muted-foreground flex items-center gap-1">
        <User className="w-3 h-3 shrink-0" />
        <span>Booked by: {bookerLabel}</span>
      </div>
    );
  }

  return (
    <td className="px-4 py-3">
      <div className="font-medium text-foreground flex items-center gap-1.5">
        <User className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span>{bookerLabel}</span>
      </div>
      {hasNamedBooker && sourceLabel && (
        <div className="text-[10px] text-muted-foreground mt-0.5 pl-5">
          {sourceLabel}
        </div>
      )}
    </td>
  );
}
