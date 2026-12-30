import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { ordersInPreview } from "./server/orders.js";

export default defineConfig({
  plugins: [tailwindcss(), ordersInPreview()],
  server: {
    // Saved orders hold customers' addresses, so the preview must not serve them.
    // (The first four are Vite's own defaults.)
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/orders/**"] },
    watch: { ignored: ["**/orders/**", "**/unused-assets/**"] },
  },
});
