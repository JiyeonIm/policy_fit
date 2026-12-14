"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { z } from "zod";
import { readProfile, type Profile } from "../../../lib/profile";
import { buildDetailView } from "../../../lib/benefits/detail-view";
import { DataMissing } from "../../../components/DataMissing";
import { ErrorNotice } from "../../../components/ErrorNotice";
import { Loading } from "../../../components/Loading";
import { StatusBadge } from "../../../components/StatusBadge";
import { StatusIcon } from "../../../components/StatusIcon";
import { chatEntryUrl } from "../../../lib/chat/entry";
import {
  APPLY_LINK_LABEL,
  CHAT_ENTRY_DETAIL_LABEL,
  BACK_TO_LIST_LABEL,
  DEADLINE_CONFIRM_TEXT,
  DETAIL_NULL_TEXT,
  NOT_FOUND_TEXT,
  OFFICIAL_LINK_LABEL,
  PROFILE_CORRUPTED_TEXT,
  PROFILE_LINK_LABEL,
  REASONS_TITLE,
  REASON_RESULT_LABEL,
  REASON_RESULT_TEXT,
  REASON_SERVICE_LABEL,
  REASON_USER_LABEL,
  STORAGE_UNAVAILABLE_TEXT,
} from "../../../components/messages";
import {
  isDetailSectionOpenByDefault,
  type DetailSectionKey,
} from "../../../components/collapse-defaults";

// 상세 (SPEC 7, 7.1, 7.2). 프로필은 localStorage에서 읽어 POST 본문으로만 보내고 URL, 로그에 남기지 않는다.
// 원문은 텍스트로만 렌더링한다(HTML 삽입 없음). 신청기한은 원문 그대로 보여 주고 날짜로 해석하지 않는다 (D-41).

const verdict = z.enum(["met", "unmet", "check"]);
const rawFields = z.record(z.string(), z.unknown());
const responseSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string().nullable(),
  status: verdict,
  list: rawFields.optional(),
  detail: rawFields.nullable(),
  reasons: z.array(
    z.object({
      category: z.string(),
      serviceCondition: z.string(),
      userValue: z.string(),
      result: verdict,
    }),
  ),
});
type Detail = z.infer<typeof responseSchema>;

type LoadState =
  | { kind: "loading" }
  | { kind: "ok"; data: Detail }
  | { kind: "notfound" }
  | { kind: "missing" }
  | { kind: "error" };

const subscribeNothing = () => () => {};

function safeDecode(id: string): string {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

export function BenefitDetail({ id }: { id: string }) {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!hydrated) return <Loading heading />;
  return <LoadedDetail id={safeDecode(id)} />;
}

