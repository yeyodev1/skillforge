#!/usr/bin/env node
// create-frontapp — genera un frontapp Bakano: Vue 3 + Vite + TypeScript + SCSS
// + Pinia + vue-router, desplegable en Vercel. Sin dependencias: solo Node >= 20.
//
// Uso:
//   npx create-frontapp <nombre> [opciones]
//
// Opciones:
//   --pm <pnpm|npm>       gestor de paquetes (default: pnpm si está instalado)
//   --api-port <n>        puerto del backapp local para VITE_API_BASE_URL (default: 8100)
//   --domain <host>       dominio de producción (ej: cliente.com) para meta tags y API
//   --color <hex>         color de acento de la marca (default: #e6285c)
//   --title <texto>       nombre visible de la marca (default: derivado del nombre)
//   --gsap                agrega gsap + composable useGsap (ScrollTrigger, limpieza, reduced motion)
//   --three               agrega three.js + composable useThreeScene y una escena de ejemplo
//   --eslint              agrega ESLint (flat config, regla de 300 líneas por .vue)
//   --no-install          no instala dependencias
//   --no-git              no inicializa git
//   -y, --yes             no pregunta nada, usa defaults
//   -h, --help            esta ayuda

import fs from "node:fs";
import path from "node:path";
import { TEMPLATE_DIR, EXTRAS_DIR, DEFAULT_API_PORT, DEFAULT_COLOR, DEPS, DEV_DEPS, EXTRA_DEPS } from "./lib/config.js";
import { parseArgs, help, fail, has, normalizeName, titleFrom, normalizeColor, interactive, render, copyDir, run } from "./lib/cli.js";

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) return help();

  console.log("\n  create-frontapp · Vue 3 + Vite + TypeScript + SCSS → Vercel\n");

  if (!opts.yes) await interactive(opts);
  if (!opts.name) fail("Necesito un nombre: npx create-frontapp <nombre>");

  const name = normalizeName(opts.name);
  const title = opts.title.trim() || titleFrom(name);
  const pm = opts.pm === "npm" ? "npm" : "pnpm";
  const apiPort = Number.isInteger(opts.apiPort) && opts.apiPort > 0 ? opts.apiPort : DEFAULT_API_PORT;
  const domain = opts.domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const color = normalizeColor(opts.color || DEFAULT_COLOR) || DEFAULT_COLOR;
  const target = path.resolve(process.cwd(), name);

  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    fail(`La carpeta ${name} ya existe y no está vacía.`);
  }
  if (pm === "pnpm" && !has("pnpm")) fail("pnpm no está instalado. Usa --pm npm o instala pnpm.");

  const vars = {
    NAME: name,
    TITLE: title,
    DOMAIN: domain || "cliente.com",
    SITE_URL: domain ? `https://${domain}` : "https://cliente.com",
    API_PROD_URL: domain ? `https://api.${domain}/api` : "https://api.cliente.com/api",
    API_PORT: String(apiPort),
    ACCENT: color,
    PM: pm,
    PM_RUN: pm === "npm" ? "npm run" : "pnpm",
    PM_INSTALL: pm === "npm" ? "npm install" : "pnpm install",
    FONT_DISPLAY: "Fraunces",
    FONT_BODY: "Montserrat",
  };

  console.log(`  → Creando ${name} en ${target}\n`);
  copyDir(TEMPLATE_DIR, target, vars);

  const deps = { ...DEPS };
  const devDeps = { ...DEV_DEPS };
  const scripts = {
    dev: "vite",
    build: "vue-tsc -b && vite build",
    preview: "vite preview",
    typecheck: "vue-tsc -b --force",
    format: 'prettier --write "src/**/*.{ts,vue,scss,json,md}"',
  };

  // Extras con código: se copia su src/ y sus notas se suman al CLAUDE.md del proyecto.
  for (const extra of ["gsap", "three"]) {
    if (!opts[extra]) continue;
    copyDir(path.join(EXTRAS_DIR, extra, "src"), path.join(target, "src"), vars);
    const notas = path.join(EXTRAS_DIR, extra, "CLAUDE.extra.md");
    fs.appendFileSync(path.join(target, "CLAUDE.md"), render(fs.readFileSync(notas, "utf8"), vars));
    Object.assign(deps, EXTRA_DEPS[extra].deps);
    Object.assign(devDeps, EXTRA_DEPS[extra].devDeps);
  }

  if (opts.eslint) {
    copyDir(path.join(EXTRAS_DIR, "eslint"), target, vars);
    Object.assign(devDeps, EXTRA_DEPS.eslint.devDeps);
    scripts.lint = "eslint .";
    scripts["lint:fix"] = "eslint . --fix";
  }

  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  const pkg = {
    name,
    version: "1.0.0",
    private: true,
    type: "module",
    engines: { node: ">=20" },
    scripts,
    dependencies: sorted(deps),
    devDependencies: sorted(devDeps),
  };
  fs.writeFileSync(path.join(target, "package.json"), JSON.stringify(pkg, null, 2) + "\n");

  if (pm === "npm") {
    fs.appendFileSync(
      path.join(target, ".gitignore"),
      "\n# Este proyecto usa npm; un lock de pnpm hace que Vercel cambie de gestor.\npnpm-lock.yaml\npnpm-workspace.yaml\n",
    );
    fs.rmSync(path.join(target, "pnpm-workspace.yaml"), { force: true });
    const vercelPath = path.join(target, "vercel.json");
    const vercel = JSON.parse(fs.readFileSync(vercelPath, "utf8"));
    vercel.buildCommand = "npm run build";
    fs.writeFileSync(vercelPath, JSON.stringify(vercel, null, 2) + "\n");
  } else {
    fs.appendFileSync(
      path.join(target, ".gitignore"),
      "\n# Este proyecto usa pnpm; un lock de npm hace que Vercel cambie de gestor.\npackage-lock.json\n",
    );
  }

  // .env local listo: apunta al backapp local.
  fs.copyFileSync(path.join(target, ".env.example"), path.join(target, ".env"));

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
    run("git", ["commit", "-q", "-m", "chore: scaffold inicial con create-frontapp"], target);
  }

  console.log(`
  ✔ Listo: ${name}

  Siguiente:
    cd ${name}${installed ? "" : `\n    ${vars.PM_INSTALL}`}
    ${vars.PM_RUN} dev            # http://localhost:5173  (API: http://localhost:${apiPort}/api)

  Dónde tocar primero:
    src/config/site.ts                    copy y datos de la marca
    src/styles/colorVariables.module.scss paleta (acento: ${color})
    index.html                            fuentes, meta tags, favicon

  Deploy: vercel --prod  (SPA rewrite en vercel.json)
`);
}

main().catch((e) => fail(e?.message || String(e)));
