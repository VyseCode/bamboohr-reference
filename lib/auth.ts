import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import type { Role, EmployeeStatus, Department } from "@/lib/constants";

export const SESSION_COOKIE = "hr_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-only-secret-change-me-before-deploying",
);

export type Session = {
  userId: string;
  email: string;
  role: Role;
  name: string;
};

export type Actor = {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: EmployeeStatus;
  employeeId: string;
  jobTitle: string;
  department: Department;
  managerId: string | null;
  avatarHue: number;
};

export async function signSession(session: Session): Promise<string> {
  return new SignJWT({ email: session.email, role: session.role, name: session.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret);
}

export async function verifySession(token: string): Promise<Session | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub || typeof payload.email !== "string") return null;
    return {
      userId: payload.sub,
      email: payload.email,
      role: (payload.role as Role) ?? "employee",
      name: typeof payload.name === "string" ? payload.name : "",
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}

export async function getActor(): Promise<Actor | null> {
  const session = await getSession();
  if (!session || !Types.ObjectId.isValid(session.userId)) return null;
  await connectDB();
  const user = await User.findById(session.userId)
    .select("name email role status employeeId jobTitle department manager avatarHue")
    .lean();
  if (!user || user.status === "terminated") return null;
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    employeeId: user.employeeId,
    jobTitle: user.jobTitle,
    department: user.department,
    managerId: user.manager ? user.manager.toString() : null,
    avatarHue: user.avatarHue,
  };
}
