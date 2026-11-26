import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Sign in · Northstar HRIS" };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
