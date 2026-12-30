import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "deal8_admin_session";
export const RUES_PRIME_COOKIE_NAME = "deal8_rues_prime_session";

export function getAdminPin(): string {
  return process.env.ADMIN_PIN || "8888";
}

export function getRuesPrimePin(): string {
  return process.env.RUES_PRIME_PIN || "1390";
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return token === `verified_${getAdminPin()}`;
}

export async function isRuesPrimeAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(RUES_PRIME_COOKIE_NAME)?.value;
  return token === `unlocked_${getRuesPrimePin()}`;
}
