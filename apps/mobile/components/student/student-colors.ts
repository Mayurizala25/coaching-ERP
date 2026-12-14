import { portalThemeTokens } from "@coaching-erp/shared";

export const studentColors = {
  ...portalThemeTokens.student.light,
  pageTitle: portalThemeTokens.typography.pageTitle,
  body: portalThemeTokens.typography.body,
  spacing: portalThemeTokens.spacing,
} as const;
