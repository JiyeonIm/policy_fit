import { describe, expect, test } from "vitest";
import {
  MEDIAN_INCOME_TABLES,
  NO_HOUSEHOLD_MESSAGE,
  OVER_SEVEN_NOTICE,
  OVER_TOP_LABEL,
  bandUpperLimit,
  convertIncome,
  formatWonAsManwon,
  selectTable,
} from "../../lib/income/index.ts";

describe("데이터 파일 (U-1)", () => {
  test("2026, 2027 표가 있고 각 표는 7개 값이 단조 증가", () => {
    expect(MEDIAN_INCOME_TABLES.map((t) => t.year)).toEqual([2026, 2027]);
    for (const t of MEDIAN_INCOME_TABLES) {
      expect(t.amounts).toHaveLength(7);
      for (let i = 1; i < 7; i++) expect(t.amounts[i]).toBeGreaterThan(t.amounts[i - 1]);
    }
  });
  test("출처, 고시 연도, 확인 일자가 있다 (S-2)", () => {
    for (const t of MEDIAN_INCOME_TABLES) {
      expect(t.source).toContain("https://www.mohw.go.kr/");
      expect(t.noticeYear).toBeGreaterThan(2000);
      expect(t.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("연도 선택 (U-2)", () => {
  test("2026, 2027은 해당 표", () => {
    expect(selectTable(2026)?.year).toBe(2026);
    expect(selectTable(2027)?.year).toBe(2027);
  });
  test("표 없는 연도는 가장 최근 표", () => {
    expect(selectTable(2028)?.year).toBe(2027);
    expect(selectTable(2025)?.year).toBe(2027);
  });
  test("표가 없으면 null", () => {
    expect(selectTable(2026, [])).toBeNull();
  });
});

describe("구간 상한 (U-3)", () => {
  test("1인 2026 네 상한", () => {
    const r = convertIncome(1, 2026);
    if (r.status !== "ok") throw new Error("ok 기대");
    const m = MEDIAN_INCOME_TABLES[0].amounts[0];
    expect(r.medianWon).toBe(m);
    expect(r.bands.slice(0, 4).map((b) => b.upperWon)).toEqual([
      Math.floor(m * 0.5),
      Math.floor(m * 0.75),
      m,
      m * 2,
    ]);
    expect(r.bands.slice(0, 4).map((b) => b.upperWon)).toEqual([1282119, 1923178, 2564238, 5128476]);
  });
  test("마지막 구간은 상한 없음, 200% 초과 표시", () => {
    const r = convertIncome(4, 2027);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.bands).toHaveLength(5);
    expect(r.bands[4].upperWon).toBeNull();
    expect(r.bands[4].label).toBe(OVER_TOP_LABEL);
  });
  test("원 미만 버림", () => {
    expect(bandUpperLimit(101, 75)).toBe(75);
    expect(bandUpperLimit(2564238, 75)).toBe(1923178);
  });
});

describe("7인 이상 (U-4)", () => {
  test("7은 7인 금액, 안내 문구 포함", () => {
    const r = convertIncome(7, 2026);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.medianWon).toBe(9515150);
    expect(r.usedSevenPerson).toBe(true);
    expect(r.notice).toBe(OVER_SEVEN_NOTICE);
  });
  test("8 이상도 7인 금액", () => {
    const r = convertIncome(9, 2027);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.medianWon).toBe(10152665);
    expect(r.notice).not.toBeNull();
  });
  test("6인 이하는 문구 없음", () => {
    const r = convertIncome(6, 2026);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.usedSevenPerson).toBe(false);
    expect(r.notice).toBeNull();
  });
});

describe("가구원 수 없음 (U-5)", () => {
  test.each([null, undefined, 0, -1, 1.5, Number.NaN])("%s", (v) => {
    expect(convertIncome(v, 2026)).toEqual({ status: "needs-household", message: NO_HOUSEHOLD_MESSAGE });
  });
  test("문구", () => {
    expect(NO_HOUSEHOLD_MESSAGE).toBe("가구원 수를 선택하면 월소득 기준을 보여 드려요");
  });
});

describe("만원 표시와 반올림 (U-6)", () => {
  test("규칙: 만 원 미만 반올림, 5천 원은 올림", () => {
    expect(formatWonAsManwon(2564238)).toBe("약 256만 원");
    expect(formatWonAsManwon(1923178)).toBe("약 192만 원");
    expect(formatWonAsManwon(1925000)).toBe("약 193만 원");
    expect(formatWonAsManwon(1924999)).toBe("약 192만 원");
    expect(formatWonAsManwon(0)).toBe("약 0만 원");
  });
  test("천 단위 쉼표", () => {
    expect(formatWonAsManwon(10152665 * 2)).toBe("약 2,031만 원");
  });
  test("band label", () => {
    const r = convertIncome(1, 2026);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.bands[0].label).toBe("약 128만 원 이하");
  });
});
