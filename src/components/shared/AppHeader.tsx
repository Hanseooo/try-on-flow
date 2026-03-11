import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { PageContainer } from "@/components/shared/PageContainer";
import { Button } from "@/components/ui/button";

const navigationItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/tryon", label: "Try On" },
  { href: "/wardrobe", label: "Wardrobe" },
  { href: "/profile", label: "Profile" },
];

export function AppHeader() {
  return (
    <header className="border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
      <PageContainer className="flex items-center gap-5 py-4">
        <Link href="/dashboard" className="text-sm font-semibold tracking-[0.2em] uppercase">
          TryOnFlow
        </Link>
        <nav className="flex flex-1 items-center gap-4">
          {navigationItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <SignedOut>
          <SignInButton mode="redirect" forceRedirectUrl="/dashboard">
            <Button size="sm" variant="secondary">
              Sign In
            </Button>
          </SignInButton>
        </SignedOut>
        <SignedIn>
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
        <ThemeToggle />
      </PageContainer>
    </header>
  );
}
