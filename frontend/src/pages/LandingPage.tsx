import React, { useState } from "react";
import { ArrowRight, Compass, Lock, Zap } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Slider } from "@astryxdesign/core/Slider";
import { Heading, Text } from "@astryxdesign/core/Text";

interface LandingPageProps {
  navigate: (route: string) => void;
}

interface SectionProps {
  id: string;
  kicker: string;
  title: string;
  lede: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ id, kicker, title, lede, children }) => (
  <VStack gap={6} paddingBlock={10} maxWidth={1040} width="100%" id={id}>
    <VStack gap={2} maxWidth={640}>
      <Text type="label" color="accent">
        {kicker}
      </Text>
      <Heading level={2} type="display-3">
        {title}
      </Heading>
      <Text type="large" color="secondary">
        {lede}
      </Text>
    </VStack>
    {children}
  </VStack>
);

const FEATURES = {
  forecasting: [
    {
      title: "Ridge regression with lags",
      body: "One-day lag velocity, 7-day cyclical seasonality and rolling averages with day-of-week encoding, regularised to avoid overfitting.",
    },
    {
      title: "Uncertainty bands",
      body: "Every projection carries a confidence interval that widens over the horizon, and forecasts never go negative.",
    },
    {
      title: "Honest error metrics",
      body: "MAE, RMSE and MAPE are measured on held-out days and shown next to every forecast, with a moving-average fallback for sparse data.",
    },
  ],
  inventory: [
    {
      icon: <Lock size={20} />,
      title: "Atomic stock decrement",
      body: "A sale deducts stock in one step. If an order exceeds what is on hand, it fails cleanly with a clear message instead of going negative.",
    },
    {
      icon: <Zap size={20} />,
      title: "Low-stock triage",
      body: "Products are classified as healthy, approaching threshold, reorder triggered or critical so you know what to act on first.",
    },
    {
      icon: <Compass size={20} />,
      title: "One-click reordering",
      body: "Place the suggested purchase order and the units land back in active stock, with the movement written to the audit log.",
    },
  ],
  analytics: [
    { title: "Capital by category", body: "See how much working capital sits in each product category." },
    { title: "Channel mix", body: "Retail, wholesale and online revenue contribution from your own order history." },
    { title: "Turnover velocity", body: "Annualised turnover from 30-day revenue against current stock value." },
  ],
};

