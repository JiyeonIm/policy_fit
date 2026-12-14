import { describe, expect, it } from "vitest";
import {
  GENDERS,
  HOUSEHOLD_SITUATIONS,
  HOUSEHOLD_SIZES,
  INCOME_BANDS,
  TRAITS,
  createProfileSchema,
  emptyProfile,
  normalizeHousehold,
  normalizeTraits,
} from "../../src/lib/profile/index.ts";

const schema = createProfileSchema(2026);

const full = {
  version: 1,
  birthYear: 1990,
  gender: "JA0102",
  residence: { sido: "서울특별시", sigungu: "마포구" },
  householdSize: 3,
  incomeBand: "JA0202",
  traits: ["JA0326", "JA0302"],
  household: ["JA0412"],
};

describe("U-1 형태", () => {
  it("SPEC 3.2 형태를 통과시킨다", () => {
    expect(schema.safeParse(full).success).toBe(true);
  });
  it("모든 필드가 비어 있는 프로필(null, 빈 배열)을 통과시킨다", () => {
    expect(schema.safeParse(emptyProfile()).success).toBe(true);
  });
  it("필드가 아예 없거나 알 수 없는 키가 있으면 실패한다", () => {
    expect(schema.safeParse({ version: 1 }).success).toBe(false);
    expect(schema.safeParse({ ...full, phone: "010" }).success).toBe(false);
  });
  it("알 수 없는 성별·소득 코드는 실패한다", () => {
    expect(schema.safeParse({ ...full, gender: "JA0103" }).success).toBe(false);
    expect(schema.safeParse({ ...full, incomeBand: "JA0206" }).success).toBe(false);
  });
});

describe("U-2 출생연도", () => {
  const by = (birthYear: unknown) => schema.safeParse({ ...full, birthYear }).success;
  it("경계 통과", () => {
    expect(by(1906)).toBe(true);
    expect(by(2026)).toBe(true);
  });
  it("경계 밖과 비정수, 문자열은 실패", () => {
    expect(by(1905)).toBe(false);
    expect(by(2027)).toBe(false);
    expect(by(1990.5)).toBe(false);
    expect(by("1990")).toBe(false);
    expect(by(Number.NaN)).toBe(false);
  });
  it("현재 연도를 주입할 수 있다", () => {
    const s = createProfileSchema(2030);
    expect(s.safeParse({ ...full, birthYear: 2030 }).success).toBe(true);
    expect(s.safeParse({ ...full, birthYear: 1909 }).success).toBe(false);
  });
});

describe("U-3 version과 알 수 없는 코드", () => {
  it("version이 1이 아니면 실패", () => {
    expect(schema.safeParse({ ...full, version: 2 }).success).toBe(false);
    expect(schema.safeParse({ ...full, version: undefined }).success).toBe(false);
  });
  it("알 수 없는 코드와 사업자 코드는 실패", () => {
    expect(schema.safeParse({ ...full, traits: ["JA9999"] }).success).toBe(false);
    expect(schema.safeParse({ ...full, traits: ["JA1101"] }).success).toBe(false);
    expect(schema.safeParse({ ...full, household: ["JA9999"] }).success).toBe(false);
    expect(schema.safeParse({ ...full, household: ["JA1101"] }).success).toBe(false);
    // 대상 특성 코드를 가구 상황에 넣어도 실패
    expect(schema.safeParse({ ...full, household: ["JA0326"] }).success).toBe(false);
  });
});

describe("U-4 코드 상수 개수", () => {
  it("개수", () => {
    expect(GENDERS).toHaveLength(2);
    expect(INCOME_BANDS).toHaveLength(5);
    expect(TRAITS).toHaveLength(17);
    expect(TRAITS.some((t) => t.code === "JA0322")).toBe(true);
    expect(HOUSEHOLD_SITUATIONS).toHaveLength(9);
    expect(HOUSEHOLD_SITUATIONS.some((h) => h.code === "JA0410")).toBe(true);
  });
  it("코드 중복이 없고 라벨에 '추천'이 없다", () => {
    for (const list of [GENDERS, INCOME_BANDS, TRAITS, HOUSEHOLD_SITUATIONS]) {
      expect(new Set(list.map((x) => x.code)).size).toBe(list.length);
      for (const x of list) expect(x.label).not.toContain("추천");
    }
    for (const s of HOUSEHOLD_SIZES) expect(s.label).not.toContain("추천");
  });
});

describe("U-5 해당없음 규칙", () => {
  it("검증: 해당없음과 다른 값이 함께 있으면 실패, 단독은 통과", () => {
    expect(schema.safeParse({ ...full, traits: ["JA0322", "JA0326"] }).success).toBe(false);
    expect(schema.safeParse({ ...full, household: ["JA0410", "JA0412"] }).success).toBe(false);
    expect(schema.safeParse({ ...full, traits: ["JA0322"] }).success).toBe(true);
    expect(schema.safeParse({ ...full, household: ["JA0410"] }).success).toBe(true);
  });
  it("중복 코드는 실패", () => {
    expect(schema.safeParse({ ...full, traits: ["JA0326", "JA0326"] }).success).toBe(false);
  });
  it("정규화: 해당없음만 남기고, 없으면 중복만 제거, 빈 배열은 그대로", () => {
    expect(normalizeTraits(["JA0326", "JA0322"])).toEqual(["JA0322"]);
    expect(normalizeHousehold(["JA0412", "JA0410", "JA0404"])).toEqual(["JA0410"]);
    expect(normalizeTraits(["JA0326", "JA0326", "JA0302"])).toEqual(["JA0326", "JA0302"]);
    expect(normalizeTraits([])).toEqual([]);
    expect(normalizeHousehold([])).toEqual([]);
  });
});

describe("U-6 가구원 수", () => {
  it("선택지는 1~7과 8인 이상(저장 값 8) 8개 (D-50)", () => {
    expect(HOUSEHOLD_SIZES).toHaveLength(8);
    expect(HOUSEHOLD_SIZES.map((s) => s.value)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(HOUSEHOLD_SIZES[6].label).toBe("7인");
    expect(HOUSEHOLD_SIZES[7].label).toBe("8인 이상");
  });
  it("1~8 통과, 0, 9 이상, 소수, 문자열은 실패, null 통과", () => {
    const ok = (householdSize: unknown) => schema.safeParse({ ...full, householdSize }).success;
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) expect(ok(n)).toBe(true);
    expect(ok(null)).toBe(true);
    for (const n of [0, 9, 10, 100, 2.5, 7.5, 8.5, -1, "3", "8"]) expect(ok(n)).toBe(false);
  });
  it("프로필 version은 1 그대로", () => {
    expect(schema.safeParse({ ...full, householdSize: 8 }).success).toBe(true);
    expect(full.version).toBe(1);
  });
});

describe("U-7 거주지", () => {
  const ok = (residence: unknown) => schema.safeParse({ ...full, residence }).success;
  it("sigungu 없이 통과", () => {
    expect(ok({ sido: "세종특별자치시" })).toBe(true);
    expect(ok(null)).toBe(true);
  });
  it("빈 문자열은 실패", () => {
    expect(ok({ sido: "" })).toBe(false);
    expect(ok({ sido: "서울특별시", sigungu: "" })).toBe(false);
  });
});
