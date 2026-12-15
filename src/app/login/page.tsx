import { redirect } from "next/navigation";
import { getProfile } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const profile = await getProfile();
  if (profile) redirect(profile.role === "superadmin" ? "/superadmin" : "/admin");
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-rose-500 via-orange-400 to-amber-300 p-4">
      <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-white/20" />
      <div className="pointer-events-none absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-black/10" />
      {[["🍕", "left-[8%] top-[14%]", "-10deg", "0s"], ["🍔", "right-[10%] top-[20%]", "12deg", "1s"], ["🥗", "left-[14%] bottom-[16%]", "8deg", "2s"], ["🍜", "right-[14%] bottom-[12%]", "-6deg", "1.5s"]].map(([e, pos, r, d]) => (
        <span key={e} aria-hidden className={`animate-float pointer-events-none absolute text-5xl opacity-70 ${pos}`} style={{ ["--r" as string]: r, animationDelay: d }}>{e}</span>
      ))}
      <div className="card relative w-full max-w-sm animate-fade-up !rounded-3xl !p-6 shadow-2xl shadow-black/20">
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-400 text-lg font-black text-white">T</span>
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
