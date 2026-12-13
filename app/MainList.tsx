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
import { chatEntryUrl } from "../lib/chat/entry";
import {
  CHAT_ENTRY_MAIN_LABEL,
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

// 로딩, 이동 중, 손상 안내 화면에도 제목이 있게 한다. 문구는 정상 목록의 제목(D-56)을 그대로 쓰고 눈에는 보이지 않는다.
function HiddenTitle() {
  return <h1 className="sr-only">{MAIN_TITLE}</h1>;
}

export function MainList() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!hydrated) {
    return (
      <>
        <HiddenTitle />
        <Loading />
      </>
    );
  }
  return <LoadedMain />;
}

type LoadState = "loading" | "ok" | "error" | "missing";

function LoadedMain() {
  const router = useRouter();
  const [initial, setInitial] = useState(loadInitial);
  useEffect(() => {
    // 다른 화면에서 돌아올 때(Activity가 다시 보여 줄 때)도 실행된다. 그 사이 프로필이 바뀌었으면 새로 읽는다.
    // 프로필이 같으면 기존 값을 그대로 둬서 손상 안내와 목록 상태를 유지한다.
    const fresh = readProfile();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장된 프로필이 바뀐 경우에만 갱신한다
    setInitial((prev) =>
      JSON.stringify(prev.profile) === JSON.stringify(fresh.profile)
        ? prev
        : fresh,
    );
    return () => {
      initialRead = null;
    };
  }, []);
  const profile = initial.profile;
  const redirect = profile === null && !initial.corrupted;
  useEffect(() => {
    if (redirect) router.replace("/profile");
  }, [redirect, router]);

  if (redirect) {
    return (
      <>
        <HiddenTitle />
        <Loading />
      </>
    );
  }
  if (profile === null) {
    return (
      <>
        <HiddenTitle />
        <Link
          href="/profile"
          className="notice notice--warn touch-target"
          role="status"
        >
          {PROFILE_CORRUPTED_TEXT}
        </Link>
      </>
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
  // 마지막으로 불러온 조건. 뒤로 가기로 화면이 다시 보일 때 같은 조건이면 목록을 다시 불러오지 않는다.
  const loadedKey = useRef<string | null>(null);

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
    // 상세에서 뒤로 가면 Next.js(Cache Components)가 숨겨 둔 이 화면을 그대로 다시 보여 주며 효과가 다시 실행된다.
    // 프로필과 토글이 그대로면 더 보기로 불러온 목록과 스크롤을 지키려고 다시 불러오지 않는다.
    const key = `${JSON.stringify(profile)}|${includeUnmet}`;
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    nextPage.current = 1;
    void load(1, includeUnmet);
  }, [load, profile, includeUnmet]);

  const hasMore = items.length < total;

  return (
    <>
      <div className="main-head">
        <h1 className="page-title">{MAIN_TITLE}</h1>
        <div className="main-head-links">
          <Link href={chatEntryUrl()} className="btn btn--secondary btn--link">
            {CHAT_ENTRY_MAIN_LABEL}
          </Link>
          <Link href="/profile" className="touch-target">
            {PROFILE_LINK_LABEL}
          </Link>
        </div>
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
            // 링크 이름은 판정 배지와 서비스명만 쓰고 나머지는 설명으로 돌려, 스크린리더가 한 항목을 짧게 읽게 한다.
            const base = `bf-${it.id}`;
            const describedBy = [
              it.summary ? `${base}-s` : null,
              it.supportType ? `${base}-t` : null,
              deadline ? `${base}-d` : null,
              it.agency ? `${base}-a` : null,
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <li key={it.id}>
                <Link
                  href={`/benefits/${encodeURIComponent(it.id)}`}
                  className="benefit-link"
                  aria-labelledby={`${base}-b ${base}-n`}
                  aria-describedby={describedBy || undefined}
                >
                  <span
                    id={`${base}-b`}
                    className={statusBadgeClass(it.status)}
                  >
                    {statusLabel(it.status)}
                  </span>
                  <span id={`${base}-n`} className="benefit-name">
                    {it.name}
                  </span>
                  {it.summary && (
                    <span id={`${base}-s`} className="benefit-summary">
                      {it.summary}
                    </span>
                  )}
                  {it.supportType && (
                    <span id={`${base}-t`} className="benefit-meta">
                      {it.supportType}
                    </span>
                  )}
                  {deadline && (
                    <span id={`${base}-d`} className="benefit-deadline">
                      {DEADLINE_LABEL} {deadline}
                    </span>
                  )}
                  {it.agency && (
                    <span id={`${base}-a`} className="benefit-meta">
                      {it.agency}
                    </span>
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
          aria-disabled={moreLoading}
          onClick={() => {
            // disabled로 막으면 키보드 포커스가 body로 빠지므로 aria-disabled로 두고 여기서 막는다.
            if (moreLoading) return;
            void load(nextPage.current, includeUnmet);
          }}
        >
          {moreLoading ? LOADING_TEXT : LOAD_MORE_LABEL}
        </button>
      )}
    </>
  );
}
