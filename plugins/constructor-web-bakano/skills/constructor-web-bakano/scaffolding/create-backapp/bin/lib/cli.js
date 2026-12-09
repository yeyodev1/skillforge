// Argumentos, prompts y copia de plantilla de create-backapp.

import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { PKG_ROOT, SUFFIX, DEFAULT_PORT, RENAMES } from "./config.js";

// ─── CLI ──────────────────────────────────────────────────────────────────────

export function parseArgs(argv) {
  const opts = {
    name: "",
    pm: "",
    port: DEFAULT_PORT,
    domain: "",
    uploads: false,
    cron: false,
    install: true,
    git: true,
    yes: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") opts.help = true;
    else if (a === "-y" || a === "--yes") opts.yes = true;
    else if (a === "--uploads") opts.uploads = true;
    else if (a === "--cron") opts.cron = true;
    else if (a === "--no-install") opts.install = false;
    else if (a === "--no-git") opts.git = false;
    else if (a === "--pm") opts.pm = argv[++i] || "";
    else if (a.startsWith("--pm=")) opts.pm = a.slice(5);
    else if (a === "--port") opts.port = Number(argv[++i]);
    else if (a.startsWith("--port=")) opts.port = Number(a.slice(7));
    else if (a === "--domain") opts.domain = argv[++i] || "";
    else if (a.startsWith("--domain=")) opts.domain = a.slice(9);
    else if (a.startsWith("-")) fail(`Opción desconocida: ${a}`);
    else if (!opts.name) opts.name = a;
    else fail(`Argumento inesperado: ${a}`);
  }
  return opts;
}

export function help() {
  const src = fs.readFileSync(path.join(PKG_ROOT, "bin", "create-backapp.js"), "utf8");
  const lines = src.split("\n").slice(1).filter((l) => l.startsWith("//"));
  console.log(lines.map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
}

export function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

export function has(cmd) {
  const r = spawnSync(cmd, ["--version"], { stdio: "ignore", shell: process.platform === "win32" });
  return r.status === 0;
}

export function detectPm() {
  const ua = process.env.npm_config_user_agent || "";
  if (ua.startsWith("pnpm")) return "pnpm";
  if (ua.startsWith("npm")) return has("pnpm") ? "pnpm" : "npm";
  return has("pnpm") ? "pnpm" : "npm";
}

export function normalizeName(raw) {
  let n = raw
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  if (!n) return "";
  if (!n.endsWith(SUFFIX)) n += SUFFIX;
  return n;
}

export function titleFrom(name) {
  return name
    .replace(new RegExp(`${SUFFIX}$`), "")
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// ─── Prompts ──────────────────────────────────────────────────────────────────

export async function ask(rl, q, def = "") {
  const suffix = def ? ` (${def})` : "";
  const a = (await rl.question(`  ${q}${suffix}: `)).trim();
  return a || def;
}

export async function confirm(rl, q, def = false) {
  const hint = def ? "S/n" : "s/N";
  const a = (await rl.question(`  ${q} [${hint}]: `)).trim().toLowerCase();
  if (!a) return def;
  return a === "s" || a === "si" || a === "sí" || a === "y" || a === "yes";
}

export async function interactive(opts) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    if (!opts.name) opts.name = await ask(rl, "Nombre del proyecto (se agrega -backapp)");
    if (!opts.name) fail("Necesito un nombre.");
    if (!opts.domain) opts.domain = await ask(rl, "Dominio de producción (opcional, ej: cliente.com)");
    const port = await ask(rl, "Puerto local", String(opts.port));
    opts.port = Number(port) || DEFAULT_PORT;
    opts.pm = await ask(rl, "Gestor de paquetes (pnpm/npm)", opts.pm || detectPm());
    if (!opts.uploads) opts.uploads = await confirm(rl, "¿Subida de archivos (multer + cloudinary)?", false);
    if (!opts.cron) opts.cron = await confirm(rl, "¿Ruta de cron para Vercel (CRON_SECRET)?", false);
  } finally {
    rl.close();
  }
}

// ─── Copia de plantilla ───────────────────────────────────────────────────────

export function isTextFile(file) {
  return !/\.(png|jpg|jpeg|webp|gif|ico|woff2?|ttf|otf|pdf)$/i.test(file);
}

export function render(content, vars) {
  return content.replace(/__([A-Z_]+)__/g, (m, key) => (key in vars ? vars[key] : m));
}

export function copyDir(src, dest, vars) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const outName = RENAMES[entry.name] || entry.name;
    const to = path.join(dest, outName);
    if (entry.isDirectory()) {
      copyDir(from, to, vars);
    } else if (isTextFile(entry.name)) {
      fs.writeFileSync(to, render(fs.readFileSync(from, "utf8"), vars));
    } else {
      fs.copyFileSync(from, to);
    }
  }
}

export function insertAfterMarker(file, marker, text) {
  const src = fs.readFileSync(file, "utf8");
  if (!src.includes(marker)) return;
  fs.writeFileSync(file, src.replace(marker, `${marker}\n${text}`));
}

export function stripMarkers(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      stripMarkers(p);
    } else if (/\.(ts|json|md|example)$/.test(entry.name) || entry.name === ".env") {
      const src = fs.readFileSync(p, "utf8");
      const out = src
        .split("\n")
        .filter((l) => !/^\s*(\/\/|#)\s*@@[a-z-]+@@\s*$/.test(l))
        .join("\n");
      if (out !== src) fs.writeFileSync(p, out);
    }
  }
}

export function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  return r.status === 0;
}
