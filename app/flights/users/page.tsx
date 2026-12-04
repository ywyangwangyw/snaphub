import Link from "next/link";
import { cookies } from "next/headers";

import { FlightUsers } from "@/components/FlightUsers";
import { FlightsPage } from "@/components/FlightsPage";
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
    <FlightsPage
      role={session?.role === "admin" ? "admin" : "user"}
      title="Users"
      lede={
        <>
          Every flight account. Waiting requests can be approved or declined. <Link href="/flights/searches">Search log</Link>
        </>
      }
    >
      <FlightUsers />
    </FlightsPage>
  );
}
