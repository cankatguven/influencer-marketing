import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  devIndicators: false,
  // The sample briefs are read from disk at request time, so ship them with their route.
  outputFileTracingIncludes: {
    "/api/briefs/**": ["./content/briefs/**/*"],
    "/api/creator-briefs/**": ["./content/creator-briefs/**/*"],
  },
};
export default nextConfig;
