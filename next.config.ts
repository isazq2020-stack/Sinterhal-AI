import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: {
    position: "bottom-right",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "api.dicebear.com",
        pathname: "/10.x/gaze/svg",
      },
      {
        protocol: "https",
        hostname: "api.dicebear.com",
        pathname: "/11.x/gaze/svg",
      },
      new URL("https://logos.composio.dev/api/**"),
    ],
  },
};

export default nextConfig;
