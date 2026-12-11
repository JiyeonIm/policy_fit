import { z } from "zod";

// 공공서비스(혜택) API 응답, 병합 레코드, meta의 zod 스키마.
// scripts/collect.ts(Node 직접 실행)와 앱(T-02)이 함께 쓰므로 상대 경로 import만 사용한다.

// 세 엔드포인트 공통 응답 껍데기. 항목은 원본 한글 키를 그대로 보존한다(looseObject).
const pageShape = {
  totalCount: z.number().int().nonnegative(),
  data: z.array(z.looseObject({})),
};

export const serviceListItemSchema = z.looseObject({
  서비스ID: z.string().min(1),
  서비스명: z.string().min(1),
  사용자구분: z.string().nullish(),
  소관기관명: z.string().nullish(),
  소관기관유형: z.string().nullish(),
  조회수: z.number().nullish(),
});

export const supportConditionsItemSchema = z.looseObject({
  서비스ID: z.string().min(1),
});

export const serviceDetailItemSchema = z.looseObject({
  서비스ID: z.string().min(1),
});

export const serviceListResponseSchema = z.object({
  ...pageShape,
  data: z.array(serviceListItemSchema),
});
export const supportConditionsResponseSchema = z.object({
  ...pageShape,
  data: z.array(supportConditionsItemSchema),
});
export const serviceDetailResponseSchema = z.object({
  ...pageShape,
  data: z.array(serviceDetailItemSchema),
});

// 병합 레코드: 연령(JA0110, JA0111)은 정수 또는 null로 정규화된 상태.
export const mergedConditionsSchema = z.looseObject({
  서비스ID: z.string().min(1),
  JA0110: z.number().int().nullable(),
  JA0111: z.number().int().nullable(),
});

export const mergedDetailSchema = z.looseObject({
  서비스ID: z.string().min(1),
});

export const benefitRecordSchema = z.object({
  id: z.string().min(1),
  list: serviceListItemSchema,
  conditions: mergedConditionsSchema.nullable(),
  detail: mergedDetailSchema.nullable(),
});

export const benefitsFileSchema = z.array(benefitRecordSchema);

export const metaSchema = z.object({
  collectedAt: z.string().min(1),
  // 엔드포인트별 수신 건수
  received: z.object({
    serviceList: z.number().int().nonnegative(),
    supportConditions: z.number().int().nonnegative(),
    serviceDetail: z.number().int().nonnegative(),
  }),
  merged: z.number().int().nonnegative(),
  // 대상 필터(D-35) 통과 건수 = benefits.json에 저장된 건수 (D-45)
  filtered: z.number().int().nonnegative(),
});

export type ServiceListItem = z.infer<typeof serviceListItemSchema>;
export type MergedConditions = z.infer<typeof mergedConditionsSchema>;
export type BenefitRecord = z.infer<typeof benefitRecordSchema>;
export type Meta = z.infer<typeof metaSchema>;
