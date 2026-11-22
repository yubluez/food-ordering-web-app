import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // อนุญาตการเชื่อมต่อ Development Server จาก IP เครือข่าย (แก้ปัญหา WebSocket / HMR handshake failed)
  allowedDevOrigins: [
    "10.35.191.30",
    "192.168.1.13",
    "localhost",
    "127.0.0.1",
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
