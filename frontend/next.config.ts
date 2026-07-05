import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root: a stray package-lock.json in the user's home
  // directory otherwise makes Turbopack treat the whole home dir as the
  // workspace and scan it (which exhausts memory during builds).
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
