import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import ResumeAnalysis from "@/pages/resume-analysis";
import JobAnalysis from "@/pages/job-analysis";
import ContractAnalysis from "@/pages/contract-analysis";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={ResumeAnalysis} />
      <Route path="/resume-analysis" component={ResumeAnalysis} />
      <Route path="/job-analysis" component={JobAnalysis} />
      <Route path="/contract-analysis" component={ContractAnalysis} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
