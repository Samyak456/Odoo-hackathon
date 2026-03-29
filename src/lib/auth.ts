import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { compare, hash } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { Role, type User } from "@prisma/client";
import { db } from "@/lib/db";
import { DEFAULT_SESSION_SECRET } from "@/lib/constants";

const SESSION_COOKIE = "reimbursely_session";

type SessionPayload = {
  userId: string;
  companyId: string;
  role: Role;
  email: string;
};

function getSecretKey() {
  return new TextEncoder().encode(
    process.env.SESSION_SECRET || DEFAULT_SESSION_SECRET,
  );
}

export async function hashPassword(password: string) {
  return hash(password, 10);
}

export async function verifyPassword(password: string, passwordHash: string) {
  return compare(password, passwordHash);
}

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  try {
    const verified = await jwtVerify(token, getSecretKey());
    return verified.payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireRole(roles: Role[]) {
  const session = await requireSession();
  if (!roles.includes(session.role)) {
    redirect("/dashboard");
  }
  return session;
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) {
    return null;
  }

  return db.user.findUnique({
    where: { id: session.userId },
    include: {
      company: true,
      manager: true,
      directReports: true,
      approvalRuleOverride: true,
    },
  });
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export function userCanManagePeople(user: Pick<User, "role">) {
  return user.role === Role.ADMIN;
}

