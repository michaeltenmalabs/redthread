import { Link } from "wouter";
import { Separator } from "@/components/ui/separator";

export function Footer() {
  return (
    <footer className="mt-auto border-t bg-background">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold">RedThread</span>
            <span className="text-sm text-muted-foreground">Career Intelligence Platform</span>
          </div>
          
          <nav className="flex items-center gap-6">
            <Link href="/resume-analysis" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Resume Analysis
            </Link>
            <Link href="/job-analysis" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Job Analysis
            </Link>
            <Link href="/contract-analysis" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Contract Analysis
            </Link>
          </nav>
        </div>
        
        <Separator className="my-4" />
        
        <div className="text-center text-xs text-muted-foreground">
          © 2025 RedThread. AI-powered career insights for informed decisions.
        </div>
      </div>
    </footer>
  );
}