import React from "react";
import {
  ArrowDownLeft,
  Banknote,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  RotateCcw,
} from "lucide-react";
import type { RevenueKpiKey } from "@/types/commerce";

interface RevenueKpiGridProps {
  loading: boolean;
  grossInflow: number;
  settledOrders: number;
  refundedAmount: number;
  refundCount: number;
  netCashFlow: number;
  cashCollected: number;
  cashTxnCount: number;
  onlineCollected: number;
  onlineTxnCount: number;
  outstandingAmount: number;
  pendingOrders: number;
  formatCompact: (val: number) => string;
  formatFull: (val: number) => string;
  onSelectKpi: (kpi: RevenueKpiKey) => void;
}

interface KpiCardConfig {
  kpi: RevenueKpiKey;
  title: string;
  value: number;
  subtext: string;
  icon: React.ElementType;
  borderClass: string;
  titleClass: string;
  iconBgClass: string;
  valueClass: string;
  actionClass: string;
}

export const RevenueKpiGrid: React.FC<RevenueKpiGridProps> = ({
  loading,
  grossInflow,
  settledOrders,
  refundedAmount,
  refundCount,
  netCashFlow,
  cashCollected,
  cashTxnCount,
  onlineCollected,
  onlineTxnCount,
  outstandingAmount,
  pendingOrders,
  formatCompact,
  formatFull,
  onSelectKpi,
}) => {
  const cashPct = grossInflow > 0 ? Math.round((cashCollected / grossInflow) * 100) : 0;
  const onlinePct = grossInflow > 0 ? Math.round((onlineCollected / grossInflow) * 100) : 0;

  const cards: KpiCardConfig[] = [
    {
      kpi: "gross_inflow",
      title: "Total Came In (Gross Inflow)",
      value: grossInflow,
      subtext: `${formatFull(grossInflow)} · ${settledOrders.toLocaleString("en-IN")} paid orders`,
      icon: ArrowDownLeft,
      borderClass: "border-emerald-500/25 hover:border-emerald-500/60 hover:bg-emerald-500/[0.03]",
      titleClass: "text-emerald-700 dark:text-emerald-400",
      iconBgClass: "bg-emerald-500/10 text-emerald-600",
      valueClass: "text-foreground",
      actionClass: "text-emerald-600 dark:text-emerald-400",
    },
    {
      kpi: "refunded",
      title: "Total Refunded",
      value: refundedAmount,
      subtext: `${formatFull(refundedAmount)} · ${refundCount} processed refund(s)`,
      icon: RotateCcw,
      borderClass: "border-rose-500/25 hover:border-rose-500/60 hover:bg-rose-500/[0.03]",
      titleClass: "text-rose-600 dark:text-rose-400",
      iconBgClass: "bg-rose-500/10 text-rose-600",
      valueClass: "text-rose-600 dark:text-rose-400",
      actionClass: "text-rose-600 dark:text-rose-400",
    },
    {
      kpi: "net_cash_flow",
      title: "Net Cash Flow (Recognized)",
      value: netCashFlow,
      subtext: `${formatFull(netCashFlow)} · Gross minus refunds`,
      icon: CheckCircle2,
      borderClass: "border-primary/25 hover:border-primary/60 hover:bg-primary/[0.03]",
      titleClass: "text-primary",
      iconBgClass: "bg-primary/10 text-primary",
      valueClass: "text-emerald-600 dark:text-emerald-400",
      actionClass: "text-primary",
    },
    {
      kpi: "cash_inflow",
      title: "Physical Cash Inflow",
      value: cashCollected,
      subtext: `${formatFull(cashCollected)} · ${cashTxnCount.toLocaleString("en-IN")} receipts (${cashPct}%)`,
      icon: Banknote,
      borderClass: "border-amber-500/25 hover:border-amber-500/60 hover:bg-amber-500/[0.03]",
      titleClass: "text-amber-700 dark:text-amber-400",
      iconBgClass: "bg-amber-500/10 text-amber-600",
      valueClass: "text-foreground",
      actionClass: "text-amber-600 dark:text-amber-400",
    },
    {
      kpi: "online_inflow",
      title: "Digital / Online Inflow",
      value: onlineCollected,
      subtext: `${formatFull(onlineCollected)} · ${onlineTxnCount.toLocaleString("en-IN")} UPI / Card / Bank (${onlinePct}%)`,
      icon: CreditCard,
      borderClass: "border-blue-500/25 hover:border-blue-500/60 hover:bg-blue-500/[0.03]",
      titleClass: "text-blue-600 dark:text-blue-400",
      iconBgClass: "bg-blue-500/10 text-blue-600",
      valueClass: "text-foreground",
      actionClass: "text-blue-600 dark:text-blue-400",
    },
    {
      kpi: "outstanding_dues",
      title: "Pending / Outstanding Dues",
      value: outstandingAmount,
      subtext: `${formatFull(outstandingAmount)} · ${pendingOrders.toLocaleString("en-IN")} unpaid/partial orders`,
      icon: Clock,
      borderClass: "border-border hover:border-amber-500/60 hover:bg-amber-500/[0.03]",
      titleClass: "text-amber-600 dark:text-amber-400",
      iconBgClass: "bg-amber-500/10 text-amber-600",
      valueClass: "text-foreground",
      actionClass: "text-amber-600 dark:text-amber-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.kpi}
            type="button"
            onClick={() => onSelectKpi(card.kpi)}
            className={`min-w-0 rounded-xl border bg-card p-4 shadow-xs flex flex-col justify-between text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer group ${card.borderClass}`}
          >
            <div className="flex items-center justify-between gap-2 w-full">
              <span className={`text-xs font-semibold ${card.titleClass}`}>{card.title}</span>
              <span
                className={`size-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconBgClass}`}
              >
                <Icon className="size-4" />
              </span>
            </div>
            <div className="mt-2 min-w-0 w-full">
              <div
                className={`text-2xl font-extrabold tracking-tight tabular-nums truncate ${card.valueClass}`}
              >
                {loading ? "..." : formatCompact(card.value)}
              </div>
              <div className="text-xs text-muted-foreground mt-1 flex items-center justify-between gap-2 tabular-nums">
                <span className="truncate">{card.subtext}</span>
                <span
                  className={`inline-flex items-center gap-0.5 text-[11px] font-medium shrink-0 group-hover:underline ${card.actionClass}`}
                >
                  View <ChevronRight className="size-3" />
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
