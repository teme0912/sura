import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const SESSION_COOKIE = "biruk-admin-session";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function signSession(value: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be configured with at least 32 characters.");
  }
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyAdminCredentials(username: string, password: string) {
  const configuredUsername = process.env.ADMIN_USERNAME;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH;
  if (!configuredUsername || !passwordHash) {
    throw new Error("ADMIN_USERNAME and ADMIN_PASSWORD_HASH must be configured.");
  }

  const [algorithm, salt, expectedHash] = passwordHash.split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHash || !/^[a-f0-9]{128}$/i.test(expectedHash)) {
    throw new Error("ADMIN_PASSWORD_HASH must use the scrypt$salt$hex format.");
  }

  const actualHash = scryptSync(password, salt, 64).toString("hex");
  return safeEqual(username, configuredUsername) && safeEqual(actualHash, expectedHash);
}

export async function createAdminSession() {
  const expires = Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS;
  const nonce = randomBytes(24).toString("base64url");
  const payload = `${expires}.${nonce}`;
  const signature = signSession(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, `${payload}.${signature}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function isAdminAuthenticated() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return false;

  const [expires, nonce, signature, ...rest] = value.split(".");
  if (!expires || !nonce || !signature || rest.length || !/^\d+$/.test(expires)) return false;
  if (Number(expires) <= Math.floor(Date.now() / 1000)) return false;

  try {
    return safeEqual(signature, signSession(`${expires}.${nonce}`));
  } catch (error) {
    console.error("Admin sessions are unavailable because their signing secret is misconfigured.", error);
    return false;
  }
}

export async function requireAdmin() {
  if (!(await isAdminAuthenticated())) redirect("/admin/login");
}

