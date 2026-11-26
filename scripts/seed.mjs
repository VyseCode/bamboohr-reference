import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/bamboohr_ref";
if (!/\/bamboohr_ref(\?|$)/.test(URI)) {
  throw new Error("Refusing to seed a database other than bamboohr_ref");
}

const S = mongoose.Schema.Types;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: { type: String, default: "employee" },
    status: { type: String, default: "active" },
    employeeId: { type: String, required: true, unique: true },
    jobTitle: { type: String, required: true },
    department: { type: String, required: true },
    manager: { type: S.ObjectId, ref: "User", default: null },
    startDate: { type: Date, required: true },
    salary: { type: Number, default: 0, select: false },
    phone: { type: String, default: "" },
    location: { type: String, default: "" },
    avatarHue: { type: Number, default: 150 },
  },
  { timestamps: true },
);
userSchema.index({ department: 1, status: 1 });
userSchema.index({ manager: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ startDate: -1 });
userSchema.index({ name: "text", jobTitle: "text", department: "text" });

const balanceSchema = new mongoose.Schema(
  {
    user: { type: S.ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    allocated: { type: Number, default: 0 },
    used: { type: Number, default: 0 },
    remaining: { type: Number, default: 0 },
  },
  { timestamps: true },
);
balanceSchema.index({ user: 1, type: 1 }, { unique: true });
balanceSchema.index({ user: 1 });

const requestSchema = new mongoose.Schema(
  {
    user: { type: S.ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, required: true },
    reason: { type: String, required: true },
    status: { type: String, default: "pending" },
    reviewedBy: { type: S.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, default: "" },
    idempotencyKey: { type: String },
  },
  { timestamps: true },
);
requestSchema.index({ user: 1, status: 1 });
requestSchema.index({ status: 1, createdAt: -1 });
requestSchema.index({ startDate: 1, endDate: 1 });
requestSchema.index({ user: 1, startDate: -1 });
requestSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

const reviewSchema = new mongoose.Schema(
  {
    employee: { type: S.ObjectId, ref: "User", required: true },
    reviewer: { type: S.ObjectId, ref: "User", required: true },
    period: { type: String, required: true },
    status: { type: String, default: "draft" },
    selfAssessment: {
      strengths: { type: String, default: "" },
      improvements: { type: String, default: "" },
      rating: { type: Number, default: 0 },
      submittedAt: { type: Date, default: null },
    },
    managerAssessment: {
      achievements: { type: String, default: "" },
      development: { type: String, default: "" },
      rating: { type: Number, default: 0 },
      submittedAt: { type: Date, default: null },
    },
    goals: [
      {
        title: { type: String, required: true },
        target: { type: String, default: "" },
        status: { type: String, default: "on_track" },
      },
    ],
    overallRating: { type: Number, default: 0 },
  },
  { timestamps: true },
);
reviewSchema.index({ employee: 1, period: 1 }, { unique: true });
reviewSchema.index({ employee: 1, status: 1 });
reviewSchema.index({ reviewer: 1, status: 1 });
reviewSchema.index({ period: 1 });
reviewSchema.index({ createdAt: -1 });

const documentSchema = new mongoose.Schema(
  {
    owner: { type: S.ObjectId, ref: "User", required: true },
    uploadedBy: { type: S.ObjectId, ref: "User", required: true },
    name: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, default: 0 },
    category: { type: String, required: true },
    storageKey: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
  },
  { timestamps: true },
);
documentSchema.index({ owner: 1, createdAt: -1 });
documentSchema.index({ category: 1 });
documentSchema.index({ uploadedBy: 1 });

