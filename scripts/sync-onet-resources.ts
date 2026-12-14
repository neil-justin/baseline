/**
 * Generates lib/fixtures/resources-onet.json — one Coursera course per
 * O*NET skill per mapped career, in the v1 Resource shape the Plan reads.
 * Run after sync-onet-skills.ts: node scripts/sync-onet-resources.ts
 */

import { readFile, writeFile } from "node:fs/promises";
import { findCourses } from "../lib/content/courses.ts";
import type { Resource } from "../lib/types.ts";

const overlay = JSON.parse(
  await readFile(new URL("../lib/fixtures/catalog-skills.json", import.meta.url), "utf8")
) as { skills: Record<string, { name: string }[]> };

function hoursOf(workload: string | null): number {
  if (!workload) return 0;
  const match = workload.match(/(\d+(?:\.\d+)?)\s*hours?/i);
  if (!match) return 0;
  return Number(match[1]);
}

const resources: Resource[] = [];
let done = 0;

for (const [careerId, skills] of Object.entries(overlay.skills)) {
  for (const skill of skills) {
    const [course] = await findCourses(skill.name, 1);
    done++;
    if (!course) continue;
    resources.push({
      id: `coursera-${careerId}-${course.slug}`,
      title: course.title,
      provider: "Coursera",
      type: "course",
      cost: "free",
      url: course.url,
      durationHours: hoursOf(course.workload),
      pick: true,
      skillsAddressed: [skill.name],
      access: "account",
      form: "taught",
      creditingBody: "Coursera",
      countsTowardEntryPath: false,
      careerId,
    });
  }
  if (done % 30 === 0) console.log(`${done} skills checked`);
}

await writeFile(
  new URL("../lib/fixtures/resources-onet.json", import.meta.url),
  JSON.stringify(
    {
      source: "Coursera public catalog · slug index 2026-12-14",
      fetchedAt: new Date().toISOString().slice(0, 10),
      resources,
    },
    null,
    2
  ) + "\n"
);

console.log(`wrote ${resources.length} resources for ${Object.keys(overlay.skills).length} careers`);
