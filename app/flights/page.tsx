import { cookies } from "next/headers";

import { AdminBar } from "@/components/AdminBar";
import { FlightApprovals } from "@/components/FlightApprovals";
import { FlightsDesk } from "@/components/FlightsDesk";
import { parseSession } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Flights",
  robots: { index: false, follow: false },
};

export default async function FlightsPage() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  const session = parseSession(token, process.env.SESSION_SECRET || "");
  return (
    <div className="min-h-screen bg-black pt-14">
      <AdminBar title="Flights" role={session?.role ?? "user"} />
      {session?.role === "admin" ? <FlightApprovals /> : null}
      <FlightsDesk />
    </div>
  );
}
