import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Phone,
  Search,
  User,
} from "lucide-react";
import { commerceApi, triggerBlobDownload } from "@/api/endpoints/commerceApi";
import type { Order } from "@/types/commerce";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface OutstandingDuesFilters {
  dateFrom: string;
  dateTo: string;
  branchIds: string[];
  programIds: string[];
  packageIds: string[];
  salesUserIds: string[];
  trainerIds: string[];
}

interface OutstandingDuesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: OutstandingDuesFilters;
  totalOutstandingAmount: number;
  totalPendingOrders: number;
}

const PAGE_SIZE = 25;

function formatINR(value: string | number | undefined | null): string {
  const num = typeof value === "number" ? value : parseFloat(String(value || "0"));
  if (!Number.isFinite(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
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

function getCustomerName(order: Order): string {
  return order.member_name || order.lead_name || "Unknown Customer";
}

function getStatusBadge(status: Order["status"]): { label: string; className: string } {
  if (status === "PARTIALLY_PAID") {
    return {
      label: "Partially Paid",
      className: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    };
  }
  return {
    label: "Pending Payment",
    className: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
  };
}

export const OutstandingDuesModal: React.FC<OutstandingDuesModalProps> = ({
  open,
  onOpenChange,
  filters,
  totalOutstandingAmount,
  totalPendingOrders,
}) => {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (open) {
      setPage(1);
    }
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
      "outstanding-dues-orders",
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
      commerceApi.getOrdersPage({
        branch_ids: filters.branchIds,
        program_ids: filters.programIds,
        package_ids: filters.packageIds,
        sales_user_ids: filters.salesUserIds,
        trainer_ids: filters.trainerIds,
        ...(filters.dateFrom ? { date_from: filters.dateFrom } : {}),
        ...(filters.dateTo ? { date_to: filters.dateTo } : {}),
        status: "OUTSTANDING",
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        page,
        page_size: PAGE_SIZE,
      }),
    enabled: open,
  });

  const orders = data?.results || [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      const blob = await commerceApi.exportOutstandingExcel({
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
      triggerBlobDownload(blob, `sweat_outstanding_dues_${dateTag}.xlsx`);
      toast.success("Outstanding dues exported to Excel");
    } catch {
      toast.error("Failed to export outstanding dues");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[95vw] max-h-[88vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 py-4 border-b border-border shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
            <div className="flex items-center gap-2.5">
              <span className="size-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="size-4" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold">
                  Pending / Outstanding Dues — Customer Breakdown
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5 tabular-nums">
                  Total Outstanding: {formatINR(totalOutstandingAmount)} across{" "}
                  {totalPendingOrders.toLocaleString("en-IN")} unpaid/partial orders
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
                aria-label="Search outstanding orders"
                className="h-9 pl-8 text-xs"
              />
            </div>
            <div className="text-xs text-muted-foreground tabular-nums">
              {isLoading ? "Loading..." : `${totalCount.toLocaleString("en-IN")} matching orders`}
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
              Loading outstanding orders...
            </div>
          ) : isError ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
              <AlertCircle className="size-6 text-rose-500" />
              <p className="text-xs text-muted-foreground">
                Failed to load outstanding orders. Please try again.
              </p>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="text-xs">
                Retry
              </Button>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              No unpaid or partially paid orders match the current filters.
            </div>
          ) : (
            <div className="rounded-lg border border-border overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Order / Date</th>
                    <th className="py-2.5 px-3 font-semibold">Customer</th>
                    <th className="py-2.5 px-3 font-semibold">Branch</th>
                    <th className="py-2.5 px-3 font-semibold">Program / Package</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Order Total</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Paid</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Amount Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order) => {
                    const badge = getStatusBadge(order.status);
                    return (
                      <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="font-mono font-semibold text-foreground">
                            {order.order_number}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {formatDate(order.created_at)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-semibold text-foreground flex items-center gap-1.5">
                            <User className="size-3 text-muted-foreground shrink-0" />
                            <span>{getCustomerName(order)}</span>
                          </div>
                          <div className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                            {order.customer_phone && (
                              <span className="inline-flex items-center gap-1 font-mono">
                                <Phone className="size-2.5" />
                                {order.customer_phone}
                              </span>
                            )}
                            {order.member_number ? (
                              <span className="font-mono">ID: {order.member_number}</span>
                            ) : order.lead && !order.user_profile ? (
                              <span>Lead</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-foreground whitespace-nowrap">
                          <div>{order.branch_name || "Main Studio"}</div>
                          {order.sold_by_name && (
                            <div className="text-[11px] text-muted-foreground">
                              By: {order.sold_by_name}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-top max-w-[220px]">
                          <div className="font-medium text-foreground truncate" title={order.item_summary}>
                            {order.item_summary || "—"}
                          </div>
                          {order.program_name && (
                            <div className="text-[11px] text-muted-foreground truncate">
                              {order.program_name}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 align-top text-right tabular-nums text-muted-foreground whitespace-nowrap">
                          {formatINR(order.total_amount)}
                        </td>
                        <td className="py-2.5 px-3 align-top text-right tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatINR(order.paid_amount)}
                        </td>
                        <td className="py-2.5 px-3 align-top text-right tabular-nums font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                          {formatINR(order.outstanding_balance ?? order.total_amount)}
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
              Page {page} of {totalPages} ({totalCount.toLocaleString("en-IN")} orders)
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
