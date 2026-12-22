import type { BreadcrumbList, InvestmentFund, Organization, WithContext } from "schema-dts";
import { absoluteUrl, fundPath, type Fund } from "./funds";

// Typed builders. schema-dts rejects properties that do not exist on the
// schema.org type, so a typo or an invented field fails `tsc`/`next build`.

const ORGANIZATION_ID = absoluteUrl("/#organization");

export function organizationJsonLd(manager: { name: string }): WithContext<Organization> {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: manager.name,
    url: absoluteUrl("/"),
  };
}

export function fundJsonLd(fund: Fund): WithContext<InvestmentFund> {
  return {
    "@context": "https://schema.org",
    "@type": "InvestmentFund",
    "@id": `${absoluteUrl(fundPath(fund.slug))}#fund`,
    name: fund.seoName ?? fund.name,
    description: fund.description,
    url: absoluteUrl(fundPath(fund.slug)),
    category: fund.assetClass,
    feesAndCommissionsSpecification: `Ongoing charges: ${fund.ongoingCharges}`,
    provider: { "@id": ORGANIZATION_ID },
  };
}

export type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(crumbs: Crumb[]): WithContext<BreadcrumbList> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}
