import React, { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Shell } from "./components/layout/Shell";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { OrganizationProvider } from "./context/OrganizationContext";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { InventoryPage } from "./pages/InventoryPage";
import { SalesPage } from "./pages/SalesPage";
import { ForecastingPage } from "./pages/ForecastingPage";
import { RecommendationsPage } from "./pages/RecommendationsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { SettingsPage } from "./pages/SettingsPage";

const AppContent: React.FC<{
  currentPath: string;
  navigate: (path: string) => void;
}> = ({ currentPath, navigate }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <Center height="100dvh">
        <Spinner size="xl" label="Authenticating customer workspace..." />
      </Center>
    );
  }

  // Explicit Login Route
  if (currentPath === "/login") {
    return <LoginPage navigate={navigate} />;
  }

  // Public Landing Page
  if (currentPath === "/" || currentPath === "") {
    return (
      <OrganizationProvider>
        <LandingPage navigate={navigate} />
      </OrganizationProvider>
    );
  }

  // Protected Routes: Require login
  if (!isAuthenticated) {
    return <LoginPage navigate={navigate} />;
  }

  return (
    <OrganizationProvider>
      <Shell currentRoute={currentPath} navigate={navigate}>
        {currentPath === "/dashboard" && <DashboardPage navigate={navigate} />}
        {currentPath === "/inventory" && <InventoryPage />}
        {currentPath === "/sales" && <SalesPage />}
        {currentPath === "/forecasting" && <ForecastingPage />}
        {currentPath === "/recommendations" && <RecommendationsPage />}
        {currentPath === "/analytics" && <AnalyticsPage />}
        {currentPath === "/settings" && <SettingsPage />}
        {![
          "/dashboard",
          "/inventory",
          "/sales",
          "/forecasting",
          "/recommendations",
          "/analytics",
          "/settings",
        ].includes(currentPath) && (
          <EmptyState
            title="Page not found"
            description={`The requested path '${currentPath}' does not exist.`}
            actions={<Button label="Return to Dashboard" variant="primary" onClick={() => navigate("/dashboard")} />}
          />
        )}
      </Shell>
    </OrganizationProvider>
  );
};

export const App: React.FC = () => {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname || "/";
  });

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || "/");
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigate = (path: string) => {
    if (path !== currentPath) {
      window.history.pushState({}, "", path);
      setCurrentPath(path);
      window.scrollTo(0, 0);
    }
  };

  return (
    <AuthProvider>
      <AppContent currentPath={currentPath} navigate={navigate} />
    </AuthProvider>
  );
};

export default App;
