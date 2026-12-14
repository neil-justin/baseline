/**
 * Onboarding page-local fixtures — the live narration only:
 *  - goal suggestion: the OB-4 pre-filled Training goal (resource row resolved
 *    against `lib/fixtures/resources.ts` at render, never painted)
 *  - track taglines: OB-1 cards (card counts compute live)
 *
 * The retired verification banks (VMCQ singles + skill ladders) died with
 * the self-rating/assessment funnel steps; nothing imports them.
 */

/** OB-4 pre-filled Training goal — canon demo suggestion (per career id). */
export const GOAL_SUGGESTION: Record<string, { title: string; resourceId: string; skill: string }> = {
  swd: {
    title: "Finish the Python basics course",
    resourceId: "res-python-basics",
    skill: "Applications Development",
  },
};

/** OB-1 track taglines (round 9: four college tracks; card counts compute live). */
export const TRACK_TAGLINES: Record<string, string> = {
  it: "Code, data, networks, cybersecurity — from developer to SOC analyst.",
  business: "People, money, campaigns, customers — from HR to marketing to sales.",
  accounting: "Books, ledgers, audit, credit — from bookkeeper to audit associate.",
  office: "Records, coordination, front desks — the administrative backbone.",
};
