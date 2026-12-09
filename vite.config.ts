import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Development-only proxy. Production hosting must provide its own same-origin proxy if needed.
  server: {
    proxy: {
      "/api/bingx": {
        target: "https://open-api.bingx.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/bingx/, ""),
      },
    },
  },
});
