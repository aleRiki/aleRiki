// Actualiza las secciones automáticas del README del perfil:
// - YEARS: años de experiencia desde la fecha de inicio (dic 2020, según el CV).
// - REPOS: repositorios públicos con cambios más recientes.
// Sin dependencias: Node 20+ (fetch nativo). Uso: node scripts/update-readme.mjs
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const USER = "aleRiki";
export const EXPERIENCE_START = new Date(Date.UTC(2020, 11, 1)); // 2020-12-01
const EXCLUDED = new Set(["aleRiki", "test", "testing", "prueba", "pruebatecnica"]);
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function yearsOfExperience(now = new Date(), start = EXPERIENCE_START) {
  let years = now.getUTCFullYear() - start.getUTCFullYear();
  const beforeAnniversary =
    now.getUTCMonth() < start.getUTCMonth() ||
    (now.getUTCMonth() === start.getUTCMonth() && now.getUTCDate() < start.getUTCDate());
  if (beforeAnniversary) years -= 1;
  return Math.max(0, years);
}

export function yearsLine(now = new Date()) {
  const start = `${MONTHS[EXPERIENCE_START.getUTCMonth()]} ${EXPERIENCE_START.getUTCFullYear()}`;
  return `🧭 <b>${yearsOfExperience(now)}+ años</b> de experiencia profesional (desde ${start})`;
}

export function selectRepos(repos, limit = 6) {
  return repos
    .filter((r) => !r.private && !r.fork && !r.archived && !EXCLUDED.has(r.name))
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, limit);
}

const escapeCell = (text) => String(text).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();

export function reposTable(repos) {
  if (repos.length === 0) return "_Sin repositorios públicos recientes._";
  const rows = repos.map((r) => {
    const desc = r.description ? escapeCell(r.description) : "—";
    const lang = r.language ? escapeCell(r.language) : "—";
    const demo = r.homepage ? `[Ver](${r.homepage})` : "—";
    const date = r.pushed_at.slice(0, 10);
    return `| [**${escapeCell(r.name)}**](${r.html_url}) | ${desc} | ${lang} | ${demo} | ${date} |`;
  });
  return ["| Repositorio | Descripción | Lenguaje | Demo | Último cambio |", "|---|---|---|---|---|", ...rows].join("\n");
}

export function replaceSection(text, name, content) {
  const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!re.test(text)) throw new Error(`Falta el marcador ${name} en el README`);
  return text.replace(re, `$1${content}$2`);
}

async function fetchRepos() {
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "profile-readme-updater" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`, { headers });
  if (!res.ok) throw new Error(`GitHub API respondió ${res.status}`);
  return res.json();
}

async function main() {
  const path = fileURLToPath(new URL("../README.md", import.meta.url));
  const before = await readFile(path, "utf8");
  let after = replaceSection(before, "YEARS", yearsLine());
  after = replaceSection(after, "REPOS", `\n${reposTable(selectRepos(await fetchRepos()))}\n`);
  if (after !== before) {
    await writeFile(path, after);
    console.log("README actualizado.");
  } else {
    console.log("Sin cambios.");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
