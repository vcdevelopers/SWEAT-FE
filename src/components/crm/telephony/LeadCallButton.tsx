import * as React from 'react';
import { PhoneCall, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { crmApi } from '@/api/endpoints/crmApi';
import { isMaskedPhone } from '@/lib/phonePrivacy';
import { useWebRTCPhone } from './WebRTCPhoneContext';
import { SharedPoolCallDialog } from './SharedPoolCallDialog';
import { useAuth } from '@/api/auth/AuthProvider';
import { cn } from '@/lib/utils';

export interface LeadCallButtonProps {
  leadId?: string | null;
  memberId?: string | null;
  sessionId?: string | null;
  phone?: string | null | undefined;
  contactName?: string;
  doNotContact?: boolean;
  label?: string;
  compact?: boolean;
  className?: string;
  onCallStarted?: () => void;
  /**
   * Shared-pool ownership. When the lead is assigned to another active rep, tapping Call opens a
   * prompt to either take the lead over or call on the owner's behalf. Pass these so the button
   * can detect that; omit them (e.g. for members) to keep the plain call behavior.
   */
  assignedUserId?: string | null | undefined;
  assignedUserName?: string | null | undefined;
}

const MANAGER_ROLE_CODES = ['ORG_ADMIN', 'SUPER_ADMIN', 'TENANT_ADMIN', 'BRANCH_MANAGER', 'SALES_MANAGER'];

/**
 * Reusable 1-tap Vobiz Call Button across Leads, Follow-ups, Trial Management,
 * Missed Calls, and Member 360.
 *
 * Privacy-safe dialing:
 * - Unmasked phone + registered WebPhone -> direct WebRTC call (fast path).
 * - Masked phone / server bridge -> server-side click-to-call.
 *
 * Shared-pool ownership:
 * - When a non-manager rep calls a lead assigned to someone else, a prompt offers to transfer the
 *   lead to them or to call on the owner's behalf. Either choice routes through the server so the
 *   transfer / on-behalf call is logged. Managers and owners dial directly.
 */
export function LeadCallButton({
  leadId,
  memberId,
  sessionId,
  phone,
  contactName = 'Prospect',
  doNotContact = false,
  label = 'Call',
  compact = false,
  className,
  onCallStarted,
  assignedUserId,
  assignedUserName,
}: LeadCallButtonProps) {
  const { isRegistered: isWebPhoneReady, makeCall: makeWebPhoneCall, callState: webPhoneCallState } =
    useWebRTCPhone();
  const { user } = useAuth();
  const [isDialing, setIsDialing] = React.useState(false);
  const [promptOpen, setPromptOpen] = React.useState(false);

  const rawPhone = (phone || '').trim();
  const masked = isMaskedPhone(rawPhone);
  const rawDigits = rawPhone.replace(/\D/g, '');
  const hasUnmaskedPhone = !masked && rawDigits.length >= 7;
  const hasServerTarget = Boolean(leadId || memberId || sessionId);
  const canPlaceCall = !doNotContact && (hasUnmaskedPhone || (masked && hasServerTarget) || (!rawPhone && hasServerTarget));

  // Is the current user a manager/supervisor (who bypasses the ownership prompt)?
  const isManager = React.useMemo(() => {
    if (!user) return false;
    if (user.isSuperAdmin) return true;
    const codes = (user.roles || []).map((r) => r.code);
    if (user.role) codes.push(user.role.toUpperCase());
    return codes.some((c) => MANAGER_ROLE_CODES.includes((c || '').toUpperCase()));
  }, [user]);

  // Lead is owned by a different active rep -> non-managers get the transfer / on-behalf prompt.
  // Match the owner id against both AuthUser id fields so we never prompt the real owner for their
  // own lead.
  const myIds = [user?.userId, user?.id].filter(Boolean).map((v) => String(v));
  const ownedByOther = Boolean(
    leadId && assignedUserId && myIds.length > 0 && !myIds.includes(String(assignedUserId))
  );
  const needsPrompt = ownedByOther && !isManager;
  const ownerLabel = assignedUserName?.trim() || 'another rep';

  const startNormalCall = async () => {
    setIsDialing(true);
    try {
      // 1. Unmasked phone + registered WebPhone -> direct browser dial (fast path)
      if (hasUnmaskedPhone && isWebPhoneReady) {
        toast.info(`Dialing ${contactName} via Vobiz WebPhone...`);
        const ok = await makeWebPhoneCall(rawPhone, contactName, {
          leadId: leadId || undefined,
          leadName: contactName,
          memberId: memberId || undefined,
        });
        if (ok) onCallStarted?.();
        return;
      }
      // 2. Masked phone / server bridge -> server click-to-call
      if (hasServerTarget) {
        const res = await crmApi.clickToCall({
          ...(leadId ? { lead_id: leadId } : {}),
          ...(memberId ? { member_id: memberId } : {}),
          ...(sessionId ? { session_id: sessionId } : {}),
        });
        toast.success(`Calling ${contactName}`, {
          description: res.message || 'Ringing your Vobiz WebPhone first, then bridging customer.',
        });
        onCallStarted?.();
        return;
      }
      toast.error('Vobiz WebPhone Not Ready', {
        description: 'Please connect WebPhone in the top navigation bar before placing calls.',
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.error || err?.response?.data?.detail || err?.message || 'Failed to initiate call via Vobiz.';
      toast.error(msg);
    } finally {
      setIsDialing(false);
    }
  };

  // Cross-owner calls always route through the server so the transfer / on-behalf action is logged.
  const startSharedPoolCall = async (mode: 'claim' | 'on_behalf') => {
    if (!leadId) return;
    setPromptOpen(false);
    setIsDialing(true);
    try {
      const res = await crmApi.clickToCall({
        lead_id: leadId,
        ...(mode === 'claim' ? { claim: true } : { on_behalf: true }),
      });
      if (mode === 'claim') {
        toast.success(`Lead transferred to you — calling ${contactName}`, {
          description: res.message || 'The lead is now assigned to you.',
        });
      } else {
        toast.success(`Calling ${contactName} for ${ownerLabel}`, {
          description: 'The lead stays assigned to them. This call is logged.',
        });
      }
      onCallStarted?.();
    } catch (err: any) {
      const msg =
        err?.response?.data?.error || err?.response?.data?.detail || err?.message || 'Failed to initiate call via Vobiz.';
      toast.error(msg);
    } finally {
      setIsDialing(false);
    }
  };

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDialing || webPhoneCallState !== 'IDLE') return;
    if (doNotContact) {
      toast.warning('This contact is marked Do Not Contact.');
      return;
    }
    if (!canPlaceCall) {
      toast.error('No phone number available for this contact.');
      return;
    }
    if (needsPrompt) {
      setPromptOpen(true);
      return;
    }
    await startNormalCall();
  };

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={!canPlaceCall || isDialing || webPhoneCallState !== 'IDLE'}
        onClick={handleClick}
        title={
          doNotContact
            ? 'Do Not Contact'
            : webPhoneCallState !== 'IDLE'
            ? 'Finish current active call first'
            : needsPrompt
            ? `Assigned to ${ownerLabel} — tap to transfer or call on their behalf`
            : `Call ${contactName} via Vobiz`
        }
        className={cn(
          compact ? 'h-7 px-2 text-[11px] gap-1' : 'h-8 px-2.5 text-xs gap-1.5',
          'font-semibold text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-700 cursor-pointer shrink-0',
          className
        )}
      >
        {isDialing ? (
          <Loader2 className={cn(compact ? 'w-3 h-3' : 'w-3.5 h-3.5', 'animate-spin')} />
        ) : (
          <PhoneCall className={cn(compact ? 'w-3 h-3' : 'w-3.5 h-3.5')} />
        )}
        {label && <span>{isDialing ? 'Dialing...' : label}</span>}
      </Button>

      <SharedPoolCallDialog
        open={promptOpen}
        onOpenChange={setPromptOpen}
        ownerName={ownerLabel}
        contactName={contactName}
        onClaim={() => startSharedPoolCall('claim')}
        onOnBehalf={() => startSharedPoolCall('on_behalf')}
      />
    </>
  );
}
