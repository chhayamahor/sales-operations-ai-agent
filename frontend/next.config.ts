import { createRequire } from "node:module";
import type { NextConfig } from "next";

const require = createRequire(import.meta.url);

type WebpackRule = {
  use?: unknown;
  oneOf?: WebpackRule[];
  rules?: WebpackRule[];
};

function attachTailwindLoader(rules: WebpackRule[], tailwindLoader: string) {
  for (const rule of rules) {
    if (Array.isArray(rule.oneOf)) attachTailwindLoader(rule.oneOf, tailwindLoader);
    if (Array.isArray(rule.rules)) attachTailwindLoader(rule.rules, tailwindLoader);
    if (!Array.isArray(rule.use)) continue;

    const hasPostcss = rule.use.some(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "loader" in entry &&
        typeof (entry as { loader?: unknown }).loader === "string" &&
        (entry as { loader: string }).loader.includes("postcss-loader"),
    );

    const hasTailwind = rule.use.some(
      (entry) =>
        typeof entry === "object" &&
        entry !== null &&
        "loader" in entry &&
        (entry as { loader?: unknown }).loader === tailwindLoader,
    );

    if (hasPostcss && !hasTailwind) {
      rule.use.push({
        loader: tailwindLoader,
        options: { base: process.cwd() },
      });
    }
  }
}

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  webpack(config) {
    const tailwindLoader = require.resolve("@tailwindcss/turbopack");
    if (Array.isArray(config?.module?.rules)) {
      attachTailwindLoader(config.module.rules as WebpackRule[], tailwindLoader);
    }
    return config;
  },
};

export default nextConfig;
