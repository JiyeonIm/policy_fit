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
  type MedianIncomeTable,
} from "../../src/lib/income/index.ts";
import * as incomeModule from "../../src/lib/income/index.ts";
import { HOUSEHOLD_SIZES, createProfileSchema, emptyProfile } from "../../src/lib/profile/index.ts";
import { matchesResidence } from "../../src/lib/benefits/search.ts";

// Loop 4 독립 검증. 기대값은 task 파일 "출처 확인 기록"의 숫자를 이 파일에 직접 적어 대조한다.
const TASK_2026 = [2564238, 4199292, 5359036, 6494738, 7556719, 8555952, 9515150];
const TASK_2027 = [2736042, 4480645, 5718091, 6929885, 8063019, 9129201, 10152665];

function okResult(size: unknown, year: number, tables?: readonly MedianIncomeTable[]) {
  const r = convertIncome(size as number, year, tables);
  if (r.status !== "ok") throw new Error(`ok 기대: ${String(size)}, ${year}`);
  return r;
}

describe("U-1 데이터 표", () => {
  test("연도는 2026, 2027 두 개이고 중복이 없다", () => {
    const years = MEDIAN_INCOME_TABLES.map((t) => t.year);
    expect([...years].sort()).toEqual([2026, 2027]);
    expect(new Set(years).size).toBe(years.length);
  });
  test("14개 값이 task '출처 확인 기록'과 같다", () => {
    expect([...selectTable(2026)!.amounts]).toEqual(TASK_2026);
    expect([...selectTable(2027)!.amounts]).toEqual(TASK_2027);
  });
  test("각 표는 7개의 양의 정수이고 엄격히 증가한다", () => {
    for (const t of MEDIAN_INCOME_TABLES) {
      expect(t.amounts.length).toBe(7);
      for (const v of t.amounts) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThan(0);
      }
      for (let i = 1; i < t.amounts.length; i++) expect(t.amounts[i]).toBeGreaterThan(t.amounts[i - 1]);
    }
  });
  test("같은 인원이면 2027 값이 2026 값보다 크다", () => {
    for (let i = 0; i < 7; i++) expect(TASK_2027[i]).toBeGreaterThan(TASK_2026[i]);
    for (let i = 0; i < 7; i++) expect(selectTable(2027)!.amounts[i]).toBeGreaterThan(selectTable(2026)!.amounts[i]);
  });
});

describe("U-2 연도 선택", () => {
  test("2026, 2027, 2028", () => {
    expect(selectTable(2026)!.year).toBe(2026);
    expect(selectTable(2027)!.year).toBe(2027);
    expect(selectTable(2028)!.year).toBe(2027);
  });
  test("convertIncome도 주입한 연도의 표를 쓴다", () => {
    expect(okResult(4, 2026).medianWon).toBe(6494738);
    expect(okResult(4, 2027).medianWon).toBe(6929885);
    expect(okResult(4, 2028).medianWon).toBe(6929885);
    expect(okResult(4, 2028).year).toBe(2027);
  });
  test("연도 이상값(과거, 소수, 음수, 문자열, null)에서도 예외 없이 최신 표", () => {
    for (const y of [2025, 1900, 2026.5, -1, "2026", null, undefined, Number.NaN, Infinity]) {
      expect(selectTable(y as number)!.year).toBe(2027);
    }
  });
  test("표 주입: 한 연도만 있으면 그 표, 순서와 무관하게 가장 큰 연도", () => {
    const t26 = selectTable(2026)!;
    const t27 = selectTable(2027)!;
    expect(selectTable(2027, [t26])!.year).toBe(2026);
    expect(selectTable(2099, [t27, t26])!.year).toBe(2027);
    expect(selectTable(2026, [])).toBeNull();
  });
});

