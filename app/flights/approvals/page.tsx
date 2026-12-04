import { cookies } from "next/headers";

import { FlightApprovals } from "@/components/FlightApprovals";
import { FlightsPage } from "@/components/FlightsPage";
import { parseSession } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata = {
  title: "Approvals",
  robots: { index: false, follow: false },
};

export default async function ApprovalsPage() {
  const token = (await cookies()).get("snaphub_admin")?.value;
  const session = parseSession(token, process.env.SESSION_SECRET || "");
  return (
    <FlightsPage
      role={session?.role === "admin" ? "admin" : "user"}
      title="Registrations"
      lede="Approve an account to open the flight search."
    >
      <FlightApprovals showEmpty />
    </FlightsPage>
  );
}
