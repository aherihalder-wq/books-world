import type { NextConfig } from "next";

/**
 * Normal mode (your computer): the full site, including the private studio.
 * GitHub Pages mode (PAGES_BASE_PATH is set by the publishing workflow): only the public
 * library, exported as plain web pages under https://<user>.github.io/<repo>/.
 */
const pagesBase = process.env.PAGES_BASE_PATH;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(pagesBase
    ? {
        output: "export",
        basePath: pagesBase,
        trailingSlash: true,
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
