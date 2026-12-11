/**
 * src/components/members/RenewalsWorkspace.tsx — Authoritative Member Renewals Workspace
 * Dedicated workspace replacing mock routes. Connects directly to backend tenant REST APIs.
 * Supports:
 * - Dynamic filtering: Expiring Soon (30 Days), Expired, All Up for Renewal
 * - Branch scope & multi-branch filtering
 * - Debounced server search
 * - Direct triggering of real RenewModal with carry-forward & payment gating
 * - Mobile responsive down to 320px
 */

import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useApp } from '@/contexts/app-context';
import {
  Calendar,
  Search,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Building2,
  ChevronLeft,
  ChevronRight,
  Filter,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  X,
  Pencil,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { LeadCallButton } from '@/components/crm/telephony/LeadCallButton';
import { membersApi } from '@/api/endpoints/membersApi';
import type { Member } from '@/types/members';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RenewModal } from './modals/MemberActionModals';
import { useGlobalSearchSync } from '@/hooks/useGlobalSearchSync';
import { usePermissions } from '@/lib/permissions';
import { formatDisplayPhone } from '@/lib/phonePrivacy';

type RenewalTab = 'expiring_soon' | 'expired' | 'all';
type PlanTypeFilter = 'memberships_only' | 'all' | 'trial_only';

