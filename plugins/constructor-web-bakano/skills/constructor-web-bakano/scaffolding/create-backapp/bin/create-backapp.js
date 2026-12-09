#!/usr/bin/env node
// create-backapp — genera un backapp Bakano: Express 5 + Mongoose + TypeScript
// desplegable en Vercel. Sin dependencias: solo Node >= 20.
//
// Uso:
//   npx create-backapp <nombre> [opciones]
//
// Opciones:
//   --pm <pnpm|npm>     gestor de paquetes (default: pnpm si está instalado)
//   --port <n>          puerto local (default: 8100)
//   --domain <host>     dominio de producción para CORS (ej: perfumstudio.com)
//   --uploads           agrega multer + cloudinary (subida de archivos)
//   --cron              agrega ruta /api/cron protegida con CRON_SECRET
//   --no-install        no instala dependencias
//   --no-git            no inicializa git
//   -y, --yes           no pregunta nada, usa defaults
//   -h, --help          esta ayuda

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { TEMPLATE_DIR, EXTRAS_DIR, SUFFIX, DEFAULT_PORT, DEPS, DEV_DEPS, EXTRA_DEPS } from "./lib/config.js";
import { parseArgs, help, fail, has, normalizeName, titleFrom, interactive, copyDir, insertAfterMarker, stripMarkers, run } from "./lib/cli.js";

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) return help();

  console.log("\n  create-backapp · Express 5 + Mongoose + TypeScript → Vercel\n");

  if (!opts.yes) await interactive(opts);
  if (!opts.name) fail("Necesito un nombre: npx create-backapp <nombre>");

  const name = normalizeName(opts.name);
  const title = titleFrom(name);
  const pm = opts.pm === "npm" ? "npm" : "pnpm";
  const port = Number.isInteger(opts.port) && opts.port > 0 ? opts.port : DEFAULT_PORT;
  const domain = opts.domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const target = path.resolve(process.cwd(), name);

  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    fail(`La carpeta ${name} ya existe y no está vacía.`);
  }
  if (pm === "pnpm" && !has("pnpm")) fail("pnpm no está instalado. Usa --pm npm o instala pnpm.");

  const prodOrigins = domain ? `"https://${domain}",\n  "https://www.${domain}",` : `// "https://cliente.com",\n  // "https://www.cliente.com",`;

  const vars = {
    NAME: name,
    TITLE: title,
    PORT: String(port),
    DOMAIN: domain || "cliente.com",
    PROD_ORIGINS: prodOrigins,
    PM: pm,
    PM_RUN: pm === "npm" ? "npm run" : "pnpm",
    PM_INSTALL: pm === "npm" ? "npm install" : "pnpm install",
    DB_NAME: name.replace(new RegExp(`${SUFFIX}$`), ""),
  };

  console.log(`  → Creando ${name} en ${target}\n`);
  copyDir(TEMPLATE_DIR, target, vars);

  // Extras opcionales: se copian encima y se enganchan en routes/index.ts y .env.example
  const routesIndex = path.join(target, "src/routes/index.ts");
  const envExample = path.join(target, ".env.example");
  const deps = { ...DEPS };
  const devDeps = { ...DEV_DEPS };

  if (opts.uploads) {
    copyDir(path.join(EXTRAS_DIR, "uploads"), target, vars);
    Object.assign(deps, EXTRA_DEPS.uploads.deps);
    Object.assign(devDeps, EXTRA_DEPS.uploads.devDeps);
    insertAfterMarker(
      envExample,
      "# @@extras-env@@",
      "\n# --- Cloudinary ---\nCLOUDINARY_CLOUD_NAME=\nCLOUDINARY_API_KEY=\nCLOUDINARY_API_SECRET=",
    );
  }

  if (opts.cron) {
    copyDir(path.join(EXTRAS_DIR, "cron"), target, vars);
    insertAfterMarker(routesIndex, "// @@extra-imports@@", 'import cronRoutes from "./cron.routes";');
    insertAfterMarker(routesIndex, "  // @@extra-routes@@", '  router.use("/cron", cronRoutes);');
    insertAfterMarker(
      envExample,
      "# @@extras-env@@",
      "\n# --- Vercel Cron ---\n# Vercel manda Authorization: Bearer $CRON_SECRET en cada corrida.\nCRON_SECRET=",
    );
    const vercelPath = path.join(target, "vercel.json");
    const vercel = JSON.parse(fs.readFileSync(vercelPath, "utf8"));
    vercel.crons = [{ path: "/api/cron/ping", schedule: "0 * * * *" }];
    fs.writeFileSync(vercelPath, JSON.stringify(vercel, null, 2) + "\n");
  }

  stripMarkers(target);

  // package.json se arma acá para que las deps queden ordenadas y con las extras.
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  const pkg = {
    name,
    version: "1.0.0",
    private: true,
    description: `API de ${title}. Express 5 + Mongoose + TypeScript, desplegada en Vercel.`,
    main: "dist/index.js",
    engines: { node: ">=20" },
    scripts: {
      dev: "ts-node-dev --respawn --transpile-only src/index.ts",
      build: "tsc",
      compile: "tsc --watch",
      start: "node dist/index.js",
      "seed:admin": "ts-node-dev --transpile-only src/scripts/seed-admin.ts",
      format: "prettier --write 'src/**/*.{ts,json,md}' 'api/**/*.ts'",
    },
    dependencies: sorted(deps),
    devDependencies: sorted(devDeps),
  };
  fs.writeFileSync(path.join(target, "package.json"), JSON.stringify(pkg, null, 2) + "\n");

  // Con npm el lock de pnpm no debe versionarse (Vercel cambiaría de gestor).
  if (pm === "npm") {
    fs.appendFileSync(
      path.join(target, ".gitignore"),
      "\n# Este proyecto usa npm; un lock de pnpm hace que Vercel cambie de gestor.\npnpm-lock.yaml\n",
    );
  } else {
    fs.appendFileSync(
      path.join(target, ".gitignore"),
      "\n# Este proyecto usa pnpm; un lock de npm hace que Vercel cambie de gestor.\npackage-lock.json\n",
    );
  }

  // .env listo para arrancar en local: JWT generado, Mongo local.
  const envLocal = fs
    .readFileSync(envExample, "utf8")
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(32).toString("hex")}`)
    .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${crypto.randomBytes(9).toString("base64url")}`);
  fs.writeFileSync(path.join(target, ".env"), envLocal);

  if (opts.git && has("git")) {
    run("git", ["init", "-q", "-b", "main"], target);
  }

  let installed = false;
  if (opts.install) {
    console.log(`\n  → Instalando dependencias con ${pm}…\n`);
    installed = run(pm, ["install"], target);
    if (!installed) console.warn(`\n  ⚠ La instalación falló. Corre "${vars.PM_INSTALL}" a mano.`);
  }

  if (opts.git && has("git") && installed) {
    run("git", ["add", "-A"], target);
    run("git", ["commit", "-q", "-m", "chore: scaffold inicial con create-backapp"], target);
  }

  const adminPass = envLocal.match(/^ADMIN_PASSWORD=(.*)$/m)?.[1] || "";
  console.log(`
  ✔ Listo: ${name}

  Siguiente:
    cd ${name}${installed ? "" : `\n    ${vars.PM_INSTALL}`}
    ${vars.PM_RUN} dev            # http://localhost:${port}

  Endpoints:
    GET  /                 alive
    GET  /api/health       estado + db
    POST /api/auth/login   { email, password }
    GET  /api/auth/me      Bearer <token>

  Admin sembrado al arrancar (desde .env):
    email     admin@${vars.DOMAIN}
    password  ${adminPass}

  Deploy: vercel --prod  (entrada: api/index.ts, ver vercel.json)
`);
}

main().catch((e) => fail(e?.message || String(e)));
