import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "deal8_admin_session";

export function getAdminPin(): string {
  return process.env.ADMIN_PIN || "8888";
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return token === `verified_${getAdminPin()}`;
}
