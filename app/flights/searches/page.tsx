import { cookies } from "next/headers";
import Link from "next/link";

import { AdminBar } from "@/components/AdminBar";
import { FlightSearches } from "@/components/FlightSearches";
import { FlightsSectionNav } from "@/components/FlightsSectionNav";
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
    <div className="min-h-screen bg-black pt-14">
      <AdminBar title="Searches" role={session?.role === "admin" ? "admin" : "user"} />
      {session?.role === "admin" ? <FlightsSectionNav variant="dark" /> : null}
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <h1 className="text-2xl font-semibold text-white">Searches</h1>
        <p className="mt-1 text-sm text-white/50">
          What each account searched. Filter one person to see their routes and targets.{" "}
          <Link href="/flights/users" className="text-white/70 underline">
            Users
          </Link>
        </p>
      </div>
      <FlightSearches />
    </div>
  );
}
