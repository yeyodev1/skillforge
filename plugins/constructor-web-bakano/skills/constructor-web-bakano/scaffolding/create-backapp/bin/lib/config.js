// Rutas, constantes y versiones de dependencias de create-backapp.

import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PKG_ROOT = path.resolve(__dirname, "..", "..");
export const TEMPLATE_DIR = path.join(PKG_ROOT, "template");
export const EXTRAS_DIR = path.join(PKG_ROOT, "extras");

export const SUFFIX = "-backapp";
export const DEFAULT_PORT = 8100;

// Archivos que npm no publica con su nombre real: se guardan con "_" y se renombran.
export const RENAMES = {
  _gitignore: ".gitignore",
  _npmrc: ".npmrc",
  "_env.example": ".env.example",
  "_prettierrc.json": ".prettierrc.json",
};


// ─── Dependencias ─────────────────────────────────────────────────────────────

export const DEPS = {
  axios: "^1.7.9",
  bcryptjs: "^3.0.3",
  cors: "^2.8.5",
  dotenv: "^16.4.7",
  express: "^5.1.0",
  jsonwebtoken: "^9.0.2",
  mongoose: "^8.9.5",
  resend: "^6.20.0",
};

export const DEV_DEPS = {
  "@types/cors": "^2.8.17",
  "@types/express": "^5.0.0",
  "@types/jsonwebtoken": "^9.0.7",
  "@types/node": "^22.10.5",
  prettier: "^3.6.2",
  "ts-node-dev": "^2.0.0",
  typescript: "^5.7.3",
};

export const EXTRA_DEPS = {
  uploads: { deps: { cloudinary: "^2.10.0", multer: "^2.1.1" }, devDeps: { "@types/multer": "^2.1.0" } },
  cron: { deps: {}, devDeps: {} },
};
