import { describe, expect, it } from "vitest";
import { toChatProfile } from "../../src/lib/consent/index.ts";
import { emptyProfile, type Profile } from "../../src/lib/profile/index.ts";

describe("toChatProfile", () => {
  it("householdSize를 제거하고 나머지는 유지한다", () => {
    const profile: Profile = {
      ...emptyProfile(),
      birthYear: 1995,
      gender: "JA0102",
      residence: { sido: "서울특별시", sigungu: "강남구" },
      householdSize: 3,
      incomeBand: null,
      traits: [],
      household: [],
    };
    const out = toChatProfile(profile);
    expect(out).not.toBeNull();
    expect("householdSize" in (out as object)).toBe(false);
    const { householdSize: _unused, ...expected } = profile;
    void _unused;
    expect(out).toEqual(expected);
  });

  it("null은 null", () => {
    expect(toChatProfile(null)).toBeNull();
  });

  it("원본을 바꾸지 않는다", () => {
    const profile: Profile = { ...emptyProfile(), householdSize: 2 };
    toChatProfile(profile);
    expect(profile.householdSize).toBe(2);
  });
});
