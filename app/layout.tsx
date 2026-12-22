import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { JsonLd } from "@/lib/json-ld";
import { manager, SITE_URL } from "@/lib/funds";
import { organizationJsonLd } from "@/lib/schema";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Funds", template: `%s | ${manager.name}` },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
        <JsonLd data={organizationJsonLd(manager)} />
        <header>
          <Link href="/">{manager.name}</Link>
        </header>
        {children}
        <footer>
          <p>
            <small>All funds and figures on this site are simulated sample data. Not investment information.</small>
          </p>
        </footer>
      </body>
    </html>
  );
}
