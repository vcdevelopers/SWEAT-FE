import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowDownLeft,
  Banknote,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Phone,
  RotateCcw,
  Search,
  User,
} from "lucide-react";
import { commerceApi, triggerBlobDownload } from "@/api/endpoints/commerceApi";
import type { KpiDrilldownRow, RevenueKpiKey } from "@/types/commerce";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface RevenueReportFilters {
  dateFrom: string;
  dateTo: string;
  branchIds: string[];
  programIds: string[];
  packageIds: string[];
  salesUserIds: string[];
  trainerIds: string[];
}

interface KpiVisualMeta {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  badgeBg: string;
  amountClass: string;
}

const KPI_VISUAL_META: Record<RevenueKpiKey, KpiVisualMeta> = {
  gross_inflow: {
    title: "Total Came In (Gross Inflow)",
    subtitle: "All settled payment transactions matching current filters",
    icon: ArrowDownLeft,
    badgeBg: "bg-emerald-500/10 text-emerald-600",
    amountClass: "text-emerald-600 dark:text-emerald-400",
  },
  refunded: {
    title: "Total Refunded",
    subtitle: "Processed and approved refunds matching current filters",
    icon: RotateCcw,
    badgeBg: "bg-rose-500/10 text-rose-600",
    amountClass: "text-rose-600 dark:text-rose-400",
  },
  net_cash_flow: {
    title: "Net Cash Flow (Recognized)",
    subtitle: "Settled inflows and refunded transactions contributing to net cash flow",
    icon: CheckCircle2,
    badgeBg: "bg-emerald-500/10 text-emerald-600",
    amountClass: "text-emerald-600 dark:text-emerald-400",
  },
  cash_inflow: {
    title: "Physical Cash Inflow",
    subtitle: "Cash receipts collected at studio front desk",
    icon: Banknote,
    badgeBg: "bg-amber-500/10 text-amber-600",
    amountClass: "text-amber-600 dark:text-amber-400",
  },
  online_inflow: {
    title: "Digital / Online Inflow",
    subtitle: "UPI, Card, Bank Transfer, and Razorpay online settlements",
    icon: CreditCard,
    badgeBg: "bg-blue-500/10 text-blue-600",
    amountClass: "text-blue-600 dark:text-blue-400",
  },
  outstanding_dues: {
    title: "Pending / Outstanding Dues",
    subtitle: "Unpaid and partially paid customer orders",
    icon: Clock,
    badgeBg: "bg-amber-500/10 text-amber-600",
    amountClass: "text-amber-600 dark:text-amber-400",
  },
};

const STATUS_BADGE_MAP: Record<string, string> = {
  SUCCESS: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
  PROCESSED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  APPROVED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  REFUNDED: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  PARTIALLY_PAID: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
  PENDING_PAYMENT: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
};

const PAGE_SIZE = 25;

