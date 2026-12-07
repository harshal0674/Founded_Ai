import React, { useEffect, useState } from "react";
import { Globe, RefreshCw, Store, User } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Field } from "@astryxdesign/core/Field";
import { Grid, GridSpan } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Selector } from "@astryxdesign/core/Selector";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Table } from "@astryxdesign/core/Table";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { api } from "../api/client";
import { useOrganization } from "../context/OrganizationContext";
import { Product, Sale, SaleCreate } from "../types";
import { formatIndianNumber, parseIndianNumber } from "../utils/currency";
import { Page } from "../components/ui/Page";
import { Kpi } from "../components/ui/Kpi";

type SaleRow = Sale & Record<string, unknown>;

export const SalesPage: React.FC = () => {
  const { organization, formatCurrency, currencySymbol } = useOrganization();
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("1");
  const [customerType, setCustomerType] = useState<string>("retail");
  const [customPrice, setCustomPrice] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [salesData, prodsData] = await Promise.all([api.getSales({ limit: 100 }), api.getProducts()]);
      setSales(salesData);
      setProducts(prodsData);
      if (prodsData.length > 0 && !selectedProductId) {
        setSelectedProductId(prodsData[0].id);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const unitPrice = customPrice !== "" ? parseIndianNumber(customPrice) : selectedProduct?.selling_price || 0;
  const numQty = quantity === "" ? 0 : parseIndianNumber(quantity);
  const totalPrice = unitPrice * numQty;
  const isStockInsufficient = selectedProduct ? numQty > selectedProduct.current_stock : false;
  const cannotSubmit = isStockInsufficient || numQty <= 0 || selectedProduct?.current_stock === 0;

  const handleSubmit = async () => {
    if (!selectedProductId) return;

    const finalQty = parseIndianNumber(quantity);
    if (!finalQty || finalQty <= 0) {
      setFormError("Please enter a valid quantity of at least 1 unit.");
      return;
    }
    if (selectedProduct && finalQty > selectedProduct.current_stock) {
      setFormError(
        `Cannot place order: requested ${formatIndianNumber(finalQty)} units, but only ${formatIndianNumber(selectedProduct.current_stock)} available.`,
      );
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const payload: SaleCreate = {
        product_id: selectedProductId,
        quantity: finalQty,
        customer_type: customerType,
        custom_price: customPrice !== "" ? parseIndianNumber(customPrice) : undefined,
        notes: notes || undefined,
      };
      await api.recordSale(payload);
      setFormSuccess(`Order recorded. Deducted ${formatIndianNumber(finalQty)} units from active inventory.`);
      setQuantity("1");
      setCustomPrice("");
      setNotes("");
      loadData();
      window.dispatchEvent(new CustomEvent("stockmind:refresh"));
    } catch (err: any) {
      setFormError(err.message || "Failed to record sale");
    } finally {
      setSubmitting(false);
    }
  };

  const totalRevenue = sales.reduce((acc, s) => acc + s.total_price, 0);
  const totalUnits = sales.reduce((acc, s) => acc + s.quantity, 0);

  const stockVariant = !selectedProduct
    ? "neutral"
    : selectedProduct.current_stock === 0
      ? "error"
      : selectedProduct.current_stock <= selectedProduct.min_stock_level
        ? "warning"
        : "success";

  return (
    <Page
      title="Sales & Order Execution"
      eyebrow={`${organization.name} · Point of sale (${currencySymbol} ${organization.currency})`}
      description="Atomic transactions guarantee zero negative stock and feed the historical training series for ML forecasting."
      actions={
        <Button label="Refresh Ledger" variant="secondary" icon={<RefreshCw />} isLoading={loading} onClick={loadData} />
      }
    >
      <Grid columns={12} gap={6}>
        <GridSpan columns={5}>
          <Card>
            <VStack gap={4}>
              <Heading level={3}>Record Outbound Order</Heading>
              <Divider />

              {formSuccess && <Banner status="success" title={formSuccess} isDismissable onDismiss={() => setFormSuccess(null)} />}
              {formError && <Banner status="error" title={formError} isDismissable onDismiss={() => setFormError(null)} />}

              <Selector
                label="Select Product"
                isRequired
                hasSearch
                value={selectedProductId}
                onChange={(id) => {
                  setSelectedProductId(id);
                  setFormError(null);
                }}
                options={products.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.sku})`,
                  description: `Available: ${formatIndianNumber(p.current_stock)}`,
                }))}
              />

              {selectedProduct && (
                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting">On-hand stock</Text>
                  <Badge label={`${formatIndianNumber(selectedProduct.current_stock)} units`} variant={stockVariant} />
                </HStack>
              )}

              <TextInput
                label="Quantity to Deduct"
                isRequired
                value={quantity}
                onChange={(v) => {
                  setQuantity(formatIndianNumber(v));
                  setFormError(null);
                }}
                status={isStockInsufficient ? { type: "error", message: "Exceeds on-hand stock" } : undefined}
                placeholder="Enter units (e.g. 5)"
                onEnter={handleSubmit}
              />

              <TextInput
                label="Custom Unit Price"
                isOptional
                description={`Default: ${formatCurrency(selectedProduct?.selling_price || 0)}`}
                value={customPrice}
                onChange={(v) => setCustomPrice(formatIndianNumber(v))}
                placeholder={`Leave blank to use ${formatCurrency(selectedProduct?.selling_price || 0)}`}
              />

              <Field label="Sales Channel" inputID="sales-channel" isGroupLabel>
                <SegmentedControl label="Sales channel" value={customerType} onChange={setCustomerType} layout="fill">
                  <SegmentedControlItem value="retail" label="Retail" icon={<Store />} />
                  <SegmentedControlItem value="online" label="Online" icon={<Globe />} />
                  <SegmentedControlItem value="wholesale" label="Wholesale" icon={<User />} />
                </SegmentedControl>
              </Field>

              <Divider />
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting">Total order value</Text>
                <Heading level={3}>{formatCurrency(totalPrice)}</Heading>
              </HStack>

              <Button
                label="Confirm & Deduct Stock"
                variant="primary"
                width="100%"
                isLoading={submitting}
                isDisabled={cannotSubmit}
                onClick={handleSubmit}
              />
            </VStack>
          </Card>
        </GridSpan>

        <GridSpan columns={7}>
          <VStack gap={4}>
            <Grid columns={{ minWidth: 160 }} gap={4}>
              <Kpi label="Orders Dispatched" value={sales.length} />
              <Kpi label="Units Sold" value={formatIndianNumber(totalUnits)} />
              <Kpi label="Gross Revenue" value={formatCurrency(totalRevenue)} tone="accent" />
            </Grid>

            <Card padding={0}>
              <VStack gap={0}>
                <HStack hAlign="between" vAlign="center" padding={4}>
                  <Heading level={4}>Transaction Movement Stream</Heading>
                  <Text type="supporting">100 most recent records</Text>
                </HStack>
                {loading && sales.length === 0 ? (
                  <HStack hAlign="center" padding={8}>
                    <Text type="supporting">Loading transaction history...</Text>
                  </HStack>
                ) : sales.length === 0 ? (
                  <HStack hAlign="center" padding={8}>
                    <Text type="supporting">No transactions recorded yet.</Text>
                  </HStack>
                ) : (
                  <Table<SaleRow>
                    data={sales as SaleRow[]}
                    idKey="id"
                    density="compact"
                    hasHover
                    columns={[
                      {
                        key: "timestamp",
                        header: "Timestamp",
                        renderCell: (s) =>
                          `${new Date(s.timestamp).toLocaleDateString()} ${new Date(s.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
                      },
                      {
                        key: "product_name",
                        header: "Product / SKU",
                        renderCell: (s) => (
                          <VStack gap={0}>
                            <Text type="label" maxLines={1}>
                              {s.product_name}
                            </Text>
                            <Text type="supporting">{s.sku}</Text>
                          </VStack>
                        ),
                      },
                      {
                        key: "quantity",
                        header: "Units",
                        align: "end",
                        renderCell: (s) => formatIndianNumber(s.quantity),
                      },
                      {
                        key: "total_price",
                        header: "Total",
                        align: "end",
                        renderCell: (s) => formatCurrency(s.total_price),
                      },
                      {
                        key: "customer_type",
                        header: "Channel",
                        renderCell: (s) => <Badge label={s.customer_type} />,
                      },
                    ]}
                  />
                )}
              </VStack>
            </Card>
          </VStack>
        </GridSpan>
      </Grid>
    </Page>
  );
};
