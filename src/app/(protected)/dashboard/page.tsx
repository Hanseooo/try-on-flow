import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { TryOnHistoryGrid } from "@/components/dashboard/TryOnHistoryGrid";
import { Button } from "@/components/ui/button";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { getDailyUsageSnapshot } from "@/lib/db/queries/daily-usage";
import { listRecentTryOnJobs } from "@/lib/db/queries/tryon";

export default async function DashboardPage() {
  const { userId } = await auth();

  if (!userId) {
    return <p className="text-sm text-[var(--muted-foreground)]">Sign in to view your dashboard.</p>;
  }

  const user = await resolveUserByClerkId(userId);
  const usage = await getDailyUsageSnapshot(user.id);
  const jobs = await listRecentTryOnJobs(user.id);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-4xl">Dashboard</h1>
          <p className="text-sm text-[var(--muted-foreground)]">
            Today&apos;s usage: {usage.used}/{usage.limit}
          </p>
        </div>
        <Button asChild>
          <Link href="/tryon">Start a New Try-On</Link>
        </Button>
      </div>

      <TryOnHistoryGrid
        items={jobs.map((job) => ({
          id: job.id,
          resultImageUrl: job.resultImageUrl,
          status: job.status,
          createdAt: job.createdAt,
        }))}
      />
    </section>
  );
}
