import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Appen publiseres på eget domene (hage.jakobmyking.no), så base er roten.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: "/",
});
