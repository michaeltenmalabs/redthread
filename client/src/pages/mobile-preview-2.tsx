import React, { useState } from 'react';

type DashboardView = 'overview' | 'resume-editor' | 'rebranding' | 'spam-filter' | 'cover-letters';

export default function MobilePreview2() {
  const [currentView, setCurrentView] = useState<DashboardView>('overview');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-8">
          <div className="flex items-center justify-between mb-6">
            <a href="/" className="text-blue-600 hover:text-blue-800 font-medium">
              ← Back to RedThread
            </a>
            <span></span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            RedThread Personalized Dashboard
          </h1>
          <p className="text-gray-600 mb-6">
            Your AI career intelligence platform - integrated and personalized
          </p>
          
          {/* View Navigation */}
          <div className="flex justify-center gap-2 mb-8 flex-wrap">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'resume-editor', label: 'Resume Editor' },
              { id: 'rebranding', label: 'Job Rebranding' },
              { id: 'spam-filter', label: 'ATS Filter' },
              { id: 'cover-letters', label: 'Cover Letters' }
            ].map((view) => (
              <button
                key={view.id}
                onClick={() => setCurrentView(view.id as DashboardView)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  currentView === view.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {view.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Frame */}
        <div className="flex justify-center">
          <div className="bg-black rounded-[3rem] p-2 shadow-2xl">
            <div className="bg-white rounded-[2.5rem] w-[375px] h-[812px] overflow-hidden relative">
              {currentView === 'overview' && <OverviewDashboard setView={setCurrentView} />}
              {currentView === 'resume-editor' && <ResumeEditor />}
              {currentView === 'rebranding' && <JobRebranding />}
              {currentView === 'spam-filter' && <SpamFilterAnalysis />}
              {currentView === 'cover-letters' && <CoverLetterGenerator />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewDashboard({ setView }: { setView: (view: DashboardView) => void }) {
  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <div className="px-6 pt-16 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Welcome back, Sarah</h1>
            <p className="text-sm text-gray-600">Your career intelligence dashboard</p>
          </div>
          <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-bold">SJ</span>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="px-6 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-3">Your Career Progress</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">87%</div>
              <div className="text-xs text-gray-600">ATS Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">12</div>
              <div className="text-xs text-gray-600">Applications</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">5</div>
              <div className="text-xs text-gray-600">Interviews</div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Cards */}
      <div className="flex-1 px-6 overflow-y-auto">
        <div className="space-y-4">
          <ActionCard
            title="Resume Editor"
            subtitle="AI-powered improvements ready"
            icon="📝"
            status="3 suggestions"
            statusColor="bg-orange-100 text-orange-700"
            onClick={() => setView('resume-editor')}
          />
          
          <ActionCard
            title="Job Rebranding"
            subtitle="Customize for Product Manager role"
            icon="🎯"
            status="New opportunity"
            statusColor="bg-blue-100 text-blue-700"
            onClick={() => setView('rebranding')}
          />
          
          <ActionCard
            title="ATS Filter Analysis"
            subtitle="Why your resume gets filtered"
            icon="🔍"
            status="Critical issues"
            statusColor="bg-red-100 text-red-700"
            onClick={() => setView('spam-filter')}
          />
          
          <ActionCard
            title="Cover Letter Generator"
            subtitle="Personalized for each application"
            icon="✍️"
            status="Ready to create"
            statusColor="bg-green-100 text-green-700"
            onClick={() => setView('cover-letters')}
          />
        </div>

        {/* Recent Activity */}
        <div className="mt-6 mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Recent Activity</h3>
          <div className="space-y-3">
            <ActivityItem
              action="Applied to Google"
              detail="Product Manager - Search"
              time="2 hours ago"
              status="pending"
            />
            <ActivityItem
              action="Resume updated"
              detail="Added machine learning projects"
              time="1 day ago"
              status="completed"
            />
            <ActivityItem
              action="Cover letter generated"
              detail="Microsoft Senior PM role"
              time="2 days ago"
              status="completed"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ResumeEditor() {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">AI Resume Editor</h2>
        <p className="text-sm text-gray-600">Live improvements as you type</p>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {/* Live Score */}
        <div className="px-6 py-4 bg-blue-50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">ATS Compatibility</span>
            <span className="text-2xl font-bold text-blue-600">87%</span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
            <div className="bg-blue-600 h-2 rounded-full" style={{width: '87%'}}></div>
          </div>
        </div>

        {/* Suggestions */}
        <div className="p-6">
          <h3 className="font-semibold text-gray-900 mb-4">AI Suggestions</h3>
          <div className="space-y-4">
            <SuggestionCard
              type="Critical"
              title="Add quantified achievements"
              description="Your current bullet points lack metrics. Add numbers to show impact."
              example="Before: 'Managed team projects'\nAfter: 'Led 5-person team to deliver 3 projects, increasing efficiency by 40%'"
              color="red"
            />
            <SuggestionCard
              type="Important"
              title="Include relevant keywords"
              description="Missing 'machine learning' and 'data analysis' for PM roles"
              example="Add: 'Utilized machine learning insights to drive product decisions'"
              color="orange"
            />
            <SuggestionCard
              type="Enhancement"
              title="Strengthen action verbs"
              description="Replace weak verbs with powerful alternatives"
              example="Change 'Helped with' → 'Orchestrated', 'Worked on' → 'Spearheaded'"
              color="blue"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function JobRebranding() {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Job Rebranding</h2>
        <p className="text-sm text-gray-600">Customize your profile for specific roles</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        {/* Target Job */}
        <div className="bg-blue-50 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-gray-900 mb-2">Target Role</h3>
          <div className="text-sm">
            <div className="font-medium">Senior Product Manager</div>
            <div className="text-gray-600">Google • Mountain View, CA</div>
          </div>
        </div>

        {/* Rebranding Strategy */}
        <div className="space-y-4">
          <RebrandingSection
            title="Skills Emphasis"
            items={[
              "Highlight machine learning experience",
              "Emphasize user research background", 
              "Feature cross-functional leadership"
            ]}
            color="blue"
          />
          
          <RebrandingSection
            title="Experience Reframing"
            items={[
              "Position startup experience as 'zero-to-one' expertise",
              "Frame consulting work as 'stakeholder management'",
              "Highlight technical collaboration with engineers"
            ]}
            color="green"
          />
          
          <RebrandingSection
            title="Keywords to Add"
            items={[
              "Product-market fit, user acquisition",
              "Data-driven decision making",
              "Agile development, sprint planning"
            ]}
            color="purple"
          />
        </div>

        {/* Generated Assets */}
        <div className="mt-6">
          <h3 className="font-semibold text-gray-900 mb-3">Generated Assets</h3>
          <div className="space-y-3">
            <AssetCard title="Customized Resume" status="Ready" />
            <AssetCard title="Cover Letter" status="Ready" />
            <AssetCard title="LinkedIn Summary" status="In progress" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SpamFilterAnalysis() {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">ATS Filter Analysis</h2>
        <p className="text-sm text-gray-600">Why your resume gets caught in filters</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        {/* Overall Score */}
        <div className="bg-red-50 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold text-gray-900">Filter Risk Score</h3>
            <span className="text-2xl font-bold text-red-600">High</span>
          </div>
          <p className="text-sm text-gray-600">Your resume has a 70% chance of being filtered out</p>
        </div>

        {/* Issues */}
        <div className="space-y-4">
          <FilterIssue
            severity="Critical"
            title="Format Problems"
            description="Tables and graphics confuse ATS systems"
            impact="Auto-rejection by 85% of systems"
            solution="Convert to plain text format"
            color="red"
          />
          
          <FilterIssue
            severity="High"
            title="Missing Keywords"
            description="Only 3 of 15 required keywords detected"
            impact="Ranked bottom 20% of candidates"
            solution="Add industry-specific terms naturally"
            color="orange"
          />
          
          <FilterIssue
            severity="Medium"
            title="File Format"
            description="PDF may not parse correctly"
            impact="Content may be scrambled"
            solution="Also provide .docx version"
            color="yellow"
          />
        </div>

        {/* Quick Fix */}
        <div className="mt-6 bg-green-50 rounded-xl p-4">
          <h3 className="font-semibold text-green-800 mb-2">Quick Fix Available</h3>
          <p className="text-sm text-green-700 mb-3">
            We can automatically optimize your resume for ATS systems
          </p>
          <button className="w-full bg-green-600 text-white py-2 rounded-lg text-sm font-medium">
            Auto-Optimize Resume
          </button>
        </div>
      </div>
    </div>
  );
}

function CoverLetterGenerator() {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Cover Letter AI</h2>
        <p className="text-sm text-gray-600">Personalized for each opportunity</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        {/* Job Selection */}
        <div className="bg-blue-50 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Select Job to Target</h3>
          <div className="space-y-2">
            <JobOption 
              company="Google" 
              role="Senior Product Manager" 
              match="92% match"
              isSelected={true}
            />
            <JobOption 
              company="Microsoft" 
              role="Principal PM" 
              match="87% match"
              isSelected={false}
            />
          </div>
        </div>

        {/* Generated Letter Preview */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">AI-Generated Letter</h3>
          <div className="bg-gray-50 rounded-lg p-4 text-xs">
            <p className="mb-2 font-medium">Dear Hiring Manager,</p>
            <p className="mb-2">
              I'm excited to apply for the Senior Product Manager role at Google. With my background in machine learning product development and proven track record of launching consumer-facing features to millions of users, I'm uniquely positioned to drive product excellence at Google.
            </p>
            <p className="mb-2">
              At my current role, I led the development of an ML-powered recommendation system that increased user engagement by 40%. This experience directly aligns with Google's focus on leveraging AI to improve user experiences...
            </p>
            <p className="text-gray-500">[Continue reading...]</p>
          </div>
        </div>

        {/* Personalization Options */}
        <div className="space-y-4">
          <PersonalizationOption
            title="Tone"
            options={["Professional", "Enthusiastic", "Technical"]}
            selected="Professional"
          />
          <PersonalizationOption
            title="Focus"
            options={["Technical Skills", "Leadership", "Results"]}
            selected="Results"
          />
          <PersonalizationOption
            title="Length"
            options={["Concise", "Standard", "Detailed"]}
            selected="Standard"
          />
        </div>

        <button className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium mt-6">
          Generate Final Letter
        </button>
      </div>
    </div>
  );
}

// Helper Components
function ActionCard({ title, subtitle, icon, status, statusColor, onClick }: {
  title: string;
  subtitle: string;
  icon: string;
  status: string;
  statusColor: string;
  onClick: () => void;
}) {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start">
          <span className="text-2xl mr-3">{icon}</span>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
            <p className="text-gray-600 text-xs">{subtitle}</p>
          </div>
        </div>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor}`}>
          {status}
        </span>
      </div>
    </div>
  );
}

function ActivityItem({ action, detail, time, status }: {
  action: string;
  detail: string;
  time: string;
  status: 'pending' | 'completed';
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <div className={`w-2 h-2 rounded-full mr-3 ${
          status === 'completed' ? 'bg-green-500' : 'bg-orange-500'
        }`}></div>
        <div>
          <div className="text-sm font-medium text-gray-900">{action}</div>
          <div className="text-xs text-gray-600">{detail}</div>
        </div>
      </div>
      <span className="text-xs text-gray-500">{time}</span>
    </div>
  );
}

function SuggestionCard({ type, title, description, example, color }: {
  type: string;
  title: string;
  description: string;
  example: string;
  color: 'red' | 'orange' | 'blue';
}) {
  const colorClasses = {
    red: 'border-red-200 bg-red-50',
    orange: 'border-orange-200 bg-orange-50',
    blue: 'border-blue-200 bg-blue-50'
  };

  return (
    <div className={`border rounded-lg p-4 ${colorClasses[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-900">{title}</span>
        <span className="text-xs px-2 py-1 bg-white rounded-full">{type}</span>
      </div>
      <p className="text-xs text-gray-700 mb-3">{description}</p>
      <div className="bg-white rounded p-2">
        <p className="text-xs text-gray-600 whitespace-pre-line">{example}</p>
      </div>
    </div>
  );
}

function RebrandingSection({ title, items, color }: {
  title: string;
  items: string[];
  color: 'blue' | 'green' | 'purple';
}) {
  const colorClasses = {
    blue: 'border-blue-200',
    green: 'border-green-200',
    purple: 'border-purple-200'
  };

  return (
    <div className={`border rounded-lg p-4 ${colorClasses[color]}`}>
      <h4 className="font-semibold text-gray-900 mb-2 text-sm">{title}</h4>
      <ul className="space-y-1">
        {items.map((item, index) => (
          <li key={index} className="text-xs text-gray-700 flex items-start">
            <span className="text-green-500 mr-2">•</span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function AssetCard({ title, status }: { title: string; status: string }) {
  return (
    <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
      <span className="text-sm font-medium text-gray-900">{title}</span>
      <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full">{status}</span>
    </div>
  );
}

function FilterIssue({ severity, title, description, impact, solution, color }: {
  severity: string;
  title: string;
  description: string;
  impact: string;
  solution: string;
  color: 'red' | 'orange' | 'yellow';
}) {
  const colorClasses = {
    red: 'border-red-200 bg-red-50',
    orange: 'border-orange-200 bg-orange-50',
    yellow: 'border-yellow-200 bg-yellow-50'
  };

  return (
    <div className={`border rounded-lg p-4 ${colorClasses[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-900">{title}</span>
        <span className="text-xs px-2 py-1 bg-white rounded-full">{severity}</span>
      </div>
      <p className="text-xs text-gray-700 mb-2">{description}</p>
      <p className="text-xs text-gray-600 mb-2"><strong>Impact:</strong> {impact}</p>
      <p className="text-xs text-gray-600"><strong>Solution:</strong> {solution}</p>
    </div>
  );
}

function JobOption({ company, role, match, isSelected }: {
  company: string;
  role: string;
  match: string;
  isSelected: boolean;
}) {
  return (
    <div className={`p-3 rounded-lg cursor-pointer ${
      isSelected ? 'bg-blue-100 border-2 border-blue-300' : 'bg-white border border-gray-200'
    }`}>
      <div className="flex items-center justify-between">
        <div>
          <div className="font-medium text-sm">{company}</div>
          <div className="text-xs text-gray-600">{role}</div>
        </div>
        <span className="text-xs font-medium text-green-600">{match}</span>
      </div>
    </div>
  );
}

function PersonalizationOption({ title, options, selected }: {
  title: string;
  options: string[];
  selected: string;
}) {
  return (
    <div>
      <h4 className="font-medium text-gray-900 mb-2 text-sm">{title}</h4>
      <div className="flex gap-2">
        {options.map((option) => (
          <button
            key={option}
            className={`px-3 py-1 rounded-full text-xs ${
              option === selected
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}