export const RenewalsWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { locationId } = useApp();
  const { canViewPhoneNumber } = usePermissions();

  const [activeTab, setActiveTab] = useState<RenewalTab>('expiring_soon');
  const [planType, setPlanType] = useState<PlanTypeFilter>('memberships_only');
  const [searchTerm, setSearchTerm] = useState('');
  const { handleSearchChange } = useGlobalSearchSync(searchTerm, setSearchTerm);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState<number>(() => {
    const sp = new URLSearchParams(window.location.search);
    const p = Number(sp.get('page'));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expirySort, setExpirySort] = useState<'asc' | 'desc' | null>(null);
  const PAGE_SIZE = 15;

  const [selectedRenewMember, setSelectedRenewMember] = useState<Member | null>(null);
  const [editingRemarkId, setEditingRemarkId] = useState<string | null>(null);
  const [draftRemark, setDraftRemark] = useState('');
  const [savingRemarkId, setSavingRemarkId] = useState<string | null>(null);
  const [editingFollowupId, setEditingFollowupId] = useState<string | null>(null);
  const [draftFollowupAt, setDraftFollowupAt] = useState('');
  const [savingFollowupId, setSavingFollowupId] = useState<string | null>(null);

  const handleSaveFollowup = async (memberId: string, nextValue: string | null) => {
    setSavingFollowupId(memberId);
    try {
      await membersApi.updateRenewalFollowup(memberId, {
        followup_at: nextValue ? new Date(nextValue).toISOString() : null,
        claim: true,
      });
      setEditingFollowupId(null);
      await queryClient.invalidateQueries({ queryKey: ['member-renewals'] });
      toast.success(nextValue ? 'Follow-up reminder saved' : 'Follow-up reminder cleared');
    } catch {
      toast.error('Failed to update follow-up reminder');
    } finally {
      setSavingFollowupId(null);
    }
  };

  const handleClaimOnCall = async (member: Member) => {
    if (member.renewal_assigned_to_id) return;
    try {
      await membersApi.updateRenewalFollowup(member.id, { claim: true });
      await queryClient.invalidateQueries({ queryKey: ['member-renewals'] });
    } catch {
      // Non-blocking claim
    }
  };

  const toLocalDateTimeInput = (iso?: string | null) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const handleSaveRemark = async (memberId: string) => {
    setSavingRemarkId(memberId);
    try {
      await membersApi.updateRenewalRemark(memberId, draftRemark.trim());
      setEditingRemarkId(null);
      await queryClient.invalidateQueries({ queryKey: ['member-renewals'] });
      toast.success('Remark updated');
    } catch {
      toast.error('Failed to save remark');
    } finally {
      setSavingRemarkId(null);
    }
  };

  const formatDispositionLabel = (disp?: string | null) => {
    if (!disp) return '';
    return disp
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const getDispositionBadgeClass = (disp?: string | null) => {
    switch (disp) {
      case 'INTERESTED':
      case 'TRIAL_BOOKED':
        return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
      case 'NOT_INTERESTED':
        return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20';
      case 'CALLBACK_REQUESTED':
      case 'FOLLOW_UP_NEEDED':
        return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  // Debounce search
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 350);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [searchTerm]);

  // Sync page to URL search params so returning from member profile preserves page
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (page > 1) {
      sp.set('page', String(page));
    } else {
      sp.delete('page');
    }
    const qs = sp.toString();
    const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    window.history.replaceState(null, '', nextUrl);
  }, [page]);

  // Reset page when tab, plan type, or branch changes (skip initial mount to preserve URL page)
  const isFirstFilterMount = useRef(true);
  useEffect(() => {
    if (isFirstFilterMount.current) {
      isFirstFilterMount.current = false;
      return;
    }
    setPage(1);
  }, [activeTab, planType, locationId]);

  const branchId = locationId && locationId !== 'all' ? locationId : undefined;

  // Query backend members with quick_view for renewals
  const {
    data: responseData,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['member-renewals', activeTab, planType, debouncedSearch, branchId, page],
    queryFn: () => {
      const params: import('@/api/endpoints/membersApi').MemberFilterParams = {
        plan_type: planType,
        page,
        page_size: PAGE_SIZE,
      };
      if (activeTab === 'all') {
        params.status = 'ACTIVE';
      } else {
        params.quick_view = activeTab;
      }
      if (debouncedSearch) params.search = debouncedSearch;
      if (branchId) params.branch_id = branchId;
      return membersApi.getMembers(params);
    },
  });

  const rawMembers = responseData?.results || [];
  const members = React.useMemo(() => {
    let list = rawMembers;
    if (dateFrom || dateTo) {
      list = list.filter((m) => {
        if (!m.expiry_date) return false;
        const d = m.expiry_date.slice(0, 10);
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
        return true;
      });
    }
    if (expirySort) {
      list = [...list].sort((a, b) => {
        const ta = a.expiry_date ? new Date(a.expiry_date).getTime() : 0;
        const tb = b.expiry_date ? new Date(b.expiry_date).getTime() : 0;
        return expirySort === 'asc' ? ta - tb : tb - ta;
      });
    }
    return list;
  }, [rawMembers, dateFrom, dateTo, expirySort]);
  const totalCount = responseData?.count || 0;
  const totalPages = responseData?.total_pages || Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const calculateDaysLeft = (expiryDateStr?: string | null) => {
    if (!expiryDateStr) return null;
    const expiry = new Date(expiryDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    expiry.setHours(0, 0, 0, 0);
    const diffTime = expiry.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-background text-foreground pb-12">
      {/* Top Header */}
      <div className="border-b border-border bg-card/60 backdrop-blur-sm sticky top-0 z-20 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-500" />
              <h1 className="text-xl md:text-2xl font-bold tracking-tight">Membership Renewals</h1>
            </div>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
              Authoritative workspace for managing expiring memberships, contracts, and continuous retention.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await Promise.allSettled([
                  queryClient.invalidateQueries({ queryKey: ['member-renewals'] }),
                  refetch(),
                ]);
              }}
              disabled={isFetching}
              className="text-xs h-9"
            >
              <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto w-full px-4 md:px-8 py-6 space-y-6">
        {/* Tab Filters & Filter Toolbar */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center bg-muted/50 p-1 rounded-lg border border-border overflow-x-auto">
              <button
                onClick={() => setActiveTab('expiring_soon')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                  activeTab === 'expiring_soon'
                    ? 'bg-background text-foreground shadow-sm font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Expiring Soon (30 Days)
              </button>
              <button
                onClick={() => setActiveTab('expired')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                  activeTab === 'expired'
                    ? 'bg-background text-foreground shadow-sm font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Already Expired
              </button>
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                  activeTab === 'all'
                    ? 'bg-background text-foreground shadow-sm font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All Active Contracts
              </button>
            </div>

            <Select
              value={planType}
              onValueChange={(value) => setPlanType(value as PlanTypeFilter)}
            >
              <SelectTrigger className="h-9 w-full sm:w-[220px] text-xs" aria-label="Filter by plan type">
                <div className="flex items-center gap-1.5 truncate">
                  <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <SelectValue placeholder="Plan type" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="memberships_only" className="text-xs">
                  Memberships Only (No Trials)
                </SelectItem>
                <SelectItem value="all" className="text-xs">
                  All Plans (With Trials)
                </SelectItem>
                <SelectItem value="trial_only" className="text-xs">
                  Trials Only
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={handleSearchChange}
                placeholder="Search by name, phone, email, or #..."
                className="pl-9 h-9 text-xs w-full"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-card border border-border rounded-lg px-2.5 h-9 shrink-0">
              <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">
                Expiry:
              </span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-transparent text-xs text-foreground focus:outline-none w-[112px] cursor-pointer"
                aria-label="Filter expiry from date"
              />
              <span className="text-muted-foreground/60 text-xs">→</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-transparent text-xs text-foreground focus:outline-none w-[112px] cursor-pointer"
                aria-label="Filter expiry to date"
              />
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setDateFrom('');
                    setDateTo('');
                  }}
                  className="ml-0.5 p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Clear date filter"
                  aria-label="Clear date filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant={expirySort ? 'secondary' : 'outline'}
              size="sm"
              onClick={() =>
                setExpirySort((prev) =>
                  prev === null ? 'asc' : prev === 'asc' ? 'desc' : null,
                )
              }
              className="h-9 px-3 text-xs gap-1.5 shrink-0"
              title="Sort by contract expiry date"
            >
              {expirySort === 'asc' ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5 text-primary" />
                  <span>Date: Ascending</span>
                </>
              ) : expirySort === 'desc' ? (
                <>
                  <ArrowDown className="w-3.5 h-3.5 text-primary" />
                  <span>Date: Descending</span>
                </>
              ) : (
                <>
                  <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>Sort Date</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Content Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-2 border-b border-border/40 last:border-0">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-full" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-24 rounded-md" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="p-12 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
              <h3 className="font-semibold text-base">Failed to load renewals data</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {error instanceof Error
                  ? error.message
                  : 'An unexpected error occurred while querying membership renewals.'}
              </p>
              <Button size="sm" variant="outline" onClick={() => refetch()} className="text-xs">
                Retry Query
              </Button>
            </div>
          ) : members.length === 0 ? (
            <div className="p-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
                <CheckCircle2 className="w-6 h-6 text-emerald-500" />
              </div>
              <h3 className="font-semibold text-base">No Memberships Requiring Renewal</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {activeTab === 'expiring_soon'
                  ? 'All active member contracts are well within validity. No memberships expiring within the next 30 days.'
                  : activeTab === 'expired'
                  ? 'No expired memberships found matching current criteria.'
                  : 'No active contracts match current search query.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-muted-foreground uppercase tracking-wider font-semibold text-[10px]">
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Current Plan</th>
                    <th className="py-3 px-4">Home Branch</th>
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpirySort((prev) =>
                            prev === null ? 'asc' : prev === 'asc' ? 'desc' : null,
                          )
                        }
                        className="inline-flex items-center gap-1 uppercase tracking-wider font-semibold text-[10px] hover:text-foreground transition-colors"
                        title="Sort by contract expiry date"
                      >
                        <span>Contract Expiry</span>
                        {expirySort === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-primary" />
                        ) : expirySort === 'desc' ? (
                          <ArrowDown className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <ArrowUpDown className="w-3.5 h-3.5 opacity-60" />
                        )}
                      </button>
                    </th>
                    <th className="py-3 px-4">Sessions Left</th>
                    <th className="py-3 px-4">Outstanding</th>
                    <th className="py-3 px-4 min-w-[200px]">Remark</th>
                    <th className="py-3 px-4 min-w-[170px]">Follow-up</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {members.map((member) => {
                    const daysLeft = calculateDaysLeft(member.expiry_date);
                    const isExpiredByDate = daysLeft !== null && daysLeft < 0;
                    const isMembershipExpired =
                      member.membership_status === 'EXPIRED' || member.status === 'EXPIRED';
                    const isExpiringSoon =
                      !isMembershipExpired && daysLeft !== null && daysLeft >= 0 && daysLeft <= 30;

                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-muted/20 transition-colors group cursor-pointer"
                        onClick={() =>
                          navigate({
                            to: '/members/client-360',
                            search: {
                              memberId: member.id,
                              from: 'renewals',
                              returnPage: String(page),
                            } as never,
                          })
                        }
                      >
                        {/* Member identity */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold flex items-center justify-center text-xs shrink-0">
                              {member.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                                {member.name}
                                {member.membership_number && (
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    ({member.membership_number})
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                                {member.phone && <span className="font-mono">{formatDisplayPhone(member.phone, canViewPhoneNumber)}</span>}
                                {member.email && <span className="truncate max-w-[150px]">{member.email}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Package / Plan */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-foreground">
                              {member.package_name || 'Standard Membership'}
                            </span>
                            {member.is_trial && (
                              <Badge
                                variant="secondary"
                                className="text-[10px] py-0 px-1.5 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20"
                              >
                                Trial
                              </Badge>
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground">
                            {member.program_name || 'Fitness Program'}
                          </div>
                        </td>

                        {/* Branch */}
                        <td className="py-3 px-4 text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-muted-foreground/70" />
                            <span>{member.home_branch || 'Primary Branch'}</span>
                          </div>
                        </td>

                        {/* Expiry Date */}
                        <td className="py-3 px-4">
                          <div>
                            <div className="font-medium">{member.expiry_date || 'N/A'}</div>
                            {isExpiredByDate ? (
                              <Badge variant="destructive" className="text-[10px] py-0 px-1.5 mt-0.5">
                                Expired {Math.abs(daysLeft!)} days ago
                              </Badge>
                            ) : isMembershipExpired ? (
                              <Badge variant="destructive" className="text-[10px] py-0 px-1.5 mt-0.5">
                                Expired (Sessions Used)
                              </Badge>
                            ) : isExpiringSoon ? (
                              <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] py-0 px-1.5 mt-0.5">
                                Expires in {daysLeft} day{daysLeft === 1 ? '' : 's'}
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] py-0 px-1.5 mt-0.5">
                                Active ({daysLeft}d left)
                              </Badge>
                            )}
                          </div>
                        </td>

                        {/* Sessions Left */}
                        <td className="py-3 px-4">
                          <div className="font-semibold">
                            {member.home_sessions_remaining !== null && member.home_sessions_remaining !== undefined
                              ? `${member.home_sessions_remaining} sessions`
                              : 'Unlimited'}
                          </div>
                        </td>

                        {/* Outstanding Balance */}
                        <td className="py-3 px-4">
                          {member.outstanding_balance && member.outstanding_balance > 0 ? (
                            <span className="font-semibold text-rose-500">
                              ₹{member.outstanding_balance.toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              Paid
                            </span>
                          )}
                        </td>

                        {/* Remark (Auto-fetched from call disposition + manual edit) */}
                        <td className="py-3 px-4 max-w-[240px]" onClick={(e) => e.stopPropagation()}>
                          {editingRemarkId === member.id ? (
                            <div className="flex items-center gap-1">
                              <Input
                                value={draftRemark}
                                onChange={(e) => setDraftRemark(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveRemark(member.id);
                                  if (e.key === 'Escape') setEditingRemarkId(null);
                                }}
                                placeholder="Add remark..."
                                className="h-7 text-xs px-2"
                                autoFocus
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-emerald-600"
                                disabled={savingRemarkId === member.id}
                                onClick={() => handleSaveRemark(member.id)}
                                title="Save remark"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-muted-foreground"
                                onClick={() => setEditingRemarkId(null)}
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-1.5 group/remark">
                              <div className="space-y-1 min-w-0">
                                {member.latest_call_disposition && (
                                  <Badge
                                    variant="outline"
                                    className={`text-[10px] py-0 px-1.5 ${getDispositionBadgeClass(member.latest_call_disposition)}`}
                                  >
                                    {formatDispositionLabel(member.latest_call_disposition)}
                                  </Badge>
                                )}
                                {(member.renewal_remark || member.latest_call_notes) ? (
                                  <p
                                    className="text-[11px] text-foreground/90 line-clamp-2"
                                    title={member.renewal_remark || member.latest_call_notes || ''}
                                  >
                                    {member.renewal_remark || member.latest_call_notes}
                                  </p>
                                ) : !member.latest_call_disposition ? (
                                  <span className="text-[11px] text-muted-foreground/60 italic">
                                    No remark
                                  </span>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingRemarkId(member.id);
                                  setDraftRemark(member.renewal_remark || member.latest_call_notes || '');
                                }}
                                className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground opacity-0 group-hover/remark:opacity-100 focus:opacity-100 transition-opacity shrink-0"
                                title="Edit remark"
                                aria-label="Edit remark"
                              >
                                <Pencil className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Follow-up Reminder Date & Owner */}
                        <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                          {editingFollowupId === member.id ? (
                            <div className="flex flex-col gap-1.5 min-w-[170px]">
                              <input
                                type="datetime-local"
                                value={draftFollowupAt}
                                onChange={(e) => setDraftFollowupAt(e.target.value)}
                                className="h-7 text-[11px] bg-background border border-border rounded px-1.5"
                              />
                              <div className="flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="default"
                                  className="h-6 text-[10px] px-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                                  disabled={savingFollowupId === member.id || !draftFollowupAt}
                                  onClick={() => handleSaveFollowup(member.id, draftFollowupAt)}
                                >
                                  Save
                                </Button>
                                {member.renewal_followup_at && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 text-[10px] px-1.5 text-rose-500"
                                    disabled={savingFollowupId === member.id}
                                    onClick={() => handleSaveFollowup(member.id, null)}
                                  >
                                    Clear
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 text-[10px] px-1.5"
                                  onClick={() => setEditingFollowupId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              {(() => {
                                const fuIso = member.renewal_followup_at;
                                if (!fuIso) {
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingFollowupId(member.id);
                                        setDraftFollowupAt(toLocalDateTimeInput(new Date().toISOString()));
                                      }}
                                      className="text-[11px] text-primary hover:underline flex items-center gap-1"
                                    >
                                      <Calendar className="w-3 h-3" />
                                      Set reminder
                                    </button>
                                  );
                                }
                                const fuDate = new Date(fuIso);
                                const now = new Date();
                                const isOverdue = fuDate.getTime() < now.getTime();
                                const isToday = fuDate.toDateString() === now.toDateString();
                                const label = fuDate.toLocaleString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                });
                                return (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingFollowupId(member.id);
                                      setDraftFollowupAt(toLocalDateTimeInput(fuIso));
                                    }}
                                    className="text-left group/fu"
                                    title="Click to reschedule follow-up"
                                  >
                                    <Badge
                                      variant="outline"
                                      className={`text-[10px] py-0 px-1.5 ${
                                        isOverdue
                                          ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                          : isToday
                                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                          : 'bg-muted/50 text-foreground border-border'
                                      }`}
                                    >
                                      {isOverdue ? 'Overdue · ' : isToday ? 'Today · ' : ''}
                                      {label}
                                    </Badge>
                                  </button>
                                );
                              })()}
                              <div className="text-[10px] text-muted-foreground">
                                {member.renewal_assigned_to_name ? (
                                  <span>Owner: {member.renewal_assigned_to_name}</span>
                                ) : (
                                  <span className="italic">Unassigned</span>
                                )}
                              </div>
                            </div>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-2">
                            <LeadCallButton
                              memberId={member.id}
                              phone={member.phone}
                              contactName={member.name}
                              onCallStarted={() => handleClaimOnCall(member)}
                            />
                            <Button
                              size="sm"
                              variant="default"
                              className="h-8 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
                              onClick={() => setSelectedRenewMember(member)}
                            >
                              <Calendar className="w-3.5 h-3.5 mr-1" />
                              Renew
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs font-medium"
                              onClick={() =>
                                navigate({
                                  to: '/members/client-360',
                                  search: { memberId: member.id } as never,
                                })
                              }
                            >
                              360
                              <ArrowRight className="w-3.5 h-3.5 ml-1" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination bar */}
          {!isLoading && totalCount > 0 && (
            <div className="border-t border-border px-4 py-3 bg-muted/10 flex items-center justify-between text-xs text-muted-foreground">
              <div>
                Showing <span className="font-medium text-foreground">{(page - 1) * PAGE_SIZE + 1}</span> to{' '}
                <span className="font-medium text-foreground">{Math.min(page * PAGE_SIZE, totalCount)}</span> of{' '}
                <span className="font-medium text-foreground">{totalCount}</span> members
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="h-8 px-2.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                  Prev
                </Button>
                <span className="px-2 font-medium">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="h-8 px-2.5"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Real Renew Modal Trigger */}
      {selectedRenewMember && (
        <RenewModal
          isOpen={true}
          onClose={() => {
            setSelectedRenewMember(null);
            refetch();
          }}
          member={selectedRenewMember}
        />
      )}
    </div>
  );
};