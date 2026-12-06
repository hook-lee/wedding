import { describe, it, expect } from "vitest";
import { buildDraftSite } from "./parse-form";
import type { Tables } from "@/lib/supabase/types";

const SAVED = "2027-03-20T06:00:00+00:00";

function base(): Tables<"wedding_sites"> {
  return { wedding_at: SAVED } as unknown as Tables<"wedding_sites">;
}
function form(weddingAt: string): FormData {
  const f = new FormData();
  f.append("wedding_at", weddingAt);
  return f;
}

describe("buildDraftSite — wedding date", () => {
  it("takes a complete new date", () => {
    expect(buildDraftSite(base(), form("2027-05-01T11:30")).wedding_at).toBe(
      "2027-05-01T02:30:00.000Z",
    );
  });

  // This is the admin's live-preview path: it runs during render, so a throw
  // here wipes out the page the couple is filling in.
  it.each([
    ["empty", ""],
    ["date only", "2027-03-20"],
    ["trailing T", "2027-03-20T"],
    ["free text", "abc"],
  ])("keeps the saved date and does not throw for %s", (_label, value) => {
    const draft = buildDraftSite(base(), form(value));
    expect(draft.wedding_at).toBe(SAVED);
  });
});
