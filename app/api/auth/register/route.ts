import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { LeaveBalance } from "@/models/LeaveBalance";
import { OnboardingTask } from "@/models/OnboardingTask";
import { nextEmployeeNumber } from "@/models/Sequence";
import { DEPARTMENTS, LEAVE_ALLOCATION, LEAVE_TYPES } from "@/lib/constants";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/auth";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { mailer } from "@/lib/adapters/mailer";

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  jobTitle: z.string().trim().min(2).max(100).default("Team Member"),
  department: z.enum(DEPARTMENTS),
  startDate: z.coerce.date(),
});

export async function POST(request: Request) {
  const limit = rateLimit(clientKey(request, "register"), 20, 60_000);
  if (!limit.allowed) return fail("Too many requests. Try again shortly.", 429);
  try {
    const body = schema.parse(await readJson(request));
    await connectDB();
    if (await User.exists({ email: body.email })) {
      return fail("An account with that email already exists", 409);
    }
    const number = await nextEmployeeNumber();
    const passwordHash = await bcrypt.hash(body.password, 12);
    const user = await User.create({
      name: body.name,
      email: body.email,
      password: passwordHash,
      jobTitle: body.jobTitle,
      department: body.department,
      startDate: body.startDate,
      employeeId: `EMP-${number}`,
      role: "employee",
      status: "active",
      salary: 0,
      manager: null,
      avatarHue: (number * 37) % 360,
    });

    await LeaveBalance.insertMany(
      LEAVE_TYPES.map((type) => ({
        user: user._id,
        type,
        allocated: LEAVE_ALLOCATION[type],
        used: 0,
        remaining: LEAVE_ALLOCATION[type],
      })),
    );

    const admin = await User.findOne({ role: "admin" }).select("_id").lean();
    const titles = [
      ["Complete I-9 verification", "Compliance"],
      ["Set up payroll direct deposit", "Payroll"],
      ["Read the employee handbook", "Culture"],
      ["Complete security awareness training", "Compliance"],
    ];
    await OnboardingTask.insertMany(
      titles.map(([title, category], index) => ({
        employee: user._id,
        title,
        category,
        description: "Required step in your new-hire onboarding checklist.",
        status: "todo",
        dueDate: new Date(body.startDate.getTime() + (index + 1) * 7 * 86_400_000),
        assignedBy: admin?._id ?? user._id,
      })),
    );

    void mailer.send({
      to: user.email,
      subject: "Welcome to Northstar",
      body: `Hello ${user.name}, your employee record ${user.employeeId} is ready.`,
    });

    const token = await signSession({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());

    return ok(
      {
        user: {
          id: user._id.toString(),
          employeeId: user.employeeId,
          name: user.name,
          email: user.email,
          role: user.role,
          department: user.department,
        },
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
