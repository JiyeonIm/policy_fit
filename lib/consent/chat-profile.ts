import type { Profile } from "../profile/schema.ts";

// 상담 요청 본문에 실리는 프로필. 가구원 수는 AI로 전송하지 않는다 (SPEC 8).
export type ChatProfile = Omit<Profile, "householdSize">;

// 프로필을 아직 읽기 전의 undefined도 null로 취급한다 (화면 상태 값이 처음엔 비어 있을 수 있다).
export function toChatProfile(profile: Profile | null | undefined): ChatProfile | null {
  if (profile == null) return null;
  const { householdSize: _householdSize, ...rest } = profile;
  void _householdSize;
  return rest;
}
