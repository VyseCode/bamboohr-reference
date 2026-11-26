import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "login"), 100, 60_000);
  if (!limit.allowed) return fail("Too many login attempts. Try again shortly.", 429);
  try {
    const body = schema.parse(await readJson(request));
    await connectDB();
    const user = await User.findOne({ email: body.email }).select("+password");
    if (!user || user.status === "terminated" || !(await bcrypt.compare(body.password, user.password))) {
      return fail("Invalid email or password", 401);
    }
    const token = await signSession({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());
    return ok({
      user: {
        id: user._id.toString(),
        employeeId: user.employeeId,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        jobTitle: user.jobTitle,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
