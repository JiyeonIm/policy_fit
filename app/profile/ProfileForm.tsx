"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import type { Region } from "../../lib/benefits/index.ts";
import {
  GENDERS,
  birthYearRange,
  createProfileSchema,
  emptyProfile,
  readProfile,
  validateBirthYear,
  writeProfile,
  type GenderCode,
  type Profile,
  type ReadResult,
} from "../../lib/profile/index.ts";
import { Loading } from "../../components/Loading";
import {
  PROFILE_CORRUPTED_TEXT,
  REGION_NOTICE_TEXT,
  STORAGE_UNAVAILABLE_TEXT,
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
  return <LoadedForm {...props} />;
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
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [memoryOnly, setMemoryOnly] = useState(initial.unavailable);
  const [showCorrupted, setShowCorrupted] = useState(initial.corrupted);

  const { min, max } = birthYearRange(currentYear);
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
