/**
 * O*NET Web Services adapter. Guarantees: every function returns normalized
 * domain data or throws; the API key never leaves the server; repeated reads of
 * the same release are served from a short-lived in-memory cache.
 *
 * Wire contract verified 2026-12-14: host `api-v2.onetcenter.org`, auth header
 * `X-API-Key`, GET only. Data version: O*NET 31.0.
 */

const BASE = "https://api-v2.onetcenter.org";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export type InterestForm = 30 | 60;

export type Riasec =
  | "realistic"
  | "investigative"
  | "artistic"
  | "social"
  | "enterprising"
  | "conventional";

export interface InterestQuestion {
  index: number;
  area: Riasec;
  text: string;
}

export interface InterestInstrument {
  form: InterestForm;
  /** five-point answer scale, in display order */
  scale: { value: number; name: string }[];
  questions: InterestQuestion[];
}

export type InterestScores = Record<Riasec, number>;

export type Fit = "Best" | "Great" | "Good";

export interface CareerMatch {
  code: string;
  title: string;
  fit: Fit;
  zone: number;
}

export interface HardSkill {
  name: string;
  category: string;
  /** O*NET marks this as a hot technology */
  hot: boolean;
  inDemand: boolean;
  /** share of employers requiring this tool, when O*NET reports one */
  percentage: number | null;
}

export interface SoftSkill {
  id: string;
  name: string;
  description: string;
  importance: number;
}

type Cache = Map<string, { expires: number; data: unknown }>;
const cache: Cache = new Map();

function apiKey(): string {
  const key = process.env.ONET_API_KEY;
  if (!key) throw new Error("ONET_API_KEY is not set");
  return key;
}

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(path, BASE);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, String(value));

  const hit = cache.get(url.href);
  if (hit && hit.expires > Date.now()) return hit.data as T;

  const data = await request<T>(url.href);
  pruneCache();
  cache.set(url.href, { data, expires: Date.now() + CACHE_TTL_MS });
  return data;
}

function pruneCache(): void {
  const now = Date.now();
  for (const [key, entry] of cache) if (entry.expires <= now) cache.delete(key);
}

async function request<T>(url: string, retried = false): Promise<T> {
  const res = await fetch(url, {
    method: "GET",
    headers: {
      "X-API-Key": apiKey(),
      "User-Agent": "baseline-thesis/0.1",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (res.status === 429 && !retried) {
    const seconds = Number(res.headers.get("retry-after"));
    const delay = Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds * 1000, 5_000) : 250;
    await new Promise((resolve) => setTimeout(resolve, delay));
    return request<T>(url, true);
  }

  const body = (await res.json().catch(() => null)) as (T & { error?: unknown }) | null;
  if (body && typeof body === "object" && typeof body.error === "string" && body.error) {
    throw new Error(body.error);
  }
  if (!res.ok) throw new Error(`O*NET ${res.status} for ${url}`);
  if (!body) throw new Error(`O*NET returned no JSON for ${url}`);
  return body;
}

/** The Mini-IP (30) or full Interest Profiler (60), with its answer scale. */
export async function getInterestInstrument(form: InterestForm = 30): Promise<InterestInstrument> {
  const path =
    form === 30 ? "/mnm/interestprofiler/questions_30" : "/mnm/interestprofiler/questions";
  const data = await get<{
    answer_option: { value: number; name: string }[];
    question: { index: number; area: Riasec; text: string }[];
  }>(path, { start: 1, end: form });

  return {
    form,
    scale: data.answer_option.map(({ value, name }) => ({ value, name })),
    questions: data.question.map(({ index, area, text }) => ({ index, area, text })),
  };
}

/** Six RIASEC scores from one answer per question, in question order (1–5 each). */
export async function scoreInterest(answers: number[]): Promise<InterestScores> {
  if (answers.length !== 30 && answers.length !== 60) {
    throw new Error("answers must contain 30 or 60 values");
  }
  if (answers.some((value) => !Number.isInteger(value) || value < 1 || value > 5)) {
    throw new Error("answers must be integers from 1 to 5");
  }

  const data = await get<{ result: { code: Riasec; score: number }[] }>(
    "/mnm/interestprofiler/results",
    { answers: answers.join("") }
  );

  const scores = {} as InterestScores;
  for (const { code, score } of data.result) scores[code] = score;
  return scores;
}

/** Careers matching a RIASEC profile within the given job zones, best fit first. */
export async function matchCareers(scores: InterestScores, zones: number[] = [3, 4]): Promise<CareerMatch[]> {
  const seen = new Map<string, CareerMatch>();

  const pages = await Promise.all(
    zones.map((zone) =>
      get<{ career: { code: string; title: string; fit: Fit }[] }>(
        "/mnm/interestprofiler/careers",
        { ...scores, zone }
      ).then((data) => ({ zone, careers: data.career }))
    )
  );

  for (const { zone, careers } of pages) {
    for (const career of careers) {
      if (!seen.has(career.code)) seen.set(career.code, { ...career, zone });
    }
  }

  const order: Record<Fit, number> = { Best: 0, Great: 1, Good: 2 };
  return [...seen.values()].sort((a, b) => order[a.fit] - order[b.fit]);
}

/** Tools and technologies the occupation requires, flattened across categories. */
export async function getHardSkills(soc: string): Promise<HardSkill[]> {
  const data = await get<{
    category: {
      title: string;
      example?: { title: string; hot_technology?: boolean; in_demand?: boolean; percentage?: number }[];
      example_more?: { title: string; hot_technology?: boolean; in_demand?: boolean; percentage?: number }[];
    }[];
  }>(`/online/occupations/${soc}/summary/technology_skills`, { start: 1, end: 100 });

  return data.category.flatMap((category) =>
    [...(category.example ?? []), ...(category.example_more ?? [])].map((example) => ({
      name: example.title,
      category: category.title,
      hot: example.hot_technology === true,
      inDemand: example.in_demand === true,
      percentage: example.percentage ?? null,
    }))
  );
}

/** Transferable skills the occupation requires, with O*NET importance. */
export async function getSoftSkills(soc: string): Promise<SoftSkill[]> {
  const data = await get<{
    element: { id: string; name: string; description: string; importance: number }[];
  }>(`/online/occupations/${soc}/details/skills`, { start: 1, end: 100 });

  return data.element.map(({ id, name, description, importance }) => ({
    id,
    name,
    description,
    importance,
  }));
}
