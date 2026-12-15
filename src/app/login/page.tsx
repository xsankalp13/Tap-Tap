import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const profile = await getProfile();
  if (profile) redirect(profile.role === "superadmin" ? "/superadmin" : "/admin");
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm">
        <h1 className="text-xl font-semibold">Tap Tap</h1>
        <p className="mb-5 mt-1 text-sm text-stone-500">Sign in to your admin panel</p>
        <LoginForm />
      </div>
    </div>
  );
}
