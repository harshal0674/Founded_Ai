import React, { useEffect, useState } from "react";
import { Edit2, PackagePlus, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { Product, ProductCreate } from "../types";
import { formatIndianNumber, parseIndianNumber } from "../utils/currency";
import { Page } from "../components/ui/Page";

type ProductRow = Product & Record<string, unknown>;

interface ProductForm {
  name: string;
  sku: string;
  category: string;
  current_stock: string;
  min_stock_level: string;
  unit_cost: string;
  selling_price: string;
  lead_time_days: string;
  supplier_name: string;
  supplier_email: string;
}

const DEFAULT_CATEGORIES = [
  "Retail & FMCG",
  "Groceries & Daily Essentials",
  "Electronics & Gadgets",
  "Computer Hardware",
  "Apparel & Fashion",
  "Industrial Sensors",
  "Packaging",
  "Office Tech",
  "Health & Personal Care",
  "Home & Kitchen",
];

const STATUS_OPTIONS = [
  { value: "all", label: "All Stock Statuses" },
  { value: "in_stock", label: "In Stock (Healthy)" },
  { value: "low_stock", label: "Low Stock (Alert)" },
  { value: "out_of_stock", label: "Out of Stock (Zero)" },
];

const blankForm = (): ProductForm => ({
  name: "",
  sku: `SKU-IN-${Math.floor(1000 + Math.random() * 9000)}`,
  category: "Retail & FMCG",
  current_stock: formatIndianNumber(50),
  min_stock_level: formatIndianNumber(15),
  unit_cost: formatIndianNumber(250),
  selling_price: formatIndianNumber(499),
  lead_time_days: "5",
  supplier_name: "Direct Wholesale Supply",
  supplier_email: "orders@wholesalepartner.example",
});

const statusBadge = (status: Product["stock_status"]) => {
  if (status === "low_stock") return <Badge label="Low Stock" variant="warning" />;
  if (status === "out_of_stock") return <Badge label="Stockout" variant="error" />;
  return <Badge label="In Stock" variant="success" />;
};

export const InventoryPage: React.FC = () => {
  const { organization, formatCurrency, currencySymbol, clearCatalog, reloadDemoData } = useOrganization();
  const showToast = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");

  const [formMode, setFormMode] = useState<"add" | "edit" | null>(null);
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [isClearOpen, setIsClearOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [restockQty, setRestockQty] = useState("25");
  const [formData, setFormData] = useState<ProductForm>(blankForm);

  const loadProducts = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getProducts({
        search: search || undefined,
        category: selectedCategory !== "all" ? selectedCategory : undefined,
        status: selectedStatus !== "all" ? selectedStatus : undefined,
      });
      setProducts(data);
    } catch (err: any) {
      setError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    const handleRefresh = () => loadProducts();
    window.addEventListener("stockmind:refresh", handleRefresh);
    return () => window.removeEventListener("stockmind:refresh", handleRefresh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedCategory, selectedStatus]);

  const setField = (key: keyof ProductForm) => (value: string) => setFormData((prev) => ({ ...prev, [key]: value }));
  const setMoneyField = (key: keyof ProductForm) => (value: string) =>
    setFormData((prev) => ({ ...prev, [key]: formatIndianNumber(value) }));

  const generateAutoSku = () => {
    const prefix = formData.category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "SKU");
    const rand = Math.floor(1000 + Math.random() * 9000);
    setFormData((prev) => ({ ...prev, sku: `${prefix}-${rand}` }));
  };

  const toPayload = (): ProductCreate => ({
    name: formData.name,
    sku: formData.sku,
    category: formData.category,
    current_stock: parseIndianNumber(formData.current_stock),
    min_stock_level: parseIndianNumber(formData.min_stock_level),
    unit_cost: parseIndianNumber(formData.unit_cost),
    selling_price: parseIndianNumber(formData.selling_price),
    lead_time_days: Number(formData.lead_time_days) || 1,
    supplier_name: formData.supplier_name,
    supplier_email: formData.supplier_email,
  });

  const openAdd = () => {
    setFormData(blankForm());
    setFormError(null);
    setFormMode("add");
  };

  const openEdit = (p: Product) => {
    setActiveProduct(p);
    setFormData({
      name: p.name,
      sku: p.sku,
      category: p.category,
      current_stock: formatIndianNumber(p.current_stock),
      min_stock_level: formatIndianNumber(p.min_stock_level),
      unit_cost: formatIndianNumber(p.unit_cost),
      selling_price: formatIndianNumber(p.selling_price),
      lead_time_days: String(p.lead_time_days),
      supplier_name: p.supplier_name,
      supplier_email: p.supplier_email ?? "",
    });
    setFormError(null);
    setFormMode("edit");
  };

  const openRestock = (p: Product) => {
    setActiveProduct(p);
    setRestockQty(formatIndianNumber(25));
    setIsRestockOpen(true);
  };

  const handleFormSubmit = async () => {
    if (!formData.name.trim() || !formData.sku.trim()) {
      setFormError("Product name and SKU are required.");
      return;
    }
    setFormLoading(true);
    setFormError(null);
    try {
      if (formMode === "add") {
        await api.createProduct(toPayload());
        showToast({ body: `Added ${formData.name}.` });
      } else if (activeProduct) {
        await api.updateProduct(activeProduct.id, toPayload());
        showToast({ body: `Updated ${formData.name}.` });
        setActiveProduct(null);
      }
      setFormMode(null);
      loadProducts();
    } catch (err: any) {
      setFormError(err.message);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    try {
      await api.deleteProduct(productToDelete.id);
      showToast({ body: `Deleted ${productToDelete.name}.` });
      setProductToDelete(null);
      loadProducts();
    } catch (err: any) {
      setProductToDelete(null);
      showToast({ body: `Delete failed: ${err.message}`, type: "error" });
    }
  };

  const handleRestock = async () => {
    if (!activeProduct) return;
    const qty = parseIndianNumber(restockQty);
    if (!qty || qty <= 0) {
      showToast({ body: "Please enter a valid replenishment quantity.", type: "error" });
      return;
    }
    setFormLoading(true);
    try {
      await api.restockProduct(activeProduct.id, qty);
      showToast({ body: `Restocked ${qty} units of ${activeProduct.name}.` });
      setIsRestockOpen(false);
      setActiveProduct(null);
      loadProducts();
      window.dispatchEvent(new CustomEvent("stockmind:refresh"));
    } catch (err: any) {
      showToast({ body: `Restock failed: ${err.message}`, type: "error" });
    } finally {
      setFormLoading(false);
    }
  };

  const handleClearCatalog = async () => {
    setLoading(true);
    try {
      await clearCatalog();
      setIsClearOpen(false);
      loadProducts();
    } catch (e: any) {
      setIsClearOpen(false);
      showToast({ body: `Error clearing catalog: ${e.message}`, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleSeedDemo = async () => {
    setLoading(true);
    try {
      await reloadDemoData();
      loadProducts();
    } catch (e: any) {
      showToast({ body: `Seed failed: ${e.message}`, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const availableCategories = Array.from(
    new Set([...DEFAULT_CATEGORIES, ...products.map((p) => p.category).filter(Boolean)]),
  );
  const categoryOptions = [
    { value: "all", label: `All Categories (${availableCategories.length})` },
    ...availableCategories.map((c) => ({ value: c, label: c })),
  ];

  const closeForm = () => setFormMode(null);

  return (
    <Page
      title="Inventory & SKU Catalog"
      eyebrow={`${organization.name} · Currency ${currencySymbol} ${organization.currency}`}
      description={`Manage your store's inventory, stock thresholds, unit costs (${currencySymbol}) and supplier parameters.`}
      actions={
        <>
          {products.length > 0 && (
            <Button
              label="Clear Catalog"
              variant="secondary"
              icon={<Trash2 />}
              onClick={() => setIsClearOpen(true)}
            />
          )}
          <Button label="Add Product" variant="primary" icon={<Plus />} onClick={openAdd} />
        </>
      }
    >
      {error && (
        <Banner
          status="error"
          title="Failed to load products"
          description={error}
          endContent={<Button label="Retry" size="sm" variant="secondary" onClick={loadProducts} />}
        />
      )}

      <Card>
        <Grid columns={{ minWidth: 220 }} gap={3}>
          <TextInput
            label="Search"
            isLabelHidden
            type="search"
            startIcon="search"
            hasClear
            placeholder="Search by product name, SKU, or supplier..."
            value={search}
            onChange={setSearch}
          />
          <Selector
            label="Category"
            isLabelHidden
            options={categoryOptions}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />
          <Selector
            label="Stock status"
            isLabelHidden
            options={STATUS_OPTIONS}
            value={selectedStatus}
            onChange={setSelectedStatus}
          />
        </Grid>
      </Card>

      {loading && products.length === 0 && (
        <HStack hAlign="center" gap={2} padding={8}>
          <Spinner size="md" />
          <Text type="supporting">Loading inventory catalog for {organization.name}...</Text>
        </HStack>
      )}

      {!loading && products.length === 0 && (
        <Card>
          <EmptyState
            icon={<PackagePlus size={28} />}
            title="Your SKU catalog is empty"
            description={`Start adding products for ${organization.name} to unlock automated stock deduction, ML demand forecasting and reorder intelligence.`}
            actions={
              <>
                <Button label="Add Your First Product" variant="primary" icon={<Plus />} onClick={openAdd} />
                <Button
                  label="Load Sample Indian Retail SKUs"
                  variant="secondary"
                  icon={<RefreshCw />}
                  onClick={handleSeedDemo}
                />
              </>
            }
          />
        </Card>
      )}

      {products.length > 0 && (
        <Card padding={0}>
          <Table<ProductRow>
            data={products as ProductRow[]}
            idKey="id"
            hasHover
            columns={[
              {
                key: "name",
                header: "Product / SKU",
                renderCell: (p) => (
                  <VStack gap={0}>
                    <Text type="label">{p.name}</Text>
                    <Text type="supporting">{p.sku}</Text>
                  </VStack>
                ),
              },
              { key: "category", header: "Category" },
              {
                key: "current_stock",
                header: "On-Hand",
                align: "end",
                renderCell: (p) => p.current_stock.toLocaleString("en-IN"),
              },
              {
                key: "min_stock_level",
                header: "Min Stock",
                align: "end",
                renderCell: (p) => p.min_stock_level.toLocaleString("en-IN"),
              },
              {
                key: "unit_cost",
                header: `Unit Cost (${currencySymbol})`,
                align: "end",
                renderCell: (p) => formatCurrency(p.unit_cost),
              },
              {
                key: "selling_price",
                header: `Price (${currencySymbol})`,
                align: "end",
                renderCell: (p) => formatCurrency(p.selling_price),
              },
              {
                key: "total_value",
                header: "Stock Valuation",
                align: "end",
                renderCell: (p) => formatCurrency(p.total_value),
              },
              { key: "stock_status", header: "Status", renderCell: (p) => statusBadge(p.stock_status) },
              {
                key: "actions",
                header: "Actions",
                align: "end",
                renderCell: (p) => (
                  <HStack gap={1} hAlign="end">
                    <IconButton
                      label={`Restock ${p.name}`}
                      tooltip="Quick Restock"
                      icon={<PackagePlus />}
                      variant="ghost"
                      size="sm"
                      onClick={() => openRestock(p)}
                    />
                    <IconButton
                      label={`Edit ${p.name}`}
                      tooltip="Edit Product"
                      icon={<Edit2 />}
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(p)}
                    />
                    <IconButton
                      label={`Delete ${p.name}`}
                      tooltip="Delete Product"
                      icon={<Trash2 />}
                      variant="ghost"
                      size="sm"
                      onClick={() => setProductToDelete(p)}
                    />
                  </HStack>
                ),
              },
            ]}
          />
        </Card>
      )}

      {/* Add / edit product */}
      <Dialog isOpen={formMode !== null} onOpenChange={(open) => !open && closeForm()} purpose="form" width={640}>
        <DialogHeader
          title={formMode === "add" ? "Add New Product SKU" : `Edit SKU: ${activeProduct?.sku ?? ""}`}
          subtitle={`${organization.name} · Amounts in ${currencySymbol} ${organization.currency}`}
          onOpenChange={(open) => !open && closeForm()}
        />
        <VStack gap={4} padding={4}>
          {formError && <Banner status="error" title={formError} />}
          <TextInput
            label="Product Name"
            isRequired
            value={formData.name}
            onChange={setField("name")}
            placeholder="e.g. Basmati Rice 5kg, Boat Earbuds, Tata Tea 500g"
          />
          <Grid columns={{ minWidth: 220 }} gap={3}>
            <HStack gap={2} vAlign="end">
              <TextInput label="SKU Identifier" isRequired value={formData.sku} onChange={setField("sku")} />
              <IconButton
                label="Generate SKU"
                tooltip="Generate SKU"
                icon={<Sparkles />}
                variant="secondary"
                onClick={generateAutoSku}
              />
            </HStack>
            <Selector
              label="Category"
              options={availableCategories.map((c) => ({ value: c, label: c }))}
              value={formData.category}
              onChange={setField("category")}
              hasSearch
            />
            <TextInput label="Current Stock" value={formData.current_stock} onChange={setMoneyField("current_stock")} />
            <TextInput
              label="Min Stock Level"
              value={formData.min_stock_level}
              onChange={setMoneyField("min_stock_level")}
            />
            <TextInput label={`Unit Cost (${currencySymbol})`} value={formData.unit_cost} onChange={setMoneyField("unit_cost")} />
            <TextInput
              label={`Selling Price (${currencySymbol})`}
              value={formData.selling_price}
              onChange={setMoneyField("selling_price")}
            />
            <TextInput label="Lead Time (days)" value={formData.lead_time_days} onChange={setField("lead_time_days")} />
            <TextInput label="Supplier Name" value={formData.supplier_name} onChange={setField("supplier_name")} />
          </Grid>
          <TextInput
            label="Supplier Email"
            type="email"
            value={formData.supplier_email}
            onChange={setField("supplier_email")}
          />
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="secondary" onClick={closeForm} />
            <Button
              label={formMode === "add" ? "Add Product" : "Save Changes"}
              variant="primary"
              isLoading={formLoading}
              onClick={handleFormSubmit}
            />
          </HStack>
        </VStack>
      </Dialog>

      {/* Quick restock */}
      <Dialog isOpen={isRestockOpen} onOpenChange={setIsRestockOpen} purpose="form" width={420}>
        <DialogHeader
          title="Quick Restock"
          subtitle={activeProduct ? `${activeProduct.name} · ${activeProduct.current_stock} on hand` : undefined}
          onOpenChange={setIsRestockOpen}
        />
        <VStack gap={4} padding={4}>
          <TextInput
            label="Units to add"
            value={restockQty}
            onChange={(v) => setRestockQty(formatIndianNumber(v))}
            onEnter={handleRestock}
            hasAutoFocus
          />
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="secondary" onClick={() => setIsRestockOpen(false)} />
            <Button label="Confirm Restock" variant="primary" isLoading={formLoading} onClick={handleRestock} />
          </HStack>
        </VStack>
      </Dialog>

      <AlertDialog
        isOpen={productToDelete !== null}
        onOpenChange={(open) => !open && setProductToDelete(null)}
        title="Delete product?"
        description={`Are you sure you want to delete '${productToDelete?.name ?? ""}'? This action cannot be undone.`}
        actionLabel="Delete"
        onAction={handleDelete}
      />

      <AlertDialog
        isOpen={isClearOpen}
        onOpenChange={setIsClearOpen}
        title="Clear catalog?"
        description="This wipes all products and sales so you can enter your own catalog from scratch. This cannot be undone."
        actionLabel="Clear catalog"
        onAction={handleClearCatalog}
      />
    </Page>
  );
};
