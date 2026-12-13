export {
  listBenefits,
  getBenefitById,
  resetBenefitsCache,
  defaultBenefitsPath,
  BenefitsDataMissingError,
  BenefitsDataInvalidError,
  type BenefitListItem,
} from "./load";
export type { BenefitRecord } from "./schema";
export { buildRegions, type Region } from "./regions";
export {
  searchBenefits,
  searchItems,
  toItem as toSearchItem,
  listRegions,
  matchesResidence,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type SearchItem,
  type SearchOptions,
  type SearchResult,
} from "./search";
export {
  keywordSearchBenefits,
  keywordSearchItems,
  KEYWORD_SEARCH_LIMIT,
  KEYWORD_WEIGHTS,
  type KeywordSearchItem,
  type KeywordSearchOptions,
} from "./keyword-search.ts";
