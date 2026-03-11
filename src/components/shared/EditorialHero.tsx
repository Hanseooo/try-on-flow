import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

export function EditorialHero() {
  return (
    <section className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-6 py-10 shadow-[var(--shadow-soft)] md:px-10 md:py-14">
      <div className="absolute inset-x-0 top-0 h-1 bg-[var(--accent)]" />
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs tracking-[0.24em] text-[var(--muted-foreground)] uppercase">
          Fashion editorial utility
        </p>
        <ThemeToggle />
      </div>

      <h1 className="mt-6 max-w-2xl text-5xl leading-tight tracking-tight md:text-6xl">
        Virtual try-on with style-first visuals and fit-focused clarity.
      </h1>
      <p className="mt-5 max-w-2xl text-base text-[var(--muted-foreground)] md:text-lg">
        Compare quick and accurate rendering modes, keep your wardrobe organized, and review
        fit analysis before every outfit decision.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link href="/sign-up">Get Started</Link>
        </Button>
        <Button asChild variant="secondary" size="lg">
          <Link href="/sign-in">Sign In</Link>
        </Button>
      </div>
    </section>
  );
}
