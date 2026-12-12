import { LOADING_TEXT } from "./messages";

export function Loading() {
  return (
    <p className="status-box" role="status">
      {LOADING_TEXT}
    </p>
  );
}
