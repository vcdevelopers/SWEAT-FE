import * as React from 'react';
import { ArrowRightLeft, PhoneForwarded } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export interface SharedPoolCallDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Name of the rep the lead is currently assigned to. */
  ownerName?: string | null | undefined;
  /** Name of the lead/contact being called. */
  contactName?: string | undefined;
  /** Take the lead over (reassign to me), then call. */
  onClaim: () => void;
  /** Call for the current owner; the lead stays theirs. */
  onOnBehalf: () => void;
}

/**
 * Prompt shown when a non-manager rep calls a lead assigned to someone else (shared lead pool).
 * Offers to transfer the lead to the caller or to call on the owner's behalf. Both choices are
 * logged server-side by the caller via click-to-call (claim / on_behalf).
 */
export function SharedPoolCallDialog({
  open,
  onOpenChange,
  ownerName,
  contactName = 'This lead',
  onClaim,
  onOnBehalf,
}: SharedPoolCallDialogProps) {
  const owner = ownerName?.trim() || 'another rep';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" onClick={(e) => e.stopPropagation()}>
        <DialogHeader>
          <DialogTitle>Lead belongs to {owner}</DialogTitle>
          <DialogDescription>
            {contactName} is assigned to <span className="font-medium text-foreground">{owner}</span>. You can take
            this lead over, or call now on {owner}&apos;s behalf and leave it with them. Either action is logged.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
          <Button type="button" className="w-full justify-start gap-2" onClick={onClaim}>
            <ArrowRightLeft className="w-4 h-4" />
            Transfer to me &amp; call
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start gap-2"
            onClick={onOnBehalf}
          >
            <PhoneForwarded className="w-4 h-4" />
            Call for {owner} (no transfer)
          </Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
