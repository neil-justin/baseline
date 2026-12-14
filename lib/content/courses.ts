/**
 * Coursera course matcher. Guarantees: a hard-skill name returns up to N real
 * courses ranked by slug relevance, English-only, each with a working URL.
 * The slug index is a pinned release (content/coursera-slugs.json); metadata is
 * fetched per candidate and cached.
 *
 * Matching is lexical on purpose: no model, no randomness, same input → same
 * output for a given release.
 */

import slugsRelease from "../../content/coursera-slugs.json" with { type: "json" };

const SITEMAP_SOURCE = slugsRelease.source;
const SLUGS: string[] = slugsRelease.slugs;
const API = "https://api.coursera.org/api/courses.v1";
const META_TTL_MS = 24 * 60 * 60 * 1000;

export interface Course {
  slug: string;
  title: string;
  url: string;
  /** e.g. "About 8 hours"; null when Coursera prints none */
  workload: string | null;
}

/** Common tool spellings that differ from a slug token. */
const ALIASES: Record<string, string[]> = {
  "c++": ["c++", "cpp", "c-plus-plus"],
  "c#": ["c#", "c-sharp"],
  ".net": [".net", "net", "dotnet"],
  "node.js": ["node.js", "nodejs", "node-js", "node"],
  "sql server": ["sql-server", "sql"],
  "power bi": ["power-bi", "powerbi"],
};

const STOP = new Set([
  "and", "for", "the", "with", "of", "in", "to", "a", "an", "on",
  "course", "courses", "certificate", "professional", "specialization",
  "introduction", "intro", "basics", "beginner", "advanced", "intermediate",
  "essentials", "fundamentals", "skills", "skill", "using", "learn", "learning",
  "software", "tools", "tool", "applications", "application", "systems", "system",
]);

const LOCALES = new Set([
  "zhcn", "zhtw", "zh", "ptbr", "pt", "jp", "ja", "ko", "korean", "japanese",
  "chinese", "es", "spanish", "fr", "french", "de", "german", "it", "italian",
  "ru", "russian", "id", "indonesian", "ar", "arabic", "hi", "hindi", "bengali",
  "tr", "turkish", "pl", "polish", "vi", "vietnamese", "th", "thai", "nl",
  "dutch", "sv", "swedish", "da", "danish", "fi", "finnish", "no", "norwegian",
  "cs", "czech", "el", "greek", "he", "hebrew", "hu", "hungarian", "ro",
  "romanian", "uk", "ukrainian", "filipino", "tagalog",
]);

function tokens(text: string, keepStop = false): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((token) => token.replace(/^\.+|\.+$/g, ""))
    .filter((token) => token.length > 0 && (keepStop || !STOP.has(token)));
}

/** Inverted index over slug tokens, built once per process. */
let index: { postings: Map<string, Set<number>>; idf: Map<string, number> } | null = null;

function buildIndex() {
  const postings = new Map<string, Set<number>>();
  for (let i = 0; i < SLUGS.length; i++) {
    for (const token of new Set(tokens(SLUGS[i], true))) {
      let set = postings.get(token);
      if (!set) postings.set(token, (set = new Set()));
      set.add(i);
    }
  }
  const idf = new Map<string, number>();
  for (const [token, set] of postings) {
    idf.set(token, Math.log(SLUGS.length / (1 + set.size)));
  }
  return { postings, idf };
}

function searchTokens(skill: string): string[] {
  const lower = skill.toLowerCase().trim();
  const aliased = ALIASES[lower];
  if (aliased) return aliased;
  return [...new Set([...tokens(lower), lower.replace(/\s+/g, "-")])];
}

/**
 * Ranked course slugs for one hard skill. Empty when nothing clears the
 * one-distinctive-token floor; callers show "no resource" rather than a bad match.
 */
export function findCourseSlugs(skill: string, limit = 5): string[] {
  if (!index) index = buildIndex();
  const { postings, idf } = index;

  const query = searchTokens(skill);
  if (query.length === 0) return [];

  const scores = new Map<number, number>();
  for (const token of query) {
    const set = postings.get(token);
    if (!set) continue;
    const weight = idf.get(token) ?? 0;
    for (const i of set) {
      const lead = SLUGS[i].split("-")[0] === token ? weight * 0.5 : 0;
      scores.set(i, (scores.get(i) ?? 0) + weight + lead);
    }
  }

  const phrase = skill.toLowerCase().replace(/[^a-z0-9+#]+/g, "-").replace(/^-|-$/g, "");
  const rank = (a: [number, number], b: [number, number]): number => {
    if (b[1] !== a[1]) return b[1] - a[1];
    const phraseHit = (i: number) => (SLUGS[i].includes(phrase) ? 0 : 1);
    return (
      phraseHit(a[0]) - phraseHit(b[0]) ||
      SLUGS[a[0]].length - SLUGS[b[0]].length ||
      SLUGS[a[0]].localeCompare(SLUGS[b[0]])
    );
  };

  return [...scores.entries()]
    .filter(([i, score]) => score > 0 && !LOCALES.has(SLUGS[i].split("-").pop() ?? ""))
    .sort(rank)
    .slice(0, limit)
    .map(([i]) => SLUGS[i]);
}

type MetaCache = Map<string, { expires: number; course: Course | null }>;
const metaCache: MetaCache = new Map();

/** English courses for one hard skill, in ranking order. */
export async function findCourses(skill: string, limit = 3): Promise<Course[]> {
  const out: Course[] = [];
  for (const slug of findCourseSlugs(skill, limit * 5)) {
    const course = await getCourse(slug);
    if (course) out.push(course);
    if (out.length >= limit) break;
  }
  return out;
}

async function getCourse(slug: string): Promise<Course | null> {
  const hit = metaCache.get(slug);
  if (hit && hit.expires > Date.now()) return hit.course;

  const url = new URL(API);
  url.searchParams.set("q", "slug");
  url.searchParams.set("slug", slug);
  url.searchParams.set("fields", "name,slug,workload,primaryLanguages");

  const res = await fetch(url, {
    headers: { "User-Agent": "baseline-thesis/0.1", Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  // Transient failures must not become a 24h "no course" verdict.
  if (!res.ok) return null;

  const body = (await res.json().catch(() => null)) as {
    elements?: { name?: string; slug?: string; workload?: string; primaryLanguages?: string[] }[];
  } | null;
  const element = body?.elements?.[0];
  const english = element?.primaryLanguages?.some((lang) => lang.toLowerCase().startsWith("en"));
  const course: Course | null =
    element?.name && element.slug && english
      ? {
          slug: element.slug,
          title: element.name.trim(),
          url: `https://www.coursera.org/learn/${element.slug}`,
          workload: element.workload?.trim() || null,
        }
      : null;

  metaCache.set(slug, { expires: Date.now() + META_TTL_MS, course });
  return course;
}

/** Provenance for the pinned index. */
export const COURSERA_INDEX_SOURCE = {
  source: SITEMAP_SOURCE,
  fetchedAt: slugsRelease.fetchedAt,
  count: SLUGS.length,
} as const;
