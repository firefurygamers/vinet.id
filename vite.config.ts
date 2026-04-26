import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Static-host ready build helper.
 * It copies the final single-file build to:
 * - dist/          (Vite default)
 * - public_html/   (upload this folder to InfinityFree htdocs)
 * - docs/          (optional GitHub Pages branch/docs mode)
 */
function copyStaticBuild(): Plugin {
  return {
    name: "vinet-copy-static-build",
    apply: "build",
    closeBundle() {
      const distHtml = path.resolve(__dirname, "dist/index.html");
      if (!fs.existsSync(distHtml)) return;

      for (const dirName of ["public_html", "docs"]) {
        const outDir = path.resolve(__dirname, dirName);
        fs.mkdirSync(outDir, { recursive: true });
        fs.copyFileSync(distHtml, path.resolve(outDir, "index.html"));
        fs.copyFileSync(distHtml, path.resolve(outDir, "404.html"));
        fs.writeFileSync(path.resolve(outDir, ".nojekyll"), "");
      }

      // Ensure dist also has helpers for SPA/static hosts
      fs.copyFileSync(distHtml, path.resolve(__dirname, "dist/404.html"));
      fs.writeFileSync(path.resolve(__dirname, "dist/.nojekyll"), "");

      console.log("\n✅ Static builds ready: dist/, public_html/, docs/\n");
    },
  };
}

export default defineConfig({
  // Important for InfinityFree, GitHub Pages subpaths, and file:// previews.
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile({ removeViteModuleLoader: true }),
    copyStaticBuild(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    target: ["es2020", "chrome80", "firefox78", "safari13"],
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 100_000_000,
    cssCodeSplit: false,
    sourcemap: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        manualChunks: undefined,
      },
    },
  },
});