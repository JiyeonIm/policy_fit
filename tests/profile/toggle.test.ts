import { describe, expect, test } from "vitest";
import {
  createProfileSchema,
  emptyProfile,
  toggleHousehold,
  toggleTrait,
  type HouseholdCode,
  type TraitCode,
} from "../../src/lib/profile/index.ts";

describe("T-11 U-1 해당없음 토글", () => {
  test("특성: 다른 선택 후 해당없음 -> 나머지 해제", () => {
    expect(toggleTrait<TraitCode>(["JA0326", "JA0328"], "JA0322")).toEqual(["JA0322"]);
  });
  test("특성: 해당없음 상태에서 다른 특성 -> 해당없음 해제", () => {
    expect(toggleTrait<TraitCode>(["JA0322"], "JA0326")).toEqual(["JA0326"]);
  });
  test("특성: 일반 추가/해제, 빈 배열", () => {
    expect(toggleTrait<TraitCode>([], "JA0326")).toEqual(["JA0326"]);
    expect(toggleTrait<TraitCode>(["JA0326", "JA0328"], "JA0326")).toEqual(["JA0328"]);
    expect(toggleTrait<TraitCode>(["JA0322"], "JA0322")).toEqual([]);
  });
  test("가구 상황: 같은 규칙", () => {
    expect(toggleHousehold<HouseholdCode>(["JA0404", "JA0411"], "JA0410")).toEqual(["JA0410"]);
    expect(toggleHousehold<HouseholdCode>(["JA0410"], "JA0404")).toEqual(["JA0404"]);
    expect(toggleHousehold<HouseholdCode>([], "JA0404")).toEqual(["JA0404"]);
    expect(toggleHousehold<HouseholdCode>(["JA0404"], "JA0404")).toEqual([]);
  });
  test("입력 배열을 바꾸지 않는다", () => {
    const src: TraitCode[] = ["JA0326"];
    toggleTrait(src, "JA0322");
    expect(src).toEqual(["JA0326"]);
  });
});

describe("T-11 U-2 저장 프로필 스키마", () => {
  test("선택한 값이 그대로 스키마를 통과한다", () => {
    const p = {
      ...emptyProfile(),
      householdSize: 8,
      incomeBand: "JA0204" as const,
      traits: toggleTrait<TraitCode>([], "JA0326"),
      household: toggleHousehold<HouseholdCode>([], "JA0404"),
    };
    const r = createProfileSchema(2026).safeParse(p);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.householdSize).toBe(8);
      expect(r.data.incomeBand).toBe("JA0204");
      expect(r.data.traits).toEqual(["JA0326"]);
      expect(r.data.household).toEqual(["JA0404"]);
    }
  });
  test("소득 모르겠음은 null", () => {
    const r = createProfileSchema(2026).safeParse({ ...emptyProfile(), incomeBand: null });
    expect(r.success).toBe(true);
  });
});
