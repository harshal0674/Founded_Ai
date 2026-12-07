import React from "react";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";

interface KpiProps {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "default" | "error" | "accent";
  onClick?: () => void;
}

/** Headline metric tile. Clickable when an onClick is given. */
export const Kpi: React.FC<KpiProps> = ({ label, value, hint, icon, tone = "default", onClick }) => {
  const body = (
    <VStack gap={1}>
      <HStack hAlign="between" vAlign="center" gap={2}>
        <Text type="supporting" maxLines={1}>
          {label}
        </Text>
        {icon}
      </HStack>
      <Text type="display-3" color={tone === "accent" ? "accent" : "primary"} maxLines={1}>
        {value}
      </Text>
      {hint && (
        <Text type="supporting" maxLines={1}>
          {hint}
        </Text>
      )}
    </VStack>
  );
  return onClick ? (
    <ClickableCard label={label} onClick={onClick}>{body}</ClickableCard>
  ) : (
    <Card>{body}</Card>
  );
};
