import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";

import { useQuery } from "@tanstack/react-query";
import { FunnelBars, TrendChart } from "@/components/enterprise/Charts";
import { PageHeader, PageBody, KpiTile } from "@/components/enterprise/Page";
import { crmApi } from "@/api/endpoints/crmApi";
import { useAuth } from "@/contexts";
import { isMemberUser } from "@/lib/nav";
import { hasPermission } from "@/lib/permissions";
import { WebMemberPortalWorkspace } from "@/components/member-portal/WebMemberPortalWorkspace";

export const Route = createFileRoute("/_shell/")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard · PerformanceOS" },
      {
        name: "description",
        content: "Multi-location fitness and performance executive command center.",
      },
      { property: "og:title", content: "Executive Dashboard · PerformanceOS" },
      {
        property: "og:description",
        content: "Multi-location fitness and performance executive command center.",
      },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();
  // Support previewing Member Portal via ?view=member query parameter
  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isMemberMode = isMemberUser(user) || searchParams?.get('view') === 'member' || searchParams?.get('asMember') === 'true';

  React.useEffect(() => {
    if (!isMemberMode) {
      const brand = user?.branding?.app_name || "SWEAT Elite";
      document.title = `Executive Dashboard · ${brand}`;
    }
  }, [user, isMemberMode]);

  const canViewDashboardMetrics = hasPermission(user, "crm.dashboard.view");

  // Real data from the live CRM dashboard endpoint (replaces the old client-side demo store).
  const { data, isLoading, isError } = useQuery({
    queryKey: ["exec-dashboard-metrics"],
    queryFn: () => crmApi.getDashboardMetrics({}),
    staleTime: 60_000,
    enabled: canViewDashboardMetrics && !isMemberMode,
  });

  // If authenticated user is a Member or viewing as member, render the Web Member Portal workspace
  if (isMemberMode) {
    return <WebMemberPortalWorkspace />;
  }

  const summary = data?.summary;
  const inr = (v: unknown) => `₹${Number(v || 0).toLocaleString("en-IN")}`;
  const num = (v: unknown) => Number(v || 0).toLocaleString("en-IN");

  const tiles: { title: string; value: string }[] = [
    { title: "New Leads", value: num(summary?.new_leads) },
    { title: "Total Leads", value: num(summary?.total_leads) },
    { title: "Open Leads", value: num(summary?.open_leads) },
    { title: "Converted", value: num(summary?.converted_members) },
    { title: "Conversion Rate", value: `${Number(summary?.conversion_rate || 0)}%` },
    { title: "Trials Booked", value: num(summary?.trials_booked) },
    { title: "Paid Revenue", value: inr(summary?.paid_revenue) },
    { title: "Needs Attention", value: num(summary?.leads_requiring_attention) },
  ];

  const trend = (data?.trends ?? []).map((t) => ({
    month: t.display_date || t.date,
    revenue: Number(t.paid_revenue || 0),
  }));
  const funnel = (data?.funnel ?? []).map((s) => ({
    stage: s.display_label || s.status,
    count: Number(s.count || 0),
  }));

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <PageHeader
        title="Executive Dashboard"
        description="Real-time multi-location revenue metrics, lead acquisition, trials, and conversion funnel."
      />

      <PageBody>
        {!canViewDashboardMetrics ? (
          <div className="rounded-xl border border-border/60 bg-muted/40 p-4 text-sm text-muted-foreground">
            You don&apos;t have permission to view executive dashboard metrics. Contact your
            administrator if you need access.
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            Could not load dashboard metrics. Please refresh or try again shortly.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 mb-6">
              {tiles.map((t) => (
                <KpiTile key={t.title} title={t.title} value={isLoading ? "…" : t.value} />
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <section className="rounded-2xl border border-border/60 bg-card p-4 sm:p-5 shadow-xs lg:col-span-2">
                <h2 className="mb-3 text-sm sm:text-base font-semibold text-foreground">Revenue Trend</h2>
                {trend.length > 0 ? (
                  <TrendChart
                    data={trend as unknown as Record<string, unknown>[]}
                    xKey="month"
                    series={[{ key: "revenue", label: "Revenue", color: "var(--color-chart-1)" }]}
                  />
                ) : (
                  <div className="h-48 flex items-center justify-center text-xs text-muted-foreground">
                    {isLoading ? "Loading…" : "No revenue in the selected period."}
                  </div>
                )}
              </section>
              <section className="rounded-2xl border border-border/60 bg-card p-4 sm:p-5 shadow-xs">
                <h2 className="mb-3 text-sm sm:text-base font-semibold text-foreground">Lead Funnel</h2>
                {funnel.length > 0 ? (
                  <FunnelBars data={funnel} />
                ) : (
                  <div className="h-48 flex items-center justify-center text-xs text-muted-foreground">
                    {isLoading ? "Loading…" : "No funnel data."}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </PageBody>
    </div>
  );
}
