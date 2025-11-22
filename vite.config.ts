import { defineConfig } from "vite";
import dts from "vite-plugin-dts";
import { resolve } from "path";
import { copyFileSync, mkdirSync, readdirSync, statSync } from "fs";
import { join } from "path";

// Custom plugin to copy .astro files and type declarations
function copyAstroFiles() {
  return {
    name: "copy-astro-files",
    writeBundle() {
      const copyDir = (src: string, dest: string) => {
        mkdirSync(dest, { recursive: true });
        const entries = readdirSync(src);

        for (const entry of entries) {
          const srcPath = join(src, entry);
          const destPath = join(dest, entry);

          if (statSync(srcPath).isDirectory()) {
            copyDir(srcPath, destPath);
          } else if (entry.endsWith(".astro")) {
            copyFileSync(srcPath, destPath);
          }
        }
      };

      copyDir("src/components", "dist/components");

      // Copy astro.d.ts to dist root
      copyFileSync("src/astro.d.ts", "dist/astro.d.ts");

      console.log("✓ Copied .astro files and type declarations to dist/");
    },
  };
}

export default defineConfig({
  plugins: [
    copyAstroFiles(),
    dts({
      insertTypesEntry: true,
      include: ["src/**/*.ts", "src/**/*.astro"],
      outDir: "dist",
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, "src/index.ts"),
        "components/Outline/index": resolve(
          __dirname,
          "src/components/Outline/index.ts"
        ),
        "components/Solid/index": resolve(
          __dirname,
          "src/components/Solid/index.ts"
        ),
        "components/Mini/index": resolve(
          __dirname,
          "src/components/Mini/index.ts"
        ),
        "components/Micro/index": resolve(
          __dirname,
          "src/components/Micro/index.ts"
        ),
      },
      formats: ["es"],
    },
    rollupOptions: {
      external: ["astro", "astro:assets", /\.astro$/],
      output: {
        preserveModules: false,
        preserveModulesRoot: "src",
        entryFileNames: "[name].js",
      },
    },
  },
});
