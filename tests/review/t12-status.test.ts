import { describe, it, expect } from "vitest";
import { deadlineLine, statusBadgeClass, statusLabel } from "../../src/components/benefit-status.ts";

describe("T-12 review", () => {
  it("labels for 3 states", () => {
    expect(statusLabel("met")).toBe("조건에 맞을 가능성 있음");
    expect(statusLabel("unmet")).toBe("조건에 맞지 않음");
    expect(statusLabel("check")).toBe("추가 확인 필요");
  });
  it("badge classes distinct", () => {
    expect(new Set(["met", "unmet", "check"].map((s) => statusBadgeClass(s as never))).size).toBe(3);
  });
  it("deadline edge cases", () => {
    for (const v of [null, undefined, "", " ", "\t\n", 0 as never, {} as never, [] as never]) expect(deadlineLine(v)).toBeNull();
    expect(deadlineLine(" 상시 ")).toBe(" 상시 ");
    expect(deadlineLine("0")).toBe("0");
    expect(deadlineLine("해당사항없음")).toBe("해당사항없음");
  });
  it("unknown status does not crash badge lookup", () => {
    expect(statusLabel("x" as never)).toBeUndefined();
  });
});
