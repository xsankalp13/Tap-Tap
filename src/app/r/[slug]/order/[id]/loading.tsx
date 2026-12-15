import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6" aria-busy>
      <Skeleton className="mx-auto h-16 w-16 !rounded-full" />
      <Skeleton className="mx-auto h-6 w-48" />
      <Skeleton className="h-56 w-full !rounded-2xl" />
      <Skeleton className="h-40 w-full !rounded-2xl" />
    </div>
  );
}
