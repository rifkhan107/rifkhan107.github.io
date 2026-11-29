import { defineConfig } from "astro/config";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: "https://rifkhan107.github.io",
  output: "static",
  build: {
    // Inline small stylesheets into the HTML to save a request.
    inlineStylesheets: "auto",
  },
  prefetch: false,
});
