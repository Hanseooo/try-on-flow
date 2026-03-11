import { EditorialHero } from "@/components/shared/EditorialHero";
import { PageContainer } from "@/components/shared/PageContainer";

export default function Home() {
  return (
    <main className="min-h-screen py-16 md:py-20">
      <PageContainer className="space-y-8">
        <EditorialHero />
      </PageContainer>
    </main>
  );
}
