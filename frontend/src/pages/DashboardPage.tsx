import React, { useEffect, useState } from "react";
import { AlertTriangle, Plus, RefreshCw, ShieldAlert, ShoppingCart, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid, GridSpan } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Table } from "@astryxdesign/core/Table";
import { Heading, Text } from "@astryxdesign/core/Text";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { DashboardCharts, DashboardStats } from "../types";
import { Page } from "../components/ui/Page";
import { Kpi } from "../components/ui/Kpi";
import { axisTick, chartColors, tooltipStyle } from "../components/ui/chart";

interface DashboardPageProps {
  navigate: (route: string) => void;
}

type TopProduct = DashboardCharts["top_products"][number];

export const DashboardPage: React.FC<DashboardPageProps> = ({ navigate }) => {
  const { organization, formatCurrency, currencySymbol } = useOrganization();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [charts, setCharts] = useState<DashboardCharts | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sData, cData] = await Promise.all([api.getDashboardStats(), api.getDashboardCharts()]);
      setStats(sData);
      setCharts(cData);
    } catch (err: any) {
      setError(err.message || "Failed to load dashboard metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const handleRefresh = () => fetchData();
    window.addEventListener("stockmind:refresh", handleRefresh);
    return () => window.removeEventListener("stockmind:refresh", handleRefresh);
  }, []);

  const totalSkus = Math.max(1, stats?.total_products || 1);
  const health = charts?.stock_health;
  const compact = (v: number) => `${currencySymbol}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`;

  const healthRows = [
    { label: "Healthy Inventory", count: health?.healthy ?? 0, variant: "success" as const },
    { label: "Low Stock Warning", count: health?.low_stock ?? 0, variant: "warning" as const },
    { label: "Stockout Active", count: health?.out_of_stock ?? 0, variant: "error" as const },
  ];

  return (
    <Page
      title="Executive Command Center"
      eyebrow={`${organization.name} · Default currency ${currencySymbol} ${organization.currency}`}
      description={`Real-time stock valuation, demand velocity and automated replenishment in ${currencySymbol} ${organization.currency}.`}
      actions={
        <>
          <Button
            label="Refresh"
            variant="secondary"
            icon={<RefreshCw />}
            isLoading={loading}
            onClick={fetchData}
          />
          <Button label="Add Product" variant="primary" icon={<Plus />} onClick={() => navigate("/inventory")} />
          <Button label="Record Sale" variant="secondary" icon={<ShoppingCart />} onClick={() => navigate("/sales")} />
        </>
      }
    >
      {error && (
        <Banner
          status="error"
          title="Failed to connect to backend"
          description={error}
          endContent={<Button label="Retry" size="sm" variant="secondary" onClick={fetchData} />}
        />
      )}

      <Grid columns={{ minWidth: 220 }} gap={4}>
        <Kpi
          label="Total Stock Value"
          value={formatCurrency(stats?.total_stock_value ?? 0)}
          hint={`${stats?.total_products || 0} active catalog SKUs`}
        />
        <Kpi
          label="30-Day Revenue"
          value={formatCurrency(stats?.total_revenue_30d ?? 0)}
          hint={`${stats?.total_units_sold_30d || 0} units dispatched`}
          icon={<TrendingUp size={16} />}
        />
        <Kpi
          label="Stockout Risks"
          value={stats?.stockout_risk_count ?? 0}
          hint="Days of cover below lead time"
          icon={<AlertTriangle size={16} />}
          onClick={() => navigate("/recommendations")}
        />
        <Kpi
          label="Reorders Triggered"
          value={stats?.reorder_pending_count ?? 0}
          hint="Inventory at or below reorder point"
          icon={<ShieldAlert size={16} />}
          tone="accent"
          onClick={() => navigate("/recommendations")}
        />
      </Grid>

      <Grid columns={12} gap={4}>
        <GridSpan columns={8}>
          <Card>
            <VStack gap={4}>
              <VStack gap={0.5}>
                <Heading level={3}>30-Day Demand Velocity & Revenue ({currencySymbol})</Heading>
                <Text type="supporting">Aggregated daily sales transactions for {organization.name}</Text>
              </VStack>
              <div style={{ height: 260, width: "100%" }}>
                {charts?.sales_trend && charts.sales_trend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.sales_trend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartColors.accent} stopOpacity={0.25} />
                          <stop offset="95%" stopColor={chartColors.accent} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                      <XAxis
                        dataKey="date"
                        tickFormatter={(v) => v.slice(5)}
                        tick={axisTick}
                        axisLine={{ stroke: chartColors.grid }}
                        tickLine={false}
                      />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} tickFormatter={compact} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: any, name: any) => [
                          String(name) === "revenue" ? formatCurrency(Number(val)) : `${val} units`,
                          String(name) === "revenue" ? "Revenue" : "Units Sold",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke={chartColors.accent}
                        strokeWidth={2}
                        fill="url(#revenueFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <HStack hAlign="center" vAlign="center" height="100%">
                    <Text type="supporting">{loading ? "Aggregating sales series..." : "No sales data recorded yet."}</Text>
                  </HStack>
                )}
              </div>
            </VStack>
          </Card>
        </GridSpan>

        <GridSpan columns={4}>
          <Card>
            <VStack gap={4}>
              <VStack gap={0.5}>
                <Heading level={3}>Stock Health Status</Heading>
                <Text type="supporting">Active stock positions evaluated against minimum thresholds</Text>
              </VStack>
              <VStack gap={4}>
                {healthRows.map((row) => (
                  <VStack key={row.label} gap={1}>
                    <HStack hAlign="between" vAlign="center">
                      <HStack gap={2} vAlign="center">
                        <StatusDot variant={row.variant} label={row.label} />
                        <Text type="label">{row.label}</Text>
                      </HStack>
                      <Text type="supporting">{row.count} SKUs</Text>
                    </HStack>
                    <ProgressBar
                      label={row.label}
                      isLabelHidden
                      value={(row.count / totalSkus) * 100}
                      variant={row.variant}
                    />
                  </VStack>
                ))}
              </VStack>
              <Button
                label="View Full Inventory Catalog"
                variant="secondary"
                width="100%"
                onClick={() => navigate("/inventory")}
              />
            </VStack>
          </Card>
        </GridSpan>
      </Grid>

      <Grid columns={{ minWidth: 420 }} gap={4}>
        <Card>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center">
              <Heading level={3}>Capital Valuation by Category</Heading>
              <Text type="supporting">
                {organization.currency} ({currencySymbol})
              </Text>
            </HStack>
            <div style={{ height: 240, width: "100%" }}>
              {charts?.category_distribution && charts.category_distribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={charts.category_distribution}
                    layout="vertical"
                    margin={{ left: 10, right: 20, top: 5, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={chartColors.grid} />
                    <XAxis type="number" tick={axisTick} tickFormatter={compact} />
                    <YAxis type="category" dataKey="category" tick={axisTick} width={110} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val: any) => [formatCurrency(Number(val)), "Capital Allocated"]}
                    />
                    <Bar dataKey="value" fill={chartColors.accent} radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <HStack hAlign="center" vAlign="center" height="100%">
                  <Text type="supporting">No category data available.</Text>
                </HStack>
              )}
            </div>
          </VStack>
        </Card>

        <Card>
          <VStack gap={4}>
            <HStack hAlign="between" vAlign="center">
              <Heading level={3}>Top Selling Products</Heading>
              <Text type="supporting">By revenue ({currencySymbol})</Text>
            </HStack>
            <Table<TopProduct & Record<string, unknown>>
              data={(charts?.top_products ?? []) as (TopProduct & Record<string, unknown>)[]}
              idKey="name"
              density="compact"
              hasHover
              columns={[
                { key: "name", header: "Product" },
                {
                  key: "quantity",
                  header: "Units",
                  align: "end",
                  renderCell: (p) => p.quantity.toLocaleString("en-IN"),
                },
                {
                  key: "revenue",
                  header: "Gross Revenue",
                  align: "end",
                  renderCell: (p) => formatCurrency(p.revenue),
                },
              ]}
            />
            {(!charts?.top_products || charts.top_products.length === 0) && (
              <Text type="supporting">No order data recorded yet.</Text>
            )}
          </VStack>
        </Card>
      </Grid>
    </Page>
  );
};
