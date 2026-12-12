"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { z } from "zod";
import {
  readProfile,
  type Profile,
  type ReadResult,
} from "../lib/profile";
import { DataMissing } from "../components/DataMissing";
import { ErrorNotice } from "../components/ErrorNotice";
import { Loading } from "../components/Loading";
import {
  deadlineLine,
  statusBadgeClass,
  statusLabel,
} from "../components/benefit-status";
import {
  DEADLINE_LABEL,
  EMPTY_RESULT_TEXT,
  LOAD_MORE_LABEL,
  LOADING_TEXT,
  MAIN_TITLE,
  PROFILE_CORRUPTED_TEXT,
  PROFILE_LINK_LABEL,
  RESIDENCE_HINT_TEXT,
  SHOW_UNMET_LABEL,
  STORAGE_UNAVAILABLE_TEXT,
} from "../components/messages";

// 메인: 맞춤 혜택 목록 (SPEC 7). 프로필은 브라우저에서만 읽고 POST 본문으로만 보낸다 (SPEC 6.2).
// API 키와 data/는 서버에서만 다룬다. 이 파일은 /api/benefits/search만 호출한다.

const PAGE_SIZE = 20;

const responseSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      summary: z.string().nullable(),
      supportType: z.string().nullable(),
      deadlineText: z.string().nullable(),
      agency: z.string().nullable(),
      status: z.enum(["met", "unmet", "check"]),
    }),
  ),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
});
type Item = z.infer<typeof responseSchema>["items"][number];

// 개발 모드(StrictMode)에서 초기화가 두 번 불려도 손상 안내가 사라지지 않게 한 번 읽은 결과를 보관한다.
let initialRead: ReadResult | null = null;
function loadInitial(): ReadResult {
  if (!initialRead) initialRead = readProfile();
  return initialRead;
}

const subscribeNothing = () => () => {};

export function MainList() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!hydrated) return <Loading />;
  return <LoadedMain />;
}

type LoadState = "loading" | "ok" | "error" | "missing";

function LoadedMain() {
  const router = useRouter();
  const [initial] = useState(loadInitial);
  useEffect(() => {
    return () => {
      initialRead = null;
    };
  }, []);
  const profile = initial.profile;
  const redirect = profile === null && !initial.corrupted;
  useEffect(() => {
    if (redirect) router.replace("/profile");
  }, [redirect, router]);

  if (redirect) return <Loading />;
  if (profile === null) {
    return (
      <Link
        href="/profile"
        className="notice notice--warn touch-target"
        role="status"
      >
        {PROFILE_CORRUPTED_TEXT}
      </Link>
    );
  }
  return <List profile={profile} unavailable={initial.unavailable} />;
}

function List({
  profile,
  unavailable,
}: {
  profile: Profile;
  unavailable: boolean;
}) {
  const [includeUnmet, setIncludeUnmet] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [state, setState] = useState<LoadState>("loading");
  const [moreLoading, setMoreLoading] = useState(false);
  const reqId = useRef(0);
  const nextPage = useRef(1);

  // page 1이면 목록을 새로 채우고, 아니면 이어 붙인다. 이전 요청의 응답은 버린다.
  const load = useCallback(
    async (page: number, unmet: boolean) => {
      const id = ++reqId.current;
      if (page === 1) {
        setItems([]);
        setTotal(0);
        setState("loading");
      } else setMoreLoading(true);
      try {
        const res = await fetch("/api/benefits/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            profile,
            page,
            pageSize: PAGE_SIZE,
            includeUnmet: unmet,
          }),
        });
        if (id !== reqId.current) return;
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
          if (id !== reqId.current) return;
          setState(code === "BENEFITS_DATA_MISSING" ? "missing" : "error");
          return;
        }
        const data = responseSchema.parse(await res.json());
        if (id !== reqId.current) return;
        setItems((prev) =>
          page === 1 ? data.items : [...prev, ...data.items],
        );
        setTotal(data.total);
        nextPage.current = page + 1;
        setState("ok");
      } catch {
        if (id !== reqId.current) return;
        setState("error");
      } finally {
        if (id === reqId.current) setMoreLoading(false);
      }
    },
    [profile],
  );

  useEffect(() => {
    nextPage.current = 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 토글이 바뀌면 목록을 새로 불러온다
    void load(1, includeUnmet);
  }, [load, includeUnmet]);

  const hasMore = items.length < total;

  return (
    <>
      <div className="main-head">
        <h1 className="page-title">{MAIN_TITLE}</h1>
        <Link href="/profile" className="touch-target">
          {PROFILE_LINK_LABEL}
        </Link>
      </div>
      {profile.residence === null && (
        <p className="notice">{RESIDENCE_HINT_TEXT}</p>
      )}
      {unavailable && (
        <p className="notice notice--warn">{STORAGE_UNAVAILABLE_TEXT}</p>
      )}
      <div className="list-tools">
        <label className="choice" htmlFor="include-unmet">
          <input
            id="include-unmet"
            type="checkbox"
            checked={includeUnmet}
            onChange={(e) => setIncludeUnmet(e.target.checked)}
          />
          {SHOW_UNMET_LABEL}
        </label>
      </div>

      {state === "loading" && <Loading />}
      {state === "missing" && <DataMissing />}
      {state === "error" && (
        <ErrorNotice
          onRetry={() => void load(nextPage.current, includeUnmet)}
        />
      )}
      {state === "ok" && items.length === 0 && (
        <p className="status-box">{EMPTY_RESULT_TEXT}</p>
      )}
      {items.length > 0 && state !== "loading" && state !== "missing" && (
        <ul className="benefit-list">
          {items.map((it) => {
            const deadline = deadlineLine(it.deadlineText);
            return (
              <li key={it.id}>
                <Link
                  href={`/benefits/${encodeURIComponent(it.id)}`}
                  className="benefit-link"
                >
                  <span className={statusBadgeClass(it.status)}>
                    {statusLabel(it.status)}
                  </span>
                  <span className="benefit-name">{it.name}</span>
                  {it.summary && (
                    <span className="benefit-summary">{it.summary}</span>
                  )}
                  {it.supportType && (
                    <span className="benefit-meta">{it.supportType}</span>
                  )}
                  {deadline && (
                    <span className="benefit-deadline">
                      {DEADLINE_LABEL} {deadline}
                    </span>
                  )}
                  {it.agency && (
                    <span className="benefit-meta">{it.agency}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {state === "ok" && hasMore && (
        <button
          type="button"
          className="btn btn--block"
          disabled={moreLoading}
          onClick={() => void load(nextPage.current, includeUnmet)}
        >
          {moreLoading ? LOADING_TEXT : LOAD_MORE_LABEL}
        </button>
      )}
    </>
  );
}