function formatINR(value: string | number | undefined | null): string {
  const num = typeof value === "number" ? value : parseFloat(String(value || "0"));
  if (!Number.isFinite(num)) return "₹0";
  const sign = num < 0 ? "-" : "";
  return `${sign}₹${Math.abs(num).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatStatusLabel(status: string): string {
  return status
    .toLowerCase()
    .split("_")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
}

interface KpiDrilldownModalProps {
  kpi: RevenueKpiKey | null;
  onClose: () => void;
  filters: RevenueReportFilters;
}

export const KpiDrilldownModal: React.FC<KpiDrilldownModalProps> = ({
  kpi,
  onClose,
  filters,
}) => {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const open = kpi !== null;
  const meta = kpi ? KPI_VISUAL_META[kpi] : KPI_VISUAL_META.gross_inflow;
  const Icon = meta.icon;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (kpi) {
      setPage(1);
      setSearchInput("");
      setDebouncedSearch("");
    }
  }, [kpi]);

  useEffect(() => {
    if (open) setPage(1);
  }, [
    open,
    filters.branchIds,
    filters.programIds,
    filters.packageIds,
    filters.salesUserIds,
    filters.trainerIds,
    filters.dateFrom,
    filters.dateTo,
  ]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      "kpi-drilldown",
      kpi,
      filters.branchIds,
      filters.programIds,
      filters.packageIds,
      filters.salesUserIds,
      filters.trainerIds,
      filters.dateFrom,
      filters.dateTo,
      debouncedSearch,
      page,
    ],
    queryFn: () =>
      commerceApi.getKpiDrilldown(kpi as RevenueKpiKey, {
        branch_ids: filters.branchIds,
        program_ids: filters.programIds,
        package_ids: filters.packageIds,
        sales_user_ids: filters.salesUserIds,
        trainer_ids: filters.trainerIds,
        ...(filters.dateFrom ? { date_from: filters.dateFrom } : {}),
        ...(filters.dateTo ? { date_to: filters.dateTo } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        page,
        page_size: PAGE_SIZE,
      }),
    enabled: open,
  });

  const rows: KpiDrilldownRow[] = data?.results || [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const amountLabel = data?.amount_label || "Amount";

  const handleExportExcel = async () => {
    if (!kpi) return;
    try {
      setIsExporting(true);
      const blob = await commerceApi.exportKpiExcel(kpi, {
        branch_ids: filters.branchIds,
        program_ids: filters.programIds,
        package_ids: filters.packageIds,
        sales_user_ids: filters.salesUserIds,
        trainer_ids: filters.trainerIds,
        ...(filters.dateFrom ? { date_from: filters.dateFrom } : {}),
        ...(filters.dateTo ? { date_to: filters.dateTo } : {}),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      });
      const dateTag = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(blob, `sweat_${kpi}_${dateTag}.xlsx`);
      toast.success(`${meta.title} exported to Excel`);
    } catch {
      toast.error("Failed to export Excel report");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[88vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div className="flex items-center gap-2.5">
              <span className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${meta.badgeBg}`}>
                <Icon className="size-4" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold">{meta.title}</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {meta.subtitle}
                </DialogDescription>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="size-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customer name, phone, member ID, or order #..."
                aria-label="Search KPI drill-down records"
                className="h-9 pl-8 text-xs"
              />
            </div>
            <div className="text-xs text-muted-foreground tabular-nums">
              {isLoading ? "Loading..." : `${totalCount.toLocaleString("en-IN")} matching records`}
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleExportExcel}
              disabled={isExporting || isLoading || totalCount === 0}
              className="h-9 px-3 text-xs gap-1.5"
            >
              <Download className="size-3.5" />
              <span>{isExporting ? "Exporting..." : "Export Excel (.xlsx)"}</span>
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto px-6 py-4">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Loading records...
            </div>
          ) : isError ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
              <AlertCircle className="size-6 text-rose-500" />
              <p className="text-xs text-muted-foreground">
                Failed to load records. Please try again.
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="text-xs">
                Retry
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No records match the current filters.
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Ref / Date</th>
                    <th className="py-2.5 px-3 font-semibold">Customer</th>
                    <th className="py-2.5 px-3 font-semibold">Branch</th>
                    <th className="py-2.5 px-3 font-semibold">Program / Package</th>
                    <th className="py-2.5 px-3 font-semibold">Mode / Status</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Order Total</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{amountLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => {
                    const badgeClass =
                      STATUS_BADGE_MAP[row.status] ||
                      "bg-muted text-foreground border-border";
                    return (
                      <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="font-mono font-semibold text-foreground">
                            {row.order_number || row.reference_number}
                          </div>
                          {row.reference_number && row.reference_number !== row.order_number && (
                            <div className="text-[10px] font-mono text-muted-foreground truncate max-w-[140px]">
                              {row.reference_number}
                            </div>
                          )}
                          <div className="text-[11px] text-muted-foreground">
                            {formatDate(row.date)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-semibold text-foreground flex items-center gap-1.5">
                            <User className="size-3 text-muted-foreground shrink-0" />
                            <span>{row.customer_name}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                            {row.customer_phone && (
                              <span className="inline-flex items-center gap-1 font-mono">
                                <Phone className="size-2.5" />
                                {row.customer_phone}
                              </span>
                            )}
                            {row.member_number ? (
                              <span className="font-mono">ID: {row.member_number}</span>
                            ) : row.customer_type ? (
                              <span>{row.customer_type}</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-foreground whitespace-nowrap">
                          <div>{row.branch_name || "Main Studio"}</div>
                          {row.sold_by_name && (
                            <div className="text-[11px] text-muted-foreground">
                              By: {row.sold_by_name}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-top max-w-[220px]">
                          <div className="font-medium text-foreground truncate" title={row.item_summary}>
                            {row.item_summary || "—"}
                          </div>
                          {row.program_name && (
                            <div className="text-[11px] text-muted-foreground truncate">
                              {row.program_name}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-top whitespace-nowrap space-y-1">
                          <div>
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}
                            >
                              {formatStatusLabel(row.status)}
                            </span>
                          </div>
                          {row.payment_mode && (
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {row.payment_mode}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-top text-right tabular-nums text-muted-foreground whitespace-nowrap">
                          {formatINR(row.order_total)}
                        </td>
                        <td className={`py-2.5 px-3 align-top text-right tabular-nums font-bold whitespace-nowrap ${meta.amountClass}`}>
                          {formatINR(row.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground shrink-0">
            <span className="tabular-nums">
              Page {page} of {totalPages} ({totalCount.toLocaleString("en-IN")} records)
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || isLoading}
                className="h-7 px-2.5 text-xs gap-1"
              >
                <ChevronLeft className="size-3.5" />
                Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || isLoading}
                className="h-7 px-2.5 text-xs gap-1"
              >
                Next
                <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
