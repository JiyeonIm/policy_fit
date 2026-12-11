import { describe, expect, test } from "vitest";
import { convertIncome, formatWonAsManwon, selectTable, MEDIAN_INCOME_TABLES, bandUpperLimit } from "../../lib/income/index.ts";

describe("income review", () => {
  test("모든 인원 1~12, 두 연도에서 ok이며 중위소득이 표와 일치", () => {
    for (const y of [2026, 2027]) {
      const t = selectTable(y)!;
      for (let n = 1; n <= 12; n++) {
        const r = convertIncome(n, y);
        if (r.status !== "ok") throw new Error("ok");
        expect(r.medianWon).toBe(t.amounts[Math.min(n, 7) - 1]);
        expect(r.bands.map((b) => b.upperWon).slice(0, 3).every((v, i, a) => i === 0 || v! > a[i - 1]!)).toBe(true);
        expect(r.usedSevenPerson).toBe(n >= 7);
        expect(r.notice === null).toBe(n < 7);
      }
    }
  });
  test("잘못된 입력", () => {
    for (const v of [Infinity, -Infinity, "4" as unknown as number, {} as unknown as number, [] as unknown as number, 0.9]) {
      expect(convertIncome(v, 2026).status).toBe("needs-household");
    }
  });
  test("연도 이상값", () => {
    expect(selectTable(NaN)?.year).toBe(2027);
    expect(selectTable(0)?.year).toBe(2027);
    expect(selectTable(1e9)?.year).toBe(2027);
    expect(convertIncome(1, 2026, [])).toMatchObject({ status: "needs-household" });
  });
  test("tables 주입 시 순서 무관 최신", () => {
    const a = MEDIAN_INCOME_TABLES[1], b = MEDIAN_INCOME_TABLES[0];
    expect(selectTable(2030, [a, b])?.year).toBe(2027);
  });
  test("만원 표시", () => {
    expect(formatWonAsManwon(9999)).toBe("약 1만 원");
    expect(formatWonAsManwon(4999)).toBe("약 0만 원");
    expect(formatWonAsManwon(5000)).toBe("약 1만 원");
    expect(formatWonAsManwon(999950000)).toBe("약 99,995만 원");
  });
  test("공식 2026 값 대조(기억 기반 아님, 파일 값과 일치 확인)", () => {
    expect(selectTable(2026)!.amounts[0]).toBe(2564238);
    expect(bandUpperLimit(2564238, 50)).toBe(1282119);
  });
});
