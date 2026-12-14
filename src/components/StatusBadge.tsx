import {
  statusBadgeClass,
  statusLabel,
  type BenefitStatus,
} from "./benefit-status";

// 판정 배지: 아이콘(모양으로 구분, 장식이라 aria-hidden)과 문구를 함께 보여 준다. 색에만 의존하지 않는다.
const ICON_PATHS: Record<BenefitStatus, string> = {
  met: "M8 12.5l2.7 2.7L16 9.5", // 체크
  check: "M12 7.5v5.5M12 16.5h.01", // 느낌표
  unmet: "M9 9l6 6M15 9l-6 6", // 엑스
};

export function StatusBadge({
  status,
  id,
}: {
  status: BenefitStatus;
  id?: string;
}) {
  return (
    <span id={id} className={statusBadgeClass(status)}>
      <svg
        className="badge-icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="12" cy="12" r="9" />
        <path d={ICON_PATHS[status]} />
      </svg>
      {statusLabel(status)}
    </span>
  );
}
