import { signOut } from "@/app/login/actions";

export default function DisabledPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm text-center">
        <h1 className="text-lg font-semibold">Account not active</h1>
        <p className="mb-5 mt-2 text-sm text-stone-500">
          This account isn&apos;t linked to an active restaurant. Please contact the platform administrator.
        </p>
        <form action={signOut}><button className="btn btn-ghost">Sign out</button></form>
      </div>
    </div>
  );
}
