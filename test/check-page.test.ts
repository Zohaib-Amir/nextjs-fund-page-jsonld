import { describe, expect, it } from "vitest";
import { absoluteUrl, funds, manager } from "../lib/funds";
import { serializeJsonLd, type JsonLdData } from "../lib/json-ld";
import { breadcrumbJsonLd, fundJsonLd, organizationJsonLd } from "../lib/schema";
import { checkPage } from "../scripts/check-page";

const fund = funds[1]; // "Sample Bonds & Income Fund": the & must survive both HTML and JSON escaping
const url = absoluteUrl(`/funds/${fund.slug}`);

type PageParts = { h1?: string; canonical?: string; blocks: (JsonLdData | string)[] };

function html({ h1 = fund.name.replace("&", "&amp;"), canonical = url, blocks }: PageParts) {
  const scripts = blocks.map((b) => `<script type="application/ld+json">${typeof b === "string" ? b : serializeJsonLd(b)}</script>`);
  return `<!doctype html><html><head><link rel="canonical" href="${canonical}"></head><body>${scripts.join("")}<h1>${h1}</h1></body></html>`;
}

const crumbs = [{ name: "Funds", path: "/" }, { name: fund.name, path: `/funds/${fund.slug}` }];
const goodBlocks = [organizationJsonLd(manager), fundJsonLd(fund), breadcrumbJsonLd(crumbs)];

describe("checkPage", () => {
  it("passes a page whose JSON-LD matches its h1 and canonical link", () => {
    const types = ["Organization", "InvestmentFund", "BreadcrumbList"];
    expect(checkPage(html({ blocks: goodBlocks }))).toEqual({ types, parses: true, required: true, matches: true, problems: [] });
  });

  it("flags a JSON-LD name that differs from the visible h1", () => {
    const report = checkPage(html({ blocks: [fundJsonLd({ ...fund, seoName: "Old Fund Name" })] }));
    expect(report.matches).toBe(false);
    expect(report.problems).toEqual([`InvestmentFund.name "Old Fund Name" does not match <h1> "Sample Bonds & Income Fund"`]);
  });

  it("flags a url that differs from the canonical link", () => {
    const report = checkPage(html({ canonical: "https://www.example.com/other", blocks: [fundJsonLd(fund)] }));
    expect(report.matches).toBe(false);
    expect(report.problems[0]).toMatch(/^InvestmentFund\.url .* does not match canonical link/);
  });

  it("flags missing required fields and a node without @type", () => {
    const { provider, ...withoutProvider } = fundJsonLd(fund);
    const report = checkPage(html({ blocks: [withoutProvider as JsonLdData, '{"@context":"https://schema.org","name":"x"}'] }));
    expect(report.required).toBe(false);
    expect(report.problems).toEqual([`InvestmentFund is missing "provider"`, `ld+json block 2 has a node without "@type"`]);
  });

  it("flags a block that does not parse", () => {
    const report = checkPage(html({ blocks: ['{"@context":"https://schema.org",'] }));
    expect(report.parses).toBe(false);
    expect(report.problems[0]).toMatch(/^ld\+json block 1 does not parse/);
  });
});
