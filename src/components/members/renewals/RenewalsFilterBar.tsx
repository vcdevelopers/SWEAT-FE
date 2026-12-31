/**
 * src/components/members/renewals/RenewalsFilterBar.tsx — Modular filter toolbar
 * for the Renewals workspace (tabs, plan type, location, program, package, search, date range, sort).
 */

import React from 'react';
import {
  Calendar,
  Search,
  Filter,
  Building2,
  Layers,
  Package as PackageIcon,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Package } from '@/types/catalog';
import type {
  RenewalBranchOption,
  RenewalProgramOption,
} from '@/hooks/useRenewalFilterOptions';

export type RenewalTab = 'expiring_soon' | 'expired' | 'all';
export type PlanTypeFilter = 'memberships_only' | 'all' | 'trial_only';
export type ExpirySortOrder = 'asc' | 'desc' | null;

interface RenewalsFilterBarProps {
  activeTab: RenewalTab;
  onTabChange: (tab: RenewalTab) => void;
  planType: PlanTypeFilter;
  onPlanTypeChange: (planType: PlanTypeFilter) => void;
  searchTerm: string;
  onSearchChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  selectedBranch: string;
  onBranchChange: (branchId: string) => void;
  selectedProgram: string;
  onProgramChange: (programId: string) => void;
  selectedPackage: string;
  onPackageChange: (packageId: string) => void;
  branches: RenewalBranchOption[];
  programs: RenewalProgramOption[];
  packages: Package[];
  dateFrom: string;
  dateTo: string;
  onDateFromChange: (val: string) => void;
  onDateToChange: (val: string) => void;
  onClearDates: () => void;
  expirySort: ExpirySortOrder;
  onToggleExpirySort: () => void;
  onClearDropdownFilters: () => void;
}

const TAB_OPTIONS: Array<{ id: RenewalTab; label: string }> = [
  { id: 'expiring_soon', label: 'Expiring Soon (30 Days)' },
  { id: 'expired', label: 'Already Expired' },
  { id: 'all', label: 'All Active Contracts' },
];

export const RenewalsFilterBar: React.FC<RenewalsFilterBarProps> = ({
  activeTab,
  onTabChange,
  planType,
  onPlanTypeChange,
  searchTerm,
  onSearchChange,
  selectedBranch,
  onBranchChange,
  selectedProgram,
  onProgramChange,
  selectedPackage,
  onPackageChange,
  branches,
  programs,
  packages,
  dateFrom,
  dateTo,
  onDateFromChange,
  onDateToChange,
  onClearDates,
  expirySort,
  onToggleExpirySort,
  onClearDropdownFilters,
}) => {
  const hasDropdownFilters =
    selectedBranch !== 'all' || selectedProgram !== 'all' || selectedPackage !== 'all';

  return (
    <div className="space-y-3">
      {/* Row 1: Status Tabs + Plan Type */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center bg-muted/50 p-1 rounded-lg border border-border overflow-x-auto">
          {TAB_OPTIONS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-background text-foreground shadow-sm font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Select
          value={planType}
          onValueChange={(value) => onPlanTypeChange(value as PlanTypeFilter)}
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

      {/* Row 2: Search + Location / Program / Package + Date Range + Sort */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={onSearchChange}
            placeholder="Search by name, phone, email, or #..."
            className="pl-9 h-9 text-xs w-full"
          />
        </div>

        <Select value={selectedBranch} onValueChange={onBranchChange}>
          <SelectTrigger className="h-9 w-full sm:w-[170px] text-xs" aria-label="Filter by location">
            <div className="flex items-center gap-1.5 truncate">
              <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All Locations" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              All Locations
            </SelectItem>
            {branches.map((branch) => (
              <SelectItem key={branch.id} value={branch.id} className="text-xs">
                {branch.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedProgram} onValueChange={onProgramChange}>
          <SelectTrigger className="h-9 w-full sm:w-[170px] text-xs" aria-label="Filter by program">
            <div className="flex items-center gap-1.5 truncate">
              <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All Programs" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              All Programs
            </SelectItem>
            {programs.map((prog) => (
              <SelectItem key={prog.id} value={prog.id} className="text-xs">
                {prog.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedPackage} onValueChange={onPackageChange}>
          <SelectTrigger className="h-9 w-full sm:w-[180px] text-xs" aria-label="Filter by package">
            <div className="flex items-center gap-1.5 truncate">
              <PackageIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All Packages" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">
              All Packages
            </SelectItem>
            {packages.map((pkg) => (
              <SelectItem key={pkg.id} value={pkg.id} className="text-xs">
                {pkg.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1.5 bg-card border border-border rounded-lg px-2.5 h-9 shrink-0">
          <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">
            Expiry:
          </span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            className="bg-transparent text-xs text-foreground focus:outline-none w-[112px] cursor-pointer"
            aria-label="Filter expiry from date"
          />
          <span className="text-muted-foreground/60 text-xs">→</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            className="bg-transparent text-xs text-foreground focus:outline-none w-[112px] cursor-pointer"
            aria-label="Filter expiry to date"
          />
          {(dateFrom || dateTo) && (
            <button
              type="button"
              onClick={onClearDates}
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
          onClick={onToggleExpirySort}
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

        {hasDropdownFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearDropdownFilters}
            className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Reset Filters
          </Button>
        )}
      </div>
    </div>
  );
};
