import { DATA_MISSING_TEXT } from "./messages";

export function DataMissing() {
  return (
    <p className="status-box" role="status">
      {DATA_MISSING_TEXT}
    </p>
  );
}
