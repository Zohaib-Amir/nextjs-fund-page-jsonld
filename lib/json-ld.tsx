import type { Graph, Thing, WithContext } from "schema-dts";

// JSON.stringify leaves "<", ">" and "&" as-is, so a string value containing
// "</script>" ends the script element early. Each of these characters is
// replaced with its \uXXXX escape, which is valid inside a JSON string and
// parses back to the same character. U+2028/2029 are escaped too so the output
// is also safe if it ever lands in an executable script.
const UNSAFE = new RegExp("[<>&\\u2028\\u2029]", "g");

export type JsonLdData = WithContext<Thing> | Graph;

export function serializeJsonLd(data: JsonLdData): string {
  return JSON.stringify(data).replace(UNSAFE, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

/** Server component: renders one `application/ld+json` block. */
export function JsonLd({ data }: { data: JsonLdData }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