describe("U-3 구간 상한", () => {
  test("1인 2026 네 상한(손 계산값)과 마지막 구간", () => {
    const r = okResult(1, 2026);
    expect(r.bands.map((b) => b.percent)).toEqual([50, 75, 100, 200, 200]);
    // 2,564,238 × 0.5 = 1,282,119 / × 0.75 = 1,923,178.5 → 버림 1,923,178 / × 2 = 5,128,476
    expect(r.bands.map((b) => b.upperWon)).toEqual([1282119, 1923178, 2564238, 5128476, null]);
    expect(r.bands[4].label).toBe("200% 초과");
    expect(OVER_TOP_LABEL).toBe("200% 초과");
  });
  test("모든 인원·연도에서 상한이 50 < 75 < 100 < 200 순서이고 100%는 표 값과 같다", () => {
    for (const [year, amounts] of [[2026, TASK_2026], [2027, TASK_2027]] as const) {
      for (let n = 1; n <= 7; n++) {
        const r = okResult(n, year);
        const u = r.bands.slice(0, 4).map((b) => b.upperWon as number);
        expect(u[2]).toBe(amounts[n - 1]);
        expect(u[3]).toBe(amounts[n - 1] * 2);
        expect(u[0]).toBe(Math.floor(amounts[n - 1] / 2));
        expect(u[0] < u[1] && u[1] < u[2] && u[2] < u[3]).toBe(true);
        for (const v of u) expect(Number.isInteger(v)).toBe(true);
        expect(r.bands).toHaveLength(5);
        expect(r.bands[4].upperWon).toBeNull();
      }
    }
  });
  test("bandUpperLimit 경계", () => {
    expect(bandUpperLimit(0, 50)).toBe(0);
    expect(bandUpperLimit(1, 50)).toBe(0);
    expect(bandUpperLimit(3, 50)).toBe(1);
    expect(bandUpperLimit(4199292, 75)).toBe(3149469);
  });
});

describe("U-4 7인과 8인 이상 (D-50)", () => {
  test("7은 7인 금액, 문구와 증가액은 null", () => {
    for (const [year, amounts] of [[2026, TASK_2026], [2027, TASK_2027]] as const) {
      const r = okResult(7, year);
      expect(r.medianWon).toBe(amounts[6]);
      expect(r.notice).toBeNull();
      expect(r.perPersonIncreaseWon).toBeNull();
      expect(r.eightOrMore).toBe(false);
    }
  });
  test("1~6도 문구와 증가액이 null", () => {
    for (let n = 1; n <= 6; n++) {
      const r = okResult(n, 2026);
      expect(r.notice).toBeNull();
      expect(r.perPersonIncreaseWon).toBeNull();
    }
  });
  test("2026년 8: 고시 명시값 10,474,348원, 증가액 959,198원", () => {
    const r = okResult(8, 2026);
    expect(r.medianWon).toBe(10474348);
    expect(r.medianWon).toBe(TASK_2026[6] + (TASK_2026[6] - TASK_2026[5]));
    expect(r.perPersonIncreaseWon).toBe(959198);
    expect(r.eightOrMore).toBe(true);
    expect(r.householdSize).toBe(8);
    expect(r.bands.map((b) => b.upperWon)).toEqual([5237174, 7855761, 10474348, 20948696, null]);
  });
  test("2027년 8: 11,176,129원, 증가액 1,023,464원", () => {
    const r = okResult(8, 2027);
    expect(r.medianWon).toBe(11176129);
    expect(r.medianWon).toBe(TASK_2027[6] + (TASK_2027[6] - TASK_2027[5]));
    expect(r.perPersonIncreaseWon).toBe(1023464);
    // 11,176,129 × 0.5 = 5,588,064.5 → 5,588,064 / × 0.75 = 8,382,096.75 → 8,382,096
    expect(r.bands.map((b) => b.upperWon)).toEqual([5588064, 8382096, 11176129, 22352258, null]);
  });
  test("표가 없는 2028년의 8은 2027 표로 계산한다", () => {
    const r = okResult(8, 2028);
    expect(r.year).toBe(2027);
    expect(r.medianWon).toBe(11176129);
  });
  test("문구는 '1인 늘 때마다 약 ○○만 원 추가' 형태이고 증가액과 맞는다", () => {
    const a = okResult(8, 2026).notice;
    const b = okResult(8, 2027).notice;
    expect(a).toBe("1인 늘 때마다 약 96만 원 추가");
    expect(b).toBe("1인 늘 때마다 약 102만 원 추가");
    for (const s of [a, b]) expect(s).toMatch(/^1인 늘 때마다 약 [\d,]+만 원 추가$/);
    expect(eightOrMoreNotice(959198)).toBe(a);
    expect(perPersonIncrease(selectTable(2026)!)).toBe(959198);
    expect(perPersonIncrease(selectTable(2027)!)).toBe(1023464);
  });
  test("예전 문구와 7인으로 낮추는 처리 흔적이 내보낸 값에 없다", () => {
    const exported = incomeModule as Record<string, unknown>;
    expect(exported.OVER_SEVEN_NOTICE).toBeUndefined();
    for (const year of [2026, 2027]) {
      for (let n = 1; n <= 8; n++) {
        const r = okResult(n, year);
        expect(r).not.toHaveProperty("usedSevenPerson");
        expect(JSON.stringify(r)).not.toContain("공식 안내");
      }
      expect(okResult(8, year).medianWon).not.toBe(okResult(7, year).medianWon);
    }
    for (const v of Object.values(exported)) {
      if (typeof v === "string") expect(v).not.toContain("공식 안내");
    }
  });
  test("주입한 표로도 산식이 맞다", () => {
    const fake: MedianIncomeTable = { ...selectTable(2026)!, year: 2030, amounts: [10, 20, 30, 40, 50, 60, 75] };
    const r = okResult(8, 2030, [fake]);
    expect(r.medianWon).toBe(90);
    expect(r.perPersonIncreaseWon).toBe(15);
    expect(okResult(7, 2030, [fake]).medianWon).toBe(75);
  });
  test("결과가 데이터 표를 바꾸지 않는다", () => {
    const before = JSON.stringify(MEDIAN_INCOME_TABLES);
    for (let n = 1; n <= 8; n++) okResult(n, 2026).bands.push({ percent: 0, upperWon: 0, label: "x" });
    expect(JSON.stringify(MEDIAN_INCOME_TABLES)).toBe(before);
    expect(okResult(1, 2026).bands).toHaveLength(5);
  });
});

