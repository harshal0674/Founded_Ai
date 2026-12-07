import React, { useEffect, useState } from "react";
import {
  BarChart3,
  BrainCircuit,
  Boxes,
  Building2,
  Database,
  LogOut,
  RefreshCw,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@astryxdesign/core/AppShell";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Selector } from "@astryxdesign/core/Selector";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "../../api/client";
import { useOrganization } from "../../context/OrganizationContext";
import { useAuth } from "../../context/AuthContext";

interface ShellProps {
  currentRoute: string;
  navigate: (route: string) => void;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: "Dashboard", route: "/dashboard", icon: BarChart3 },
  { label: "Inventory", route: "/inventory", icon: Boxes },
  { label: "Sales & Orders", route: "/sales", icon: ShoppingCart },
  { label: "Demand Forecast", route: "/forecasting", icon: TrendingUp },
  { label: "Replenishment", route: "/recommendations", icon: ShieldAlert },
  { label: "Analytics", route: "/analytics", icon: BrainCircuit },
  { label: "Settings", route: "/settings", icon: Settings },
];

const CURRENCIES = [
  { value: "INR", label: "INR (₹) Indian Rupee" },
  { value: "USD", label: "USD ($) US Dollar" },
  { value: "EUR", label: "EUR (€) Euro" },
  { value: "GBP", label: "GBP (£) British Pound" },
];

const CURRENCY_SYMBOLS: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

