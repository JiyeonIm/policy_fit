import { DATA_MISSING_TEXT } from "./messages";
import { StatusIcon } from "./StatusIcon";

// heading이 true면 화면에 제목이 없는 상태에서 이 문구가 제목(h1)이 된다.
export function DataMissing({ heading = false }: { heading?: boolean }) {
  if (heading) {
    return (
      <div className="status-box" role="status">
        <StatusIcon kind="empty" />
        <h1 className="status-heading">{DATA_MISSING_TEXT}</h1>
      </div>
    );
  }
  return (
    <p className="status-box" role="status">
      <StatusIcon kind="empty" />
      {DATA_MISSING_TEXT}
    </p>
  );
}
