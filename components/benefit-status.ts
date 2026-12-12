// 판정 상태 값 -> 화면 라벨과 배지 스타일 (SPEC 4.2, D-21, D-47). 문구에 "추천"을 쓰지 않는다.
export type BenefitStatus = "met" | "unmet" | "check";

export const STATUS_LABELS: Record<BenefitStatus, string> = {
  met: "조건에 맞을 가능성 있음",
  unmet: "조건에 맞지 않음",
  check: "추가 확인 필요",
};

export const STATUS_BADGE_CLASS: Record<BenefitStatus, string> = {
  met: "badge badge--met",
  unmet: "badge badge--unmet",
  check: "badge badge--check",
};

export function statusLabel(status: BenefitStatus): string {
  return STATUS_LABELS[status];
}

export function statusBadgeClass(status: BenefitStatus): string {
  return STATUS_BADGE_CLASS[status];
}

// 신청기한이 비었거나 공백뿐이면 null (그 줄을 숨긴다). 원문은 그대로 둔다 (D-41).
export function deadlineLine(text: string | null | undefined): string | null {
  if (typeof text !== "string") return null;
  return text.trim() === "" ? null : text;
}
