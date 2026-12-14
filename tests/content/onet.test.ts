import test from "node:test";
import assert from "node:assert/strict";

// Each test imports its own module instance (distinct query string) so the
// adapter's 6-hour URL cache starts empty and cannot leak between tests.
let generation = 0;
async function freshOnet(): Promise<typeof import("../../lib/content/onet.ts")> {
  generation += 1;
  return import(`../../lib/content/onet.ts?generation=${generation}`);
}

const originalKey = process.env.ONET_API_KEY;

function withApiKey(t: test.TestContext): void {
  process.env.ONET_API_KEY = "test-key";
  t.after(() => {
    if (originalKey === undefined) delete process.env.ONET_API_KEY;
    else process.env.ONET_API_KEY = originalKey;
  });
}

interface RequestRecord {
  url: URL;
  init: RequestInit;
}

function stubFetch(
  t: test.TestContext,
  respond: (url: URL) => { status?: number; body: unknown }
): RequestRecord[] {
  const requests: RequestRecord[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (input: string | URL | Request, init: RequestInit = {}) => {
      const url = new URL(
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url
      );
      requests.push({ url, init });
      const { status = 200, body } = respond(url);
      return new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
      });
    }
  );
  return requests;
}

const RIASEC = [
  "realistic",
  "investigative",
  "artistic",
  "social",
  "enterprising",
  "conventional",
] as const;

const SCALE = [
  { value: 1, name: "Strongly dislike" },
  { value: 2, name: "Dislike" },
  { value: 3, name: "Unsure" },
  { value: 4, name: "Like" },
  { value: 5, name: "Strongly like" },
];

function questions(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    index: i + 1,
    area: RIASEC[i % RIASEC.length],
    text: `Question ${i + 1}`,
  }));
}

const INTEREST_30 = { start: 1, end: 30, total: 30, answer_option: SCALE, question: questions(30) };
const INTEREST_60 = { start: 1, end: 60, total: 60, answer_option: SCALE, question: questions(60) };

const SCORES = {
  realistic: 12,
  investigative: 38,
  artistic: 9,
  social: 21,
  enterprising: 17,
  conventional: 6,
};

const CAREERS_BY_ZONE: Record<string, unknown> = {
  "3": {
    career: [
      { code: "15-1252.00", title: "Software Developers", fit: "Great" },
      { code: "29-1141.00", title: "Registered Nurses", fit: "Best" },
    ],
  },
  "4": {
    career: [
      { code: "15-1252.00", title: "Software Developers", fit: "Great" },
      { code: "17-2051.00", title: "Civil Engineers", fit: "Good" },
    ],
  },
};

const HARD_SKILLS = {
  category: [
    {
      title: "Languages",
      example: [
        { title: "JavaScript", in_demand: true, percentage: 77 },
        { title: "Python", in_demand: false },
      ],
      example_more: [{ title: "TypeScript", in_demand: true, percentage: 41 }],
    },
    { title: "Databases", example: [{ title: "PostgreSQL" }] },
  ],
};

const SOFT_SKILLS = {
  element: [
    {
      id: "2.A.1.a",
      name: "Reading Comprehension",
      description: "Understanding written sentences and paragraphs.",
      importance: 75,
    },
  ],
};

test("returns 30 questions for the mini profiler", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: INTEREST_30 }));

  const onet = await freshOnet();
  const instrument = await onet.getInterestInstrument(30);

  assert.equal(instrument.questions.length, 30);
  for (const question of instrument.questions) {
    assert.equal(typeof question.index, "number");
    assert.ok(RIASEC.includes(question.area));
    assert.equal(typeof question.text, "string");
    assert.ok(question.text.length > 0);
  }
});

test("returns the 5-option answer scale in display order", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: INTEREST_30 }));

  const onet = await freshOnet();
  const instrument = await onet.getInterestInstrument(30);

  assert.equal(instrument.scale.length, 5);
  assert.deepEqual(instrument.scale, SCALE);
});

