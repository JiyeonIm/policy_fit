// 수집 테스트용 가짜 데이터. 실제 혜택이 아니다.
const allCodes = (val: string | null) => ({
  JA0101: val, JA0102: val,
  JA0201: val, JA0202: val, JA0203: val, JA0204: val, JA0205: val,
  JA0301: val, JA0302: val, JA0303: val, JA0313: val, JA0314: val, JA0315: val, JA0316: val,
  JA0317: val, JA0318: val, JA0319: val, JA0320: val, JA0322: val, JA0326: val, JA0327: val,
  JA0328: val, JA0329: val, JA0330: val,
  JA0401: val, JA0402: val, JA0403: val, JA0404: val, JA0410: val, JA0411: val, JA0412: val,
  JA0413: val, JA0414: val,
  JA1101: null, JA1102: null, JA1103: null, JA1201: null, JA1202: null, JA1299: null,
  JA2101: null, JA2102: null, JA2103: null, JA2201: null, JA2202: null, JA2203: null, JA2299: null,
});

export const listItems = [
  { 서비스ID: "T1", 서비스명: "테스트1", 사용자구분: "개인", 소관기관유형: "시군구", 조회수: 10 },
  { 서비스ID: "T2", 서비스명: "테스트2", 사용자구분: "가구", 소관기관유형: "중앙행정기관", 조회수: 5 },
  { 서비스ID: "T3", 서비스명: "테스트3", 사용자구분: "개인||법인/시설/단체", 소관기관유형: "시군구", 조회수: 1 },
  { 서비스ID: "T4", 서비스명: "테스트4", 사용자구분: "소상공인", 소관기관유형: "광역시도", 조회수: 2 },
  { 서비스ID: "T5", 서비스명: "테스트5", 사용자구분: "법인/시설/단체", 소관기관유형: "공공기관", 조회수: 3 },
  { 서비스ID: "T6", 서비스명: "테스트6", 사용자구분: "개인정보", 소관기관유형: "시군구", 조회수: 4 },
];

export const conditionItems = [
  // T1: 전부 Y, 연령 문자열 "0"~"120"
  { 서비스ID: "T1", 서비스명: "테스트1", ...allCodes("Y"), JA0110: "0", JA0111: "120" },
  // T2: 성별·소득·특성·가구 전부 빈 값, 연령 둘 다 빈 값
  { 서비스ID: "T2", 서비스명: "테스트2", ...allCodes(null), JA0110: "", JA0111: null },
  // T3: 사업자 코드 Y 하나, 나머지 일부
  {
    서비스ID: "T3", 서비스명: "테스트3", ...allCodes(null),
    JA0101: "Y", JA0201: "Y", JA0322: "Y", JA0410: "Y", JA1101: "Y", JA0110: 19, JA0111: "34",
  },
  { 서비스ID: "T4", 서비스명: "테스트4", ...allCodes(null), JA0110: 0, JA0111: 120 },
  { 서비스ID: "T5", 서비스명: "테스트5", ...allCodes(null), JA0110: 0, JA0111: 120 },
  // T6 조건 없음 (conditions: null 기대), 대신 목록에 없는 ID 하나
  { 서비스ID: "ORPHAN-C", 서비스명: "고아", ...allCodes(null), JA0110: 0, JA0111: 120 },
];

export const detailItems = [
  { 서비스ID: "T1", 서비스명: "테스트1", 구비서류: "서류" },
  { 서비스ID: "T2", 서비스명: "테스트2", 구비서류: "서류2" },
  { 서비스ID: "T3", 서비스명: "테스트3", 구비서류: "서류3" },
  { 서비스ID: "T4", 서비스명: "테스트4" },
  { 서비스ID: "ORPHAN-D", 서비스명: "고아" },
  // T5, T6 상세 없음
];
