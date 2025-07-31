import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout/layout";
import ResumeAnalysis from "@/pages/resume-analysis";
import JobAnalysis from "@/pages/job-analysis";
import JobListings from "@/pages/job-listings";
import ContractAnalysis from "@/pages/contract-analysis";
import ContractPDFEditor from "@/pages/contract-pdf-editor";
import AdminPage from "@/pages/admin";
import ResumeBuilder from "@/pages/resume-builder";
import ResumeRanking from "@/pages/resume-ranking";
import ONetExplorer from "@/pages/onet-explorer";
import ONetResearch from "@/pages/onet-research";
import MobilePreview from "@/pages/mobile-preview";
import MobilePreview2 from "@/pages/mobile-preview-2";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/mobile-preview" component={MobilePreview} />
      <Route path="/mobile-preview-2" component={MobilePreview2} />
      <Route>
        <Layout>
          <Switch>
            <Route path="/" component={ResumeAnalysis} />
            <Route path="/resume-analysis" component={ResumeAnalysis} />
            <Route path="/job-analysis" component={JobAnalysis} />
            <Route path="/job-listings" component={JobListings} />
            <Route path="/contract-analysis" component={ContractAnalysis} />
            <Route path="/contract-pdf-editor" component={ContractPDFEditor} />
            <Route path="/admin" component={AdminPage} />
            <Route path="/resume-builder" component={ResumeBuilder} />
            <Route path="/resume-ranking" component={ResumeRanking} />
            <Route path="/onet-explorer" component={ONetExplorer} />
            <Route path="/onet-research" component={ONetResearch} />
            <Route component={NotFound} />
          </Switch>
        </Layout>
      </Route>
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
