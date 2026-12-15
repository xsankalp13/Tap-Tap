import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const profile = await getProfile();
  if (profile) redirect(profile.role === "superadmin" ? "/superadmin" : "/admin");
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-stone-100 to-stone-50 p-4">
      <div className="card w-full max-w-sm animate-fade-up !p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-900 text-lg font-black text-white">T</span>
          <div>
            <h1 className="text-lg font-bold leading-tight">Tap Tap</h1>
            <p className="text-sm text-stone-500">Sign in to your admin panel</p>
          </div>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
