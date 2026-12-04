import Link from "next/link";
import { cookies } from "next/headers";

import { FlightSearches } from "@/components/FlightSearches";
import { FlightsPage } from "@/components/FlightsPage";
import { parseSession } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Searches",
  robots: { index: false, follow: false },
};

export default async function SearchesPage() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  const session = parseSession(token, process.env.SESSION_SECRET || "");
  return (
    <FlightsPage
      role={session?.role === "admin" ? "admin" : "user"}
      title="Searches"
      lede={
        <>
          What each account searched. Filter one person to see their routes and targets. <Link href="/flights/users">Users</Link>
        </>
      }
    >
      <FlightSearches />
    </FlightsPage>
  );
}
