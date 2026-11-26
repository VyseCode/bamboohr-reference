import { Types } from "mongoose";
import { User } from "@/models/User";
import { iso } from "@/lib/queries";
import type { ReviewDTO, GoalDTO } from "@/lib/types";
import type { GoalStatus, ReviewStatus } from "@/lib/constants";

export type LeanReview = {
  _id: Types.ObjectId;
  employee: Types.ObjectId;
  reviewer: Types.ObjectId;
  period: string;
  status: ReviewStatus;
  selfAssessment: { strengths: string; improvements: string; rating: number; submittedAt: Date | null };
  managerAssessment: { achievements: string; development: string; rating: number; submittedAt: Date | null };
  goals: Array<{ _id: Types.ObjectId; title: string; target: string; status: GoalStatus }>;
  overallRating: number;
  createdAt: Date;
};

export async function hydrateReviews(docs: LeanReview[]): Promise<ReviewDTO[]> {
  if (docs.length === 0) return [];
  const ids = [...new Set([
    ...docs.map((doc) => doc.employee.toString()),
    ...docs.map((doc) => doc.reviewer.toString()),
  ])];
  const users = await User.find({ _id: { $in: ids } }).select("name").lean() as Array<{ _id: Types.ObjectId; name: string }>;
  const names = new Map(users.map((user) => [user._id.toString(), user.name]));
  return docs.map((doc) => ({
    id: doc._id.toString(),
    employeeId: doc.employee.toString(),
    employeeName: names.get(doc.employee.toString()) ?? "Former employee",
    reviewerId: doc.reviewer.toString(),
    reviewerName: names.get(doc.reviewer.toString()) ?? "Former employee",
    period: doc.period,
    status: doc.status,
    selfAssessment: {
      strengths: doc.selfAssessment?.strengths ?? "",
      improvements: doc.selfAssessment?.improvements ?? "",
      rating: doc.selfAssessment?.rating ?? 0,
      submittedAt: iso(doc.selfAssessment?.submittedAt),
    },
    managerAssessment: {
      achievements: doc.managerAssessment?.achievements ?? "",
      development: doc.managerAssessment?.development ?? "",
      rating: doc.managerAssessment?.rating ?? 0,
      submittedAt: iso(doc.managerAssessment?.submittedAt),
    },
    goals: (doc.goals ?? []).map<GoalDTO>((goal) => ({
      id: goal._id.toString(),
      title: goal.title,
      target: goal.target ?? "",
      status: goal.status,
    })),
    overallRating: doc.overallRating ?? 0,
    createdAt: iso(doc.createdAt),
  }));
}
