import { test } from "node:test";
import assert from "node:assert/strict";
import { yearsOfExperience, yearsLine, selectRepos, reposTable, replaceSection } from "./update-readme.mjs";

test("cuenta años completos desde dic 2020", () => {
  assert.equal(yearsOfExperience(new Date(Date.UTC(2026, 10, 30))), 5);
  assert.equal(yearsOfExperience(new Date(Date.UTC(2026, 11, 1))), 6);
  assert.equal(yearsOfExperience(new Date(Date.UTC(2027, 11, 8))), 7);
});

test("la línea de años menciona el inicio", () => {
  assert.match(yearsLine(new Date(Date.UTC(2026, 11, 8))), /6\+ años.*dic 2020/);
});

test("filtra privados, forks, archivados y excluidos, y ordena por último push", () => {
  const base = { private: false, fork: false, archived: false };
  const repos = [
    { ...base, name: "viejo", pushed_at: "2024-01-01T00:00:00Z" },
    { ...base, name: "nuevo", pushed_at: "2026-01-01T00:00:00Z" },
    { ...base, name: "privado", private: true, pushed_at: "2026-02-01T00:00:00Z" },
    { ...base, name: "fork", fork: true, pushed_at: "2026-02-01T00:00:00Z" },
    { ...base, name: "archivado", archived: true, pushed_at: "2026-02-01T00:00:00Z" },
    { ...base, name: "aleRiki", pushed_at: "2026-02-01T00:00:00Z" },
  ];
  assert.deepEqual(selectRepos(repos).map((r) => r.name), ["nuevo", "viejo"]);
  assert.equal(selectRepos(repos, 1).length, 1);
});

test("la tabla escapa barras y marca vacíos", () => {
  const table = reposTable([
    { name: "x", html_url: "https://github.com/aleRiki/x", description: "a | b", language: null, homepage: "", pushed_at: "2026-12-01T00:00:00Z" },
  ]);
  assert.match(table, /a \\\| b/);
  assert.match(table, /\| — \| — \| 2026-12-01 \|/);
  assert.equal(reposTable([]), "_Sin repositorios públicos recientes._");
});

test("reemplaza solo entre marcadores y falla si faltan", () => {
  const text = "antes <!-- YEARS:START -->viejo<!-- YEARS:END --> después";
  assert.equal(replaceSection(text, "YEARS", "nuevo"), "antes <!-- YEARS:START -->nuevo<!-- YEARS:END --> después");
  assert.throws(() => replaceSection("sin marcas", "YEARS", "x"));
});