test("requests the 60-item path for the full profiler", async (t) => {
  withApiKey(t);
  const requests = stubFetch(t, () => ({ body: INTEREST_60 }));

  const onet = await freshOnet();
  const instrument = await onet.getInterestInstrument(60);

  assert.equal(requests[0].url.pathname, "/mnm/interestprofiler/questions");
  assert.equal(instrument.form, 60);
});

test("authenticates with the X-API-Key header over GET", async (t) => {
  withApiKey(t);
  const requests = stubFetch(t, () => ({ body: INTEREST_30 }));

  const onet = await freshOnet();
  await onet.getInterestInstrument(30);

  assert.equal(requests[0].init.method, "GET");
  assert.equal((requests[0].init.headers as Record<string, string>)["X-API-Key"], "test-key");
});

// 30 values, cycling 1-5: "12345" repeated six times.
const ANSWERS_30 = Array.from({ length: 30 }, (_, i) => (i % 5) + 1);

test("returns six RIASEC scores keyed by lowercase code", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({
    body: { result: RIASEC.map((code) => ({ code, score: SCORES[code] })) },
  }));

  const onet = await freshOnet();
  const scores = await onet.scoreInterest(ANSWERS_30);

  assert.deepEqual(scores, SCORES);
});

test("posts the answers as one concatenated string", async (t) => {
  withApiKey(t);
  const requests = stubFetch(t, () => ({
    body: { result: RIASEC.map((code) => ({ code, score: SCORES[code] })) },
  }));

  const onet = await freshOnet();
  await onet.scoreInterest(ANSWERS_30);

  assert.equal(requests[0].url.searchParams.get("answers"), "12345".repeat(6));
});

test("rejects an answer list that is not 30 or 60 long before fetching", async (t) => {
  withApiKey(t);
  const requests = stubFetch(t, () => ({
    body: { result: RIASEC.map((code) => ({ code, score: SCORES[code] })) },
  }));

  const onet = await freshOnet();

  await assert.rejects(onet.scoreInterest([1, 2, 3, 4, 5]), {
    message: "answers must contain 30 or 60 values",
  });
  assert.equal(requests.length, 0);
});

test("rejects an answer outside 1 to 5 before fetching", async (t) => {
  withApiKey(t);
  const requests = stubFetch(t, () => ({
    body: { result: RIASEC.map((code) => ({ code, score: SCORES[code] })) },
  }));

  const onet = await freshOnet();
  const answers = [...ANSWERS_30.slice(0, 29), 6];

  await assert.rejects(onet.scoreInterest(answers), {
    message: "answers must be integers from 1 to 5",
  });
  assert.equal(requests.length, 0);
});

test("tags each career match with its job zone", async (t) => {
  withApiKey(t);
  stubFetch(t, (url) => ({ body: CAREERS_BY_ZONE[url.searchParams.get("zone") ?? ""] }));

  const onet = await freshOnet();
  const matches = await onet.matchCareers(SCORES, [3, 4]);

  const byCode = new Map(matches.map((match) => [match.code, match]));
  assert.equal(byCode.get("29-1141.00")?.zone, 3);
  assert.equal(byCode.get("17-2051.00")?.zone, 4);
});

test("keeps one entry per O*NET-SOC code across zones", async (t) => {
  withApiKey(t);
  stubFetch(t, (url) => ({ body: CAREERS_BY_ZONE[url.searchParams.get("zone") ?? ""] }));

  const onet = await freshOnet();
  const matches = await onet.matchCareers(SCORES, [3, 4]);

  const repeated = matches.filter((match) => match.code === "15-1252.00");
  assert.equal(repeated.length, 1);
});

