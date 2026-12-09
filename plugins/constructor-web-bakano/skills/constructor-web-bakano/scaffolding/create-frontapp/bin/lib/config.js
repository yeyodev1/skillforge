// Rutas, constantes y versiones de dependencias de create-frontapp.

import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PKG_ROOT = path.resolve(__dirname, "..", "..");
export const TEMPLATE_DIR = path.join(PKG_ROOT, "template");
export const EXTRAS_DIR = path.join(PKG_ROOT, "extras");

export const SUFFIX = "-frontapp";
export const KNOWN_SUFFIXES = ["-frontapp", "-landing", "-webpage", "-frontend", "-web"];
export const DEFAULT_API_PORT = 8100;
export const DEFAULT_COLOR = "#e6285c";

export const RENAMES = {
  _gitignore: ".gitignore",
  _npmrc: ".npmrc",
  "_env.example": ".env.example",
  "_prettierrc.json": ".prettierrc.json",
  _prettierignore: ".prettierignore",
};


// ─── Dependencias ─────────────────────────────────────────────────────────────

export const DEPS = {
  axios: "^1.13.2",
  pinia: "^3.0.2",
  vue: "^3.5.13",
  "vue-router": "^4.6.0",
};

export const DEV_DEPS = {
  "@types/node": "^22.10.5",
  "@vitejs/plugin-vue": "^6.0.0",
  "@vue/tsconfig": "^0.8.1",
  prettier: "^3.6.2",
  sass: "^1.95.0",
  typescript: "~5.9.3",
  vite: "^7.0.0",
  "vue-tsc": "^3.1.0",
};

export const EXTRA_DEPS = {
  gsap: { deps: { gsap: "^3.15.1" }, devDeps: {} },
  three: { deps: { three: "^0.187.0" }, devDeps: { "@types/three": "^0.187.0" } },
  eslint: {
    deps: {},
    devDeps: {
      "@eslint/js": "^9.18.0",
      "@vue/eslint-config-typescript": "^14.3.0",
      eslint: "^9.18.0",
      "eslint-plugin-vue": "^9.32.0",
    },
  },
};
