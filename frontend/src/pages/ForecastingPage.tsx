import React, { useEffect, useState } from "react";
import { Cpu, Info, RefreshCw } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Field } from "@astryxdesign/core/Field";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Heading, Text } from "@astryxdesign/core/Text";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { Product, ProductForecast } from "../types";
import { Page } from "../components/ui/Page";
import { Kpi } from "../components/ui/Kpi";
import { axisTick, chartColors, tooltipStyle } from "../components/ui/chart";

const HORIZONS = [14, 30, 60];

export const ForecastingPage: React.FC = () => {
  const { organization, currencySymbol } = useOrganization();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [horizonDays, setHorizonDays] = useState<number>(30);
  const [forecastData, setForecastData] = useState<ProductForecast | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getProducts()
      .then((prods) => {
        setProducts(prods);
        if (prods.length > 0) setSelectedProductId(prods[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  const fetchForecast = async (pId: string, horizon: number) => {
    if (!pId) return;
    setLoading(true);
    setError(null);
    try {
      setForecastData(await api.getForecast(pId, horizon));
    } catch (err: any) {
      setError(err.message || "Failed to generate forecast");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProductId) fetchForecast(selectedProductId, horizonDays);
  }, [selectedProductId, horizonDays]);

  const chartData: any[] = [];
  if (forecastData) {
    forecastData.historical.forEach((h) =>
      chartData.push({ date: h.date, historical: h.units, predicted: null, lower_bound: null, upper_bound: null }),
    );
    forecastData.forecast.forEach((f) =>
      chartData.push({
        date: f.date,
        historical: null,
        predicted: f.predicted_units,
        lower_bound: f.lower_bound,
        upper_bound: f.upper_bound,
      }),
    );
  }

  const totalForecastUnits = forecastData ? forecastData.forecast.reduce((acc, f) => acc + f.predicted_units, 0) : 0;

  return (
    <Page
      title="AI Demand Forecasting"
      eyebrow={`${organization.name} · Predictive demand (${currencySymbol} ${organization.currency})`}
      description="Autoregressive machine learning projection with uncertainty bands, day-of-week seasonality and trend estimation."
      actions={
        <Button
          label="Retrain Model"
          variant="secondary"
          icon={<RefreshCw />}
          isLoading={loading}
          onClick={() => fetchForecast(selectedProductId, horizonDays)}
        />
      }
    >
      <Card>
        <Grid columns={{ minWidth: 280 }} gap={4}>
          {products.length > 0 ? (
            <Selector
              label="Target SKU"
              hasSearch
              value={selectedProductId}
              onChange={setSelectedProductId}
              options={products.map((p) => ({
                value: p.id,
                label: `${p.name} (${p.sku})`,
                description: `Current: ${p.current_stock} units`,
              }))}
            />
          ) : (
            <Text type="supporting">No products found. Add products on the inventory page.</Text>
          )}
          <Field label="Forecast Horizon" inputID="forecast-horizon" isGroupLabel>
            <SegmentedControl
              label="Forecast horizon"
              value={String(horizonDays)}
              onChange={(v) => setHorizonDays(Number(v))}
              layout="fill"
            >
              {HORIZONS.map((h) => (
                <SegmentedControlItem key={h} value={String(h)} label={`${h} Days`} />
              ))}
            </SegmentedControl>
          </Field>
        </Grid>
      </Card>

      {error && <Banner status="error" title={error} />}

      {forecastData && (
        <Grid columns={{ minWidth: 180 }} gap={4}>
          <Kpi
            label="Model Architecture"
            value={forecastData.metrics.is_fallback ? "Moving Average" : "Ridge Regression"}
            hint={`${forecastData.metrics.data_points} training points`}
          />
          <Kpi label="Mean Abs Error (MAE)" value={`${forecastData.metrics.mae} units`} hint="Holdout error" />
          <Kpi label="Root Mean Sq (RMSE)" value={`${forecastData.metrics.rmse} units`} hint="Penalizes large errors" />
          <Kpi label="MAPE" value={`${forecastData.metrics.mape}%`} hint="Relative error" />
          <Kpi
            label="Expected Demand"
            value={`${Math.round(totalForecastUnits).toLocaleString("en-IN")} units`}
            hint={`Next ${horizonDays} days`}
            tone="accent"
          />
        </Grid>
      )}

      <Card>
        <VStack gap={4}>
          <VStack gap={0.5}>
            <Heading level={3}>Historical Consumption vs. Model Projections</Heading>
            <Text type="supporting">
              The solid line is recorded demand; the dashed accent line is the ML prediction with a shaded uncertainty interval.
            </Text>
          </VStack>
          <div style={{ height: 320, width: "100%" }}>
            {loading ? (
              <HStack hAlign="center" vAlign="center" gap={2} height="100%">
                <Spinner size="md" />
                <Text type="supporting">Fitting autoregressive parameters and generating forecast...</Text>
              </HStack>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="forecastBand" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColors.accent} stopOpacity={0.2} />
                      <stop offset="95%" stopColor={chartColors.accent} stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={axisTick}
                    axisLine={{ stroke: chartColors.grid }}
                    tickLine={false}
                    interval={Math.floor(chartData.length / 10)}
                  />
                  <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val: any, name: any) => [
                      val !== null ? `${Number(val).toFixed(1)} units` : "-",
                      String(name) === "historical"
                        ? "Historical Sales"
                        : String(name) === "predicted"
                          ? "Predicted Demand"
                          : String(name),
                    ]}
                  />
                  <Area type="monotone" dataKey="upper_bound" stroke="none" fill="url(#forecastBand)" />
                  <Line
                    type="monotone"
                    dataKey="historical"
                    stroke={chartColors.muted}
                    strokeWidth={1.5}
                    dot={{ r: 2, fill: chartColors.muted }}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    stroke={chartColors.accent}
                    strokeWidth={2.5}
                    strokeDasharray="4 2"
                    dot={{ r: 2.5, fill: chartColors.accent }}
                    connectNulls={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            ) : (
              <HStack hAlign="center" vAlign="center" height="100%">
                <Text type="supporting">No historical sales data available.</Text>
              </HStack>
            )}
          </div>
        </VStack>
      </Card>

      <Grid columns={{ minWidth: 320 }} gap={4}>
        <Card>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <Cpu size={16} />
              <Heading level={4}>Feature Engineering & L2 Regularization</Heading>
            </HStack>
            <Text type="supporting">
              Features include 1-day lag velocity, 7-day cyclical seasonality, and rolling averages with harmonic
              day-of-week encoding to capture purchasing trends without overfitting.
            </Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <HStack gap={2} vAlign="center">
              <Info size={16} />
              <Heading level={4}>Uncertainty Expansion</Heading>
            </HStack>
            <Text type="supporting">
              Confidence bounds expand over time with a compound factor to account for natural multi-step degradation.
              Non-negativity constraints are strictly enforced to prevent negative inventory projections.
            </Text>
          </VStack>
        </Card>
      </Grid>
    </Page>
  );
};
