import { parse } from "parse5";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { funds } from "../lib/funds";
import { JsonLd, serializeJsonLd, type JsonLdData } from "../lib/json-ld";
import { fundJsonLd } from "../lib/schema";
import { attr, findAll, textOf, type HtmlNode } from "../scripts/check-page";

// The unescaped pattern, for comparison: JSON.stringify straight into the script.
function PlainJsonLd({ data }: { data: JsonLdData }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}

// Parse with a spec-compliant HTML parser and list the elements it sees.
function elements(html: string, tag: string) {
  const doc = parse(`<!doctype html><html><head></head><body>${html}</body></html>`) as unknown as HtmlNode;
  return findAll(doc, (n) => n.tagName === tag).map((n) => ({ type: attr(n, "type"), text: textOf(n) }));
}

const hostile = fundJsonLd({ ...funds[0], name: "Sample Fund</script><script>alert(1)</script>" });

describe("fund name containing </script><script>alert(1)</script>", () => {
  it("plain JSON.stringify: the name breaks out and a second, executable script appears", () => {
    const scripts = elements(renderToStaticMarkup(<PlainJsonLd data={hostile} />), "script");
    expect(scripts).toHaveLength(2);
    expect(scripts[1]).toEqual({ type: undefined, text: "alert(1)" });
    expect(() => JSON.parse(scripts[0].text)).toThrow();
  });

  it("serializeJsonLd: one ld+json script that parses back to the same data", () => {
    const scripts = elements(renderToStaticMarkup(<JsonLd data={hostile} />), "script");
    expect(scripts).toHaveLength(1);
    expect(scripts[0].type).toBe("application/ld+json");
    expect(JSON.parse(scripts[0].text)).toEqual(hostile);
  });
});

describe("fund name containing <!--<script>", () => {
  const data = fundJsonLd({ ...funds[0], name: "Sample Fund <!--<script>" });
  const page = (block: React.ReactNode) => renderToStaticMarkup(<>{block}<h1>Visible heading</h1></>);

  it("plain JSON.stringify: the script element swallows the rest of the page", () => {
    expect(elements(page(<PlainJsonLd data={data} />), "h1")).toHaveLength(0);
  });

  it("serializeJsonLd: the heading after the script is still there", () => {
    expect(elements(page(<JsonLd data={data} />), "h1")).toHaveLength(1);
  });
});

describe("serializeJsonLd", () => {
  it("escapes < > & U+2028 U+2029 and round-trips", () => {
    const [ls, ps] = [String.fromCharCode(0x2028), String.fromCharCode(0x2029)];
    const name = `A<b>&c${ls}d${ps}e`;
    const out = serializeJsonLd(fundJsonLd({ ...funds[0], name }));
    for (const char of ["<", ">", "&", ls, ps]) expect(out).not.toContain(char);
    expect(out).toContain("A\\u003cb\\u003e\\u0026c\\u2028d\\u2029e");
    expect(JSON.parse(out).name).toBe(name);
  });
});
