import React, { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid, GridSpan } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { DashboardCharts, DashboardStats, Sale } from "../types";
import { Page } from "../components/ui/Page";
import { Kpi } from "../components/ui/Kpi";
import { axisTick, chartColors, seriesColors, tooltipStyle } from "../components/ui/chart";

export const AnalyticsPage: React.FC = () => {
  const { organization, formatCurrency, currencySymbol } = useOrganization();
  const [charts, setCharts] = useState<DashboardCharts | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [cData, sData, salesList] = await Promise.all([
        api.getDashboardCharts(),
        api.getDashboardStats(),
        api.getSales({ limit: 300 }),
      ]);
      setCharts(cData);
      setStats(sData);
      setSales(salesList);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const channelData: Record<string, number> = {};
  sales.forEach((s) => {
    const c = s.customer_type || "retail";
    channelData[c] = (channelData[c] || 0) + s.total_price;
  });
  const channelPie = Object.entries(channelData).map(([name, value]) => ({
    name: name.toUpperCase(),
    value: Math.round(value),
  }));

  const compact = (v: number) => `${currencySymbol}${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`;
  const turnover =
    stats && stats.total_stock_value > 0 ? ((stats.total_revenue_30d / stats.total_stock_value) * 12).toFixed(1) : "0.0";

  return (
    <Page
      title="Inventory & Channel Analytics"
      eyebrow={`${organization.name} · Portfolio valuation (${currencySymbol} ${organization.currency})`}
      description="Deep-dive working capital allocation, margin velocity and multi-channel fulfillment ratios."
      actions={<Button label="Refresh Analytics" variant="secondary" icon={<RefreshCw />} isLoading={loading} onClick={loadData} />}
    >
      <Grid columns={{ minWidth: 200 }} gap={4}>
        <Kpi
          label="Balance Sheet Valuation"
          value={formatCurrency(stats?.total_stock_value ?? 0)}
          hint="Current capital in inventory"
        />
        <Kpi
          label="30-Day Revenue"
          value={formatCurrency(stats?.total_revenue_30d ?? 0)}
          hint="Gross channel throughput"
          tone="accent"
        />
        <Kpi label="Active SKUs" value={stats?.total_products || 0} hint="Tracked product lines" />
        <Kpi label="Annualized Turnover" value={`${turnover}x`} hint="Turn velocity benchmark" tone="accent" />
      </Grid>

      <Grid columns={12} gap={4}>
        <GridSpan columns={7}>
          <Card>
            <VStack gap={4}>
              <VStack gap={0.5}>
                <Heading level={3}>Capital Allocation by Category</Heading>
                <Text type="supporting">Total inventory value held per category</Text>
              </VStack>
              <div style={{ height: 280, width: "100%" }}>
                {charts?.category_distribution && charts.category_distribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.category_distribution} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                      <XAxis dataKey="category" tick={axisTick} axisLine={{ stroke: chartColors.grid }} tickLine={false} />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} tickFormatter={compact} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: any) => [formatCurrency(Number(val)), "Stock Value"]} />
                      <Bar dataKey="value" fill={chartColors.accent} radius={[6, 6, 0, 0]} />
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
        </GridSpan>

        <GridSpan columns={5}>
          <Card>
            <VStack gap={4}>
              <VStack gap={0.5}>
                <Heading level={3}>Channel Revenue Contribution</Heading>
                <Text type="supporting">Retail vs wholesale vs online revenue mix</Text>
              </VStack>
              <div style={{ height: 280, width: "100%" }}>
                {channelPie.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={channelPie}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={85}
                        innerRadius={52}
                        paddingAngle={4}
                        stroke="none"
                      >
                        {channelPie.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={seriesColors[index % seriesColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [formatCurrency(Number(v)), "Revenue"]} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <HStack hAlign="center" vAlign="center" height="100%">
                    <Text type="supporting">No channel orders logged.</Text>
                  </HStack>
                )}
              </div>
            </VStack>
          </Card>
        </GridSpan>
      </Grid>
    </Page>
  );
};
