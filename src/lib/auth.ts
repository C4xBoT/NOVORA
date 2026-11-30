import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@prisma/client";

const sessionCookie = "novora_session";
const sessionDurationSeconds = 60 * 60 * 24 * 7;
const roles: Role[] = ["CUSTOMER", "MERCHANT", "ADMIN", "DRIVER"];

function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export type Session = {
  userId: string;
  name: string;
  role: Role;
  merchantId: string | null;
};

export async function createSession(session: Session) {
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${sessionDurationSeconds}s`)
    .sign(secretKey());

  const cookieStore = await cookies();
  cookieStore.set(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionDurationSeconds,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookie);
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  const key = secretKey();

  try {
    const { payload } = await jwtVerify(token, key);
    if (
      typeof payload.sub !== "string" ||
      typeof payload.name !== "string" ||
      !isRole(payload.role)
    ) {
      return null;
    }

    return {
      userId: payload.sub,
      name: payload.name,
      role: payload.role,
      merchantId:
        typeof payload.merchantId === "string" ? payload.merchantId : null,
    };
  } catch {
    return null;
  }
}

export async function requireRole(...roles: Role[]) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!roles.includes(session.role)) redirect("/");
  return session;
}

export function homeForRole(role: Role) {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "MERCHANT":
      return "/merchant";
    case "DRIVER":
      return "/driver";
    default:
      return "/";
  }
}
