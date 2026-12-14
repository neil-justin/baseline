/**
 * Generates lib/fixtures/catalog-skills.json — the pinned O*NET skill overlay.
 * Each mapped career's `skills` rows are replaced at import time; unmapped
 * careers keep their PSOC maps. Run: node scripts/sync-onet-skills.ts
 */

import { writeFile } from "node:fs/promises";
import { CAREERS } from "../lib/fixtures/catalog.ts";
import { getHardSkills } from "../lib/content/onet.ts";

/** Reviewed career → O*NET-SOC. Two roles have no honest equivalent. */
const SOC_BY_CAREER: Record<string, string> = {
  swd: "15-1252.00",
  qa: "15-1253.00",
  ba: "15-1211.00",
  its: "15-1232.00",
  sysadmin: "15-1244.00",
  dba: "15-1242.00",
  cybersec: "15-1212.00",
  webdev: "15-1254.00",
  digart: "27-1014.00",
  da: "15-2051.01",
  soc: "15-1212.00",
  hra: "43-4161.00",
  training: "13-1151.00",
  mkt: "13-1161.00",
  sales: "41-4011.00",
  csr: "43-4051.00",
  opsanalyst: "15-2031.00",
  purch: "13-1023.00",
  events: "13-1121.00",
  book: "43-3031.00",
  acctclerk: "43-3031.00",
  pay: "43-3051.00",
  fas: "13-2011.00",
  fin: "13-2051.00",
  coll: "43-3011.00",
  credit: "13-2041.00",
  teller: "43-3071.00",
  audit: "13-2011.00",
  adminassoc: "43-6014.00",
  clerk: "43-9061.00",
  encode: "43-9021.00",
  desk: "43-4171.00",
  execsec: "43-6011.00",
  records: "43-4071.00",
};

const skills: Record<string, { name: string; tier: "core" | "secondary"; sourceTag: "O*NET"; what: string }[]> = {};

for (const career of CAREERS) {
  const soc = SOC_BY_CAREER[career.id];
  if (!soc) continue;
  const byName = new Map<string, Awaited<ReturnType<typeof getHardSkills>>[number]>();
  for (const skill of await getHardSkills(soc)) {
    if (!skill.hot) continue;
    const seen = byName.get(skill.name);
    if (!seen || (skill.percentage ?? -1) > (seen.percentage ?? -1)) byName.set(skill.name, skill);
  }
  const selected = [...byName.values()]
    .sort((a, b) => (b.percentage ?? -1) - (a.percentage ?? -1) || a.name.localeCompare(b.name))
    .slice(0, 15);
  if (selected.length === 0) continue;
  skills[career.id] = selected.map((skill) => ({
    name: skill.name,
    tier: skill.inDemand ? "core" : "secondary",
    sourceTag: "O*NET",
    what: skill.category,
  }));
}

await writeFile(
  new URL("../lib/fixtures/catalog-skills.json", import.meta.url),
  JSON.stringify(
    {
      source: "O*NET Web Services v2 · O*NET 31.0 · hot technologies, top 15 by employer percentage",
      fetchedAt: new Date().toISOString().slice(0, 10),
      skills,
    },
    null,
    2
  ) + "\n"
);

console.log(`wrote overlay for ${Object.keys(skills).length} careers`);