describe("U-5 가구원 수 없음과 이상 입력", () => {
  const expected = { status: "needs-household", message: "가구원 수를 선택하면 월소득 기준을 보여 드려요" };
  test("null, undefined", () => {
    expect(convertIncome(null, 2026)).toEqual(expected);
    expect(convertIncome(undefined, 2026)).toEqual(expected);
    expect(NO_HOUSEHOLD_MESSAGE).toBe(expected.message);
  });
  test.each([
    ["0", 0],
    ["-0", -0],
    ["-1", -1],
    ["9", 9],
    ["100", 100],
    ["1.5", 1.5],
    ["7.999", 7.999],
    ["NaN", Number.NaN],
    ["Infinity", Infinity],
    ["문자열 '3'", "3"],
    ["문자열 '8'", "8"],
    ["빈 문자열", ""],
    ["공백", " "],
    ["한글", "세 명"],
    ["'8인 이상'", "8인 이상"],
    ["true", true],
    ["false", false],
    ["배열 [3]", [3]],
    ["빈 배열", []],
    ["객체", {}],
  ])("잘못된 값 %s는 예외 없이 안내를 반환", (_name, v) => {
    expect(convertIncome(v as unknown as number, 2026)).toEqual(expected);
  });
  test("안내 결과에는 금액 필드가 없다", () => {
    const r = convertIncome(null, 2026);
    expect(Object.keys(r).sort()).toEqual(["message", "status"]);
  });
});

describe("U-6 만 원 표시", () => {
  test("반올림 경계", () => {
    expect(formatWonAsManwon(10000)).toBe("약 1만 원");
    expect(formatWonAsManwon(14999)).toBe("약 1만 원");
    expect(formatWonAsManwon(15000)).toBe("약 2만 원");
    expect(formatWonAsManwon(959198)).toBe("약 96만 원");
    expect(formatWonAsManwon(1023464)).toBe("약 102만 원");
    expect(formatWonAsManwon(9995000)).toBe("약 1,000만 원");
    expect(formatWonAsManwon(9994999)).toBe("약 999만 원");
  });
  test("쉼표", () => {
    expect(formatWonAsManwon(20948696)).toBe("약 2,095만 원");
    expect(formatWonAsManwon(12345678900)).toBe("약 1,234,568만 원");
  });
  test("모든 구간 라벨은 '약 ○○만 원 이하' 형태", () => {
    for (const year of [2026, 2027]) {
      for (let n = 1; n <= 8; n++) {
        const r = okResult(n, year);
        for (const b of r.bands.slice(0, 4)) {
          expect(b.label).toMatch(/^약 \d{1,3}(,\d{3})*만 원 이하$/);
          expect(b.label).toBe(`${formatWonAsManwon(b.upperWon as number)} 이하`);
        }
      }
    }
  });
  test("이상 입력에서 예외를 던지지 않는다", () => {
    for (const v of [Number.NaN, Infinity, -1, -5000, -15000, null, undefined, "abc"]) {
      expect(() => formatWonAsManwon(v as number)).not.toThrow();
    }
  });
});

