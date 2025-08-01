import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileText, Briefcase, ScrollText, Smartphone, Edit, Phone, Search, Menu, Settings, Wand2, BarChart3, ChevronDown } from "lucide-react";

export function Header() {
  const [location] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const menuCategories = {
    Features: [
      { href: "/resume-analysis", label: "Resume Analysis", icon: FileText },
      { href: "/resume-builder", label: "Resume Builder", icon: Wand2 },
      { href: "/job-analysis", label: "Job Analysis", icon: Briefcase },
      { href: "/job-listings", label: "Job Listings", icon: Search },
      { href: "/contract-analysis", label: "Contract Analysis", icon: ScrollText },
    ],
    Experimental: [
      { href: "/contract-pdf-editor", label: "PDF Editor", icon: Edit },
      { href: "/admin", label: "ML Admin", icon: Settings },
      { href: "/resume-ranking", label: "Resume Rankings", icon: BarChart3 },
      { href: "/ats-keywords-test", label: "ATS Keywords Test", icon: Search },
    ],
    Mobile: [
      { href: "/mobile-preview", label: "Mobile Preview", icon: Smartphone },
      { href: "/mobile-preview-2", label: "Mobile Flow", icon: Phone },
    ],
  };

  const allNavItems = Object.values(menuCategories).flat();

  return (
    <header className="border-b bg-background">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl font-bold">RedThread</span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-2">
            {Object.entries(menuCategories).map(([categoryName, items]) => {
              const isAnyItemActive = items.some(item => location === item.href);
              
              return (
                <DropdownMenu key={categoryName}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant={isAnyItemActive ? "default" : "ghost"}
                      className="flex items-center gap-1"
                    >
                      {categoryName}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {items.map(({ href, label, icon: Icon }) => (
                      <DropdownMenuItem key={href} asChild>
                        <Link href={href} className="flex items-center gap-2 w-full">
                          <Icon className="h-4 w-4" />
                          {label}
                        </Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              );
            })}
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
                  {Object.entries(menuCategories).map(([categoryName, items]) => (
                    <div key={categoryName} className="space-y-2">
                      <div className="text-sm font-medium text-muted-foreground px-2">
                        {categoryName}
                      </div>
                      {items.map(({ href, label, icon: Icon }) => (
                        <Button
                          key={href}
                          variant={location === href ? "default" : "ghost"}
                          asChild
                          className="justify-start w-full"
                          onClick={() => setIsOpen(false)}
                        >
                          <Link href={href} className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {label}
                          </Link>
                        </Button>
                      ))}
                    </div>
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