test("sorts matches Best, then Great, then Good", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({
    body: {
      career: [
        { code: "17-2051.00", title: "Civil Engineers", fit: "Good" },
        { code: "29-1141.00", title: "Registered Nurses", fit: "Best" },
        { code: "15-1252.00", title: "Software Developers", fit: "Great" },
      ],
    },
  }));

  const onet = await freshOnet();
  const matches = await onet.matchCareers(SCORES, [3]);

  assert.deepEqual(
    matches.map((match) => match.fit),
    ["Best", "Great", "Good"]
  );
});

test("searches job zones 3 and 4 when none are given", async (t) => {
  withApiKey(t);
  stubFetch(t, (url) => ({ body: CAREERS_BY_ZONE[url.searchParams.get("zone") ?? ""] }));

  const onet = await freshOnet();
  const matches = await onet.matchCareers(SCORES);

  const codes = matches.map((match) => match.code);
  assert.ok(codes.includes("29-1141.00"), "zone 3 career missing");
  assert.ok(codes.includes("17-2051.00"), "zone 4 career missing");
});

test("returns no matches when the profiler has no careers", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: { career: [] } }));

  const onet = await freshOnet();
  const matches = await onet.matchCareers(SCORES, [3, 4]);

  assert.deepEqual(matches, []);
});

test("flattens example and example_more from every category", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: HARD_SKILLS }));

  const onet = await freshOnet();
  const skills = await onet.getHardSkills("15-1252.00");

  assert.deepEqual(
    skills.map((skill) => skill.name),
    ["JavaScript", "Python", "TypeScript", "PostgreSQL"]
  );
});

test("keeps the category and in-demand flag on each hard skill", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: HARD_SKILLS }));

  const onet = await freshOnet();
  const skills = await onet.getHardSkills("15-1252.00");

  const byName = new Map(skills.map((skill) => [skill.name, skill]));
  assert.equal(byName.get("JavaScript")?.category, "Languages");
  assert.equal(byName.get("JavaScript")?.inDemand, true);
  assert.equal(byName.get("Python")?.inDemand, false);
  assert.equal(byName.get("PostgreSQL")?.category, "Databases");
});

test("reports a null percentage when O*NET omits one", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: HARD_SKILLS }));

  const onet = await freshOnet();
  const skills = await onet.getHardSkills("15-1252.00");

  const byName = new Map(skills.map((skill) => [skill.name, skill]));
  assert.equal(byName.get("JavaScript")?.percentage, 77);
  assert.equal(byName.get("Python")?.percentage, null);
});

test("returns no hard skills when every category is empty", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({
    body: { category: [{ title: "Empty", example: [], example_more: [] }] },
  }));

  const onet = await freshOnet();
  const skills = await onet.getHardSkills("99-9999.00");

  assert.deepEqual(skills, []);
});

test("maps soft skills with id, name, description and importance", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ body: SOFT_SKILLS }));

  const onet = await freshOnet();
  const skills = await onet.getSoftSkills("15-1252.00");

  assert.deepEqual(skills, SOFT_SKILLS.element);
});

test("throws when ONET_API_KEY is not set", async (t) => {
  delete process.env.ONET_API_KEY;
  t.after(() => {
    if (originalKey === undefined) delete process.env.ONET_API_KEY;
    else process.env.ONET_API_KEY = originalKey;
  });
  stubFetch(t, () => ({ body: INTEREST_30 }));

  const onet = await freshOnet();

  await assert.rejects(onet.getInterestInstrument(30), {
    message: "ONET_API_KEY is not set",
  });
});

test("surfaces the API error message from the response body", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ status: 200, body: { error: "Invalid API key" } }));

  const onet = await freshOnet();

  await assert.rejects(onet.getInterestInstrument(30), { message: "Invalid API key" });
});

test("throws the status when the response is not ok and carries no error field", async (t) => {
  withApiKey(t);
  stubFetch(t, () => ({ status: 404, body: { message: "Not found" } }));

  const onet = await freshOnet();

  await assert.rejects(onet.getInterestInstrument(30), (error: unknown) => {
    assert.match((error as Error).message, /^O\*NET 404 for /);
    return true;
  });
});
