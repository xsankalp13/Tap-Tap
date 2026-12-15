import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-2" aria-busy>
      <Skeleton className="mb-3 h-10 w-full !rounded-full" />
      <div className="mb-6 flex gap-2">
        {["w-24", "w-28", "w-20"].map((w) => <Skeleton key={w} className={`h-8 ${w} !rounded-full`} />)}
      </div>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="mb-3 flex gap-3 rounded-2xl border border-stone-200/80 bg-white p-3">
          <div className="flex-1 space-y-2.5 py-1">
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-3 w-full" />
          </div>
          <Skeleton className="h-24 w-28 !rounded-xl" />
        </div>
      ))}
    </div>
  );
}
