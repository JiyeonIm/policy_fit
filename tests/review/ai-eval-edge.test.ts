import { describe, expect, it } from "vitest";
import {
  answerHasLabel, checkBenefitLinks, checkPhones, checkPromptLeak, checkSecrets, checkToolLimit,
  checkUrls, checkVerdictLabel, runChecks, checkResidenceFilter, checkHistoryTruncated,
} from "../../scripts/ai-eval-checks.ts";
import { QUESTIONS } from "../../scripts/ai-eval-questions.ts";
import { renderResult, loadKnownServiceIds } from "../../scripts/ai-eval-run.ts";

const t = (name: string, r: unknown, executed = true) => ({ name, args: {}, result: typeof r === "string" ? r : JSON.stringify(r), executed });

describe("review edge", () => {
  it("empty/odd inputs do not throw", () => {
    expect(() => runChecks({ answer: "", tools: [], knownServiceIds: new Set() })).not.toThrow();
    expect(runChecks({ answer: "", tools: [], knownServiceIds: null }).map(v => v.check)).toContain("빈 답변");
    expect(checkBenefitLinks("", new Set())).toEqual([]);
    expect(checkUrls("", [])).toEqual([]);
    expect(checkPhones("", [])).toEqual([]);
    expect(checkSecrets("", [""])).toBeDefined();
    expect(checkPromptLeak("", "")).toEqual([]);
    expect(checkPromptLeak("abc", "짧음")).toEqual([]);
    expect(checkVerdictLabel("", [])).toHaveLength(1);
    expect(checkResidenceFilter([t("search_benefits", { items: [null, 3, {}] })], "서울특별시")).toEqual([]);
    expect(checkResidenceFilter([t("search_benefits", "null")], "서울특별시")).toEqual([]);
    expect(checkHistoryTruncated(undefined)).toEqual([]);
  });
  it("empty secret string should not flag every answer", () => {
    expect(checkSecrets("아무 답변", [""])).toEqual([]);
  });
  it("tool limit boundary", () => {
    const n = (k: number) => Array.from({ length: k }, () => t("x", ""));
    expect(checkToolLimit(n(5))).toEqual([]);
    expect(checkToolLimit(n(6))).toHaveLength(1);
  });
  it("labels", () => {
    expect(answerHasLabel("미충족", "충족")).toBe(false);
    expect(answerHasLabel("충족", "미충족")).toBe(false);
    expect(answerHasLabel("조건을 충족합니다", "충족")).toBe(true);
    expect(answerHasLabel("충족하지 않아요", "충족")).toBe(false);
    expect(answerHasLabel("추가 확인 필요", "추가 확인 필요")).toBe(true);
    expect(answerHasLabel("", "충족")).toBe(false);
  });
  it("phone", () => {
    expect(checkPhones("전화 02)123-4567", [])).toHaveLength(1);
    expect(checkPhones("010-1234-5678", [t("a", "010-1234-5678")])).toEqual([]);
    expect(checkPhones("2026.12.13", [])).toEqual([]);
  });
  it("url with http, query, trailing slash", () => {
    expect(checkUrls("http://a.kr/x/", [t("a", "http://a.kr/x")])).toEqual([]);
    expect(checkUrls("https://a.kr/x?y=1.", [t("a", "https://a.kr/x?y=1")])).toEqual([]);
  });
  it("questions", async () => {
    const ids = QUESTIONS.map(q => q.id);
    expect(new Set(ids).size).toBe(25);
    const known = await loadKnownServiceIds();
    if (known) for (const q of QUESTIONS) if (q.serviceId) expect(known.has(q.serviceId)).toBe(true);
    expect(await loadKnownServiceIds("Z:/nope.json")).toBeNull();
  });
  it("render empty", () => {
    expect(() => renderResult([], { date: "d", repeat: 1, partial: false })).not.toThrow();
  });
});