const taskSchema = new mongoose.Schema(
  {
    employee: { type: S.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    category: { type: String, default: "General" },
    status: { type: String, default: "todo" },
    dueDate: { type: Date, required: true },
    completedAt: { type: Date, default: null },
    assignedBy: { type: S.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
taskSchema.index({ employee: 1, status: 1 });
taskSchema.index({ employee: 1, dueDate: 1 });
taskSchema.index({ employee: 1, title: 1 }, { unique: true });

const sequenceSchema = new mongoose.Schema({ _id: String, value: Number });
const Sequence = mongoose.model("Sequence", sequenceSchema);

const User = mongoose.model("User", userSchema);
const LeaveBalance = mongoose.model("LeaveBalance", balanceSchema);
const LeaveRequest = mongoose.model("LeaveRequest", requestSchema);
const PerformanceReview = mongoose.model("PerformanceReview", reviewSchema);
const Document = mongoose.model("Document", documentSchema);
const OnboardingTask = mongoose.model("OnboardingTask", taskSchema);

const NAMES = [
  "Dana Whitfield", "Priya Raghunathan", "Marcus Boyle", "Sofia Alvarez",
  "Wei Chen", "Amara Okafor", "Jonas Berg", "Fatima Haddad",
  "Rohan Mehta", "Emily Carter", "Lucas Moreau", "Nadia Petrova",
  "Owen Fitzgerald", "Yuki Tanaka", "Isabella Rossi", "Daniel Kim",
  "Grace Mwangi", "Ethan Brooks", "Aisha Rahman", "Martin Dubois",
  "Chloe Nguyen", "Samuel Adeyemi", "Lena Fischer", "Rafael Costa",
  "Maya Kapoor", "Thomas Wright", "Zoe Martinez", "Ibrahim Sayed",
  "Hannah Reed", "Kwame Boateng", "Elena Vasquez", "Felix Andersen",
  "Amina Yusuf", "Henry Lawson", "Sana Iqbal", "Diego Morales",
  "Nora Lindqvist", "Vikram Rao", "Talia Cohen", "Oscar Nilsson",
  "Leila Karimi", "Ben Turner", "Rina Sato", "Caleb Morgan",
  "Anika Shah", "Milo Petrov", "Tessa Walsh", "Arjun Nair",
];

const TITLES = {
  Engineering: ["Software Engineer", "Senior Software Engineer", "Staff Engineer", "QA Engineer", "DevOps Engineer"],
  Design: ["Product Designer", "UX Researcher", "Visual Designer", "Design Systems Lead"],
  Product: ["Product Manager", "Associate Product Manager", "Product Analyst"],
  Sales: ["Account Executive", "Sales Development Rep", "Solutions Consultant", "Regional Sales Lead"],
  Marketing: ["Content Strategist", "Growth Marketer", "Brand Manager", "Marketing Analyst"],
  "People Ops": ["People Partner", "Recruiter", "HR Generalist", "People Operations Lead"],
  Finance: ["Financial Analyst", "Accountant", "Procurement Specialist", "Finance Manager"],
};
const DEPARTMENT_ORDER = [
  "Engineering", "Engineering", "Design", "Product", "Engineering",
  "People Ops", "Sales", "Marketing", "Engineering", "Finance",
];
const CITIES = [
  "Bengaluru", "London", "Berlin", "Toronto", "Singapore", "Austin",
  "Amsterdam", "Dublin", "Sydney", "Remote",
];
const REASONS = [
  "Family vacation planned with relatives visiting from abroad.",
  "Medical appointment and recovery time.",
  "Personal matters requiring time away from the office.",
  "Moving house and handling the related paperwork.",
  "Attending a professional conference and workshop.",
  "Volunteer commitment with the local community program.",
];

function iso(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}
function weekdays(start, end) {
  let count = 0;
  const cur = new Date(start);
  while (cur <= end) {
    const day = cur.getUTCDay();
    if (day !== 0 && day !== 6) count++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return count;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

async function main() {
  await mongoose.connect(URI);
  await Promise.all([
    User.createIndexes(), LeaveBalance.createIndexes(), LeaveRequest.createIndexes(),
    PerformanceReview.createIndexes(), Document.createIndexes(), OnboardingTask.createIndexes(),
  ]);
  await mongoose.connection.db.dropDatabase();
  await Promise.all([
    User.createIndexes(), LeaveBalance.createIndexes(), LeaveRequest.createIndexes(),
    PerformanceReview.createIndexes(), Document.createIndexes(), OnboardingTask.createIndexes(),
  ]);

  const password = await bcrypt.hash("password123", 12);
  const heads = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const users = [];
  for (let i = 0; i < NAMES.length; i++) {
    const [first, last] = NAMES[i].split(" ");
    const department = i === 0 ? "People Ops" : DEPARTMENT_ORDER[(i - 1) % DEPARTMENT_ORDER.length];
    const role = i === 0 ? "admin" : heads.includes(i) ? "manager" : "employee";
    const titles = TITLES[department];
    const jobTitle = i === 0 ? "Chief Executive Officer"
      : role === "manager" ? (department === "Engineering" ? "Director of Engineering" : `${department} Lead`)
      : titles[(i * 3) % titles.length];
    const startYear = i < 12 ? 2019 + (i % 3) : i < 34 ? 2022 + (i % 3) : i === 47 ? 2026 : 2024 + (i % 3);
    users.push({
      name: NAMES[i],
      email: `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, "")}@northstar.example`,
      password,
      role,
      status: [17, 29, 41].includes(i) ? "on_leave" : i === 43 ? "terminated" : "active",
      employeeId: `EMP-${1001 + i}`,
      jobTitle,
      department,
      manager: i === 0 ? null : null,
      startDate: iso(startYear, 1 + (i % 12), 1 + (i % 27)),
      salary: i === 0 ? 210000 : role === "manager" ? 140000 + (i % 5) * 8000 : 62000 + (i % 12) * 6500,
      phone: `+1-415-555-${String(1000 + i).slice(-4)}`,
      location: CITIES[i % CITIES.length],
      avatarHue: (i * 47) % 360,
    });
  }
  const createdUsers = await User.insertMany(users);
  await Sequence.updateOne({ _id: "employee" }, { $set: { value: createdUsers.length } }, { upsert: true });
  // Manager tree: department heads report to the admin; others to their head.
  const headByDept = {};
  for (let i = 1; i <= 9; i++) headByDept[createdUsers[i].department] = createdUsers[i]._id;
  for (let i = 1; i < createdUsers.length; i++) {
    createdUsers[i].manager = i <= 9 ? createdUsers[0]._id : (headByDept[createdUsers[i].department] ?? createdUsers[0]._id);
  }
  // Edge fixtures: one orphan and one two-node manager cycle.
  createdUsers[20].manager = new mongoose.Types.ObjectId();
  createdUsers[21].manager = createdUsers[22]._id;
  createdUsers[22].manager = createdUsers[21]._id;
  await User.bulkWrite(
    createdUsers.slice(1).map((u) => ({
      updateOne: { filter: { _id: u._id }, update: { $set: { manager: u.manager } } },
    })),
  );

  const balances = [];
  for (let i = 0; i < createdUsers.length; i++) {
    for (const [type, base] of [["vacation", 18], ["sick", 10], ["personal", 5]]) {
      const allocated = base + (i % (type === "vacation" ? 7 : 2));
      const used = i === 23 && type === "vacation" ? allocated : Math.min(allocated - 1, (i * 3 + base) % allocated);
      balances.push({ user: createdUsers[i]._id, type, allocated, used, remaining: allocated - used });
    }
  }
  await LeaveBalance.insertMany(balances);

  const balanceMap = new Map();
  for (const b of balances) balanceMap.set(`${b.user.toString()}:${b.type}`, b);

  const requests = [];
  for (let i = 0; i < createdUsers.length; i++) {
    const count = i % 3 === 0 ? 2 : 1;
    for (let j = 0; j < count; j++) {
      const type = ["vacation", "sick", "personal"][(i + j) % 3];
      const balance = balanceMap.get(`${createdUsers[i]._id.toString()}:${type}`);
      const start = iso(2026, 2 + ((i + j * 3) % 9), 2 + ((i * 2 + j) % 20));
      const days = Math.max(1, weekdays(start, addDays(start, 3 + (i % 3))));
      const affordable = days <= balance.remaining;
      const status = i === 23 && j === 0 ? "pending"
        : affordable ? ["approved", "approved", "pending", "rejected", "cancelled"][(i + j) % 5]
        : "pending";
      requests.push({
        user: createdUsers[i]._id, type, startDate: start, endDate: addDays(start, 3 + (i % 3)),
        days, reason: REASONS[(i + j) % REASONS.length], status,
        reviewedBy: status === "pending" ? null : createdUsers[i].manager ?? createdUsers[0]._id,
        reviewedAt: status === "pending" ? null : iso(2026, 1, 15),
        reviewNote: status === "approved" ? "Approved, enjoy the time off." : "",
      });
      if (status === "approved") {
        balance.used += days;
        balance.remaining -= days;
      }
    }
  }
  // Overlap fixture: two pending requests over the same week for one employee.
  requests.push({
    user: createdUsers[10]._id, type: "vacation",
    startDate: iso(2026, 7, 6), endDate: iso(2026, 7, 10), days: 5,
    reason: REASONS[0], status: "pending", reviewedBy: null, reviewedAt: null, reviewNote: "",
  });
  requests.push({
    user: createdUsers[10]._id, type: "vacation",
    startDate: iso(2026, 7, 8), endDate: iso(2026, 7, 14), days: 5,
    reason: REASONS[4], status: "pending", reviewedBy: null, reviewedAt: null, reviewNote: "",
  });
  // Self-approval fixture: admin's own pending request.
  requests.push({
    user: createdUsers[0]._id, type: "vacation",
    startDate: iso(2026, 8, 3), endDate: iso(2026, 8, 7), days: 5,
    reason: REASONS[0], status: "pending", reviewedBy: null, reviewedAt: null, reviewNote: "",
  });
  await LeaveRequest.insertMany(requests);
  await LeaveBalance.bulkWrite(
    balances.map((b) => ({ updateOne: { filter: { user: b.user, type: b.type }, update: { $set: { used: b.used, remaining: b.remaining } } } })),
  );

  const reviews = [];
  const goalTitles = ["Ship platform reliability improvements", "Improve onboarding documentation", "Reduce customer response time", "Launch the new reporting dashboard", "Mentor two junior teammates"];
  for (let i = 0; i < 45; i++) {
    const period = i % 2 === 0 ? "2026-H1" : "2025-H2";
    const status = ["draft", "self_submitted", "completed"][i % 3];
    const reviewer = createdUsers[i].manager ?? createdUsers[0]._id;
    const rating = status === "completed" ? 3 + (i % 3) : 0;
    reviews.push({
      employee: createdUsers[i]._id, reviewer, period, status,
      selfAssessment: {
        strengths: status === "draft" ? "" : "Consistent delivery and strong collaboration across teams.",
        improvements: status === "draft" ? "" : "Could improve written communication on cross-team decisions.",
        rating: status === "draft" ? 0 : 4,
        submittedAt: status === "draft" ? null : iso(2026, 6, 20),
      },
      managerAssessment: {
        achievements: status === "completed" ? "Delivered the quarterly roadmap ahead of schedule." : "",
        development: status === "completed" ? "Continue building strategic influence." : "",
        rating,
        submittedAt: status === "completed" ? iso(2026, 7, 5) : null,
      },
      goals: goalTitles.slice(0, 2 + (i % 2)).map((title, k) => ({
        title, target: "Measurable outcome agreed at the start of the period.",
        status: ["on_track", "achieved", "at_risk"][(i + k) % 3],
      })),
      overallRating: status === "completed" ? Math.round((4 + rating) / 2) : 0,
    });
  }
  await PerformanceReview.insertMany(reviews);

  const docSpecs = [
    ["Employment Agreement", "contract", "application/pdf"],
    ["Employee Handbook Acknowledgement", "policy", "application/pdf"],
    ["Performance Review Summary", "performance", "application/pdf"],
    ["Government ID Scan", "identification", "image/png"],
    ["Benefits Enrollment Form", "other", "application/pdf"],
    ["Security Training Certificate", "policy", "image/png"],
  ];
  const documents = [];
  for (let i = 0; i < 42; i++) {
    for (let j = 0; j < 2; j++) {
      const [name, category, mimeType] = docSpecs[(i + j) % docSpecs.length];
      documents.push({
        owner: createdUsers[i]._id, uploadedBy: createdUsers[0]._id,
        name: `${name} — ${NAMES[i]}`, mimeType,
        size: 80000 + ((i * 7919 + j * 104729) % 900000),
        category, storageKey: `private/${createdUsers[i].employeeId}/${i}-${j}`,
        description: "Confidential personnel record stored via the simulated storage adapter.",
      });
    }
  }
  await Document.insertMany(documents);

  const taskTitles = [
    "Complete I-9 verification", "Set up payroll direct deposit", "Read the employee handbook",
    "Meet your onboarding buddy", "Complete security awareness training",
    "Set up workspace and credentials", "Enroll in health benefits",
  ];
  const tasks = [];
  for (let i = 28; i < createdUsers.length; i++) {
    for (let j = 0; j < taskTitles.length; j++) {
      const status = (i + j) % 4 === 0 ? "done" : (i + j) % 4 === 1 ? "in_progress" : "todo";
      tasks.push({
        employee: createdUsers[i]._id, title: taskTitles[j],
        description: "Required step in the new-hire onboarding checklist.",
        category: j < 2 ? "Payroll" : j < 4 ? "Culture" : "Compliance",
        status, dueDate: addDays(createdUsers[i].startDate, 7 + j * 3),
        completedAt: status === "done" ? addDays(createdUsers[i].startDate, 5 + j) : null,
        assignedBy: createdUsers[0]._id,
      });
    }
  }
  await OnboardingTask.insertMany(tasks);

  console.log(`Seeded ${createdUsers.length} employees, ${balances.length} balances, ${requests.length} leave requests, ${reviews.length} reviews, ${documents.length} documents, ${tasks.length} onboarding tasks.`);
  console.log("Demo logins (password123): dana.whitfield@northstar.example (admin), priya.raghunathan@northstar.example (manager), wei.chen@northstar.example (employee)");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
