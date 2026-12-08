import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.expo/**",
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
    ],
  },
  {
    files: [
      "apps/web/**/*.{ts,tsx}",
      "apps/mobile/**/*.{ts,tsx}",
      "packages/shared/**/*.ts",
    ],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
  },
);
