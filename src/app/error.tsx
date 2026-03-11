"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("Unhandled app error", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-start justify-center gap-4 px-6">
      <p className="text-sm text-[var(--muted-foreground)]">Something went wrong.</p>
      <h1 className="text-4xl">Unexpected error</h1>
      <p className="text-sm text-[var(--muted-foreground)]">
        Please try again. If this continues, refresh the page.
      </p>
      <Button type="button" onClick={reset}>
        Retry
      </Button>
    </main>
  );
}
