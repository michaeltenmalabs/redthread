import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { FileText, Briefcase, ScrollText, Smartphone, Edit, Phone, Search, Menu, Settings, Wand2, BarChart3, Database } from "lucide-react";

export function Header() {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const navItems = [
    { href: "/resume-analysis", label: "Resume Analysis", icon: FileText },
    { href: "/resume-builder", label: "Resume Builder", icon: Wand2 },
    { href: "/job-analysis", label: "Job Analysis", icon: Briefcase },
    { href: "/job-listings", label: "Job Listings", icon: Search },
    { href: "/contract-analysis", label: "Contract Analysis", icon: ScrollText },
    { href: "/contract-pdf-editor", label: "PDF Editor", icon: Edit },
    { href: "/admin", label: "ML Admin", icon: Settings },
    { href: "/resume-ranking", label: "Resume Rankings", icon: BarChart3 },
    { href: "/onet-explorer", label: "O*NET Explorer", icon: Database },
    { href: "/onet-research", label: "O*NET Research", icon: Search },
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
          
          {/* Mobile menu */}
          <div className="md:hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="sm">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px]">
                <div className="flex flex-col gap-4 mt-8">
                  <div className="text-lg font-bold mb-4">RedThread</div>
                  {navItems.map(({ href, label, icon: Icon }) => (
                    <Button
                      key={href}
                      variant={location === href ? "default" : "ghost"}
                      asChild
                      className="justify-start"
                      onClick={() => setIsOpen(false)}
                    >
                      <Link href={href} className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        {label}
                      </Link>
                    </Button>
                  ))}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}