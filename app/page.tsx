import type { Metadata } from "next";
import Link from "next/link";
import { fundPath, funds } from "@/lib/funds";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <main>
      <h1>Funds</h1>
      <ul>
        {funds.map((fund) => (
          <li key={fund.slug}>
            <Link href={fundPath(fund.slug)}>{fund.name}</Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
