import { describe, expect, it } from "vitest";
import { serviceListResponseSchema } from "../src/lib/schemas";

describe("serviceListResponseSchema", () => {
  const valid = {
    totalCount: 10872,
    data: [{ 서비스ID: "105100000001", 서비스명: "근로·자녀장려금", 조회수: 2459656 }],
  };

  it("한글 필드명을 가진 정상 응답을 통과시키고 추가 필드를 보존한다", () => {
    const parsed = serviceListResponseSchema.parse(valid);
    expect(parsed.data[0].서비스명).toBe("근로·자녀장려금");
    expect(parsed.data[0]["조회수"]).toBe(2459656);
  });

  it("서비스명이 비어 있으면 실패한다", () => {
    const bad = { ...valid, data: [{ 서비스ID: "1", 서비스명: "" }] };
    expect(serviceListResponseSchema.safeParse(bad).success).toBe(false);
  });

  it("totalCount가 숫자가 아니면 실패한다", () => {
    const bad = { ...valid, totalCount: "10872" };
    expect(serviceListResponseSchema.safeParse(bad).success).toBe(false);
  });
});
