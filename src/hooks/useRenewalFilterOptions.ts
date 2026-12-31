/**
 * src/hooks/useRenewalFilterOptions.ts — Fetches DB-backed filter options
 * (locations/branches, programs, and packages) for the Renewals workspace.
 */

import { useQuery } from '@tanstack/react-query';
import { crmApi } from '@/api/endpoints/crmApi';
import { catalogApi } from '@/api/endpoints/catalogApi';
import type { Package } from '@/types/catalog';

export interface RenewalBranchOption {
  id: string;
  name: string;
}

export interface RenewalProgramOption {
  id: string;
  name: string;
  code?: string;
}

interface UseRenewalFilterOptionsParams {
  effectiveBranchId?: string | undefined;
  selectedProgram: string;
}

export function useRenewalFilterOptions({
  effectiveBranchId,
  selectedProgram,
}: UseRenewalFilterOptionsParams) {
  const { data: branches = [], isLoading: isLoadingBranches } = useQuery<RenewalBranchOption[]>({
    queryKey: ['renewal-filter-branches'],
    queryFn: () => crmApi.getBranches(),
    staleTime: 60_000,
  });

  const { data: programs = [], isLoading: isLoadingPrograms } = useQuery<RenewalProgramOption[]>({
    queryKey: ['renewal-filter-programs', effectiveBranchId ?? 'all'],
    queryFn: () => crmApi.getPrograms(effectiveBranchId),
    staleTime: 60_000,
  });

  const { data: packages = [], isLoading: isLoadingPackages } = useQuery<Package[]>({
    queryKey: ['renewal-filter-packages', selectedProgram],
    queryFn: () =>
      catalogApi.getPackages({
        ...(selectedProgram && selectedProgram !== 'all'
          ? { program_id: selectedProgram }
          : {}),
        status: 'ACTIVE',
      }),
    staleTime: 60_000,
  });

  return {
    branches,
    programs,
    packages,
    isLoadingBranches,
    isLoadingPrograms,
    isLoadingPackages,
  };
}
