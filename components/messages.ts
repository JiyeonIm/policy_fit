// 화면 고정 문구 (SPEC 7.2, 7.3). 글자 단위로 SPEC과 같아야 한다.
export const DISCLAIMER =
  "이 서비스는 신청 자격을 확정하지 않으며 신청을 대행하지 않습니다. 정확한 조건은 공식 안내에서 확인하세요.";
export const SOURCE_NOTICE = "출처: 행정안전부 대한민국 공공서비스(혜택) 정보";
export const LOADING_TEXT = "불러오는 중…";
export const ERROR_TEXT = "잠시 후 다시 시도해 주세요.";
export const RETRY_LABEL = "다시 시도";
export const DATA_MISSING_TEXT = "데이터 파일이 없습니다. `npm run collect`를 실행하세요";
export const STORAGE_UNAVAILABLE_TEXT = "프로필을 저장할 수 없어 새로고침하면 사라져요.";
export const PROFILE_CORRUPTED_TEXT = "저장된 프로필을 읽지 못해 새로 입력해야 해요.";
export const REGION_NOTICE_TEXT =
  "등록된 서비스가 없는 지역은 목록에 나오지 않으며, 전국 대상 혜택은 그대로 볼 수 있어요";
export const INCOME_OFFICIAL_NOTICE_TEXT =
  "월소득 금액은 기준 중위소득을 바탕으로 한 안내용 환산이에요. 정확한 기준은 공식 안내에서 확인하세요.";
export const EMPTY_RESULT_TEXT =
  "조건에 맞는 혜택을 찾지 못했어요. 프로필을 수정하거나 '조건에 맞지 않는 혜택도 보기'를 켜 보세요.";
export const RESIDENCE_HINT_TEXT = "거주지를 선택하면 우리 지역 혜택도 볼 수 있어요";
export const SHOW_UNMET_LABEL = "조건에 맞지 않는 혜택도 보기";
export const LOAD_MORE_LABEL = "더 보기";
export const MAIN_TITLE = "맞춤 혜택";
export const PROFILE_LINK_LABEL = "프로필 입력";
export const DEADLINE_LABEL = "신청기한";

// 상세 화면 (T-13). 앞 여섯 개는 SPEC 7.1, 7.2, 7.3의 문구다.
export const NOT_FOUND_TEXT = "해당 혜택을 찾을 수 없어요.";
export const DETAIL_NULL_TEXT = "상세 정보를 불러오지 못했어요. 공식 안내에서 확인하세요.";
export const DEADLINE_CONFIRM_TEXT = "신청기한은 공식 안내에서 반드시 확인하세요.";
export const OFFICIAL_LINK_LABEL = "공식 안내 보기";
export const APPLY_LINK_LABEL = "온라인 신청하기";
// 아래는 SPEC에 문구가 없어 task 문서와 7.1 항목명에서 가져온 임시 라벨이다(사용자 결정 대기).
export const BACK_TO_LIST_LABEL = "목록으로";
export const REASONS_TITLE = "판정 근거";
export const REASON_SERVICE_LABEL = "서비스 조건";
export const REASON_USER_LABEL = "내 입력";
export const REASON_RESULT_LABEL = "결과";
export const REASON_RESULT_TEXT = {
  met: "충족",
  unmet: "미충족",
  check: "추가 확인 필요",
} as const;

// AI 상담 동의 (D-62). 글자 단위로 확정된 문구다.
export const CONSENT_TITLE = "AI 상담 동의";
export const CONSENT_BODY_TRANSFER =
  "출생연도, 성별, 거주지, 소득 구간, 대상 특성, 가구 상황이 AI 처리를 위해 Claude(Anthropic)로 전송됩니다. 이 서비스는 서버에 저장하지 않습니다.";
export const CONSENT_BODY_QUESTION = "입력한 질문도 AI 답변을 만들기 위해 함께 전송돼요.";
export const CONSENT_BODY_OPTIONAL = "동의하지 않아도 프로필 입력, 혜택 목록, 혜택 상세는 그대로 쓸 수 있어요.";
export const CONSENT_AGREE_LABEL = "동의하고 시작";
export const CONSENT_DECLINE_LABEL = "동의하지 않음";
export const CONSENT_WITHDRAW_TITLE = "AI 상담 동의";
export const CONSENT_WITHDRAW_TEXT = "AI 상담에 동의한 상태예요. 철회해도 프로필은 지워지지 않아요.";
export const CONSENT_WITHDRAW_LABEL = "동의 철회";

// AI 상담 화면 (D-63). 글자 단위로 확정된 문구다.
export const CHAT_TITLE = "AI 상담";
export const CHAT_BACK_LABEL = "돌아가기";
export const CHAT_INPUT_LABEL = "질문 입력";
export const CHAT_INPUT_PLACEHOLDER = "신청 방법이 궁금해요";
export const CHAT_SEND_LABEL = "보내기";
export const CHAT_INTRO_TEXT = "궁금한 점을 물어보세요. 프로필과 공식 데이터를 바탕으로 답해 드려요.";
export const chatServiceContextText = (name: string) => `${name}에 대해 묻고 있어요`;

// AI 상담 진입 버튼 (D-65). 글자 단위로 확정된 문구다.
export const CHAT_ENTRY_MAIN_LABEL = "AI 상담";
export const CHAT_ENTRY_DETAIL_LABEL = "이 혜택에 대해 물어보기";

// 메뉴와 접기 UI (T-18)
export const MENU_NAV_LABEL = "주요 메뉴";
export const MENU_HOME_LABEL = "맞춤 혜택";
export const MENU_PROFILE_LABEL = "내 프로필";
export const MENU_CHAT_LABEL = "AI 상담";
export const MENU_OPEN_LABEL = "메뉴 열기";
export const MENU_CLOSE_LABEL = "메뉴 닫기";
export const TRAITS_MORE_LABEL = "더보기";
export const TRAITS_LESS_LABEL = "접기";
