import { describe, it, expect } from "vitest";
import {
  STATUS_LABELS,
  deadlineLine,
  statusBadgeClass,
  statusLabel,
} from "../../src/components/benefit-status.ts";
import * as m from "../../src/components/messages.ts";

describe("T-12 U-1 상태 라벨과 배지", () => {
  it("3가지 상태의 라벨이 SPEC과 정확히 같다", () => {
    expect(statusLabel("met")).toBe("조건에 맞을 가능성 있음");
    expect(statusLabel("unmet")).toBe("조건에 맞지 않음");
    expect(statusLabel("check")).toBe("추가 확인 필요");
  });
  it("상태마다 서로 다른 배지 클래스를 반환한다", () => {
    const classes = (["met", "unmet", "check"] as const).map(statusBadgeClass);
    expect(new Set(classes).size).toBe(3);
    for (const c of classes) expect(c).toContain("badge");
  });
  it("라벨에 '추천'이 없다", () => {
    for (const v of Object.values(STATUS_LABELS)) expect(v).not.toContain("추천");
  });
});

describe("T-12 신청기한 줄 규칙", () => {
  it("빈 값, null, undefined, 공백뿐이면 null(줄 숨김)", () => {
    expect(deadlineLine(null)).toBeNull();
    expect(deadlineLine(undefined)).toBeNull();
    expect(deadlineLine("")).toBeNull();
    expect(deadlineLine("  \n ")).toBeNull();
  });
  it("값이 있으면 원문 그대로", () => {
    expect(deadlineLine("상시 신청")).toBe("상시 신청");
  });
});

describe("T-12 고정 문구", () => {
  it("SPEC 문구와 같고 '추천'이 없다", () => {
    expect(m.RESIDENCE_HINT_TEXT).toBe("거주지를 선택하면 우리 지역 혜택도 볼 수 있어요");
    expect(m.EMPTY_RESULT_TEXT).toBe(
      "조건에 맞는 혜택을 찾지 못했어요. 프로필을 수정하거나 '조건에 맞지 않는 혜택도 보기'를 켜 보세요.",
    );
    expect(m.SHOW_UNMET_LABEL).toBe("조건에 맞지 않는 혜택도 보기");
    for (const v of Object.values(m)) expect(v).not.toContain("추천");
  });
});
