import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { ordersInPreview } from "./server/orders.js";
import { categories, products } from "./src/catalog.js";
import { HELP_PAGES, findPage, pageTags, productUrl, shopUrl } from "./src/pages.js";

// GitHub Pages only hands out files, so every page gets its own HTML file with
// its own title. 404.html covers all other addresses.
const pagesForGitHub = (siteUrl) => ({
  name: "outfit-github-pages",
  apply: "build",
  async closeBundle() {
    const html = await readFile("dist/index.html", "utf8");
    const save = async (file, url) => {
      const target = path.join("dist", file);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, html.replace(/<!-- page-info -->[\s\S]*?<!-- \/page-info -->/, () => pageTags(findPage(url), siteUrl)));
    };
    const addresses = [
      "/about", "/checkout",
      ...categories.map((name) => shopUrl(name)),
      ...products.map(productUrl),
      ...Object.keys(HELP_PAGES).map((topic) => `/help/${topic}`),
    ];
    await Promise.all([save("index.html", "/"), save("404.html", "/not-found"), ...addresses.map((url) => save(`${url}.html`, url))]);
  },
});

export default defineConfig(({ mode }) => ({
  plugins: [
    tailwindcss(),
    ordersInPreview(),
    ...(mode === "pages" ? [pagesForGitHub(process.env.SITE_URL || "https://rehan192005.github.io/e-commerce")] : []),
  ],
  server: {
    // Saved orders hold customers' addresses, so the preview must not serve them.
    // (The first four are Vite's own defaults.)
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/orders/**"] },
    watch: { ignored: ["**/orders/**", "**/unused-assets/**"] },
  },
}));
