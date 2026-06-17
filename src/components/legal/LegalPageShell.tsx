import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { ArrowLeft, Milk } from "lucide-react";
import MarketingFooter from "@/components/MarketingFooter";

interface LegalPageShellProps {
  title: string;
  lastUpdated: string;
  children: ReactNode;
}

const LegalPageShell = ({ title, lastUpdated, children }: LegalPageShellProps) => (
  <div className="min-h-screen bg-background flex flex-col">
    <header className="border-b border-border bg-card/50">
      <div className="container flex items-center justify-between gap-4 px-4 py-4">
        <Link
          to="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
        <Link to="/" className="flex items-center gap-2 font-heading font-bold">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Milk className="h-4 w-4" />
          </div>
          Maldhari
        </Link>
      </div>
    </header>

    <main className="container flex-1 px-4 py-10 sm:py-14 max-w-3xl">
      <h1 className="font-heading text-3xl sm:text-4xl font-bold mb-2">{title}</h1>
      <p className="text-sm text-muted-foreground mb-8">Last updated: {lastUpdated}</p>
      <article className="prose prose-neutral dark:prose-invert max-w-none space-y-6 text-foreground [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-8 [&_h2]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1 [&_p]:text-muted-foreground [&_p]:leading-relaxed">
        {children}
      </article>
    </main>

    <MarketingFooter />
  </div>
);

export default LegalPageShell;
