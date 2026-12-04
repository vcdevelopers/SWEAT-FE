import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Loader2, Search, UserPlus, X } from 'lucide-react';
import { membersApi } from '@/api/endpoints/membersApi';
import { crmApi } from '@/api/endpoints/crmApi';
import type { Lead } from '@/types/crm';

/**
 * Picks the member an assessment belongs to.
 *
 * Choosing from the directory rather than typing a name is what links the assessment to a
 * real member record. Without that link there is no previous assessment to compare against,
 * no entitlement to check, and nothing to show on the member's own history — the record is
 * just a name in a box.
 *
 * Selecting also fills in details the assessment otherwise has to guess at: phone, home
 * branch, and the date of birth and sex the metabolic equation needs. A walk-in or
 * prospective member who is not in the system yet can still be entered by hand.
 */

export interface SelectedMember {
  user_profile_id: string;
  lead_id?: string;
  record_type?: 'MEMBER' | 'LEAD';
  name: string;
  phone: string;
  member_number?: string;
  branch_id?: string;
  date_of_birth?: string;
  gender?: string;
}

interface DirectoryRow {
  key: string;
  record_type: 'MEMBER' | 'LEAD';
  id: string;
  name: string;
  phone: string;
  subtitle: string;
  member_number?: string;
  branch_id?: string;
  date_of_birth?: string;
  gender?: string;
}

interface MemberPickerProps {
  value: SelectedMember | null;
  onSelect: (member: SelectedMember | null) => void;
  /** Manual entry, used when the person is not in the directory (creates a Lead). */
  manualName: string;
  setManualName: (v: string) => void;
  manualPhone: string;
  setManualPhone: (v: string) => void;
  manualEmail?: string | undefined;
  setManualEmail?: ((v: string) => void) | undefined;
  manualGender?: string | undefined;
  setManualGender?: ((v: string) => void) | undefined;
  manualDob?: string | undefined;
  setManualDob?: ((v: string) => void) | undefined;
  leadId?: string | null | undefined;
  manualMode: boolean;
  setManualMode: (v: boolean) => void;
}

