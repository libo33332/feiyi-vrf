// 代码检查只管新框架（app/）。旧场景、旧页面、脚本暂不纳入，迁移到 app/ 时再一起检查。
import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**", "exhibits/**", "products/**", "src/**", "tools/**", "*.mjs", "*.js", "app/ui/reactbits/**"] }, // React Bits 原样拷入的组件不改，不查
  {
    files: ["app/**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, reactHooks.configs.flat["recommended-latest"]],
    languageOptions: { globals: globals.browser },
  },
);