export const LandingPage: React.FC<LandingPageProps> = ({ navigate }) => {
  const [leadTime, setLeadTime] = useState(7);
  const [dailyVelocity, setDailyVelocity] = useState(14);

  const zScore = 1.65;
  const demandStd = 3.2;
  const safetyStock = Math.ceil(zScore * demandStd * Math.sqrt(leadTime));
  const reorderPoint = Math.ceil(dailyVelocity * leadTime + safetyStock);

  return (
    <VStack gap={0} hAlign="center">
      <HStack
        hAlign="between"
        vAlign="center"
        width="100%"
        paddingInline={6}
        paddingBlock={3}
        maxWidth={1200}
      >
        <Button
          label="StockMind AI"
          variant="ghost"
          icon={<img src="/logo.jpg" alt="" width={24} height={24} />}
          onClick={() => navigate("/")}
        />
        <HStack gap={1}>
          <Button label="Forecasting" variant="ghost" href="#forecasting" />
          <Button label="Replenishment" variant="ghost" href="#replenishment" />
          <Button label="Inventory" variant="ghost" href="#inventory" />
          <Button label="Sign In" variant="secondary" onClick={() => navigate("/login")} />
          <Button
            label="Launch Dashboard"
            variant="primary"
            endContent={<ArrowRight size={14} />}
            onClick={() => navigate("/dashboard")}
          />
        </HStack>
      </HStack>

      <Divider />

      <VStack gap={5} paddingBlock={10} paddingInline={6} maxWidth={820} hAlign="center">
        <Badge label="Autonomous replenishment engine" variant="info" />
        <Heading level={1} type="display-1" justify="center">
          Inventory. Under control.
        </Heading>
        <Text type="large" color="secondary" justify="center" textWrap="balance">
          Predict demand, prevent stockouts and replenish intelligently, from one workspace built for retailers and
          distributors.
        </Text>
        <HStack gap={3} hAlign="center" wrap="wrap">
          <Button
            label="Launch Dashboard"
            variant="primary"
            size="lg"
            endContent={<ArrowRight size={16} />}
            onClick={() => navigate("/dashboard")}
          />
          <Button label="Explore the platform" variant="secondary" size="lg" href="#forecasting" />
        </HStack>
      </VStack>

      <VStack paddingInline={6} width="100%" hAlign="center" gap={0}>
        <Section
          id="forecasting"
          kicker="Demand forecasting"
          title="See what's coming."
          lede="Autoregressive machine learning projects daily demand for every product. Know what customers will buy before they order."
        >
          <Grid columns={{ minWidth: 280 }} gap={4}>
            {FEATURES.forecasting.map((f) => (
              <Card key={f.title}>
                <VStack gap={2}>
                  <Heading level={3}>{f.title}</Heading>
                  <Text type="supporting">{f.body}</Text>
                </VStack>
              </Card>
            ))}
          </Grid>
        </Section>

        <Divider />

        <Section
          id="replenishment"
          kicker="Replenishment optimization"
          title="Stock smarter. Not more."
          lede="Dynamic safety stock triggers a reorder exactly when it is needed, so less capital sits idle on shelves."
        >
          <Card>
            <VStack gap={5}>
              <HStack hAlign="between" vAlign="center" gap={3} wrap="wrap">
                <VStack gap={0.5}>
                  <Heading level={3}>Reorder point calculator</Heading>
                  <Text type="supporting">ROP = (daily velocity × lead time) + safety stock</Text>
                </VStack>
                <Badge label="95% service level (Z = 1.65)" />
              </HStack>
              <Grid columns={{ minWidth: 280 }} gap={6}>
                <VStack gap={5}>
                  <Slider
                    label="Supplier lead time (days)"
                    value={leadTime}
                    onChange={(v: number) => setLeadTime(v)}
                    min={2}
                    max={30}
                    valueDisplay="text"
                  />
                  <Slider
                    label="Daily sales velocity (units)"
                    value={dailyVelocity}
                    onChange={(v: number) => setDailyVelocity(v)}
                    min={1}
                    max={60}
                    valueDisplay="text"
                  />
                </VStack>
                <Grid columns={2} gap={3}>
                  <Card variant="muted">
                    <VStack gap={1}>
                      <Text type="supporting">Safety stock</Text>
                      <Heading level={2}>{safetyStock} units</Heading>
                    </VStack>
                  </Card>
                  <Card variant="muted">
                    <VStack gap={1}>
                      <Text type="supporting">Reorder point</Text>
                      <Heading level={2}>{reorderPoint} units</Heading>
                    </VStack>
                  </Card>
                </Grid>
              </Grid>
            </VStack>
          </Card>
        </Section>

        <Divider />

        <Section
          id="inventory"
          kicker="Inventory integrity"
          title="Every product. Every movement."
          lede="An atomic ledger protects on-hand stock, guarantees no negative inventory and keeps an audit trail of every change."
        >
          <Grid columns={{ minWidth: 280 }} gap={4}>
            {FEATURES.inventory.map((f) => (
              <Card key={f.title}>
                <VStack gap={3}>
                  {f.icon}
                  <Heading level={3}>{f.title}</Heading>
                  <Text type="supporting">{f.body}</Text>
                </VStack>
              </Card>
            ))}
          </Grid>
        </Section>

        <Divider />

        <Section
          id="analytics"
          kicker="Analytics"
          title="Decisions backed by data."
          lede="Margins, channel contributions and turnover, calculated from your own catalog and sales, not from a template."
        >
          <Grid columns={{ minWidth: 240 }} gap={4}>
            {FEATURES.analytics.map((f) => (
              <Card key={f.title}>
                <VStack gap={2}>
                  <Heading level={3}>{f.title}</Heading>
                  <Text type="supporting">{f.body}</Text>
                </VStack>
              </Card>
            ))}
          </Grid>
        </Section>

        <Divider />

        <VStack gap={4} paddingBlock={10} hAlign="center" maxWidth={720}>
          <Heading level={2} type="display-2" justify="center">
            Your inventory deserves intelligence.
          </Heading>
          <Text type="large" color="secondary" justify="center">
            Open the dashboard with the sample catalog, or sign up and enter your own products.
          </Text>
          <HStack gap={3}>
            <Button
              label="Launch Dashboard"
              variant="primary"
              size="lg"
              endContent={<ArrowRight size={16} />}
              onClick={() => navigate("/dashboard")}
            />
            <Button label="Create an account" variant="secondary" size="lg" onClick={() => navigate("/login")} />
          </HStack>
        </VStack>
      </VStack>

      <Divider />

      <HStack
        hAlign="between"
        vAlign="center"
        gap={4}
        wrap="wrap"
        width="100%"
        maxWidth={1200}
        paddingInline={6}
        paddingBlock={6}
      >
        <HStack gap={2} vAlign="center">
          <img src="/logo.jpg" alt="" width={20} height={20} />
          <Text type="label">StockMind AI</Text>
          <Text type="supporting">Engineered for precision replenishment</Text>
        </HStack>
        <HStack gap={1}>
          <Button label="Console" variant="ghost" size="sm" onClick={() => navigate("/dashboard")} />
          <Button label="Inventory" variant="ghost" size="sm" onClick={() => navigate("/inventory")} />
          <Button label="Forecasting" variant="ghost" size="sm" onClick={() => navigate("/forecasting")} />
          <Button label="Replenishment" variant="ghost" size="sm" onClick={() => navigate("/recommendations")} />
        </HStack>
        <Text type="supporting">FastAPI · MongoDB · scikit-learn</Text>
      </HStack>
    </VStack>
  );
};
