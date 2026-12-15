import { Skeleton } from "@/components/Skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-8" aria-busy>
      <Skeleton className="mx-auto h-8 w-56" />
      <Skeleton className="mx-auto h-14 w-72 !rounded-2xl" />
      <Skeleton className="h-40 w-full !rounded-3xl" />
    </div>
  );
}
