/** Server log for registration and sign-in. Never include a password. */
export function authLog(event: string, detail: Record<string, string | number | boolean | null>) {
  console.info(JSON.stringify({ scope: "flights-auth", event, at: new Date().toISOString(), ...detail }));
}
