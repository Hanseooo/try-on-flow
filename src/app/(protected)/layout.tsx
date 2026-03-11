import { AppHeader } from "@/components/shared/AppHeader";
import { PageContainer } from "@/components/shared/PageContainer";

export default function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen text-[var(--foreground)]">
      <AppHeader />
      <main className="py-10">
        <PageContainer>{children}</PageContainer>
      </main>
    </div>
  );
}
