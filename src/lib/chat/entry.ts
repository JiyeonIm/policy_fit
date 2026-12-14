// 상담 진입 URL. 서비스ID만 싣고 프로필 값은 싣지 않는다 (D-39).
export function chatEntryUrl(serviceId?: string | null): string {
  if (serviceId === undefined || serviceId === null || serviceId === "") {
    return "/chat";
  }
  return `/chat?serviceId=${encodeURIComponent(serviceId)}`;
}
