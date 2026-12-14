import { describe, it, expect } from "vitest";
import * as m from "../../src/components/messages.ts";
import { readFileSync } from "node:fs";
describe("T-09 messages", () => {
  it("match task text", () => {
    expect(m.DISCLAIMER).toBe("이 서비스는 신청 자격을 확정하지 않으며 신청을 대행하지 않습니다. 정확한 조건은 공식 안내에서 확인하세요.");
    expect(m.SOURCE_NOTICE).toBe("출처: 행정안전부 대한민국 공공서비스(혜택) 정보");
    expect(m.LOADING_TEXT).toBe("불러오는 중…");
    expect(m.ERROR_TEXT).toBe("잠시 후 다시 시도해 주세요.");
    expect(m.DATA_MISSING_TEXT).toBe("데이터 파일이 없습니다. `npm run collect`를 실행하세요");
  });
  it("no 추천 in user-visible messages", () => {
    for (const v of Object.values(m)) expect(v).not.toContain("추천");
  });
  it("layout has lang=ko", () => {
    expect(readFileSync("src/app/layout.tsx", "utf8")).toContain('lang="ko"');
  });
});