function LoadedDetail({ id }: { id: string }) {
  const [initial, setInitial] = useState(readProfile);
  useEffect(() => {
    // 숨겨 둔 상세 화면이 다시 보일 때도 실행된다. 그 사이 프로필이 바뀌었으면 새 프로필로 판정을 다시 받는다.
    const fresh = readProfile();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장된 프로필이 바뀐 경우에만 갱신한다
    setInitial((prev) =>
      JSON.stringify(prev.profile) === JSON.stringify(fresh.profile)
        ? prev
        : fresh,
    );
  }, []);
  const profile = initial.profile;
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const reqId = useRef(0);

  const load = useCallback(
    async (p: Profile | null) => {
      const n = ++reqId.current;
      setState({ kind: "loading" });
      try {
        const res = await fetch(`/api/benefits/${encodeURIComponent(id)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: p }),
        });
        if (n !== reqId.current) return;
        if (res.status === 404) {
          setState({ kind: "notfound" });
          return;
        }
        if (!res.ok) {
          let code = "";
          try {
            const body: unknown = await res.json();
            code = z
              .object({ error: z.object({ code: z.string() }) })
              .parse(body).error.code;
          } catch {
            // 본문을 읽지 못하면 일반 오류로 처리한다
          }
          if (n !== reqId.current) return;
          setState({ kind: code === "BENEFITS_DATA_MISSING" ? "missing" : "error" });
          return;
        }
        const data = responseSchema.parse(await res.json());
        if (n !== reqId.current) return;
        setState({ kind: "ok", data });
      } catch {
        if (n !== reqId.current) return;
        setState({ kind: "error" });
      }
    },
    [id],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 화면이 열리면 상세를 불러온다
    void load(profile);
  }, [load, profile]);

  return (
    <>
      {state.kind === "loading" && <Loading heading />}
      {state.kind === "missing" && <DataMissing heading />}
      {state.kind === "error" && <ErrorNotice heading onRetry={() => void load(profile)} />}
      {state.kind === "notfound" && (
        <div className="status-box">
          <StatusIcon kind="notfound" />
          <h1 className="status-heading">{NOT_FOUND_TEXT}</h1>
          <Link href="/" className="touch-target link-inline">
            {BACK_TO_LIST_LABEL}
          </Link>
        </div>
      )}
      {state.kind === "ok" && (
        <Content
          data={state.data}
          hasProfile={profile !== null}
          corrupted={initial.corrupted}
          unavailable={initial.unavailable}
        />
      )}
    </>
  );
}

// 접는 구역 (T-18). 네이티브 details/summary: Enter, Space 조작과 펼침 상태를 브라우저가 처리한다.
// open은 처음 표시할 때만 쓰이고, 이후 사용자가 접고 편 상태는 React가 되돌리지 않는다.
function Collapse({
  sectionKey,
  title,
  children,
}: {
  sectionKey: DetailSectionKey;
  title: string;
  children: ReactNode;
}) {
  return (
    <details
      className="detail-section collapse"
      open={isDetailSectionOpenByDefault(sectionKey)}
    >
      <summary>
        <h2>{title}</h2>
        <svg className="collapse-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="collapse-body">{children}</div>
    </details>
  );
}

function Section({
  sectionKey,
  title,
  text,
}: {
  sectionKey: DetailSectionKey;
  title: string;
  text: string | null;
}) {
  if (text === null) return null;
  return (
    <Collapse sectionKey={sectionKey} title={title}>
      <p className="detail-text">{text}</p>
    </Collapse>
  );
}

function Group({
  sectionKey,
  title,
  items,
}: {
  sectionKey: DetailSectionKey;
  title: string;
  items: { label: string; text: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <Collapse sectionKey={sectionKey} title={title}>
      {items.map((it) => (
        <div key={it.label}>
          <h3>{it.label}</h3>
          <p className="detail-text">{it.text}</p>
        </div>
      ))}
    </Collapse>
  );
}

function Content({
  data,
  hasProfile,
  corrupted,
  unavailable,
}: {
  data: Detail;
  hasProfile: boolean;
  corrupted: boolean;
  unavailable: boolean;
}) {
  const view = buildDetailView(data.list, data.detail);
  return (
    <>
      <div className="detail-head">
        <Link href="/" className="touch-target link-inline">
          {BACK_TO_LIST_LABEL}
        </Link>
        <h1 className="page-title">{data.name}</h1>
        <StatusBadge status={data.status} />
        {data.summary && data.summary.trim() !== "" && (
          <p className="detail-text">{data.summary}</p>
        )}
      </div>

      {!hasProfile && (
        <div className="detail-notice">
          {corrupted && <p className="notice notice--warn">{PROFILE_CORRUPTED_TEXT}</p>}
          <Link href="/profile" className="touch-target">
            {PROFILE_LINK_LABEL}
          </Link>
        </div>
      )}
      {unavailable && <p className="notice notice--warn">{STORAGE_UNAVAILABLE_TEXT}</p>}
      {data.detail === null && <p className="notice">{DETAIL_NULL_TEXT}</p>}

      <Collapse sectionKey="reasons" title={REASONS_TITLE}>
        <ul className="reason-list">
          {data.reasons.map((r) => (
            <li key={r.category} className="reason-item">
              <h3>{r.category}</h3>
              <dl>
                <dt>{REASON_SERVICE_LABEL}</dt>
                <dd>{r.serviceCondition}</dd>
                <dt>{REASON_USER_LABEL}</dt>
                <dd>{r.userValue}</dd>
                <dt>{REASON_RESULT_LABEL}</dt>
                <dd>{REASON_RESULT_TEXT[r.result]}</dd>
              </dl>
            </li>
          ))}
        </ul>
      </Collapse>

      <Section sectionKey="support" title="지원내용" text={view.support} />
      <Section sectionKey="target" title="지원대상" text={view.target} />
      <Section sectionKey="criteria" title="선정기준" text={view.criteria} />
      <Section sectionKey="method" title="신청방법" text={view.method} />
      {view.deadline !== null && (
        <Collapse sectionKey="deadline" title="신청기한">
          <p className="detail-text">{view.deadline}</p>
          <p>{DEADLINE_CONFIRM_TEXT}</p>
        </Collapse>
      )}
      <Group sectionKey="documents" title="필요서류" items={view.documents} />
      <Section sectionKey="agency" title="접수기관" text={view.agency} />
      <Section sectionKey="contact" title="문의처" text={view.contact} />
      <Group sectionKey="laws" title="근거 법령" items={view.laws} />

      {(view.officialUrl || view.applyUrl) && (
        <div className="detail-links">
          {view.officialUrl && (
            <a href={view.officialUrl} target="_blank" rel="noopener noreferrer">
              {OFFICIAL_LINK_LABEL}
            </a>
          )}
          {view.applyUrl && (
            <a href={view.applyUrl} target="_blank" rel="noopener noreferrer">
              {APPLY_LINK_LABEL}
            </a>
          )}
        </div>
      )}

      <Link
        href={chatEntryUrl(data.id)}
        className="btn btn--block btn--link detail-ask"
      >
        {CHAT_ENTRY_DETAIL_LABEL}
      </Link>
    </>
  );
}
