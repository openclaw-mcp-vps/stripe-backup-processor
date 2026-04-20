import { findCustomerByToken } from "@/lib/store";

export const ACCESS_COOKIE_NAME = "sbp_access";

export async function getAccessSession(token?: string) {
  if (!token) return null;
  return findCustomerByToken(token);
}
