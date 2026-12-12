import { DISCLAIMER, SOURCE_NOTICE } from "./messages";

export function FixedNotice() {
  return (
    <footer className="app-footer">
      <p>{DISCLAIMER}</p>
      <p>{SOURCE_NOTICE}</p>
    </footer>
  );
}
