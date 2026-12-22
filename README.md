# nextjs-fund-page-jsonld

Escaped, typed JSON-LD for fund pages in a Next.js App Router app, checked against the built HTML.

The [Next.js JSON-LD guide](https://nextjs.org/docs/app/guides/json-ld) warns that `JSON.stringify` does not sanitize XSS strings, and [Google's policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies) say markup must represent the visible page. CMS-fed fund pages can break both quietly.

- `lib/json-ld.tsx`: `serializeJsonLd` escapes `<`, `>`, `&`, U+2028 and U+2029; `JsonLd` renders it.
- `lib/schema.ts`: builders typed with schema-dts, so a property schema.org lacks fails the type check.
- `data/funds.sample.json`: three **simulated** funds with invented names and no ISINs.
- `scripts/check-jsonld.ts`: parses every ld+json block in the prerendered HTML; fails on bad JSON, missing required fields, or a name/url differing from the `<h1>` or canonical link.

## Run

Needs Node 22.12+ (Vitest 5's minimum; Next.js 16 alone needs 20.9+).

```sh
npm install && npm test
npm run build && npm run check:jsonld
npm run check:jsonld -- --fixture drift
```

`npm test` puts `</script><script>alert(1)</script>` in a fund name and parses the HTML with parse5: plain `JSON.stringify` yields a second, executable script; `serializeJsonLd` yields one block that parses back unchanged.

`check:jsonld` prints:

```
route                               types                                         parses  required  matches h1/canonical
/                                   Organization                                  ok      ok        -
/funds/sample-bonds-and-income      Organization, InvestmentFund, BreadcrumbList  ok      ok        ok
/funds/sample-global-equity         Organization, InvestmentFund, BreadcrumbList  ok      ok        ok
/funds/sample-multi-asset-balanced  Organization, InvestmentFund, BreadcrumbList  ok      ok        ok
```

`--fixture drift` builds `data/funds.drift.json`, whose stale SEO name makes the check exit 1:

```
/funds/sample-global-equity: InvestmentFund.name "Sample World Equity Fund" does not match <h1> "Sample Global Equity Fund"
```

## Limits

- Google has no rich result for funds; the aim is safe, accurate markup.
- Required fields are this repo's own rules.
- No regulatory disclosures or reviewed data are modelled.
- No validator screenshot: paste a page's source into the [Schema Markup Validator](https://validator.schema.org/).
- Next: run it in CI; require `InvestmentFund` on every fund route.
