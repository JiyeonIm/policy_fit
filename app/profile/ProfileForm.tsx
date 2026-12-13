"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import type { Region } from "../../lib/benefits/index.ts";
import { convertIncome } from "../../lib/income/index.ts";
import {
  GENDERS,
  HOUSEHOLD_SITUATIONS,
  HOUSEHOLD_SIZES,
  INCOME_BANDS,
  TRAITS,
  birthYearRange,
  createProfileSchema,
  emptyProfile,
  readProfile,
  toggleHousehold,
  toggleTrait,
  validateBirthYear,
  writeProfile,
  type GenderCode,
  type HouseholdCode,
  type IncomeBandCode,
  type Profile,
  type ReadResult,
  type TraitCode,
} from "../../lib/profile/index.ts";
import { Loading } from "../../components/Loading";
import {
  TRAITS_VISIBLE_COUNT,
  shouldStartExpanded,
  splitCollapsible,
} from "../../components/collapse-defaults";
import { ConsentWithdraw } from "./ConsentWithdraw";
import {
  INCOME_OFFICIAL_NOTICE_TEXT,
  PROFILE_CORRUPTED_TEXT,
  REGION_NOTICE_TEXT,
  STORAGE_UNAVAILABLE_TEXT,
  TRAITS_LESS_LABEL,
  TRAITS_MORE_LABEL,
} from "../../components/messages";

// 개발 모드(StrictMode)에서 초기화 함수가 두 번 불리면 두 번째 읽기는 이미 지워진 키를 보게 된다.
// 한 번 읽은 결과를 화면이 떠 있는 동안 보관해 손상 안내가 사라지지 않게 한다.
let initialRead: ReadResult | null = null;
function loadInitial(): ReadResult {
  if (!initialRead) initialRead = readProfile();
  return initialRead;
}

const subscribeNothing = () => () => {};

type Props = { regions: Region[]; currentYear: number };

export function ProfileForm(props: Props) {
  // 서버 렌더와 첫 클라이언트 렌더는 같은 로딩 화면이고, 이후에 저장소를 읽는다.
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  if (!hydrated) return <Loading />;
  return (
    <>
      <LoadedForm {...props} />
      <ConsentWithdraw />
    </>
  );
}

