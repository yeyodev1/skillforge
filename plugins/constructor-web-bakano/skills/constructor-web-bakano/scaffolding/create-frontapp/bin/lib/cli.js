// Argumentos, prompts y copia de plantilla de create-frontapp.

import fs from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { PKG_ROOT, SUFFIX, KNOWN_SUFFIXES, DEFAULT_API_PORT, DEFAULT_COLOR, RENAMES } from "./config.js";

// ─── CLI ──────────────────────────────────────────────────────────────────────

export function parseArgs(argv) {
  const opts = {
    name: "",
    pm: "",
    apiPort: DEFAULT_API_PORT,
    domain: "",
    color: "",
    title: "",
    gsap: false,
    three: false,
    eslint: false,
    install: true,
    git: true,
    yes: false,
    help: false,
  };
  const take = (i) => argv[++i.v] || "";
  for (const i = { v: 0 }; i.v < argv.length; i.v++) {
    const a = argv[i.v];
    if (a === "-h" || a === "--help") opts.help = true;
    else if (a === "-y" || a === "--yes") opts.yes = true;
    else if (a === "--gsap") opts.gsap = true;
    else if (a === "--three") opts.three = true;
    else if (a === "--eslint") opts.eslint = true;
    else if (a === "--no-install") opts.install = false;
    else if (a === "--no-git") opts.git = false;
    else if (a === "--pm") opts.pm = take(i);
    else if (a.startsWith("--pm=")) opts.pm = a.slice(5);
    else if (a === "--api-port") opts.apiPort = Number(take(i));
    else if (a.startsWith("--api-port=")) opts.apiPort = Number(a.slice(11));
    else if (a === "--domain") opts.domain = take(i);
    else if (a.startsWith("--domain=")) opts.domain = a.slice(9);
    else if (a === "--color") opts.color = take(i);
    else if (a.startsWith("--color=")) opts.color = a.slice(8);
    else if (a === "--title") opts.title = take(i);
    else if (a.startsWith("--title=")) opts.title = a.slice(8);
    else if (a.startsWith("-")) fail(`Opción desconocida: ${a}`);
    else if (!opts.name) opts.name = a;
    else fail(`Argumento inesperado: ${a}`);
  }
  return opts;
}

export function help() {
  const src = fs.readFileSync(path.join(PKG_ROOT, "bin", "create-frontapp.js"), "utf8");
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
  if (!KNOWN_SUFFIXES.some((s) => n.endsWith(s))) n += SUFFIX;
  return n;
}

export function titleFrom(name) {
  let base = name;
  for (const s of KNOWN_SUFFIXES) {
    if (base.endsWith(s)) {
      base = base.slice(0, -s.length);
      break;
    }
  }
  return base
    .split("-")
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

export function normalizeColor(raw) {
  const c = raw.trim().replace(/^#/, "");
  if (/^[0-9a-f]{6}$/i.test(c)) return `#${c.toLowerCase()}`;
  if (/^[0-9a-f]{3}$/i.test(c)) return `#${c.toLowerCase().split("").map((x) => x + x).join("")}`;
  return "";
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
    if (!opts.name) opts.name = await ask(rl, "Nombre del proyecto (se agrega -frontapp)");
    if (!opts.name) fail("Necesito un nombre.");
    if (!opts.title) opts.title = await ask(rl, "Nombre visible de la marca", titleFrom(normalizeName(opts.name)));
    if (!opts.domain) opts.domain = await ask(rl, "Dominio de producción (opcional, ej: cliente.com)");
    if (!opts.color) opts.color = await ask(rl, "Color de acento (hex)", DEFAULT_COLOR);
    const apiPort = await ask(rl, "Puerto del backapp local", String(opts.apiPort));
    opts.apiPort = Number(apiPort) || DEFAULT_API_PORT;
    opts.pm = await ask(rl, "Gestor de paquetes (pnpm/npm)", opts.pm || detectPm());
    if (!opts.gsap) opts.gsap = await confirm(rl, "¿Agregar gsap (animaciones y scroll)?", false);
    if (!opts.three) opts.three = await confirm(rl, "¿Agregar three.js (escena 3D)?", false);
    if (!opts.eslint) opts.eslint = await confirm(rl, "¿Agregar ESLint (regla de 300 líneas)?", false);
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

export function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  return r.status === 0;
}
