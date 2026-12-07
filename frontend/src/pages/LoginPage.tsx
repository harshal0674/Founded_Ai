import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Heading, Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useAuth } from "../context/AuthContext";

interface LoginPageProps {
  navigate: (route: string) => void;
}

const CURRENCIES = [
  { value: "INR", label: "₹ INR — Indian Rupee (Lakhs/Crores)" },
  { value: "USD", label: "$ USD — US Dollar" },
  { value: "EUR", label: "€ EUR — Euro" },
  { value: "GBP", label: "£ GBP — British Pound" },
];
const CURRENCY_SYMBOLS: Record<string, string> = { INR: "₹", USD: "$", EUR: "€", GBP: "£" };

const INDUSTRIES = [
  "Electronics & Gadgets",
  "Retail & FMCG",
  "Fashion & Apparel",
  "Pharmacy & Health",
  "Hardware & Industrial",
  "Other",
].map((v) => ({ value: v, label: v }));

export const LoginPage: React.FC<LoginPageProps> = ({ navigate }) => {
  const { login, register, isAuthenticated, user, organization } = useAuth();

  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");

  const [regFullName, setRegFullName] = useState("");
  const [regBusinessName, setRegBusinessName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regCurrency, setRegCurrency] = useState("INR");
  const [regIndustry, setRegIndustry] = useState("Electronics & Gadgets");

  const switchMode = (next: string) => {
    setMode(next as "signin" | "register");
    setError(null);
    setSuccessMsg(null);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await login(signInEmail, signInPassword);
      setSuccessMsg(`Authenticated as ${res.organization.name}. Loading ledger...`);
      setTimeout(() => navigate("/dashboard"), 500);
    } catch (err: any) {
      setError(err.message || "Invalid email or password. Please check your credentials.");
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (regPassword.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }

    setLoading(true);
    try {
      const res = await register({
        full_name: regFullName,
        business_name: regBusinessName,
        email: regEmail,
        password: regPassword,
        currency: regCurrency,
        currency_symbol: CURRENCY_SYMBOLS[regCurrency] ?? "£",
        industry: regIndustry,
      });
      setSuccessMsg(`Account created for ${res.organization.name}. Redirecting...`);
      setTimeout(() => navigate("/dashboard"), 600);
    } catch (err: any) {
      setError(err.message || "Registration failed. This email may already be in use.");
      setLoading(false);
    }
  };

  return (
    <VStack minHeight="100dvh" gap={0}>
      <HStack hAlign="between" vAlign="center" paddingInline={6} paddingBlock={3}>
        <Button
          label="StockMind AI"
          variant="ghost"
          icon={<img src="/logo.jpg" alt="" width={24} height={24} />}
          onClick={() => navigate("/")}
        />
        <Button label="Back to landing page" variant="ghost" onClick={() => navigate("/")} />
      </HStack>

      <Center>
        <VStack gap={4} width="100%" maxWidth={520} padding={4}>
          {isAuthenticated && user && organization && (
            <Banner
              status="info"
              title={`Logged in as ${organization.name}`}
              description={`${user.email} (${user.full_name})`}
              endContent={
                <Button
                  label="Go to Dashboard"
                  size="sm"
                  variant="primary"
                  endContent={<ArrowRight size={14} />}
                  onClick={() => navigate("/dashboard")}
                />
              }
            />
          )}

          <Card padding={6}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Heading level={1} justify="center">
                  Customer Workspace Login
                </Heading>
                <Text type="supporting" justify="center">
                  Sign in to your company's isolated stock ledger, demand forecaster and replenishment portal.
                </Text>
              </VStack>

              <SegmentedControl label="Account mode" value={mode} onChange={switchMode} layout="fill">
                <SegmentedControlItem value="signin" label="Sign In Existing Customer" />
                <SegmentedControlItem value="register" label="Register New Customer" />
              </SegmentedControl>

              {error && <Banner status="error" title={error} />}
              {successMsg && <Banner status="success" title={successMsg} />}

              {mode === "signin" ? (
                <form onSubmit={handleSignInSubmit}>
                  <VStack gap={4}>
                    <TextInput
                      label="Customer Email Address"
                      type="email"
                      value={signInEmail}
                      onChange={setSignInEmail}
                      placeholder="e.g. owner@yourcompany.in"
                      isRequired
                    />
                    <TextInput
                      label="Account Password"
                      type="password"
                      value={signInPassword}
                      onChange={setSignInPassword}
                      placeholder="Enter your password"
                      isRequired
                    />
                    <Button label="Sign In to Workspace" type="submit" variant="primary" width="100%" isLoading={loading} />
                  </VStack>
                </form>
              ) : (
                <form onSubmit={handleRegisterSubmit}>
                  <VStack gap={4}>
                    <Grid columns={{ minWidth: 200 }} gap={3}>
                      <TextInput label="Your Full Name" value={regFullName} onChange={setRegFullName} isRequired />
                      <TextInput
                        label="Business / Store Name"
                        value={regBusinessName}
                        onChange={setRegBusinessName}
                        isRequired
                      />
                    </Grid>
                    <TextInput
                      label="Customer Email Address"
                      type="email"
                      value={regEmail}
                      onChange={setRegEmail}
                      isRequired
                    />
                    <TextInput
                      label="Account Password"
                      type="password"
                      description="At least 4 characters"
                      value={regPassword}
                      onChange={setRegPassword}
                      isRequired
                    />
                    <Grid columns={{ minWidth: 200 }} gap={3}>
                      <Selector label="Currency" options={CURRENCIES} value={regCurrency} onChange={setRegCurrency} />
                      <Selector label="Industry" options={INDUSTRIES} value={regIndustry} onChange={setRegIndustry} />
                    </Grid>
                    <Button
                      label="Create Customer Account & Launch"
                      type="submit"
                      variant="primary"
                      width="100%"
                      isLoading={loading}
                    />
                  </VStack>
                </form>
              )}
            </VStack>
          </Card>

          <Text type="supporting" justify="center">
            Multi-tenant architecture · JWT tenant isolation · Powered by MongoDB
          </Text>
        </VStack>
      </Center>
    </VStack>
  );
};
