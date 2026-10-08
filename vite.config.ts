import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

// `vite build` arma la librería; `vite demo` sirve la página de prueba contra src/.
export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      formats: ["es"],
      fileName: () => "plantas.js",
    },
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
  },
  test: {
    include: ["test/**/*.test.ts"],
    // varias pruebas simulan miles de pasos: en paralelo, 5 s no alcanzan
    testTimeout: 60000,
  },
});
