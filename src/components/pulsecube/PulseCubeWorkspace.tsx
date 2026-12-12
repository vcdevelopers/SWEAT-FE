import React, { useMemo, useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import {
  Activity, Search, RefreshCw, CheckCircle2, XCircle, Wrench, AlertTriangle,
  Snowflake, Clock, Globe, Sliders, RotateCcw, ArrowUpRight, Calendar, ClipboardCheck, Users,
  Bot, Link2, UserCog, Bell, Volume2, VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { pulsecubeApi, type PulseCubeEvent } from '@/api/endpoints/pulsecubeApi';
import { REASON_TEXT, PULSECUBE_SOUND_KEY, isPulseCubeSoundOn, playPulseCubeChime } from './PulseCubeAlerts';

const REASON_LABEL: Record<string, string> = {
  MEMBERSHIP_FROZEN: 'Membership frozen',
  MEMBERSHIP_FROZEN_ON_DATE: 'Membership frozen on class date',
  MEMBERSHIP_EXPIRED: 'Membership expired',
  MEMBERSHIP_EXPIRED_ON_DATE: 'Membership expired by class date',
  MEMBERSHIP_INACTIVE: 'Membership inactive',
  MEMBERSHIP_NOT_STARTED: 'Pack not started yet',
  NO_ENTITLEMENT_REMAINING: 'No sessions left',
  ZERO_CREDITS_REMAINING: 'No credits left',
  INSUFFICIENT_CREDITS: 'Not enough credits',
  NO_PASSPORT_INCLUDED: 'No passport in package',
  PASSPORT_EXHAUSTED_PURCHASE_ALLOWED: 'Passport sessions exhausted',
  PASSPORT_DISABLED: 'Passport disabled',
  PARQ_REQUIRED: 'PAR-Q required',
  BRANCH_NOT_PERMITTED: 'Not allowed at this branch',
  CLASS_UNAVAILABLE_AT_BRANCH: 'Class unavailable at branch',
  PROGRAM_UNAVAILABLE_AT_BRANCH: 'Program unavailable at branch',
  PACKAGE_CLASS_EXCLUDED: 'Class not in package',
  PACKAGE_CLASS_NOT_INCLUDED: 'Class not in package',
  CLASS_FULL: 'Class full',
  CLASS_AND_WAITLIST_FULL: 'Class & waitlist full',
  WAITLIST_FULL: 'Waitlist full',
  TRIAL_CAPACITY_FULL: 'Trial capacity full',
  CONSECUTIVE_NO_SHOW: 'Blocked (consecutive no-shows)',
  RESTRICTED_NO_SHOW: 'Blocked (no-show restriction)',
  FIRST_NO_SHOW: 'No-show warning',
  ...REASON_TEXT,
};

const FIX_LABEL: Record<string, string> = {
  UNFREEZE: 'Unfreeze',
  REACTIVATE: 'Reactivate',
  ADJUST_ENTITLEMENT: 'Add Sessions',
  BUY_PASSPORT: 'Grant Passport',
  EDIT_PACKAGE: 'Edit Dates',
  TRANSFER: 'Transfer Branch',
  UPGRADE: 'Upgrade',
  PARQ: 'Open PAR-Q',
  CONNECT_META_FORM: 'Connect form',
  REASSIGN_LEADS: 'Reassign leads',
};

const FIX_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  UNFREEZE: Snowflake, REACTIVATE: RotateCcw, ADJUST_ENTITLEMENT: Sliders,
  BUY_PASSPORT: Globe, EDIT_PACKAGE: Calendar, TRANSFER: ArrowUpRight, UPGRADE: ArrowUpRight, PARQ: ClipboardCheck,
  CONNECT_META_FORM: Link2, REASSIGN_LEADS: UserCog,
};

const CATEGORY_COLOR: Record<string, string> = {
  FREEZE: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30',
  EXPIRY: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30',
  SESSIONS: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
  PASSPORT: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
  PASSPORT_DISABLED: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/30',
  PARQ: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30',
  BRANCH: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30',
  PACKAGE: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/30',
  CAPACITY: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30',
  RESTRICTION: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30',
  PAYMENT: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  LEADS: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30',
  STAFF: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30',
  GATES: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/30',
  OTHER: 'bg-muted text-muted-foreground border-border',
};

const fmtDateTime = (s?: string | null) => (s ? new Date(s).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

export function PulseCubeWorkspace() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<'OPEN' | 'AUTO_FIXED' | 'RESOLVED' | 'IGNORED' | 'ALL'>('OPEN');
  const [soundOn, setSoundOn] = useState(true);
  const [notifPerm, setNotifPerm] = useState<string>('default');
  useEffect(() => {
    setSoundOn(isPulseCubeSoundOn());
    if (typeof Notification !== 'undefined') setNotifPerm(Notification.permission);
  }, []);
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try { localStorage.setItem(PULSECUBE_SOUND_KEY, next ? 'on' : 'off'); } catch { /* ignore */ }
    if (next) playPulseCubeChime();
  };
  const enableNotifications = async () => {
    if (typeof Notification === 'undefined') { toast.error('This browser does not support notifications.'); return; }
    const p = await Notification.requestPermission();
    setNotifPerm(p);
    if (p === 'granted') {
      toast.success('Browser notifications on for PulseCube.');
      try { new Notification('PulseCube alerts are on', { body: 'You will get a notification with sound for every new item.' }); } catch { /* ignore */ }
      playPulseCubeChime();
    } else {
      toast.error('Notifications are blocked. Allow them for this site in the browser settings (lock icon in the address bar).');
    }
  };
  const [category, setCategory] = useState<string>('');
  const [search, setSearch] = useState('');

  const { data: summary } = useQuery({
    queryKey: ['pulsecube-summary'],
    queryFn: () => pulsecubeApi.summary(),
    refetchInterval: 60000,
  });

  const { data: listData, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['pulsecube-list', statusFilter, category, search],
    queryFn: () => pulsecubeApi.list({
      status: statusFilter,
      category: category || undefined,
      search: search || undefined,
      page_size: 100,
    }),
  });

  const events = listData?.results || [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['pulsecube-list'] });
    queryClient.invalidateQueries({ queryKey: ['pulsecube-summary'] });
  };

  const resolveMut = useMutation({
    mutationFn: (id: string) => pulsecubeApi.resolve(id),
    onSuccess: () => { toast.success('Marked resolved.'); invalidate(); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to resolve.'),
  });
  const ignoreMut = useMutation({
    mutationFn: (id: string) => pulsecubeApi.ignore(id),
    onSuccess: () => { toast.success('Ignored.'); invalidate(); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to ignore.'),
  });

  const parqMut = useMutation({
    mutationFn: (id: string) => pulsecubeApi.markParqComplete(id),
    onSuccess: (res) => { toast.success(res.message || 'PAR-Q marked completed.'); invalidate(); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to mark PAR-Q completed.'),
  });
  const handleMarkParq = (ev: PulseCubeEvent) => {
    const who = ev.member_name || 'this member';
    if (!window.confirm(`Mark PAR-Q as completed for ${who}? They will be able to book classes without filling the form.`)) return;
    parqMut.mutate(ev.id);
  };

  const connectMut = useMutation({
    mutationFn: (id: string) => pulsecubeApi.connectForm(id),
    onSuccess: (res) => { toast.success(res.message || 'Form connected.'); invalidate(); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to connect the form.'),
  });
  const reassignMut = useMutation({
    mutationFn: (id: string) => pulsecubeApi.reassignLeads(id),
    onSuccess: (res) => { (res.success ? toast.success : toast.warning)(res.message || 'Leads reassigned.'); invalidate(); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || 'Failed to reassign leads.'),
  });

  const handleFix = (ev: PulseCubeEvent) => {
    if (ev.suggested_fix === 'CONNECT_META_FORM') {
      const name = ev.context?.form_name || 'this form';
      const hiring = ev.reason_code === 'META_FORM_HIRING_SKIPPED';
      if (!window.confirm(`Connect ${name} to CRM?${hiring ? ' It looks like a job application form - its answers will become sales leads.' : ''} All its waiting leads will be imported (all branches, auto-assigned).`)) return;
      connectMut.mutate(ev.id);
      return;
    }
    if (ev.suggested_fix === 'REASSIGN_LEADS') {
      if (!window.confirm(`Move the open leads of ${ev.context?.staff_name || 'this staff member'} to active reps (round-robin)?`)) return;
      reassignMut.mutate(ev.id);
      return;
    }
    if (ev.suggested_fix === 'PARQ') {
      if (!ev.user_profile_id) { toast.error('Member link missing for this event.'); return; }
      navigate({ to: '/members/client-360', search: { memberId: ev.user_profile_id, tab: 'health' } as any });
      return;
    }
    if (!ev.suggested_fix) { toast.info('No one-click fix for this reason — review the member manually.'); return; }
    if (!ev.user_profile_id) { toast.error('Member link missing for this event.'); return; }
    navigate({
      to: '/members/client-360',
      search: {
        memberId: ev.user_profile_id,
        action: ev.suggested_fix,
        membership: ev.membership_id || undefined,
      } as any,
    });
  };

  const categories = useMemo(() => (summary?.by_category || []).map((c) => c.category), [summary]);

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="border-b border-border bg-card/50 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">PulseCube</h1>
              <p className="text-xs text-muted-foreground">Members who hit a wall, leads and staff issues - what the system fixed, and the one-click fix for the rest.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={toggleSound} className="gap-1.5" title="Alert sound">
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />} {soundOn ? 'Sound on' : 'Sound off'}
            </Button>
            {notifPerm !== 'granted' && (
              <Button variant="outline" size="sm" onClick={enableNotifications} className="gap-1.5">
                <Bell className="w-3.5 h-3.5" /> Enable notifications
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-1.5">
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} /> Refresh
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-4 md:px-8 py-6 space-y-6">
        {/* Analytics strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/5">
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{summary?.open_count ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Open issues</div>
          </div>
          <button onClick={() => setStatusFilter('AUTO_FIXED')} className="text-left p-4 rounded-xl border border-sky-500/30 bg-sky-500/5">
            <div className="text-2xl font-bold text-sky-600 dark:text-sky-400">{summary?.auto_fixed_count ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1"><Bot className="w-3 h-3" /> Fixed by system</div>
          </button>
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{summary?.resolved_count ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Resolved</div>
          </div>
          <div className="p-4 rounded-xl border border-border bg-muted/20">
            <div className="text-2xl font-bold">{summary?.ignored_count ?? 0}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Ignored</div>
          </div>
          <div className="p-4 rounded-xl border border-border bg-muted/20">
            <div className="text-sm font-semibold flex items-center gap-1.5"><Users className="w-4 h-4 text-muted-foreground" /> By reason</div>
            <div className="text-[11px] text-muted-foreground mt-1 space-y-0.5 max-h-16 overflow-auto">
              {(summary?.by_reason || []).slice(0, 4).map((r) => (
                <div key={r.reason_code} className="flex justify-between gap-2">
                  <span className="truncate">{REASON_LABEL[r.reason_code] || r.reason_code}</span>
                  <span className="font-semibold">{r.count}</span>
                </div>
              ))}
              {(summary?.by_reason || []).length === 0 && <span>No open issues 🎉</span>}
            </div>
          </div>
        </div>

        {/* Category breakdown chips */}
        {(summary?.by_category || []).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(summary?.by_category || []).map((c) => (
              <button
                key={c.category}
                onClick={() => setCategory(category === c.category ? '' : c.category)}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition ${category === c.category ? 'ring-2 ring-primary/40 ' : ''}${CATEGORY_COLOR[c.category] || CATEGORY_COLOR.OTHER}`}
              >
                {c.category} · {c.count}
              </button>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {(['OPEN', 'AUTO_FIXED', 'RESOLVED', 'IGNORED', 'ALL'] as const).map((s) => (
            <Button
              key={s}
              size="sm"
              variant={statusFilter === s ? 'default' : 'outline'}
              onClick={() => setStatusFilter(s)}
              className="h-8 text-xs"
            >
              {s === 'OPEN' ? 'Open' : s === 'AUTO_FIXED' ? 'Fixed by system' : s === 'RESOLVED' ? 'Resolved' : s === 'IGNORED' ? 'Ignored' : 'All'}
            </Button>
          ))}
          <div className="relative ml-auto">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search member, form or staff name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs w-72"
            />
          </div>
        </div>

        {/* List */}
        <div className="space-y-2">
          {isLoading ? (
            <div className="p-10 text-center text-sm text-muted-foreground"><RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" /> Loading…</div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground bg-muted/20 rounded-xl">
              <CheckCircle2 className="w-6 h-6 mx-auto mb-2 text-emerald-500" />
              No {statusFilter === 'ALL' ? '' : statusFilter === 'AUTO_FIXED' ? 'fixed-by-system' : statusFilter.toLowerCase()} items{category ? ` in ${category}` : ''}.
            </div>
          ) : (
            events.map((ev) => {
              const FixIcon = FIX_ICON[ev.suggested_fix] || Wrench;
              const ctx = ev.context || {};
              const isSystem = !ev.user_profile_id && !ev.member_name;
              const movedTo = ctx.moved_to && typeof ctx.moved_to === 'object' ? Object.entries(ctx.moved_to as Record<string, number>) : [];
              return (
                <div key={ev.id} className="p-4 rounded-xl border border-border bg-card shadow-xs flex flex-col lg:flex-row lg:items-center gap-3">
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm truncate">{ev.title || ev.member_name || 'Member'}</span>
                      {ev.member_number && <span className="text-[11px] font-mono text-muted-foreground">{ev.member_number}</span>}
                      <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${CATEGORY_COLOR[ev.category] || CATEGORY_COLOR.OTHER}`}>{ev.category}</span>
                      {ev.occurrences_count > 1 && (
                        <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/30 px-1.5 py-0.2 rounded">×{ev.occurrences_count}</span>
                      )}
                      {ev.status === 'AUTO_FIXED' && (
                        <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-500/10 border border-sky-500/30 px-1.5 py-0.2 rounded flex items-center gap-1"><Bot className="w-3 h-3" /> Fixed by system</span>
                      )}
                      {ev.status !== 'OPEN' && ev.status !== 'AUTO_FIXED' && (
                        <span className="text-[10px] font-medium text-muted-foreground border border-border px-1.5 py-0.2 rounded">{ev.status}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[13px] font-medium">
                      {ev.status === 'AUTO_FIXED'
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                        : <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                      {REASON_LABEL[ev.reason_code] || ev.reason_code}
                    </div>
                    <div className={`text-[11px] text-muted-foreground ${isSystem ? '' : 'truncate'}`}>{ev.message}</div>
                    <div className="text-[10px] text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5">
                      {ctx.class_name && <span>Class: {ctx.class_name}</span>}
                      {ctx.branch && <span>Branch: {ctx.branch}</span>}
                      {ctx.occurrence_date && <span>Date: {ctx.occurrence_date}</span>}
                      {ctx.page_name && <span>Page: {ctx.page_name}</span>}
                      {ctx.campaign_name && <span>Campaign: {ctx.campaign_name}</span>}
                      {ctx.form_id && ev.occurrences_count > 0 && <span>Leads: {ev.occurrences_count}</span>}
                      {movedTo.length > 0 && <span>Moved to: {movedTo.map(([n, c]) => `${n} ${c}`).join(', ')}</span>}
                      {ctx.total_moved && <span>Total moved: {ctx.total_moved}</span>}
                      {ev.member_phone && <span>{ev.member_phone}</span>}
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{fmtDateTime(ev.last_seen_at)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.suggested_fix ? (
                      (ev.status === 'OPEN' || !isSystem) && (
                        <Button size="sm" className="h-8 text-xs gap-1.5" disabled={connectMut.isPending || reassignMut.isPending} onClick={() => handleFix(ev)}>
                          <FixIcon className="w-3.5 h-3.5" /> {FIX_LABEL[ev.suggested_fix] || 'Fix'}
                        </Button>
                      )
                    ) : isSystem ? null : (
                      <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5" onClick={() => ev.user_profile_id && navigate({ to: '/members/client-360', search: { memberId: ev.user_profile_id } as any })}>
                        <Users className="w-3.5 h-3.5" /> View Member
                      </Button>
                    )}
                    {ev.status === 'OPEN' && ev.reason_code === 'PARQ_REQUIRED' && (
                      <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 border-teal-500/30 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10" disabled={parqMut.isPending} onClick={() => handleMarkParq(ev)}>
                        <ClipboardCheck className="w-3.5 h-3.5" /> Mark PAR-Q done
                      </Button>
                    )}
                    {ev.status === 'OPEN' && (
                      <>
                        <Button size="sm" variant="outline" className="h-8 text-xs gap-1 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10" disabled={resolveMut.isPending} onClick={() => resolveMut.mutate(ev.id)}>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                        </Button>
                        <Button size="sm" variant="ghost" className="h-8 text-xs gap-1 text-muted-foreground" disabled={ignoreMut.isPending} onClick={() => ignoreMut.mutate(ev.id)}>
                          <XCircle className="w-3.5 h-3.5" /> Ignore
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
