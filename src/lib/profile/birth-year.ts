// 출생연도 입력 검증 (SPEC 3). 허용 범위: 현재 연도 - 120 ~ 현재 연도의 정수. 빈 입력은 미입력(null).

export type BirthYearResult =
  | { ok: true; value: number | null }
  | { ok: false; message: string };

export function birthYearRange(currentYear: number): { min: number; max: number } {
  return { min: currentYear - 120, max: currentYear };
}

export function validateBirthYear(input: string, currentYear: number): BirthYearResult {
  const text = input.trim();
  if (text === "") return { ok: true, value: null };
  const { min, max } = birthYearRange(currentYear);
  const message = `출생연도는 ${min}년부터 ${max}년 사이의 숫자로 입력해 주세요.`;
  if (!/^\d{1,5}$/.test(text)) return { ok: false, message };
  const value = Number(text);
  if (value < min || value > max) return { ok: false, message };
  return { ok: true, value };
}
