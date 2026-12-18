"use client";

import { ErrorState } from "@/components/ui/state-blocks";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-8">
      <ErrorState
        title="Something went wrong loading this view"
        description={
          error.message || "An unexpected error occurred while rendering."
        }
        onRetry={reset}
      />
    </div>
  );
}