export const MemberPicker: React.FC<MemberPickerProps> = ({
  value,
  onSelect,
  manualName,
  setManualName,
  manualPhone,
  setManualPhone,
  manualEmail = '',
  setManualEmail,
  manualGender = '',
  setManualGender,
  manualDob = '',
  setManualDob,
  leadId = null,
  manualMode,
  setManualMode,
}) => {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Close the list when focus moves elsewhere on the page.
  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const { data: memberData, isFetching: fetchingMembers } = useQuery({
    queryKey: ['member-picker-members', debounced],
    queryFn: () => membersApi.getMembers({ page_size: 8, ...(debounced ? { search: debounced } : {}) }),
    enabled: !manualMode,
    placeholderData: (previous) => previous,
  });

  const { data: leadData, isFetching: fetchingLeads } = useQuery({
    queryKey: ['member-picker-leads', debounced],
    queryFn: () => crmApi.getLeadsPaginated({ page_size: 8, ...(debounced ? { search: debounced } : {}) }),
    enabled: !manualMode,
    placeholderData: (previous) => previous,
  });

  const isFetching = fetchingMembers || fetchingLeads;

  const results = useMemo<DirectoryRow[]>(() => {
    const memberRows = ((memberData?.results || []) as Array<{
      id: string;
      name?: string;
      first_name?: string;
      last_name?: string;
      phone?: string;
      member_number?: string;
      home_branch_id?: string;
      home_branch?: string;
      date_of_birth?: string;
      gender?: string;
    }>).map((m): DirectoryRow => ({
      key: `member-${m.id}`,
      record_type: 'MEMBER',
      id: m.id,
      name: m.name || `${m.first_name || ''} ${m.last_name || ''}`.trim() || 'Member',
      phone: m.phone || '',
      subtitle: [m.phone || 'No phone', m.member_number, m.home_branch].filter(Boolean).join(' · '),
      ...(m.member_number !== undefined ? { member_number: m.member_number } : {}),
      ...(m.home_branch_id !== undefined ? { branch_id: m.home_branch_id } : {}),
      ...(m.date_of_birth !== undefined ? { date_of_birth: m.date_of_birth } : {}),
      ...(m.gender !== undefined ? { gender: m.gender } : {}),
    }));

    const leadRows = ((leadData?.results || []) as Lead[])
      .filter((l) => l.current_status !== 'CONVERTED')
      .map((l): DirectoryRow => {
        const fullName = l.full_name || `${l.first_name || ''} ${l.last_name || ''}`.trim() || 'Lead';
        const phone = l.phone_normalized || '';
        return {
          key: `lead-${l.id}`,
          record_type: 'LEAD',
          id: l.id,
          name: fullName,
          phone,
          subtitle: [phone || 'No phone', l.current_status.replace(/_/g, ' '), l.branch_name].filter(Boolean).join(' · '),
          ...(l.branch ? { branch_id: l.branch } : {}),
          ...(l.date_of_birth ? { date_of_birth: l.date_of_birth } : {}),
          ...(l.gender ? { gender: l.gender } : {}),
        };
      });

    return [...memberRows, ...leadRows];
  }, [memberData, leadData]);

  const choose = (row: DirectoryRow) => {
    onSelect({
      user_profile_id: row.record_type === 'MEMBER' ? row.id : '',
      ...(row.record_type === 'LEAD' ? { lead_id: row.id } : {}),
      record_type: row.record_type,
      name: row.name,
      phone: row.phone,
      ...(row.member_number !== undefined ? { member_number: row.member_number } : {}),
      ...(row.branch_id !== undefined ? { branch_id: row.branch_id } : {}),
      ...(row.date_of_birth !== undefined ? { date_of_birth: row.date_of_birth } : {}),
      ...(row.gender !== undefined ? { gender: row.gender } : {}),
    });
    setOpen(false);
    setQuery('');
  };

  if (manualMode) {
    return (
      <div className="sm:col-span-2 space-y-3 rounded-lg border border-border bg-card/50 p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <label className="block text-xs font-semibold text-foreground">
              New Lead Details <span className="text-destructive">*</span>
            </label>
            {leadId && (
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Lead saved
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setManualMode(false)}
            className="text-[11px] text-primary hover:underline"
          >
            Search the directory instead
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Full name <span className="text-destructive">*</span>
            </label>
            <input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="w-full h-10 rounded-lg bg-muted border border-border px-3 text-xs text-foreground"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-muted-foreground mb-1">
              Phone <span className="text-destructive">*</span>
            </label>
            <input
              value={manualPhone}
              onChange={(e) => setManualPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full h-10 rounded-lg bg-muted border border-border px-3 text-xs text-foreground"
            />
          </div>
          {setManualEmail && (
            <div>
              <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                Email (optional)
              </label>
              <input
                type="email"
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder="priya@example.com"
                className="w-full h-10 rounded-lg bg-muted border border-border px-3 text-xs text-foreground"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            {setManualGender && (
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Gender
                </label>
                <select
                  value={manualGender}
                  onChange={(e) => setManualGender(e.target.value)}
                  className="w-full h-10 rounded-lg bg-muted border border-border px-2.5 text-xs text-foreground"
                >
                  <option value="">Select</option>
                  <option value="FEMALE">Female</option>
                  <option value="MALE">Male</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            )}
            {setManualDob && (
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1">
                  Date of birth
                </label>
                <input
                  type="date"
                  value={manualDob}
                  onChange={(e) => setManualDob(e.target.value)}
                  className="w-full h-10 rounded-lg bg-muted border border-border px-2.5 text-xs text-foreground"
                />
              </div>
            )}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Not in the directory yet — continuing will create a Lead in the CRM and link this assessment to them. They can be converted to a Member later from the Leads panel.
        </p>
      </div>
    );
  }

  return (
    <div className="sm:col-span-2 space-y-2" ref={containerRef}>
      <div className="flex items-center justify-between">
        <label className="block text-xs font-medium text-muted-foreground">
          Member <span className="text-destructive">*</span>
        </label>
        <button
          type="button"
          onClick={() => { setManualMode(true); onSelect(null); }}
          className="text-[11px] text-primary hover:underline inline-flex items-center gap-1"
        >
          <UserPlus className="w-3 h-3" />
          Not in the system
        </button>
      </div>

      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{value.name}</p>
            <p className="text-[11px] text-muted-foreground truncate">
              {value.phone || 'No phone on record'}
              {value.member_number ? ` · ${value.member_number}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-muted-foreground hover:text-destructive shrink-0"
            aria-label="Clear selected member"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder="Search member or lead by name, phone or member number"
            className="w-full h-10 rounded-lg bg-muted border border-border pl-9 pr-9 text-xs text-foreground"
          />
          {isFetching && (
            <Loader2 className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}

          {open && (
            <div className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-card shadow-lg max-h-64 overflow-auto">
              {results.length === 0 ? (
                <div className="p-3 text-center space-y-1.5">
                  <p className="text-[11px] text-muted-foreground">
                    {debounced ? `No member matches "${debounced}".` : 'Start typing to search.'}
                  </p>
                  {debounced && (
                    <button
                      type="button"
                      onClick={() => { setManualMode(true); setManualName(debounced); setOpen(false); }}
                      className="text-[11px] text-primary hover:underline"
                    >
                      Enter "{debounced}" manually instead
                    </button>
                  )}
                </div>
              ) : (
                results.map((row: DirectoryRow) => (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => choose(row)}
                    className="w-full text-left px-3 py-2 hover:bg-muted transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium text-foreground truncate">{row.name}</p>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase shrink-0 ${
                            row.record_type === 'LEAD'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {row.record_type}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate">{row.subtitle}</p>
                    </div>
                    <Check className="w-3.5 h-3.5 text-muted-foreground shrink-0 opacity-0" />
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
