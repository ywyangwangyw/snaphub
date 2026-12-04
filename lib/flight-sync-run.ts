import { execFile } from "child_process";
import { readFileSync } from "fs";
import { neon } from "@neondatabase/serverless";
import { homedir } from "os";
import { join } from "path";
import { promisify } from "util";

import { pickRemintedOffer, type OfferCard, type RemintSpec } from "@/lib/flight-sync";

const exec = promisify(execFile);
const HOST = process.env.FLIGHTS_SYNC_HOST || (process.env.NODE_ENV === "development" ? "yang@100.104.124.47" : "");

function databaseUrl(): string {
  const fromEnv = process.env.FARES_DATABASE_URL?.trim();
  if (fromEnv) return fromEnv;
  return readFileSync(join(homedir(), ".config/amex-fares/database-url"), "utf8").trim();
}

function safeReason(text: string): string {
  if (/signed out|\/login/i.test(text)) return "Amex Travel is signed out on the Mac mini.";
  if (/No Amex tab/i.test(text)) return "Amex Travel is not open on the Mac mini.";
  if (/\b(401|403|429)\b/.test(text)) return "Amex refused the offers call.";
  return "The Mac mini could not refresh this itinerary.";
}

async function ssh(remote: string, timeout: number): Promise<string> {
  const { stdout, stderr } = await exec(
    "ssh",
    ["-o", "ConnectTimeout=8", "-o", "BatchMode=yes", HOST, remote],
    { timeout, maxBuffer: 8_000_000 },
  );
  return `${stdout}\n${stderr}`;
}

/** Ask the mini for one offers call, then store the new checkout link on this fare. */
export async function refreshItinerary(spec: RemintSpec): Promise<{ reviewUrl: string; observedAt: string }> {
  if (!HOST) throw new Error("The Mac mini is not connected to this site.");
  const args = [
    "--target",
    String(Math.round(spec.totalFare)),
    "--origin",
    spec.origin,
    "--destination",
    spec.destination,
    "--start",
    spec.departDate,
    "--end",
    spec.departDate,
    "--cabin",
    spec.cabin,
    "--adults",
    String(spec.adults),
    "--children",
    String(spec.children),
    "--max-queries",
    "1",
  ];
  if (spec.children > 0) args.push("--children-ages", spec.childrenAges);
  const remote = [
    "~/bin/gui-run",
    "/usr/bin/python3",
    "-u",
    "~/.cursor/skills/amex-travel-search/scripts/amex_travel_search.py",
    ...args,
  ].join(" ");
  let log = "";
  try {
    log = await ssh(remote, 120_000);
  } catch (err) {
    const text = err instanceof Error ? `${err.message}\n${"stderr" in err ? String((err as { stderr?: string }).stderr || "") : ""}` : "";
    throw new Error(safeReason(text || log));
  }
  const saved = log.match(/Saved\s+(\S*last-result\.json)/);
  if (!saved) throw new Error(safeReason(log));
  const raw = await ssh(`cat ${saved[1]}`, 20_000);
  const parsed = JSON.parse(raw.slice(raw.indexOf("{"))) as { offers?: OfferCard[] };
  const reviewUrl = pickRemintedOffer(parsed.offers || [], spec);
  if (!reviewUrl) throw new Error("That itinerary was not in the new offers response.");
  const rows = (await neon(databaseUrl()).query(
    `UPDATE fares
     SET amex_url = $1, observed_at = now()
     WHERE amex_url = $2
     RETURNING to_char(observed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS observed_at`,
    [reviewUrl, spec.reviewUrl],
  )) as Array<{ observed_at?: string }>;
  return { reviewUrl, observedAt: rows[0]?.observed_at || new Date().toISOString() };
}
