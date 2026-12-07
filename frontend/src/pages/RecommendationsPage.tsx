import React, { useEffect, useState } from "react";
import { AlertTriangle, Clock, PackagePlus, RefreshCw, ShieldAlert } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { Recommendation, RecommendationOverview } from "../types";
import { Page } from "../components/ui/Page";
import { Kpi } from "../components/ui/Kpi";

type RecRow = Recommendation & Record<string, unknown>;

const urgencyBadge = (urgency: Recommendation["urgency"]) => {
  if (urgency === "critical") return <Badge label="Critical deficit" variant="error" />;
  if (urgency === "high") return <Badge label="Reorder triggered" variant="warning" />;
  if (urgency === "medium") return <Badge label="Approaching ROP" variant="neutral" />;
  return <Badge label="Healthy" variant="success" />;
};

export const RecommendationsPage: React.FC = () => {
  const { organization, formatCurrency, currencySymbol } = useOrganization();
  const showToast = useToast();
  const [data, setData] = useState<RecommendationOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const loadRecommendations = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.getRecommendations());
    } catch (err: any) {
      setError(err.message || "Failed to load replenishment recommendations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, []);

  const handleInstantReorder = async (rec: Recommendation) => {
    if (!rec.suggested_order_qty || rec.suggested_order_qty <= 0) return;
    setActionLoadingId(rec.product_id);
    try {
      await api.restockProduct(rec.product_id, rec.suggested_order_qty);
      showToast({
        body: `Inbound PO confirmed: added ${rec.suggested_order_qty} units of ${rec.product_name} into inventory.`,
      });
      loadRecommendations();
      window.dispatchEvent(new CustomEvent("stockmind:refresh"));
    } catch (err: any) {
      showToast({ body: `Restock failed: ${err.message}`, type: "error" });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <Page
      title="Intelligent Replenishment Optimization"
      eyebrow={`${organization.name} · Replenishment strategy (${currencySymbol} ${organization.currency})`}
      description="Dynamic reorder point (ROP) calculation based on demand velocity, supplier lead time and statistical safety buffers."
      actions={
        <Button
          label="Recompute Optimization"
          variant="secondary"
          icon={<RefreshCw />}
          isLoading={loading}
          onClick={loadRecommendations}
        />
      }
    >
      {error && <Banner status="error" title={error} />}

      {data && (
        <Grid columns={{ minWidth: 200 }} gap={4}>
          <Kpi
            label="Critical deficit"
            value={data.critical_count}
            hint="Stockout or below lead time"
            icon={<ShieldAlert size={16} />}
          />
          <Kpi
            label="Reorder triggered"
            value={data.high_count}
            hint="Stock at or below reorder point"
            icon={<AlertTriangle size={16} />}
          />
          <Kpi
            label="Monitor closely"
            value={data.medium_count}
            hint="Within 35% of ROP"
            icon={<Clock size={16} />}
          />
          <Kpi
            label="Required capital"
            value={formatCurrency(data.total_capital_required)}
            hint="To satisfy reorder triggers"
            tone="accent"
          />
        </Grid>
      )}

      {loading && !data ? (
        <HStack hAlign="center" gap={2} padding={8}>
          <Spinner size="md" />
          <Text type="supporting">Evaluating stockout run rates across the SKU catalog...</Text>
        </HStack>
      ) : !data || data.items.length === 0 ? (
        <Card>
          <EmptyState title="No recommendations generated" description="Add products and record sales to generate reorder recommendations." />
        </Card>
      ) : (
        <Card padding={0}>
          <Table<RecRow>
            data={data.items as RecRow[]}
            idKey="product_id"
            hasHover
            columns={[
              {
                key: "product_name",
                header: "Product",
                width: { type: "proportional", value: 3, minWidth: 260 },
                renderCell: (r) => (
                  <VStack gap={0.5}>
                    <Text type="label">{r.product_name}</Text>
                    <Text type="supporting">
                      {r.sku} · {r.supplier_name}
                    </Text>
                    <Text type="supporting">{r.reasoning}</Text>
                  </VStack>
                ),
              },
              { key: "urgency", header: "Urgency", renderCell: (r) => urgencyBadge(r.urgency) },
              {
                key: "current_stock",
                header: "Stock",
                align: "end",
                renderCell: (r) => `${r.current_stock} units`,
              },
              {
                key: "daily_run_rate",
                header: "Velocity",
                align: "end",
                renderCell: (r) => `${r.daily_run_rate} /day`,
              },
              {
                key: "days_until_stockout",
                header: "Days to stockout",
                align: "end",
                renderCell: (r) => (
                  <Text color={r.days_until_stockout <= r.lead_time_days ? "accent" : "primary"}>
                    {r.days_until_stockout} days
                  </Text>
                ),
              },
              {
                key: "lead_time_days",
                header: "Lead time",
                align: "end",
                renderCell: (r) => `${r.lead_time_days} days`,
              },
              {
                key: "safety_stock",
                header: "Safety buffer",
                align: "end",
                renderCell: (r) => `${r.safety_stock} units`,
              },
              {
                key: "reorder_point",
                header: "Reorder point",
                align: "end",
                renderCell: (r) => `${r.reorder_point} units`,
              },
              {
                key: "estimated_cost",
                header: "Recommended PO",
                align: "end",
                renderCell: (r) =>
                  r.action_required ? (
                    <VStack gap={0} hAlign="end">
                      <Text type="label">{r.suggested_order_qty} units</Text>
                      <Text type="supporting">{formatCurrency(r.estimated_cost)}</Text>
                    </VStack>
                  ) : (
                    "—"
                  ),
              },
              {
                key: "action",
                header: "",
                align: "end",
                renderCell: (r) =>
                  r.action_required ? (
                    <Button
                      label="Place Reorder"
                      size="sm"
                      variant="primary"
                      icon={<PackagePlus />}
                      isLoading={actionLoadingId === r.product_id}
                      onClick={() => handleInstantReorder(r)}
                    />
                  ) : null,
              },
            ]}
          />
        </Card>
      )}
    </Page>
  );
};
