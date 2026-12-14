import type { CSSProperties } from "react";
import { portalThemeTokens } from "@coaching-erp/shared";

type ThemeStyle = CSSProperties & Record<`--${string}`, string>;

function getSharedStyleVariables() {
  return {
    "--portal-font-family": portalThemeTokens.typography.fontFamily,
    "--portal-page-enter-duration": `${portalThemeTokens.motion.pageEnterMs}ms`,
    "--portal-space-xs": `${portalThemeTokens.spacing.xs}px`,
    "--portal-space-sm": `${portalThemeTokens.spacing.sm}px`,
    "--portal-space-md": `${portalThemeTokens.spacing.md}px`,
    "--portal-space-lg": `${portalThemeTokens.spacing.lg}px`,
    "--portal-space-xl": `${portalThemeTokens.spacing.xl}px`,
  } as const;
}

function themeStyle<T extends Record<`--${string}`, string>>(
  variables: T,
): ThemeStyle & T {
  return variables as ThemeStyle & T;
}

export function getAdminThemeStyle(
  theme: keyof typeof portalThemeTokens.admin,
) {
  const colors = portalThemeTokens.admin[theme];
  return themeStyle({
    ...getSharedStyleVariables(),
    "--admin-bg": colors.background,
    "--admin-sidebar-bg": colors.sidebar,
    "--admin-surface": colors.surface,
    "--admin-surface-muted": colors.surfaceMuted,
    "--admin-surface-alt": colors.surfaceAlt,
    "--admin-surface-raised": colors.surfaceRaised,
    "--admin-surface-subtle": colors.surfaceSubtle,
    "--admin-surface-deep": colors.surfaceDeep,
    "--admin-surface-hover": colors.surfaceHover,
    "--admin-surface-active": colors.surfaceActive,
    "--admin-surface-accent": colors.surfaceAccent,
    "--admin-text": colors.textBase,
    "--admin-text-strong": colors.textStrong,
    "--admin-text-primary": colors.textPrimary,
    "--admin-text-secondary": colors.textSecondary,
    "--admin-text-muted": colors.textMuted,
    "--admin-muted": colors.muted,
    "--admin-muted-strong": colors.mutedStrong,
    "--admin-border": colors.border,
    "--admin-border-subtle": colors.borderSubtle,
    "--admin-border-strong": colors.borderStrong,
    "--admin-border-hover": colors.borderHover,
    "--admin-primary": colors.primary,
    "--admin-primary-soft": colors.primarySoft,
    "--admin-primary-text": colors.primaryText,
    "--admin-primary-button": colors.primaryButton,
    "--admin-primary-border": colors.primaryBorder,
    "--admin-primary-hover": colors.primaryHover,
    "--admin-on-accent": colors.onAccent,
    "--admin-accent-bg": colors.accentBackground,
    "--admin-danger-bg": colors.dangerBackground,
    "--admin-danger-text": colors.dangerText,
    "--admin-danger-border": colors.dangerBorder,
    "--admin-danger-button": colors.dangerButton,
    "--admin-danger-hover": colors.dangerHover,
    "--admin-success-bg": colors.successBackground,
    "--admin-success-text": colors.successText,
    "--admin-success-border": colors.successBorder,
    "--admin-warning-bg": colors.warningBackground,
    "--admin-warning-text": colors.warningText,
    "--admin-warning-border": colors.warningBorder,
    "--admin-focus": colors.focus,
    "--admin-focus-ring": colors.focusRing,
    "--admin-overlay": colors.overlay,
    "--admin-scrim": colors.scrim,
  });
}

export function getTeacherThemeStyle(
  theme: keyof typeof portalThemeTokens.teacher,
) {
  const colors = portalThemeTokens.teacher[theme];
  return themeStyle({
    ...getSharedStyleVariables(),
    "--teacher-bg": colors.background,
    "--teacher-sidebar": colors.sidebar,
    "--teacher-surface": colors.surface,
    "--teacher-surface-secondary": colors.surfaceSecondary,
    "--teacher-surface-hover": colors.surfaceHover,
    "--teacher-text": colors.text,
    "--teacher-text-secondary": colors.textSecondary,
    "--teacher-muted": colors.muted,
    "--teacher-border": colors.border,
    "--teacher-primary": colors.primary,
    "--teacher-primary-soft": colors.primarySoft,
    "--teacher-primary-button": colors.primaryButton,
    "--teacher-success": colors.success,
    "--teacher-success-soft": colors.successSoft,
    "--teacher-warning": colors.warning,
    "--teacher-warning-soft": colors.warningSoft,
    "--teacher-danger": colors.danger,
    "--teacher-danger-soft": colors.dangerSoft,
    "--teacher-overlay": colors.overlay,
  });
}

export function getStudentThemeStyle() {
  const colors = portalThemeTokens.student.light;
  return themeStyle({
    ...getSharedStyleVariables(),
    "--background": colors.background,
    "--surface": colors.surface,
    "--surface-subtle": colors.surfaceSubtle,
    "--text": colors.text,
    "--text-secondary": colors.textSecondary,
    "--muted": colors.muted,
    "--border": colors.border,
    "--primary": colors.primary,
    "--primary-soft": colors.primarySoft,
    "--student-border": colors.border,
    "--student-surface": colors.surface,
    "--student-muted": colors.muted,
  });
}
