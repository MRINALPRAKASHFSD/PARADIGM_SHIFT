import { nodeConfig } from "@paradigm-shift/tooling/eslint/node";

export default [
  ...nodeConfig,
  {
    rules: {
      // NestJS emitDecoratorMetadata requires runtime value imports for injected classes
      "@typescript-eslint/consistent-type-imports": "off",
    },
  },
];
