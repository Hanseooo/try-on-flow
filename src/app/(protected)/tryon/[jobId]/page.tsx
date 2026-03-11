import { auth } from "@clerk/nextjs/server";
import { ResultsView } from "@/components/tryon/ResultsView";
import { resolveUserByClerkId } from "@/lib/auth/resolve-user";
import { getTryOnJobForUser } from "@/lib/db/queries/tryon";
import type { FitAnalysis } from "@/types";

type TryOnResultPageProps = {
  params: Promise<{ jobId: string }>;
};

function safeParseFitAnalysis(value: string | null): FitAnalysis | null {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as FitAnalysis;
  } catch {
    return null;
  }
}

export default async function TryOnResultPage({ params }: TryOnResultPageProps) {
  const { userId } = await auth();

  if (!userId) {
    return <p className="text-sm text-[var(--muted-foreground)]">Sign in to view this try-on.</p>;
  }

  const user = await resolveUserByClerkId(userId);
  const { jobId } = await params;
  const job = await getTryOnJobForUser(jobId, user.id);

  if (!job) {
    return <p className="text-sm text-[var(--muted-foreground)]">Try-on result not found.</p>;
  }

  if (!job.resultImageUrl) {
    return (
      <section className="space-y-2">
        <h1 className="text-3xl">Try-On Result</h1>
        <p className="text-sm text-[var(--muted-foreground)]">
          Result is still processing or failed. Please retry from the wizard.
        </p>
      </section>
    );
  }

  return (
    <ResultsView
      jobId={job.id}
      personImageUrl={job.personImageUrl}
      resultImageUrl={job.resultImageUrl}
      clothingImageUrl={job.clothingImageUrl}
      fitAnalysis={safeParseFitAnalysis(job.fitAnalysis)}
    />
  );
}
