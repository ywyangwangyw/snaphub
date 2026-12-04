import { cookies } from "next/headers";
import Link from "next/link";

import { AdminBar } from "@/components/AdminBar";
import { FlightUsers } from "@/components/FlightUsers";
import { FlightsSectionNav } from "@/components/FlightsSectionNav";
import { parseSession } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Users",
  robots: { index: false, follow: false },
};

export default async function UsersPage() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  const session = parseSession(token, process.env.SESSION_SECRET || "");
  return (
    <div className="min-h-screen bg-black pt-14">
      <AdminBar title="Users" role={session?.role === "admin" ? "admin" : "user"} />
      {session?.role === "admin" ? <FlightsSectionNav variant="dark" /> : null}
      <div className="mx-auto max-w-7xl px-6 pt-6">
        <h1 className="text-2xl font-semibold text-white">Users</h1>
        <p className="mt-1 text-sm text-white/50">
          Every flight account. Waiting requests can be approved or declined.{" "}
          <Link href="/flights/searches" className="text-white/70 underline">
            Search log
          </Link>
        </p>
      </div>
      <FlightUsers />
    </div>
  );
}