function LoadedForm({ regions, currentYear }: Props) {
  const [initial] = useState(loadInitial);
  useEffect(() => {
    return () => {
      initialRead = null;
    };
  }, []);

  const stored = initial.profile;
  const storedSido = stored?.residence?.sido ?? "";
  const storedRegion = regions.find((r) => r.sido === storedSido);
  const [birthYear, setBirthYear] = useState(stored?.birthYear == null ? "" : String(stored.birthYear));
  const [gender, setGender] = useState<GenderCode | "">(stored?.gender ?? "");
  const [sido, setSido] = useState(storedRegion ? storedRegion.sido : "");
  const [sigungu, setSigungu] = useState(
    storedRegion && stored?.residence?.sigungu && storedRegion.sigungus.includes(stored.residence.sigungu)
      ? stored.residence.sigungu
      : "",
  );
  const [householdSize, setHouseholdSize] = useState(
    stored?.householdSize == null ? "" : String(stored.householdSize),
  );
  const [incomeBand, setIncomeBand] = useState<IncomeBandCode | null>(stored?.incomeBand ?? null);
  const [traits, setTraits] = useState<TraitCode[]>(stored?.traits ?? []);
  const [household, setHousehold] = useState<HouseholdCode[]>(stored?.household ?? []);
  // 대상 특성은 앞쪽 일부만 먼저 보이고 나머지는 "더보기"로 펼친다. 접힌 쪽에 선택값이 있으면 펼친 채 시작한다.
  const { visible: visibleTraits, hidden: hiddenTraits } = splitCollapsible(TRAITS, TRAITS_VISIBLE_COUNT);
  const [traitsExpanded, setTraitsExpanded] = useState(() =>
    shouldStartExpanded(
      stored?.traits,
      hiddenTraits.map((t) => t.code),
    ),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [memoryOnly, setMemoryOnly] = useState(initial.unavailable);
  const [showCorrupted, setShowCorrupted] = useState(initial.corrupted);

  const { min, max } = birthYearRange(currentYear);
  const conversion = convertIncome(householdSize === "" ? null : Number(householdSize), currentYear);
  const sigungus = regions.find((r) => r.sido === sido)?.sigungus ?? [];

  function onSidoChange(next: string) {
    setSido(next);
    setSigungu(""); // 다른 시도에 없는 시군구가 남지 않게 한다
    setSaved(false);
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const checked = validateBirthYear(birthYear, currentYear);
    if (!checked.ok) {
      setError(checked.message);
      return;
    }
    setError(null);
    const next: Profile = {
      ...(stored ?? emptyProfile()),
      birthYear: checked.value,
      gender: gender === "" ? null : gender,
      residence: sido === "" ? null : sigungu === "" ? { sido } : { sido, sigungu },
      householdSize: householdSize === "" ? null : Number(householdSize),
      incomeBand,
      traits,
      household,
    };
    const parsed = createProfileSchema(currentYear).safeParse(next);
    if (!parsed.success) {
      setError("입력한 값을 확인해 주세요.");
      return;
    }
    const result = writeProfile(parsed.data);
    setMemoryOnly(result.unavailable);
    if (result.saved) setShowCorrupted(false); // 새로 저장되면 손상 안내는 더 이상 맞지 않는다
    setSaved(true);
  }

  function renderTrait(t: (typeof TRAITS)[number]) {
    return (
      <label className="choice" htmlFor={`trait-${t.code}`} key={t.code}>
        <input
          id={`trait-${t.code}`}
          type="checkbox"
          name="traits"
          checked={traits.includes(t.code)}
          onChange={() => {
            setTraits(toggleTrait<TraitCode>(traits, t.code));
            setSaved(false);
          }}
        />
        {t.label}
      </label>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {showCorrupted && (
        <p className="notice" role="status">
          {PROFILE_CORRUPTED_TEXT}
        </p>
      )}
      {memoryOnly && (
        <p className="notice notice--warn" role="status">
          {STORAGE_UNAVAILABLE_TEXT}
        </p>
      )}

      <div className="field">
        <label htmlFor="birthYear">출생연도 (선택)</label>
        <input
          id="birthYear"
          name="birthYear"
          className="control"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={`${min}~${max}`}
          value={birthYear}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "birthYear-error" : undefined}
          onChange={(e) => {
            setBirthYear(e.target.value);
            setSaved(false);
          }}
        />
        {error && (
          <p id="birthYear-error" className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <fieldset className="field">
        <legend>성별 (선택)</legend>
        <label className="choice" htmlFor="gender-none">
          <input
            id="gender-none"
            type="radio"
            name="gender"
            checked={gender === ""}
            onChange={() => {
              setGender("");
              setSaved(false);
            }}
          />
          선택 안 함
        </label>
        {GENDERS.map((g) => (
          <label className="choice" htmlFor={`gender-${g.code}`} key={g.code}>
            <input
              id={`gender-${g.code}`}
              type="radio"
              name="gender"
              checked={gender === g.code}
              onChange={() => {
                setGender(g.code);
                setSaved(false);
              }}
            />
            {g.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="field">
        <legend>거주지 (선택)</legend>
        <p className="hint" id="region-hint">
          {REGION_NOTICE_TEXT}
        </p>
        <label htmlFor="sido">시도</label>
        <select
          id="sido"
          name="sido"
          className="control"
          value={sido}
          aria-describedby="region-hint"
          onChange={(e) => onSidoChange(e.target.value)}
        >
          <option value="">선택 안 함</option>
          {regions.map((r) => (
            <option key={r.sido} value={r.sido}>
              {r.sido}
            </option>
          ))}
        </select>
        {sigungus.length > 0 && (
          <>
            <label htmlFor="sigungu">시군구</label>
            <select
              id="sigungu"
              name="sigungu"
              className="control"
              value={sigungu}
              onChange={(e) => {
                setSigungu(e.target.value);
                setSaved(false);
              }}
            >
              <option value="">선택 안 함</option>
              {sigungus.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </>
        )}
      </fieldset>

      <fieldset className="field">
        <legend>소득 수준 (선택)</legend>
        <label htmlFor="householdSize">가구원 수</label>
        <select
          id="householdSize"
          name="householdSize"
          className="control"
          value={householdSize}
          aria-describedby="income-hint"
          onChange={(e) => {
            setHouseholdSize(e.target.value);
            setSaved(false);
          }}
        >
          <option value="">선택 안 함</option>
          {HOUSEHOLD_SIZES.map((h) => (
            <option key={h.value} value={String(h.value)}>
              {h.label}
            </option>
          ))}
        </select>
        <div id="income-hint">
          {conversion.status === "needs-household" ? (
            <p className="hint">{conversion.message}</p>
          ) : (
            <>
              <p className="hint">{conversion.notice ?? `${conversion.householdSize}인 가구 기준`}</p>
              <p className="hint">{INCOME_OFFICIAL_NOTICE_TEXT}</p>
            </>
          )}
        </div>
        {INCOME_BANDS.map((b, i) => {
          const limit = conversion.status === "ok" ? conversion.bands[i] : undefined;
          return (
            <label className="choice" htmlFor={`income-${b.code}`} key={b.code}>
              <input
                id={`income-${b.code}`}
                type="radio"
                name="incomeBand"
                checked={incomeBand === b.code}
                onChange={() => {
                  setIncomeBand(b.code);
                  setSaved(false);
                }}
              />
              <span className="choice-label">
                {b.label}
                {limit && <span className="choice-sub">{limit.label}</span>}
              </span>
            </label>
          );
        })}
        <label className="choice" htmlFor="income-unknown">
          <input
            id="income-unknown"
            type="radio"
            name="incomeBand"
            checked={incomeBand === null}
            onChange={() => {
              setIncomeBand(null);
              setSaved(false);
            }}
          />
          모르겠음
        </label>
      </fieldset>

      <fieldset className="field">
        <legend>대상 특성 (선택, 여러 개 가능)</legend>
        {visibleTraits.map(renderTrait)}
        <div id="traits-more" className="traits-more" hidden={!traitsExpanded}>
          {hiddenTraits.map(renderTrait)}
        </div>
        <button
          type="button"
          className="more-toggle"
          aria-expanded={traitsExpanded}
          aria-controls="traits-more"
          onClick={() => setTraitsExpanded((v) => !v)}
        >
          {traitsExpanded ? TRAITS_LESS_LABEL : TRAITS_MORE_LABEL}
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </fieldset>

      <fieldset className="field">
        <legend>가구 상황 (선택, 여러 개 가능)</legend>
        {HOUSEHOLD_SITUATIONS.map((h) => (
          <label className="choice" htmlFor={`household-${h.code}`} key={h.code}>
            <input
              id={`household-${h.code}`}
              type="checkbox"
              name="household"
              checked={household.includes(h.code)}
              onChange={() => {
                setHousehold(toggleHousehold<HouseholdCode>(household, h.code));
                setSaved(false);
              }}
            />
            {h.label}
          </label>
        ))}
      </fieldset>

      <button type="submit" className="btn">
        저장
      </button>

      {saved && (
        <p className="notice" role="status">
          {!memoryOnly && "저장했어요. "}
          <Link href="/" className="touch-target link-inline">
            메인으로
          </Link>
        </p>
      )}
    </form>
  );
}
