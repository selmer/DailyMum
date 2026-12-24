import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "dailymum-website",
    entrypoint: "src/index.ts",
    compatibilityDate: "2026-10-01",
    domains: ["dailymum.vanalten.net"],
    workersDev: false,
    previewUrls: false,
  },
});
