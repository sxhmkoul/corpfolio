import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholders shaped like the screens they stand in for, so nothing
 * jumps when the real content arrives.
 */

function Bone({ className }: { className: string }) {
  return <Skeleton className={`bg-rule/70 ${className}`} />;
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading">
      <Bone className="h-10 w-48" />
      <Bone className="mt-3 h-5 w-full max-w-md" />
      <Bone className="mt-8 h-40 w-full rounded-xl" />
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div
      className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-28 sm:px-6 lg:grid-cols-2"
      aria-busy="true"
      aria-label="Loading your profile"
    >
      <div>
        <Bone className="h-10 w-44" />
        <Bone className="mt-2 h-5 w-64" />
        <div className="mt-6 flex flex-col gap-4">
          <Bone className="h-72 w-full rounded-xl" />
          {Array.from({ length: 6 }, (_, i) => (
            <Bone key={i} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </div>
      <div className="hidden lg:block">
        <Bone className="h-10 w-64" />
        <Bone className="mt-2 h-[calc(100vh-9rem)] w-full rounded-xl" />
      </div>
    </div>
  );
}

export function LinksSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-6" aria-busy="true" aria-label="Loading your links">
      <Bone className="h-64 w-full rounded-xl" />
      {Array.from({ length: 3 }, (_, i) => (
        <Bone key={i} className="h-24 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div
      className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,32rem)_1fr]"
      aria-busy="true"
      aria-label="Loading your card"
    >
      <div>
        <Bone className="aspect-[1.75] w-full rounded-xl" />
        <Bone className="mt-5 h-12 w-full" />
      </div>
      <div className="flex flex-col gap-4">
        <Bone className="h-6 w-48" />
        <Bone className="h-9 w-40" />
        <Bone className="h-6 w-40" />
        <Bone className="h-9 w-56" />
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-6" aria-busy="true" aria-label="Loading settings">
      {Array.from({ length: 5 }, (_, i) => (
        <Bone key={i} className="h-36 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function LibrarySkeleton() {
  return (
    <div className="mt-6" aria-busy="true" aria-label="Loading the library">
      <Bone className="h-9 w-72" />
      <div className="mt-16 grid gap-6 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Bone key={i} className="aspect-[4/5] w-full" />
        ))}
      </div>
    </div>
  );
}