export const Shell: React.FC<ShellProps> = ({ currentRoute, navigate, children }) => {
  const { organization, updateOrganization, clearCatalog, reloadDemoData } = useOrganization();
  const { user, logout } = useAuth();
  const showToast = useToast();

  const [dbMode, setDbMode] = useState<string>("Connecting...");
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);

  const orgToForm = () => ({
    name: organization.name,
    currency: organization.currency,
    currency_symbol: organization.currency_symbol,
    industry: organization.industry || "Retail & Consumer Goods",
    gstin: organization.gstin || "",
  });
  const [orgForm, setOrgForm] = useState(orgToForm);

  useEffect(() => {
    setOrgForm(orgToForm());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [organization]);

  useEffect(() => {
    api
      .checkHealth()
      .then((res) => setDbMode(res.database.mode === "atlas" ? "MongoDB Atlas" : "In-Memory Store"))
      .catch(() => setDbMode("Offline"));
  }, []);

  const handleSaveOrg = async () => {
    if (!orgForm.name.trim()) return;
    await updateOrganization(orgForm);
    setIsOrgModalOpen(false);
    showToast({
      body: `Organization updated: "${orgForm.name}" (${orgForm.currency_symbol} ${orgForm.currency})`,
    });
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await reloadDemoData();
      showToast({ body: `Seeded ${res.stats.products} products & ${res.stats.sales} sales records.` });
    } catch (e: any) {
      showToast({ body: `Seed error: ${e.message}`, type: "error" });
    } finally {
      setSeeding(false);
    }
  };

  const handleClearCatalog = async () => {
    setClearing(true);
    try {
      await clearCatalog();
      setIsClearConfirmOpen(false);
      showToast({ body: "Catalog cleared. You can now add your own products." });
      navigate("/inventory");
    } catch (e: any) {
      showToast({ body: `Error clearing catalog: ${e.message}`, type: "error" });
    } finally {
      setClearing(false);
    }
  };

  const sideNav = (
    <SideNav
      header={
        <SideNavHeading
          heading="StockMind AI"
          subheading="Inventory OS"
          icon={<img src="/logo.jpg" alt="" width={28} height={28} />}
          headerEndContent={<Badge label={`${organization.currency_symbol} ${organization.currency}`} />}
        />
      }
      topContent={
        <Button
          label={organization.name}
          variant="secondary"
          icon={<Building2 />}
          tooltip="Edit organization name and details"
          onClick={() => setIsOrgModalOpen(true)}
          width="100%"
        />
      }
      footer={
        <VStack gap={2} padding={2}>
          <HStack gap={2} vAlign="center">
            <Database size={14} />
            <Text type="supporting">{dbMode}</Text>
          </HStack>
          <VStack gap={2}>
            <Button
              width="100%"
              label={clearing ? "Clearing..." : "Clear Catalog"}
              size="sm"
              variant="secondary"
              icon={<Trash2 />}
              onClick={() => setIsClearConfirmOpen(true)}
              isDisabled={clearing}
            />
            <Button
              width="100%"
              label={seeding ? "Loading..." : "Demo Data"}
              size="sm"
              variant="secondary"
              icon={<RefreshCw />}
              onClick={handleSeed}
              isLoading={seeding}
            />
          </VStack>
          <Divider />
          <HStack gap={2} vAlign="center" hAlign="between">
            <VStack gap={0}>
              <Text type="label" maxLines={1}>
                {user?.full_name || organization.name}
              </Text>
              <Text type="supporting" maxLines={1}>
                {user?.email || "owner@store.in"}
              </Text>
            </VStack>
            <Button
              label="Sign out"
              isIconOnly
              icon={<LogOut />}
              variant="ghost"
              size="sm"
              onClick={() => {
                logout();
                navigate("/login");
              }}
            />
          </HStack>
        </VStack>
      }
    >
      <SideNavSection title="Workspace">
        {NAV_ITEMS.map((item) => (
          <SideNavItem
            key={item.route}
            label={item.label}
            icon={item.icon}
            isSelected={currentRoute === item.route}
            href={item.route}
            onClick={(e) => {
              e.preventDefault();
              navigate(item.route);
            }}
          />
        ))}
      </SideNavSection>
    </SideNav>
  );

  return (
    <>
      <AppShell sideNav={sideNav} contentPadding={0}>
        {children}
      </AppShell>

      <Dialog isOpen={isOrgModalOpen} onOpenChange={setIsOrgModalOpen} purpose="form" width={480}>
        <DialogHeader
          title="Organization Profile"
          subtitle="Configure store identity and default currency"
          onOpenChange={setIsOrgModalOpen}
        />
        <VStack gap={4} padding={4}>
          <TextInput
            label="Organisation / Store Name"
            value={orgForm.name}
            onChange={(name) => setOrgForm({ ...orgForm, name })}
            placeholder="e.g. Modi Electronics, Tata Retail, Sharma Stores"
            isRequired
          />
          <HStack gap={3}>
            <Selector
              label="Currency"
              options={CURRENCIES}
              value={orgForm.currency}
              onChange={(currency) =>
                setOrgForm({
                  ...orgForm,
                  currency,
                  currency_symbol: CURRENCY_SYMBOLS[currency] ?? "£",
                })
              }
            />
            <TextInput
              label="Industry Type"
              value={orgForm.industry}
              onChange={(industry) => setOrgForm({ ...orgForm, industry })}
              placeholder="e.g. Retail, Grocery, Hardware"
            />
          </HStack>
          <TextInput
            label="GSTIN / Tax ID"
            isOptional
            value={orgForm.gstin}
            onChange={(gstin) => setOrgForm({ ...orgForm, gstin: gstin.toUpperCase() })}
            placeholder="e.g. 27AAACB2212R1Z0"
          />
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="secondary" onClick={() => setIsOrgModalOpen(false)} />
            <Button label="Save Organization" variant="primary" onClick={handleSaveOrg} />
          </HStack>
        </VStack>
      </Dialog>

      <AlertDialog
        isOpen={isClearConfirmOpen}
        onOpenChange={setIsClearConfirmOpen}
        title="Clear catalog?"
        description="This removes all products and sales so you can enter your own catalog from scratch. This cannot be undone."
        actionLabel="Clear catalog"
        onAction={handleClearCatalog}
        isActionLoading={clearing}
      />
    </>
  );
};
