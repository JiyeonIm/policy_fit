import { describe, expect, test } from "vitest";
import {
  MEDIAN_INCOME_TABLES,
  NO_HOUSEHOLD_MESSAGE,
  OVER_TOP_LABEL,
  bandUpperLimit,
  convertIncome,
  eightOrMoreNotice,
  formatWonAsManwon,
  perPersonIncrease,
  selectTable,
} from "../../src/lib/income/index.ts";

describe("데이터 파일 (U-1)", () => {
  test("2026, 2027 표가 있고 각 표는 7개 값이 단조 증가", () => {
    expect(MEDIAN_INCOME_TABLES.map((t) => t.year)).toEqual([2026, 2027]);
    for (const t of MEDIAN_INCOME_TABLES) {
      expect(t.amounts).toHaveLength(7);
      for (let i = 1; i < 7; i++) expect(t.amounts[i]).toBeGreaterThan(t.amounts[i - 1]);
    }
  });
  test("출처, 고시 번호·명칭·일자, 시행일, 고시 연도, 확인 일자가 있다 (S-2)", () => {
    for (const t of MEDIAN_INCOME_TABLES) {
      expect(t.source).toContain("https://www.mohw.go.kr/board.es");
      expect(t.noticeNo).toMatch(/^보건복지부 고시 제\d{4}-\d+호$/);
      expect(t.noticeTitle.length).toBeGreaterThan(0);
      expect(t.noticeDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(t.effectiveDate).toBe(`${t.year}-01-01`);
      expect(t.noticeYear).toBe(t.year - 1);
      expect(t.noticeDate.startsWith(String(t.noticeYear))).toBe(true);
      expect(t.checkedAt).toBe("2026-12-11");
    }
  });
  test("task '출처 확인 기록'의 고시 정보와 같다 (S-2)", () => {
    const [a, b] = MEDIAN_INCOME_TABLES;
    expect([a.noticeNo, a.noticeDate, a.noticeYear]).toEqual(["보건복지부 고시 제2025-135호", "2025-08-01", 2025]);
    expect([b.noticeNo, b.noticeDate, b.noticeYear]).toEqual(["보건복지부 고시 제2026-157호", "2026-07-29", 2026]);
    expect(a.source).toContain("list_no=1487112");
    expect(b.source).toContain("list_no=1491489");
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

describe("7인과 8인 이상 (U-4, D-50)", () => {
  test.each([2026, 2027])("%i년 7은 7인 금액, 안내 문구 없음", (year) => {
    const t = selectTable(year);
    const r = convertIncome(7, year);
    if (r.status !== "ok" || !t) throw new Error("ok 기대");
    expect(r.medianWon).toBe(t.amounts[6]);
    expect(r.householdSize).toBe(7);
    expect(r.eightOrMore).toBe(false);
    expect(r.perPersonIncreaseWon).toBeNull();
    expect(r.notice).toBeNull();
  });
  test.each([
    // [연도, 8인 기준 중위소득, 1인당 증가액, 문구]
    [2026, 10474348, 959198, "1인 늘 때마다 약 96만 원 추가"],
    [2027, 11176129, 1023464, "1인 늘 때마다 약 102만 원 추가"],
  ])("%i년 8은 7인 + (7인 - 6인), 증가액과 문구 포함", (year, median, increase, notice) => {
    const t = selectTable(year);
    const r = convertIncome(8, year);
    if (r.status !== "ok" || !t) throw new Error("ok 기대");
    // 데이터 표에서 계산한 기대값
    const inc = t.amounts[6] - t.amounts[5];
    expect(perPersonIncrease(t)).toBe(inc);
    expect(r.perPersonIncreaseWon).toBe(inc);
    expect(r.medianWon).toBe(t.amounts[6] + inc);
    // task U-4의 값(2026년 8인 값은 고시 명시값)
    expect(r.medianWon).toBe(median);
    expect(r.perPersonIncreaseWon).toBe(increase);
    expect(r.householdSize).toBe(8);
    expect(r.eightOrMore).toBe(true);
    expect(r.notice).toBe(notice);
    expect(r.notice).toBe(eightOrMoreNotice(inc));
  });
  test("8의 구간 상한은 8인 금액에서 계산", () => {
    const r = convertIncome(8, 2026);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.bands.map((b) => b.upperWon)).toEqual([5237174, 7855761, 10474348, 20948696, null]);
    expect(r.bands[2].label).toBe("약 1,047만 원 이하");
  });
  test("7인 금액으로 낮춰 쓰지 않는다", () => {
    for (const year of [2026, 2027]) {
      const seven = convertIncome(7, year);
      const eight = convertIncome(8, year);
      if (seven.status !== "ok" || eight.status !== "ok") throw new Error("ok 기대");
      expect(eight.medianWon).toBeGreaterThan(seven.medianWon);
    }
  });
  test("6인 이하는 문구 없음", () => {
    const r = convertIncome(6, 2026);
    if (r.status !== "ok") throw new Error("ok 기대");
    expect(r.eightOrMore).toBe(false);
    expect(r.notice).toBeNull();
  });
  test("표에는 1~7인 값만 있고 8인 값은 없다", () => {
    for (const t of MEDIAN_INCOME_TABLES) {
      expect(t.amounts).toHaveLength(7);
      expect(t.amounts).not.toContain(t.amounts[6] * 2 - t.amounts[5]);
    }
  });
});

describe("가구원 수 없음 (U-5)", () => {
  test.each([null, undefined, 0, -1, 1.5, Number.NaN, 9])("%s", (v) => {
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