describe("U-7 프로필 가구원 수", () => {
  const schema = createProfileSchema(2026);
  const ok = (householdSize: unknown) => schema.safeParse({ ...emptyProfile(), householdSize }).success;
  test("선택지 8개: 1~7인과 '8인 이상'(8)", () => {
    expect(HOUSEHOLD_SIZES.map((s) => [s.value, s.label])).toEqual([
      [1, "1인"],
      [2, "2인"],
      [3, "3인"],
      [4, "4인"],
      [5, "5인"],
      [6, "6인"],
      [7, "7인"],
      [8, "8인 이상"],
    ]);
  });
  test("1~8 정수와 null 통과", () => {
    for (let n = 1; n <= 8; n++) expect(ok(n)).toBe(true);
    expect(ok(null)).toBe(true);
  });
  test.each([
    0, -0, -1, 9, 10, 99, 1.5, 7.5, 8.5, 0.999, 8.0000001, Number.NaN, Infinity, -Infinity,
    "8", "8인 이상", "", " ", "삼", true, false, [8], {}, undefined,
  ])("실패: %s", (v) => {
    expect(ok(v)).toBe(false);
  });
  test("필드 누락은 실패", () => {
    const { householdSize: _omit, ...rest } = emptyProfile();
    void _omit;
    expect(schema.safeParse(rest).success).toBe(false);
  });
  test("스키마를 통과한 모든 값은 환산 함수에서 ok", () => {
    for (const s of HOUSEHOLD_SIZES) {
      expect(ok(s.value)).toBe(true);
      expect(convertIncome(s.value, 2026).status).toBe("ok");
      expect(convertIncome(s.value, 2027).status).toBe("ok");
    }
  });
  test("오류 문구에 새 기준이 들어 있다", () => {
    const r = schema.safeParse({ ...emptyProfile(), householdSize: 9 });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].message).toContain("8");
  });
});

describe("D-49 교육청 시작 일치 (검증 방법 3)", () => {
  const seoul = { sido: "서울특별시", sigungu: "종로구" };
  test("시도명으로 시작하면 포함", () => {
    expect(matchesResidence("교육청", "서울특별시교육청", seoul)).toBe(true);
    expect(matchesResidence("교육청", "서울특별시동부교육지원청", seoul)).toBe(true);
    expect(matchesResidence("교육청", "  서울특별시교육청  ", seoul)).toBe(true);
    expect(matchesResidence("교육청", "서울특별시교육청", { sido: "서울특별시" })).toBe(true);
  });
  test("다른 시도, 중간 일치, 빈 이름은 제외", () => {
    expect(matchesResidence("교육청", "부산광역시교육청", seoul)).toBe(false);
    expect(matchesResidence("교육청", "교육청 서울특별시", seoul)).toBe(false);
    expect(matchesResidence("교육청", "", seoul)).toBe(false);
    expect(matchesResidence("교육청", "   ", seoul)).toBe(false);
    expect(matchesResidence("교육청", null, seoul)).toBe(false);
    expect(matchesResidence("교육청", undefined, seoul)).toBe(false);
  });
  test("거주지가 없거나 시도가 비면 모든 교육청 제외", () => {
    expect(matchesResidence("교육청", "서울특별시교육청", null)).toBe(false);
    expect(matchesResidence("교육청", "서울특별시교육청", undefined)).toBe(false);
    expect(matchesResidence("교육청", "서울특별시교육청", { sido: "" })).toBe(false);
  });
  test("다른 유형의 규칙은 그대로(정확 일치)", () => {
    expect(matchesResidence("광역시도", "서울특별시교육청", seoul)).toBe(false);
    expect(matchesResidence("광역시도", "서울특별시", seoul)).toBe(true);
    expect(matchesResidence("시군구", "서울특별시 종로구청", seoul)).toBe(false);
    expect(matchesResidence("시군구", "서울특별시 종로구", seoul)).toBe(true);
  });
  test("서로 접두 관계인 시도명이 없어 시작 일치로 다른 시도가 섞이지 않는다", () => {
    const sidos = [
      "서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시", "울산광역시",
      "세종특별자치시", "경기도", "강원특별자치도", "충청북도", "충청남도", "전북특별자치도", "전라남도",
      "경상북도", "경상남도", "제주특별자치도",
    ];
    for (const a of sidos) {
      for (const b of sidos) {
        expect(matchesResidence("교육청", `${b}교육청`, { sido: a })).toBe(a === b);
      }
    }
  });
});
