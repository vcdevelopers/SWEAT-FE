import { formatCrmLabel } from '@/lib/crmLabels';
import type { TrialBooking } from '@/types/crm';

export function getTrialBookerLabel(
  trial: Pick<TrialBooking, 'booked_by_name' | 'booking_source' | 'booking_through'>,
): string {
  if (trial.booking_through?.trim()) {
    return trial.booking_through.trim();
  }
  if (trial.booked_by_name?.trim()) {
    return trial.booked_by_name.trim();
  }
  if (trial.booking_source) {
    return formatCrmLabel(trial.booking_source);
  }
  return 'System';
}
