import drift from "../data/funds.drift.json";
import sample from "../data/funds.sample.json";

export type Fund = {
  slug: string;
  /** Shown as the page heading. */
  name: string;
  /** Optional CMS override for search/structured data. Can go stale when `name` changes. */
  seoName?: string;
  description: string;
  assetClass: string;
  ongoingCharges: string;
  baseCurrency: string;
};

type FundData = { manager: { name: string }; funds: Fund[] };

const fixtures: Record<string, FundData> = { sample, drift };

// FUND_FIXTURE is read at build time; `check:jsonld --fixture drift` sets it.
const fixtureName = process.env.FUND_FIXTURE ?? "sample";
const data = fixtures[fixtureName];
if (!data) throw new Error(`Unknown FUND_FIXTURE "${fixtureName}"`);

export const SITE_URL = process.env.SITE_URL ?? "https://www.example.com";
export const manager = data.manager;
export const funds = data.funds;

export const getFund = (slug: string): Fund | undefined => funds.find((fund) => fund.slug === slug);
export const fundPath = (slug: string) => `/funds/${slug}`;
export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;
