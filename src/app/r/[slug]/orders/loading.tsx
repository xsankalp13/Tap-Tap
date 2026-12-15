import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-6" aria-busy>
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-28 w-full !rounded-2xl" />
      <Skeleton className="h-36 w-full !rounded-2xl" />
    </div>
  );
}
