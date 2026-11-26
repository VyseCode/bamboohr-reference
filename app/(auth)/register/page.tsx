import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Create account · Northstar HRIS" };

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
