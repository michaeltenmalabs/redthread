import React, { useState } from 'react';

type FlowStep = 'upload' | 'feedback' | 'rebrand-setup' | 'rebrand-options' | 'pdf-edit' | 'letter-generator' | 'job-manager';

export default function MobilePreview2() {
  const [currentStep, setCurrentStep] = useState<FlowStep>('upload');
  const [savedJobs, setSavedJobs] = useState([
    { id: 1, company: 'Google', role: 'Senior Product Manager', saved: true },
    { id: 2, company: 'Microsoft', role: 'Principal PM', saved: true }
  ]);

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
            RedThread Complete Flow
          </h1>
          <p className="text-gray-600 mb-6">
            The complete career intelligence workflow
          </p>
          
          {/* Flow Navigation */}
          <div className="flex justify-center gap-1 mb-8 flex-wrap">
            {[
              { id: 'upload', label: '1. Upload' },
              { id: 'feedback', label: '2. Feedback' },
              { id: 'rebrand-setup', label: '3. Rebrand' },
              { id: 'rebrand-options', label: '4. Options' },
              { id: 'pdf-edit', label: '5. PDF Edit' },
              { id: 'letter-generator', label: '6. Letters' },
              { id: 'job-manager', label: '7. Jobs' }
            ].map((step) => (
              <button
                key={step.id}
                onClick={() => setCurrentStep(step.id as FlowStep)}
                className={`px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                  currentStep === step.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {step.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Frame */}
        <div className="flex justify-center">
          <div className="bg-black rounded-[3rem] p-2 shadow-2xl">
            <div className="bg-white rounded-[2.5rem] w-[375px] h-[812px] overflow-hidden relative">
              {currentStep === 'upload' && <UploadStep setStep={setCurrentStep} />}
              {currentStep === 'feedback' && <FeedbackStep setStep={setCurrentStep} />}
              {currentStep === 'rebrand-setup' && <RebrandSetup setStep={setCurrentStep} />}
              {currentStep === 'rebrand-options' && <RebrandOptions setStep={setCurrentStep} />}
              {currentStep === 'pdf-edit' && <PDFEditStep setStep={setCurrentStep} />}
              {currentStep === 'letter-generator' && <LetterGenerator setStep={setCurrentStep} savedJobs={savedJobs} />}
              {currentStep === 'job-manager' && <JobManager savedJobs={savedJobs} setSavedJobs={setSavedJobs} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Step 1: Upload Resume
function UploadStep({ setStep }: { setStep: (step: FlowStep) => void }) {
  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="px-6 pt-16 pb-6">
        <h1 className="text-xl font-bold text-gray-900 mb-2">Upload Your Resume</h1>
        <p className="text-sm text-gray-600">Let's start with your current resume for AI analysis</p>
      </div>

      <div className="flex-1 px-6 flex flex-col justify-center">
        <div className="bg-white rounded-xl p-6 shadow-sm mb-6">
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <div className="text-4xl mb-4">📄</div>
            <h3 className="font-semibold text-gray-900 mb-2">Drop your resume here</h3>
            <p className="text-sm text-gray-600 mb-4">PDF, DOCX, or TXT format</p>
            <button className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium">
              Choose File
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-3">What happens next?</h3>
          <div className="space-y-2">
            <div className="flex items-center text-sm text-gray-700">
              <span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 text-xs">1</span>
              AI analyzes your resume for strengths & weaknesses
            </div>
            <div className="flex items-center text-sm text-gray-700">
              <span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 text-xs">2</span>
              Get personalized feedback and ATS score
            </div>
            <div className="flex items-center text-sm text-gray-700">
              <span className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center mr-3 text-xs">3</span>
              Rebrand for specific job opportunities
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button 
          onClick={() => setStep('feedback')}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
        >
          Analyze Resume
        </button>
      </div>
    </div>
  );
}

// Step 2: AI Feedback
function FeedbackStep({ setStep }: { setStep: (step: FlowStep) => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">AI Analysis Complete</h2>
        <p className="text-sm text-gray-600">Here's what we found in your resume</p>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {/* Overall Score */}
        <div className="px-6 py-4 bg-blue-50">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Overall Resume Score</span>
            <span className="text-2xl font-bold text-blue-600">7.2/10</span>
          </div>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
            <div className="bg-blue-600 h-2 rounded-full" style={{width: '72%'}}></div>
          </div>
        </div>

        {/* Detailed Scores */}
        <div className="p-6">
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-green-50 rounded-lg p-3">
              <div className="text-2xl font-bold text-green-600">87%</div>
              <div className="text-xs text-gray-600">ATS Compatible</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-3">
              <div className="text-2xl font-bold text-orange-600">6.5/10</div>
              <div className="text-xs text-gray-600">Impact Score</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-3">
              <div className="text-2xl font-bold text-purple-600">65%</div>
              <div className="text-xs text-gray-600">Keyword Match</div>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <div className="text-2xl font-bold text-red-600">4</div>
              <div className="text-xs text-gray-600">Critical Issues</div>
            </div>
          </div>

          <h3 className="font-semibold text-gray-900 mb-4">Key Findings</h3>
          <div className="space-y-3">
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="text-sm font-medium text-green-800">✓ Strong Technical Skills</div>
              <div className="text-xs text-green-700">Good coverage of relevant technologies</div>
            </div>
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
              <div className="text-sm font-medium text-orange-800">⚠ Missing Quantified Results</div>
              <div className="text-xs text-orange-700">Only 2 of 8 bullet points have numbers</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <div className="text-sm font-medium text-red-800">✗ Weak Action Verbs</div>
              <div className="text-xs text-red-700">Using "responsible for" instead of impact verbs</div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button 
          onClick={() => setStep('rebrand-setup')}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
        >
          Start Job Rebranding
        </button>
      </div>
    </div>
  );
}

// Step 3: Rebrand Setup
function RebrandSetup({ setStep }: { setStep: (step: FlowStep) => void }) {
  const [selectedTab, setSelectedTab] = useState<'submit' | 'browse' | 'templates'>('browse');
  const [selectedJob, setSelectedJob] = useState<number | null>(1);

  const onlineJobs = [
    {
      id: 1,
      company: 'Google',
      role: 'Senior Product Manager',
      location: 'Mountain View, CA',
      salary: '$180k - $250k',
      posted: '2 days ago',
      match: 94,
      shouldApply: 'Strong Match',
      resumeStrength: 'Excellent',
      tags: ['Big Tech', 'Growth', 'AI/ML']
    },
    {
      id: 2,
      company: 'Microsoft',
      role: 'Principal Product Manager',
      location: 'Seattle, WA',
      salary: '$200k - $280k',
      posted: '1 day ago',
      match: 89,
      shouldApply: 'Strong Match',
      resumeStrength: 'Very Good',
      tags: ['Enterprise', 'Cloud', 'Leadership']
    },
    {
      id: 3,
      company: 'Airbnb',
      role: 'Product Manager II',
      location: 'San Francisco, CA',
      salary: '$160k - $220k',
      posted: '3 days ago',
      match: 82,
      shouldApply: 'Good Match',
      resumeStrength: 'Good',
      tags: ['Marketplace', 'Growth', 'Consumer']
    },
    {
      id: 4,
      company: 'Stripe',
      role: 'Senior Product Manager',
      location: 'San Francisco, CA',
      salary: '$170k - $240k',
      posted: '4 days ago',
      match: 78,
      shouldApply: 'Consider',
      resumeStrength: 'Decent',
      tags: ['Fintech', 'API', 'B2B']
    },
    {
      id: 5,
      company: 'Notion',
      role: 'Product Manager',
      location: 'San Francisco, CA',
      salary: '$140k - $190k',
      posted: '1 week ago',
      match: 71,
      shouldApply: 'Maybe',
      resumeStrength: 'Needs Work',
      tags: ['Productivity', 'Startup', 'B2B']
    }
  ];

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Rebrand for Jobs</h2>
        <p className="text-sm text-gray-600">Find jobs or submit your own</p>
      </div>
      
      {/* Tab Navigation */}
      <div className="px-6 py-3 border-b">
        <div className="flex space-x-1">
          <button
            onClick={() => setSelectedTab('browse')}
            className={`px-3 py-1 rounded-lg text-xs font-medium ${
              selectedTab === 'browse' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Browse Jobs
          </button>
          <button
            onClick={() => setSelectedTab('submit')}
            className={`px-3 py-1 rounded-lg text-xs font-medium ${
              selectedTab === 'submit' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Submit Job
          </button>
          <button
            onClick={() => setSelectedTab('templates')}
            className={`px-3 py-1 rounded-lg text-xs font-medium ${
              selectedTab === 'templates' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Templates
          </button>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        {selectedTab === 'browse' && (
          <div className="space-y-4">
            {onlineJobs.map((job) => (
              <div 
                key={job.id}
                onClick={() => setSelectedJob(job.id)}
                className={`border rounded-xl p-4 cursor-pointer transition-all ${
                  selectedJob === job.id 
                    ? 'border-blue-300 bg-blue-50' 
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <div className="font-semibold text-sm">{job.company}</div>
                    <div className="text-xs text-gray-600">{job.role}</div>
                    <div className="text-xs text-gray-500">{job.location} • {job.posted}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-medium text-green-600">{job.match}% match</div>
                    <div className="text-xs text-gray-600">{job.salary}</div>
                  </div>
                </div>
                
                <div className="flex gap-1 mb-2">
                  {job.tags.map((tag) => (
                    <span key={tag} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-gray-600">Should I apply? </span>
                    <span className={`font-medium ${
                      job.shouldApply === 'Strong Match' ? 'text-green-600' :
                      job.shouldApply === 'Good Match' ? 'text-blue-600' :
                      job.shouldApply === 'Consider' ? 'text-orange-600' :
                      'text-gray-600'
                    }`}>
                      {job.shouldApply}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Resume strength: </span>
                    <span className={`font-medium ${
                      job.resumeStrength === 'Excellent' ? 'text-green-600' :
                      job.resumeStrength === 'Very Good' ? 'text-green-600' :
                      job.resumeStrength === 'Good' ? 'text-blue-600' :
                      job.resumeStrength === 'Decent' ? 'text-orange-600' :
                      'text-red-600'
                    }`}>
                      {job.resumeStrength}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedTab === 'submit' && (
          <div className="space-y-6">
            <div className="bg-blue-50 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Submit Job Posting</h3>
              <textarea 
                className="w-full h-32 p-3 border border-gray-300 rounded-lg text-sm resize-none"
                placeholder="Paste the job posting here..."
              />
              <button className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium mt-3">
                Analyze Job Post
              </button>
            </div>
          </div>
        )}

        {selectedTab === 'templates' && (
          <div className="space-y-3">
            <div className="border border-gray-200 rounded-lg p-4 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">Product Manager</div>
                  <div className="text-xs text-gray-600">Tech companies, growth focus</div>
                </div>
                <div className="text-blue-600">→</div>
              </div>
            </div>
            <div className="border border-gray-200 rounded-lg p-4 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">Software Engineer</div>
                  <div className="text-xs text-gray-600">Full-stack, startup environment</div>
                </div>
                <div className="text-blue-600">→</div>
              </div>
            </div>
            <div className="border border-gray-200 rounded-lg p-4 cursor-pointer hover:bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">Data Scientist</div>
                  <div className="text-xs text-gray-600">ML focus, enterprise</div>
                </div>
                <div className="text-blue-600">→</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="px-6 pb-6">
        <button 
          onClick={() => setStep('rebrand-options')}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
          disabled={selectedTab === 'browse' && !selectedJob}
        >
          {selectedTab === 'browse' ? 'Continue with Selected Job' : 'Continue with Product Manager'}
        </button>
      </div>
    </div>
  );
}

// Step 4: Rebrand Options
function RebrandOptions({ setStep }: { setStep: (step: FlowStep) => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Rebranding Options</h2>
        <p className="text-sm text-gray-600">Customize your approach</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Job Details */}
          <div className="bg-blue-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Target Role</h3>
            <div className="text-sm">
              <div className="font-medium">Senior Product Manager</div>
              <div className="text-gray-600">Google • Mountain View, CA</div>
            </div>
          </div>

          {/* Style Options */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Resume Style</h3>
            <div className="space-y-2">
              <div className="border-2 border-blue-300 bg-blue-50 rounded-lg p-3">
                <div className="font-medium text-sm">Technical Focus</div>
                <div className="text-xs text-gray-600">Emphasize technical skills and engineering collaboration</div>
              </div>
              <div className="border border-gray-200 rounded-lg p-3">
                <div className="font-medium text-sm">Business Impact</div>
                <div className="text-xs text-gray-600">Highlight metrics and business outcomes</div>
              </div>
              <div className="border border-gray-200 rounded-lg p-3">
                <div className="font-medium text-sm">Leadership</div>
                <div className="text-xs text-gray-600">Focus on team management and strategic thinking</div>
              </div>
            </div>
          </div>

          {/* Industry Context */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Industry Context</h3>
            <div className="space-y-2">
              <div className="border-2 border-green-300 bg-green-50 rounded-lg p-3">
                <div className="font-medium text-sm">Big Tech</div>
                <div className="text-xs text-gray-600">Scale, systems thinking, cross-functional collaboration</div>
              </div>
              <div className="border border-gray-200 rounded-lg p-3">
                <div className="font-medium text-sm">Startup</div>
                <div className="text-xs text-gray-600">Scrappy, versatile, 0-to-1 products</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button 
          onClick={() => setStep('pdf-edit')}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
        >
          Generate Rebranded Resume
        </button>
      </div>
    </div>
  );
}

// Step 5: PDF Edit View (Actual Resume with Highlights)
function PDFEditStep({ setStep }: { setStep: (step: FlowStep) => void }) {
  const [currentEdit, setCurrentEdit] = useState(0);
  const [editDecisions, setEditDecisions] = useState<Array<'pending' | 'confirmed' | 'reverted' | 'modified'>>([
    'pending', 'pending', 'pending', 'pending'
  ]);
  const [showEditModal, setShowEditModal] = useState(false);
  const [modifyText, setModifyText] = useState('');

  const edits = [
    {
      id: 1,
      type: 'Bullet Point Enhancement',
      original: 'Responsible for managing team projects and ensuring deliverables',
      suggested: 'Led 5-person cross-functional team to deliver 3 major product features, reducing time-to-market by 40%',
      reason: 'Added specific metrics and impact. "Led" is stronger than "responsible for"',
      impact: 'High'
    },
    {
      id: 2,
      type: 'Keyword Addition',
      original: 'Built web applications using modern frameworks',
      suggested: 'Built scalable web applications using React, Node.js, and AWS, serving 50K+ daily active users',
      reason: 'Added specific technologies and scale metrics for ATS optimization',
      impact: 'High'
    },
    {
      id: 3,
      type: 'Action Verb Improvement',
      original: 'Worked on improving system performance',
      suggested: 'Optimized system performance through database indexing and caching, achieving 60% faster load times',
      reason: 'Replaced weak "worked on" with specific action and quantified outcome',
      impact: 'Medium'
    },
    {
      id: 4,
      type: 'Skills Section Update',
      original: 'Programming Languages: JavaScript, Python',
      suggested: 'Programming Languages: JavaScript (ES6+), Python, TypeScript • Frameworks: React, Node.js, Express • Cloud: AWS, Docker',
      reason: 'Expanded with specific versions and added relevant frameworks for PM-tech roles',
      impact: 'Medium'
    }
  ];

  const handleHighlightClick = (editIndex: number) => {
    setCurrentEdit(editIndex);
    setShowEditModal(true);
    setModifyText(edits[editIndex].original);
  };

  const handleDecision = (decision: 'confirmed' | 'reverted' | 'modified') => {
    const newDecisions = [...editDecisions];
    newDecisions[currentEdit] = decision;
    setEditDecisions(newDecisions);
    setShowEditModal(false);
    
    // Auto-advance to next pending edit
    const nextPendingIndex = editDecisions.findIndex((decision, index) => 
      index > currentEdit && decision === 'pending'
    );
    if (nextPendingIndex !== -1) {
      setTimeout(() => {
        setCurrentEdit(nextPendingIndex);
        setShowEditModal(true);
        setModifyText(edits[nextPendingIndex].original);
      }, 500);
    }
  };

  const isComplete = editDecisions.every(decision => decision !== 'pending');
  const currentEditData = edits[currentEdit];

  const renderResumeText = (text: string, editId: number) => {
    const decision = editDecisions[editId - 1];
    const edit = edits[editId - 1];
    
    if (decision === 'confirmed') {
      return <span className="bg-green-100 border border-green-300 rounded px-1">{edit.suggested}</span>;
    } else if (decision === 'reverted') {
      return <span className="bg-red-100 border border-red-300 rounded px-1">{edit.original}</span>;
    } else if (decision === 'modified') {
      return <span className="bg-orange-100 border border-orange-300 rounded px-1">{modifyText}</span>;
    } else {
      return (
        <span 
          className="bg-yellow-200 border-2 border-yellow-400 rounded px-1 cursor-pointer hover:bg-yellow-300 transition-colors"
          onClick={() => handleHighlightClick(editId - 1)}
        >
          {text}
        </span>
      );
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Review Resume Changes</h2>
        <p className="text-sm text-gray-600">Tap highlighted text to review AI suggestions</p>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {/* Resume Document View */}
        <div className="p-6 bg-gray-50">
          <div className="bg-white rounded-lg p-6 shadow-sm border max-w-full">
            {/* Resume Header */}
            <div className="text-center mb-6 pb-4 border-b">
              <h1 className="text-xl font-bold text-gray-900">SARAH JOHNSON</h1>
              <p className="text-sm text-gray-600">Senior Product Manager</p>
              <p className="text-xs text-gray-500">sarah.johnson@email.com • (555) 123-4567 • LinkedIn/sarahjohnson</p>
            </div>

            {/* Experience Section */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3 border-b pb-1">EXPERIENCE</h2>
              
              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">Product Manager</h3>
                    <p className="text-sm text-gray-700">TechCorp Inc.</p>
                  </div>
                  <span className="text-sm text-gray-600">2022 - Present</span>
                </div>
                <ul className="text-sm text-gray-700 space-y-1 ml-4">
                  <li>• {renderResumeText('Responsible for managing team projects and ensuring deliverables', 1)}</li>
                  <li>• {renderResumeText('Built web applications using modern frameworks', 2)}</li>
                  <li>• {renderResumeText('Worked on improving system performance', 3)}</li>
                  <li>• Collaborated with cross-functional teams to define product requirements</li>
                </ul>
              </div>

              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">Junior Product Manager</h3>
                    <p className="text-sm text-gray-700">StartupCo</p>
                  </div>
                  <span className="text-sm text-gray-600">2020 - 2022</span>
                </div>
                <ul className="text-sm text-gray-700 space-y-1 ml-4">
                  <li>• Assisted in product roadmap planning and feature prioritization</li>
                  <li>• Conducted user research and analyzed customer feedback</li>
                  <li>• Supported launch of 3 major product features</li>
                </ul>
              </div>
            </div>

            {/* Skills Section */}
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-3 border-b pb-1">SKILLS</h2>
              <div className="text-sm text-gray-700">
                <p>• {renderResumeText('Programming Languages: JavaScript, Python', 4)}</p>
                <p>• Product Management: Roadmap Planning, User Research, A/B Testing</p>
                <p>• Tools: Figma, Jira, Confluence, Google Analytics</p>
              </div>
            </div>

            {/* Education Section */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-3 border-b pb-1">EDUCATION</h2>
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-gray-900">Bachelor of Science in Computer Science</h3>
                  <p className="text-sm text-gray-700">University of California, Berkeley</p>
                </div>
                <span className="text-sm text-gray-600">2016 - 2020</span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="px-6 py-3 bg-blue-50 border-b">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-900">
              Changes reviewed: {editDecisions.filter(d => d !== 'pending').length}/{edits.length}
            </span>
            <div className="flex space-x-1">
              {edits.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full ${
                    editDecisions[index] === 'confirmed' ? 'bg-green-500' :
                    editDecisions[index] === 'reverted' ? 'bg-red-500' :
                    editDecisions[index] === 'modified' ? 'bg-orange-500' :
                    'bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-end z-50">
          <div className="bg-white rounded-t-2xl w-full max-h-[80%] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">{currentEditData.type}</h3>
                <button 
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm text-gray-700 mb-2">{currentEditData.reason}</p>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                    Impact: {currentEditData.impact}
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-red-800 mb-1">CURRENT</h4>
                    <p className="text-sm text-gray-800">{currentEditData.original}</p>
                  </div>
                  
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-green-800 mb-1">AI SUGGESTION</h4>
                    <p className="text-sm text-gray-800">{currentEditData.suggested}</p>
                  </div>
                  
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-orange-800 mb-2">CUSTOM EDIT</h4>
                    <textarea
                      value={modifyText}
                      onChange={(e) => setModifyText(e.target.value)}
                      className="w-full h-20 p-2 border border-orange-300 rounded text-sm resize-none"
                      placeholder="Write your own version..."
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-6">
                  <button
                    onClick={() => handleDecision('confirmed')}
                    className="bg-green-600 text-white py-3 rounded-lg text-sm font-medium"
                  >
                    ✓ Use AI
                  </button>
                  <button
                    onClick={() => handleDecision('reverted')}
                    className="bg-red-600 text-white py-3 rounded-lg text-sm font-medium"
                  >
                    ✗ Keep Original
                  </button>
                  <button
                    onClick={() => handleDecision('modified')}
                    className="bg-orange-600 text-white py-3 rounded-lg text-sm font-medium"
                  >
                    ✏️ Use Custom
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="px-6 pb-6">
        {isComplete ? (
          <button 
            onClick={() => setStep('letter-generator')}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
          >
            Generate Cover Letters
          </button>
        ) : (
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Tap the highlighted yellow text above to review changes
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Step 6: Letter Generator
function LetterGenerator({ setStep, savedJobs }: { setStep: (step: FlowStep) => void, savedJobs: any[] }) {
  const [selectedJob, setSelectedJob] = useState(savedJobs[0]?.id || null);
  const [newJobPost, setNewJobPost] = useState('');
  const [showNewJobForm, setShowNewJobForm] = useState(false);

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Generate Cover Letters</h2>
        <p className="text-sm text-gray-600">AI-powered personalized letters</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Job Selection */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Select Target Job</h3>
            <div className="space-y-2">
              {savedJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => setSelectedJob(job.id)}
                  className={`p-3 rounded-lg cursor-pointer border-2 ${
                    selectedJob === job.id 
                      ? 'border-blue-300 bg-blue-50' 
                      : 'border-gray-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-sm">{job.company}</div>
                      <div className="text-xs text-gray-600">{job.role}</div>
                    </div>
                    <div className="text-xs text-green-600 font-medium">Saved</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add New Job */}
          <div className="border-t pt-4">
            <button
              onClick={() => setShowNewJobForm(!showNewJobForm)}
              className="w-full border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-blue-300 hover:bg-blue-50"
            >
              <div className="text-blue-600 font-medium">+ Add New Job Posting</div>
            </button>
            
            {showNewJobForm && (
              <div className="mt-4 bg-gray-50 rounded-xl p-4">
                <textarea
                  value={newJobPost}
                  onChange={(e) => setNewJobPost(e.target.value)}
                  className="w-full h-32 p-3 border border-gray-300 rounded-lg text-sm resize-none"
                  placeholder="Paste job posting here..."
                />
                <div className="flex gap-2 mt-3">
                  <button className="flex-1 bg-blue-600 text-white py-2 rounded-lg text-sm font-medium">
                    Save & Use
                  </button>
                  <button 
                    onClick={() => setShowNewJobForm(false)}
                    className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg text-sm font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Letter Preview */}
          {selectedJob && (
            <div className="bg-blue-50 rounded-xl p-4">
              <h3 className="font-semibold text-gray-900 mb-3">Generated Letter Preview</h3>
              <div className="bg-white rounded-lg p-4 text-xs max-h-48 overflow-y-auto">
                <p className="mb-2 font-medium">Dear Hiring Manager,</p>
                <p className="mb-2">
                  I'm excited to apply for the Senior Product Manager role at Google. With my background in 
                  machine learning product development and proven track record of leading cross-functional teams 
                  to deliver scalable solutions, I'm uniquely positioned to drive product excellence at Google.
                </p>
                <p className="mb-2">
                  In my current role, I led a 5-person team to deliver 3 major product features, reducing 
                  time-to-market by 40%. My experience building web applications that serve 50K+ daily active 
                  users directly aligns with Google's focus on scale and user experience...
                </p>
                <p className="text-gray-500">[Generated based on your optimized resume]</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="flex gap-2">
          <button 
            onClick={() => setStep('job-manager')}
            className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-medium"
          >
            Manage Jobs
          </button>
          <button 
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium"
            disabled={!selectedJob}
          >
            Generate Letter
          </button>
        </div>
      </div>
    </div>
  );
}

// Step 7: Job Manager
function JobManager({ savedJobs, setSavedJobs }: { savedJobs: any[], setSavedJobs: (jobs: any[]) => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Job Manager</h2>
        <p className="text-sm text-gray-600">Manage your saved job postings</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-4">
          {savedJobs.map((job) => (
            <div key={job.id} className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="font-medium text-sm">{job.company}</div>
                  <div className="text-xs text-gray-600 mb-2">{job.role}</div>
                  <div className="flex gap-2">
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                      Letter Generated
                    </span>
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                      Resume Optimized
                    </span>
                  </div>
                </div>
                <button className="text-red-600 text-xs hover:text-red-800">
                  Remove
                </button>
              </div>
            </div>
          ))}
          
          {/* Add New Job */}
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center">
            <div className="text-4xl mb-2">📋</div>
            <div className="font-medium text-gray-900 mb-1">Add New Job</div>
            <div className="text-xs text-gray-600 mb-3">Paste job posting to get started</div>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
              Add Job Posting
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <div className="bg-blue-50 rounded-xl p-4">
          <h3 className="font-semibold text-gray-900 mb-2">Quick Stats</h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-blue-600">{savedJobs.length}</div>
              <div className="text-xs text-gray-600">Saved Jobs</div>
            </div>
            <div>
              <div className="text-lg font-bold text-green-600">{savedJobs.length}</div>
              <div className="text-xs text-gray-600">Letters Created</div>
            </div>
            <div>
              <div className="text-lg font-bold text-purple-600">3</div>
              <div className="text-xs text-gray-600">Applications</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}