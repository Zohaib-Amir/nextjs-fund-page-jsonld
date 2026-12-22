import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `check:jsonld --fixture drift` builds into a separate folder so it does
  // not overwrite the normal `.next` output.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
