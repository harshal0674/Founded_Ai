import React from "react";
import { Layout, LayoutContent, LayoutHeader, HStack, VStack } from "@astryxdesign/core/Layout";
import { Heading, Text } from "@astryxdesign/core/Text";

interface PageProps {
  title: string;
  description?: React.ReactNode;
  eyebrow?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** Standard page frame: title block with actions, then a scrolling content column. */
export const Page: React.FC<PageProps> = ({ title, description, eyebrow, actions, children }) => (
  <Layout
    contentWidth={1280}
    padding={6}
    header={
      <LayoutHeader hasDivider>
        <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
          <VStack gap={1}>
            {eyebrow && <Text type="supporting">{eyebrow}</Text>}
            <Heading level={1}>{title}</Heading>
            {description && <Text type="supporting">{description}</Text>}
          </VStack>
          {actions && <HStack gap={2}>{actions}</HStack>}
        </HStack>
      </LayoutHeader>
    }
    content={
      <LayoutContent>
        <VStack gap={6} paddingBlockStart={6}>
          {children}
        </VStack>
      </LayoutContent>
    }
  />
);
