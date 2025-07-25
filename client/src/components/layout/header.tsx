import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { FileText, Briefcase, ScrollText, Smartphone, Edit, Phone, Search } from "lucide-react";

export function Header() {
  const [location] = useLocation();

  const navItems = [
    { href: "/resume-analysis", label: "Resume Analysis", icon: FileText },
    { href: "/job-analysis", label: "Job Analysis", icon: Briefcase },
    { href: "/job-listings", label: "Job Listings", icon: Search },
    { href: "/contract-analysis", label: "Contract Analysis", icon: ScrollText },
    { href: "/contract-pdf-editor", label: "PDF Editor", icon: Edit },
    { href: "/mobile-preview", label: "Mobile Preview", icon: Smartphone },
    { href: "/mobile-preview-2", label: "Mobile Flow", icon: Phone },
  ];

  return (
    <header className="border-b bg-background">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold">RedThread</span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map(({ href, label, icon: Icon }) => (
              <Button
                key={href}
                variant={location === href ? "default" : "ghost"}
                asChild
              >
                <Link href={href} className="flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              </Button>
            ))}
          </nav>
          
          {/* Mobile menu - simplified for now */}
          <div className="md:hidden">
            <Button variant="ghost" size="sm">
              Menu
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}