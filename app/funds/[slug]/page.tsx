import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fundPath, funds, getFund, manager } from "@/lib/funds";
import { JsonLd } from "@/lib/json-ld";
import { breadcrumbJsonLd, fundJsonLd, type Crumb } from "@/lib/schema";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return funds.map((fund) => ({ slug: fund.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fund = getFund((await params).slug);
  if (!fund) return {};
  return {
    title: fund.seoName ?? fund.name,
    description: fund.description,
    alternates: { canonical: fundPath(fund.slug) },
  };
}

export default async function FundPage({ params }: Props) {
  const fund = getFund((await params).slug);
  if (!fund) notFound();

  const crumbs: Crumb[] = [
    { name: "Funds", path: "/" },
    { name: fund.name, path: fundPath(fund.slug) },
  ];

  return (
    <main>
      <JsonLd data={fundJsonLd(fund)} />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <nav aria-label="Breadcrumb">
        <Link href={crumbs[0].path}>{crumbs[0].name}</Link> / <span aria-current="page">{crumbs[1].name}</span>
      </nav>
      <h1>{fund.name}</h1>
      <p>{fund.description}</p>
      <dl>
        <dt>Asset class</dt>
        <dd>{fund.assetClass}</dd>
        <dt>Ongoing charges</dt>
        <dd>{fund.ongoingCharges}</dd>
        <dt>Base currency</dt>
        <dd>{fund.baseCurrency}</dd>
        <dt>Managed by</dt>
        <dd>{manager.name}</dd>
      </dl>
    </main>
  );
}
