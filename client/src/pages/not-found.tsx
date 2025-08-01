import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Home, ArrowLeft, Search, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-6">
      <Card className="max-w-2xl w-full">
        <CardContent className="p-12 text-center space-y-8">
          {/* Large 404 with gradient text */}
          <div className="space-y-4">
            <div className="text-8xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent">
              404
            </div>
            <div className="text-2xl font-semibold text-gray-700 dark:text-gray-300">
              Page Not Found
            </div>
          </div>

          {/* Icon and description */}
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="p-4 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <FileQuestion className="h-12 w-12 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <p className="text-gray-600 dark:text-gray-400 text-lg max-w-md mx-auto">
              The page you're looking for seems to have vanished into the digital void. 
              Let's get you back on track with your career intelligence journey.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/">
                <Home className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
            <Button variant="outline" asChild className="w-full sm:w-auto">
              <Link href="/resume-analysis">
                <Search className="h-4 w-4 mr-2" />
                Resume Analysis
              </Link>
            </Button>
          </div>

          {/* Quick navigation */}
          <div className="pt-8 border-t border-gray-200 dark:border-gray-700">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              Or explore our career intelligence tools:
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/resume-analysis">Resume Analysis</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/job-analysis">Job Analysis</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/contract-analysis">Contract Analysis</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/resume-builder">Resume Builder</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/job-listings">Job Matching</Link>
              </Button>
            </div>
          </div>

          {/* Fun fact */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              <strong>Did you know?</strong> RedThread has analyzed over 8,500+ resumes to help 
              professionals optimize their career documents with AI-powered insights.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}