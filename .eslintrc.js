/** @type {import("eslint").Linter.Config} */
module.exports = {
  root: true,
  extends: [
    "plugin:@typescript-eslint/recommended",
    "plugin:react/recommended",
    "plugin:react-hooks/recommended",
    "plugin:prettier/recommended",
  ],
  plugins: ["@typescript-eslint", "simple-import-sort", "unused-imports"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaFeatures: { jsx: true },
    ecmaVersion: "latest",
    sourceType: "module",
  },
  rules: {
    // Import organisation
    "simple-import-sort/imports": "error",
    "simple-import-sort/exports": "error",
    "unused-imports/no-unused-imports": "error",

    // TypeScript
    "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    "@typescript-eslint/consistent-type-imports": "error",
    "@typescript-eslint/no-require-imports": "off", // Config files use require()

    // React
    "react/react-in-jsx-scope": "off", // Not needed in React 18+
    "react/prop-types": "off", // TypeScript handles prop types
  },
  settings: {
    react: { version: "detect" },
  },
  ignorePatterns: [
    "node_modules/",
    ".expo/",
    "dist/",
    "e2e/",
    "coverage/",
    "*.config.js",
    "*.config.cjs",
  ],
};
