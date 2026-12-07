import React, { useEffect, useState } from "react";
import { Building2, Database, RefreshCw, Server, Trash2 } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Selector } from "@astryxdesign/core/Selector";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { Page } from "../components/ui/Page";

const CURRENCIES = [
  { value: "INR", label: "INR (₹) Indian Rupee" },
  { value: "USD", label: "USD ($) US Dollar" },
  { value: "EUR", label: "EUR (€) Euro" },
  { value: "GBP", label: "GBP (£) British Pound" },
];
const CURRENCY_SYMBOLS: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

export const SettingsPage: React.FC = () => {
  const { organization, updateOrganization, clearCatalog, reloadDemoData } = useOrganization();
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [isClearOpen, setIsClearOpen] = useState(false);
  const [savingOrg, setSavingOrg] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const orgToForm = () => ({
    name: organization.name,
    currency: organization.currency,
    currency_symbol: organization.currency_symbol,
    industry: organization.industry || "Retail & Consumer Goods",
    gstin: organization.gstin || "",
    address: organization.address || "India",
    phone: organization.phone || "",
  });
  const [formData, setFormData] = useState(orgToForm);

  useEffect(() => {
    setFormData(orgToForm());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organization]);

  const checkHealth = async () => {
    setLoading(true);
    try {
      setHealth(await api.checkHealth());
    } catch (e: any) {
      setHealth({ status: "unreachable", error: e.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleSaveOrganization = async () => {
    if (!formData.name.trim()) return;
    setSavingOrg(true);
    setFeedbackMsg(null);
    try {
      await updateOrganization(formData);
      setFeedbackMsg({
        text: `Organization settings saved. Currency set to ${formData.currency_symbol} ${formData.currency}.`,
        type: "success",
      });
    } catch (e: any) {
      setFeedbackMsg({ text: `Failed to save organization: ${e.message}`, type: "error" });
    } finally {
      setSavingOrg(false);
    }
  };

  const handleClearCatalog = async () => {
    setClearing(true);
    setFeedbackMsg(null);
    try {
      await clearCatalog();
      setIsClearOpen(false);
      setFeedbackMsg({
        text: "Inventory catalog cleared. You can now add your own products on the Inventory page.",
        type: "success",
      });
    } catch (e: any) {
      setIsClearOpen(false);
      setFeedbackMsg({ text: `Error clearing catalog: ${e.message}`, type: "error" });
    } finally {
      setClearing(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setFeedbackMsg(null);
    try {
      const res = await reloadDemoData();
      setFeedbackMsg({
        text: `Database refreshed. Loaded ${res.stats.products} products and ${res.stats.sales} historical sales records.`,
        type: "success",
      });
    } catch (e: any) {
      setFeedbackMsg({ text: `Seed error: ${e.message}`, type: "error" });
    } finally {
      setSeeding(false);
    }
  };

  return (
    <Page
      title="System Preferences & Organization"
      eyebrow={`${organization.name} · Default currency ${organization.currency_symbol} ${organization.currency}`}
      description="Configure your business identity, select the active currency, manage product catalogs and inspect system telemetry."
    >
      {feedbackMsg && (
        <Banner
          status={feedbackMsg.type}
          title={feedbackMsg.text}
          isDismissable
          onDismiss={() => setFeedbackMsg(null)}
        />
      )}

      <Card>
        <VStack gap={4}>
          <HStack gap={3} vAlign="center">
            <Building2 size={20} />
            <VStack gap={0.5}>
              <Heading level={3}>Organization & Business Profile</Heading>
              <Text type="supporting">
                Name of your store or company and the financial presentation currency across StockMind AI.
              </Text>
            </VStack>
          </HStack>
          <Grid columns={{ minWidth: 280 }} gap={4}>
            <TextInput
              label="Organisation / Store Name"
              isRequired
              value={formData.name}
              onChange={(name) => setFormData({ ...formData, name })}
              placeholder="e.g. Modi Electronics, Tata Retail, Sharma Stores"
            />
            <Selector
              label="Primary Currency"
              isRequired
              options={CURRENCIES}
              value={formData.currency}
              onChange={(currency) =>
                setFormData({ ...formData, currency, currency_symbol: CURRENCY_SYMBOLS[currency] ?? "£" })
              }
            />
            <TextInput
              label="Business Type / Industry"
              value={formData.industry}
              onChange={(industry) => setFormData({ ...formData, industry })}
              placeholder="e.g. Retail, Supermarket, Consumer Electronics, FMCG"
            />
            <TextInput
              label="GSTIN / Tax Registration"
              isOptional
              value={formData.gstin}
              onChange={(gstin) => setFormData({ ...formData, gstin: gstin.toUpperCase() })}
              placeholder="e.g. 27AAACB2212R1Z0"
            />
          </Grid>
          <HStack hAlign="end">
            <Button
              label="Save Organization Profile"
              variant="primary"
              isLoading={savingOrg}
              onClick={handleSaveOrganization}
            />
          </HStack>
        </VStack>
      </Card>

      <Grid columns={{ minWidth: 360 }} gap={4}>
        <Card>
          <VStack gap={4}>
            <HStack gap={2} vAlign="center">
              <Server size={16} />
              <Heading level={3}>Backend Service Telemetry</Heading>
            </HStack>
            <MetadataList>
              <MetadataListItem label="API health status">
                <Badge
                  label={health?.status || "Checking..."}
                  variant={health?.status === "ok" ? "success" : health ? "error" : "neutral"}
                />
              </MetadataListItem>
              <MetadataListItem label="Engine version">{health?.version || "1.0.0"}</MetadataListItem>
              <MetadataListItem label="Active storage engine">
                {health?.database?.mode === "atlas"
                  ? "MongoDB Atlas (cloud cluster)"
                  : "High-performance in-memory engine"}
              </MetadataListItem>
              <MetadataListItem label="Active currency">
                {organization.currency_symbol} {organization.currency}
              </MetadataListItem>
            </MetadataList>
            <Button
              label="Re-verify Connection"
              variant="secondary"
              icon={<RefreshCw />}
              width="100%"
              isLoading={loading}
              onClick={checkHealth}
            />
          </VStack>
        </Card>

        <Card>
          <VStack gap={4}>
            <HStack gap={2} vAlign="center">
              <Database size={16} />
              <Heading level={3}>Catalog & Dataset Controls</Heading>
            </HStack>
            <Text type="supporting">
              Choose between entering your own custom inventory products or loading realistic sample data priced in Indian
              Rupees (₹).
            </Text>
            <VStack gap={1}>
              <Text type="supporting">· Option A: clear all sample data and start fresh with your own SKUs</Text>
              <Text type="supporting">· Option B: load 10 pre-configured multi-category SKUs in ₹ INR</Text>
              <Text type="supporting">· 75-day multi-channel sales history with cyclical demand</Text>
            </VStack>
            <VStack gap={2}>
              <Button
                label="Clear Catalog (Enter Products Myself)"
                variant="secondary"
                icon={<Trash2 />}
                width="100%"
                isDisabled={clearing}
                onClick={() => setIsClearOpen(true)}
              />
              <Button
                label="Reload Baseline Demo Dataset (₹ INR)"
                variant="primary"
                icon={<RefreshCw />}
                width="100%"
                isLoading={seeding}
                onClick={handleSeed}
              />
            </VStack>
          </VStack>
        </Card>
      </Grid>

      <AlertDialog
        isOpen={isClearOpen}
        onOpenChange={setIsClearOpen}
        title="Clear catalog?"
        description="This wipes all products and sales so you can enter your own catalog from scratch. This cannot be undone."
        actionLabel="Clear catalog"
        onAction={handleClearCatalog}
        isActionLoading={clearing}
      />
    </Page>
  );
};
