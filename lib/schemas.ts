import { z } from "zod";

// 공공서비스(혜택) API `serviceList` 응답에서 앱이 반드시 필요로 하는 최소 필드만 검증한다.
// 나머지 필드는 그대로 통과시킨다 (API가 필드를 추가해도 깨지지 않도록).
export const serviceListItemSchema = z.looseObject({
  서비스ID: z.string().min(1),
  서비스명: z.string().min(1),
});

export const serviceListResponseSchema = z.object({
  totalCount: z.number().int().nonnegative(),
  data: z.array(serviceListItemSchema),
});

export type ServiceListResponse = z.infer<typeof serviceListResponseSchema>;
