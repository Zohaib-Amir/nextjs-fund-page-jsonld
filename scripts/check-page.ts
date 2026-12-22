import { parse } from "parse5";

// Checks the JSON-LD in one rendered HTML page against the page itself.
// Works on HTML text only, so it sees exactly what a crawler would.

export type HtmlNode = { nodeName: string; tagName?: string; value?: string; attrs?: { name: string; value: string }[]; childNodes?: HtmlNode[] };
type JsonObject = Record<string, unknown>;

// `matches` is null when the page has no InvestmentFund or BreadcrumbList to compare.
export type PageReport = { types: string[]; parses: boolean; required: boolean; matches: boolean | null; problems: string[] };

// This project's own rules, not Google requirements (Google has no rich result for funds).
const REQUIRED: Record<string, string[]> = {
  InvestmentFund: ["name", "url", "provider"],
  BreadcrumbList: ["itemListElement"],
  ListItem: ["position", "name", "item"],
  Organization: ["name", "url"],
};

export function findAll(node: HtmlNode, match: (n: HtmlNode) => boolean, out: HtmlNode[] = []): HtmlNode[] {
  if (match(node)) out.push(node);
  for (const child of node.childNodes ?? []) findAll(child, match, out);
  return out;
}

export const attr = (node: HtmlNode, name: string) => node.attrs?.find((a) => a.name === name)?.value;
export const textOf = (node: HtmlNode): string =>
  node.nodeName === "#text" ? (node.value ?? "") : (node.childNodes ?? []).map(textOf).join("");
const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const isEmpty = (value: unknown) =>
  value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : [value]);
const isObject = (value: unknown): value is JsonObject => typeof value === "object" && value !== null;

export function checkPage(html: string): PageReport {
  const doc = parse(html) as unknown as HtmlNode;
  const isLdJson = (n: HtmlNode) => n.tagName === "script" && attr(n, "type")?.trim().toLowerCase() === "application/ld+json";
  const isCanonical = (n: HtmlNode) => n.tagName === "link" && /(^|\s)canonical(\s|$)/i.test(attr(n, "rel") ?? "");
  const blocks = findAll(doc, isLdJson).map(textOf);
  const h1s = findAll(doc, (n) => n.tagName === "h1").map((n) => normalize(textOf(n)));
  const canonicals = findAll(doc, isCanonical).map((n) => attr(n, "href") ?? "");

  const report: PageReport = { types: [], parses: true, required: true, matches: null, problems: [] };

  const requireFields = (type: string, node: JsonObject, where: string) => {
    for (const key of REQUIRED[type] ?? []) {
      if (isEmpty(node[key])) {
        report.required = false;
        report.problems.push(`${where} is missing "${key}"`);
      }
    }
  };

  const compare = (field: string, actual: unknown, label: string, onPage: string[]) => {
    let ok = onPage.length === 1;
    if (!ok) report.problems.push(`${field}: expected one ${label} on the page, found ${onPage.length}`);
    else if (typeof actual !== "string" || normalize(actual) !== onPage[0]) {
      ok = false;
      report.problems.push(`${field} ${JSON.stringify(actual)} does not match ${label} ${JSON.stringify(onPage[0])}`);
    }
    report.matches = (report.matches ?? true) && ok;
  };

  blocks.forEach((text, index) => {
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch (error) {
      report.parses = false;
      report.problems.push(`ld+json block ${index + 1} does not parse: ${(error as Error).message}`);
      return;
    }
    for (const top of asArray(json)) {
      if (!isObject(top) || !String(top["@context"] ?? "").match(/^https?:\/\/schema\.org\/?$/)) {
        report.required = false;
        report.problems.push(`ld+json block ${index + 1} has no schema.org @context`);
        continue;
      }
      const nodes = Array.isArray(top["@graph"]) ? top["@graph"] : [top];
      for (const node of nodes.filter(isObject)) {
        const types = isEmpty(node["@type"]) ? [] : asArray(node["@type"]).map(String);
        if (types.length === 0) {
          report.required = false;
          report.problems.push(`ld+json block ${index + 1} has a node without "@type"`);
        }
        report.types.push(...types);
        for (const type of types) requireFields(type, node, type);

        if (types.includes("InvestmentFund")) {
          compare("InvestmentFund.name", node.name, "<h1>", h1s);
          compare("InvestmentFund.url", node.url, "canonical link", canonicals);
        }
        if (types.includes("BreadcrumbList")) {
          const items = asArray(node.itemListElement).filter(isObject);
          items.forEach((item, i) => requireFields("ListItem", item, `BreadcrumbList item ${i + 1}`));
          const last = items.at(-1);
          if (last) {
            compare("BreadcrumbList last item name", last.name, "<h1>", h1s);
            compare("BreadcrumbList last item url", last.item, "canonical link", canonicals);
          }
        }
      }
    }
  });

  return report;
}
