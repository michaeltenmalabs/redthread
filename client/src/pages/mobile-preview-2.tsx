import React, { useState } from 'react';

type FlowStep = 'homepage' | 'upload' | 'no-resume-flow' | 'questionnaire' | 'ai-builder' | 'feedback' | 'rebrand-setup' | 'rebrand-options' | 'pdf-edit' | 'letter-generator' | 'job-manager' | 'contract-upload' | 'contract-review';

export default function MobilePreview2() {
  const [step, setStep] = useState<FlowStep>('homepage');
  const [savedJobs, setSavedJobs] = useState<any[]>([]);
  const [hasResume, setHasResume] = useState(false);

  const stepTitles = {
    'homepage': 'Home',
    'upload': 'Upload',
    'no-resume-flow': 'No Resume',
    'questionnaire': 'Questions',
    'ai-builder': 'AI Builder',
    'feedback': 'Feedback', 
    'rebrand-setup': 'Jobs',
    'rebrand-options': 'Rebrand',
    'pdf-edit': 'PDF Edit',
    'letter-generator': 'Letters',
    'job-manager': 'Manager',
    'contract-upload': 'Contract',
    'contract-review': 'Review'
  };

  return (
    <div className="max-w-sm mx-auto bg-white h-screen">
      {/* Minimalist Header Navigation */}
      <div className="bg-white border-b border-gray-100">
        <div className="flex overflow-x-auto p-3 space-x-2">
          {Object.entries(stepTitles).map(([stepKey, title]) => (
            <button
              key={stepKey}
              onClick={() => setStep(stepKey as FlowStep)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                step === stepKey
                  ? 'bg-red-500 text-white shadow-lg'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {title}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="h-full">
        {step === 'homepage' && <Homepage setStep={setStep} hasResume={hasResume} />}
        {step === 'upload' && <UploadStep setStep={setStep} setHasResume={setHasResume} />}
        {step === 'no-resume-flow' && <NoResumeFlow setStep={setStep} />}
        {step === 'questionnaire' && <Questionnaire setStep={setStep} />}
        {step === 'ai-builder' && <AIBuilder setStep={setStep} setHasResume={setHasResume} />}
        {step === 'feedback' && <FeedbackStep setStep={setStep} />}
        {step === 'rebrand-setup' && <RebrandSetup setStep={setStep} />}
        {step === 'rebrand-options' && <RebrandOptions setStep={setStep} />}
        {step === 'pdf-edit' && <PDFEditStep setStep={setStep} />}
        {step === 'letter-generator' && <LetterGenerator setStep={setStep} savedJobs={savedJobs} />}
        {step === 'job-manager' && <JobManager savedJobs={savedJobs} setSavedJobs={setSavedJobs} />}
        {step === 'contract-upload' && <ContractUpload setStep={setStep} />}
        {step === 'contract-review' && <ContractReview setStep={setStep} />}
      </div>
    </div>
  );
}

// Homepage - Landing/Dashboard for all users
function Homepage({ setStep, hasResume }: { setStep: (step: FlowStep) => void; hasResume: boolean }) {
  const features = [
    {
      icon: '📄',
      title: 'Resume Analysis',
      description: 'AI-powered resume optimization with ATS scoring',
      action: hasResume ? 'feedback' : 'upload',
      badge: hasResume ? 'Ready' : 'Start Here'
    },
    {
      icon: '💼',
      title: 'Job Analysis',
      description: 'Analyze job postings for red flags and opportunities',
      action: 'rebrand-setup',
      badge: 'Available'
    },
    {
      icon: '📋',
      title: 'Contract Review',
      description: 'Legal contract analysis with risk assessment',
      action: 'contract-upload',
      badge: 'New'
    },
    {
      icon: '✉️',
      title: 'Cover Letters',
      description: 'AI-generated personalized cover letters',
      action: 'letter-generator',
      badge: hasResume ? 'Ready' : 'Need Resume'
    }
  ];

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-6">
        {/* Minimalist Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">#</span>
            </div>
            <h1 className="text-3xl font-black text-gray-900">RedThread</h1>
          </div>
          <p className="text-gray-500 text-lg font-medium">
            {hasResume ? "Your dashboard is ready" : "Get career clarity"}
          </p>
        </div>

        {/* Minimal Stats */}
        {hasResume && (
          <div className="bg-gray-50 rounded-2xl p-6 mb-8">
            <div className="grid grid-cols-3 gap-6 text-center">
              <div>
                <div className="text-3xl font-black text-gray-900">87</div>
                <div className="text-sm font-medium text-gray-500">ATS Score</div>
              </div>
              <div>
                <div className="text-3xl font-black text-gray-900">5</div>
                <div className="text-sm font-medium text-gray-500">Jobs Match</div>
              </div>
              <div>
                <div className="text-3xl font-black text-gray-900">3</div>
                <div className="text-sm font-medium text-gray-500">Improvements</div>
              </div>
            </div>
          </div>
        )}

        {/* Clean Feature List */}
        <div className="space-y-3 mb-8">
          {features.map((feature, index) => (
            <div
              key={index}
              onClick={() => setStep(feature.action as FlowStep)}
              className="border border-gray-100 rounded-2xl p-5 cursor-pointer hover:border-gray-200 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <span className="text-2xl">{feature.icon}</span>
                  <div>
                    <h3 className="font-bold text-gray-900">{feature.title}</h3>
                    <p className="text-gray-500 text-sm font-medium">{feature.description}</p>
                  </div>
                </div>
                <div className={`w-3 h-3 rounded-full ${
                  feature.badge === 'Ready' ? 'bg-green-500' :
                  feature.badge === 'New' ? 'bg-blue-500' :
                  feature.badge === 'Start Here' ? 'bg-red-500' :
                  feature.badge === 'Need Resume' ? 'bg-orange-400' :
                  'bg-gray-300'
                }`}></div>
              </div>
            </div>
          ))}
        </div>

        {/* Red Circle CTAs */}
        {!hasResume && (
          <div className="space-y-4">
            <button
              onClick={() => setStep('upload')}
              className="w-full bg-red-500 text-white py-4 px-6 rounded-full font-bold text-lg hover:bg-red-600 transition-colors shadow-lg"
            >
              Upload Your Resume
            </button>
            <button
              onClick={() => setStep('no-resume-flow')}
              className="w-full bg-gray-100 text-gray-700 py-4 px-6 rounded-full font-bold text-lg hover:bg-gray-200 transition-colors"
            >
              I Don't Have a Resume
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// No Resume Flow
function NoResumeFlow({ setStep }: { setStep: (step: FlowStep) => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-6">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">#</span>
            </div>
            <h1 className="text-2xl font-black text-gray-900">RedThread</h1>
          </div>
          <h2 className="text-2xl font-black text-gray-900 mb-2">No Resume? No Problem!</h2>
          <p className="text-gray-500 font-medium">Let's build your career profile from scratch</p>
        </div>
        
        <div className="space-y-4">
          {/* Option 1: AI Builder */}
          <div className="border border-gray-100 rounded-2xl p-6">
            <div className="flex items-start space-x-4">
              <span className="text-3xl">🤖</span>
              <div className="flex-1">
                <h3 className="font-black text-gray-900 mb-2">AI Resume Builder</h3>
                <p className="text-gray-500 font-medium mb-4">
                  Answer a few questions and let AI create a professional resume for you
                </p>
                <div className="text-sm text-gray-400 mb-4">
                  Takes 5-10 minutes • Professional results
                </div>
                <button
                  onClick={() => setStep('questionnaire')}
                  className="w-full bg-red-500 text-white py-3 rounded-full font-bold hover:bg-red-600 transition-colors"
                >
                  Start AI Builder
                </button>
              </div>
            </div>
          </div>

          {/* Option 2: Browse Jobs */}
          <div className="border border-gray-100 rounded-2xl p-6">
            <div className="flex items-start space-x-4">
              <span className="text-3xl">🔍</span>
              <div className="flex-1">
                <h3 className="font-black text-gray-900 mb-2">Explore Job Market</h3>
                <p className="text-gray-500 font-medium mb-4">
                  Browse job opportunities and see what skills employers want
                </p>
                <button
                  onClick={() => setStep('rebrand-setup')}
                  className="w-full bg-gray-100 text-gray-700 py-3 rounded-full font-bold hover:bg-gray-200 transition-colors"
                >
                  Browse Jobs
                </button>
              </div>
            </div>
          </div>

          {/* Option 3: Contract Review */}
          <div className="border border-gray-100 rounded-2xl p-6">
            <div className="flex items-start space-x-4">
              <span className="text-3xl">📋</span>
              <div className="flex-1">
                <h3 className="font-black text-gray-900 mb-2">Review Contracts</h3>
                <p className="text-gray-500 font-medium mb-4">
                  Upload employment contracts for legal analysis
                </p>
                <button
                  onClick={() => setStep('contract-upload')}
                  className="w-full bg-gray-100 text-gray-700 py-3 rounded-full font-bold hover:bg-gray-200 transition-colors"
                >
                  Analyze Contract
                </button>
              </div>
            </div>
          </div>

          {/* Why Build a Resume */}
          <div className="bg-gray-50 rounded-2xl p-6 mt-8">
            <h3 className="font-black text-gray-900 mb-4">Why Build a Resume First?</h3>
            <div className="space-y-3 text-sm font-medium text-gray-500">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                <span>Get personalized job recommendations</span>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                <span>Generate custom cover letters</span>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                <span>Receive ATS optimization tips</span>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-red-500 rounded-full mt-2"></div>
                <span>Track application success rates</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button
          onClick={() => setStep('homepage')}
          className="w-full bg-gray-300 text-gray-700 py-3 rounded-lg font-medium"
        >
          Back to Homepage
        </button>
      </div>
    </div>
  );
}

// Questionnaire for AI Resume Builder
function Questionnaire({ setStep }: { setStep: (step: FlowStep) => void }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<any>({});

  const questions = [
    {
      id: 'name',
      question: 'What\'s your full name?',
      type: 'text',
      placeholder: 'John Smith'
    },
    {
      id: 'title',
      question: 'What\'s your target job title?',
      type: 'text',
      placeholder: 'Product Manager'
    },
    {
      id: 'experience',
      question: 'How many years of experience do you have?',
      type: 'select',
      options: ['0-1 years', '2-3 years', '4-6 years', '7-10 years', '10+ years']
    },
    {
      id: 'industry',
      question: 'Which industry interests you most?',
      type: 'select',
      options: ['Technology', 'Finance', 'Healthcare', 'Education', 'Marketing', 'Other']
    },
    {
      id: 'skills',
      question: 'What are your key skills? (separate with commas)',
      type: 'textarea',
      placeholder: 'Project management, data analysis, leadership...'
    }
  ];

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setStep('ai-builder');
    }
  };

  const handleBack = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const currentQ = questions[currentQuestion];

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">AI Resume Builder</h2>
        <p className="text-sm text-gray-600">Question {currentQuestion + 1} of {questions.length}</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Progress */}
          <div className="bg-blue-50 rounded-xl p-4">
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{width: `${((currentQuestion + 1) / questions.length) * 100}%`}}
              ></div>
            </div>
          </div>

          {/* Question */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{currentQ.question}</h3>
            
            {currentQ.type === 'text' && (
              <input
                type="text"
                className="w-full p-3 border border-gray-300 rounded-lg"
                placeholder={currentQ.placeholder}
                value={answers[currentQ.id] || ''}
                onChange={(e) => setAnswers({...answers, [currentQ.id]: e.target.value})}
              />
            )}
            
            {currentQ.type === 'textarea' && (
              <textarea
                className="w-full p-3 border border-gray-300 rounded-lg h-24 resize-none"
                placeholder={currentQ.placeholder}
                value={answers[currentQ.id] || ''}
                onChange={(e) => setAnswers({...answers, [currentQ.id]: e.target.value})}
              />
            )}
            
            {currentQ.type === 'select' && (
              <div className="space-y-2">
                {currentQ.options?.map((option) => (
                  <button
                    key={option}
                    onClick={() => setAnswers({...answers, [currentQ.id]: option})}
                    className={`w-full p-3 text-left border rounded-lg ${
                      answers[currentQ.id] === option
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-6 pb-6 space-y-2">
        <div className="flex gap-2">
          {currentQuestion > 0 && (
            <button
              onClick={handleBack}
              className="flex-1 bg-gray-300 text-gray-700 py-3 rounded-lg font-medium"
            >
              Back
            </button>
          )}
          <button
            onClick={handleNext}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium"
            disabled={!answers[currentQ.id]}
          >
            {currentQuestion === questions.length - 1 ? 'Build Resume' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}

// AI Builder Results - Arcade Style Loading
function AIBuilder({ setStep, setHasResume }: { setStep: (step: FlowStep) => void; setHasResume: (has: boolean) => void }) {
  const [isBuilding, setIsBuilding] = useState(true);
  const [score, setScore] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [dataBlocks, setDataBlocks] = useState<string[]>([]);

  const steps = [
    "Analyzing background...",
    "Optimizing keywords...",
    "Formatting layout...",
    "Calculating ATS score...",
    "Finalizing resume..."
  ];

  const finalDataBlocks = [
    "✓ Professional summary created",
    "✓ Skills section optimized", 
    "✓ Experience formatted",
    "✓ Education structured",
    "✓ ATS keywords integrated"
  ];

  React.useEffect(() => {
    if (!isBuilding) return;

    // Arcade-style score counting
    const scoreInterval = setInterval(() => {
      setScore(prev => {
        if (prev >= 87) {
          clearInterval(scoreInterval);
          return 87;
        }
        return prev + Math.floor(Math.random() * 8) + 1;
      });
    }, 80);

    // Progressive step completion
    const stepInterval = setInterval(() => {
      setCurrentStep(prev => {
        if (prev >= steps.length - 1) {
          clearInterval(stepInterval);
          return prev;
        }
        return prev + 1;
      });
    }, 600);

    // Data blocks populate progressively
    const blockInterval = setInterval(() => {
      setDataBlocks(prev => {
        if (prev.length >= finalDataBlocks.length) {
          clearInterval(blockInterval);
          return prev;
        }
        return [...prev, finalDataBlocks[prev.length]];
      });
    }, 700);

    // Complete after 3.5 seconds
    const completeTimer = setTimeout(() => {
      setIsBuilding(false);
      setHasResume(true);
    }, 3500);

    return () => {
      clearInterval(scoreInterval);
      clearInterval(stepInterval);
      clearInterval(blockInterval);
      clearTimeout(completeTimer);
    };
  }, [setHasResume]);

  if (isBuilding) {
    return (
      <div className="h-full flex flex-col bg-white">
        <div className="px-6 pt-12 pb-6">
          <div className="text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">#</span>
              </div>
              <h1 className="text-2xl font-black text-gray-900">RedThread</h1>
            </div>
            <h2 className="text-xl font-black text-gray-900 mb-2">Building Your Resume</h2>
            <p className="text-gray-500 font-medium">AI is crafting your career story</p>
          </div>
          
          {/* Arcade Score Display */}
          <div className="bg-gray-50 rounded-2xl p-8 mb-8 text-center">
            <div className="text-6xl font-black text-red-500 mb-2 font-mono">
              {score}%
            </div>
            <div className="text-lg font-bold text-gray-700 mb-4">ATS SCORE</div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-red-500 to-red-600 h-3 rounded-full transition-all duration-200 ease-out"
                style={{width: `${score}%`}}
              />
            </div>
          </div>

          {/* Progressive Steps */}
          <div className="space-y-4 mb-8">
            {steps.map((step, index) => (
              <div 
                key={index}
                className={`flex items-center space-x-3 transition-all duration-300 ${
                  index <= currentStep ? 'opacity-100' : 'opacity-30'
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                  index < currentStep ? 'bg-green-500 text-white' :
                  index === currentStep ? 'bg-red-500 text-white animate-pulse' :
                  'bg-gray-200 text-gray-500'
                }`}>
                  {index < currentStep ? '✓' : index + 1}
                </div>
                <span className={`font-medium ${
                  index <= currentStep ? 'text-gray-900' : 'text-gray-400'
                }`}>
                  {step}
                </span>
              </div>
            ))}
          </div>

          {/* Data Blocks - Populate Progressively */}
          <div className="space-y-2">
            {dataBlocks.map((block, index) => (
              <div 
                key={index}
                className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm font-medium text-green-800 animate-in slide-in-from-right duration-300"
              >
                {block}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-6">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-sm">#</span>
            </div>
            <h1 className="text-2xl font-black text-gray-900">RedThread</h1>
          </div>
          <h2 className="text-2xl font-black text-gray-900 mb-2">Resume Created!</h2>
          <p className="text-gray-500 font-medium">Your AI-generated resume is ready</p>
        </div>

        <div className="space-y-6">
          <div className="bg-gray-50 rounded-2xl p-6 text-center">
            <div className="text-4xl font-black text-red-500 mb-2 font-mono">87%</div>
            <div className="text-lg font-bold text-gray-700 mb-4">ATS SCORE</div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div className="bg-gradient-to-r from-red-500 to-red-600 h-3 rounded-full" style={{width: '87%'}}></div>
            </div>
            <p className="text-sm font-medium text-gray-500 mt-3">Excellent! Your resume passes most ATS filters</p>
          </div>

          <div className="space-y-3">
            <h3 className="text-xl font-black text-gray-900 mb-4">What's Next?</h3>
            
            <button
              onClick={() => setStep('feedback')}
              className="w-full bg-red-500 text-white py-4 px-6 rounded-full font-bold text-lg hover:bg-red-600 transition-colors shadow-lg"
            >
              View Detailed Analysis
            </button>
            
            <button
              onClick={() => setStep('pdf-edit')}
              className="w-full bg-gray-100 text-gray-700 py-4 px-6 rounded-full font-bold text-lg hover:bg-gray-200 transition-colors"
            >
              Review & Edit Resume
            </button>
            
            <button
              onClick={() => setStep('rebrand-setup')}
              className="w-full bg-gray-100 text-gray-700 py-4 px-6 rounded-full font-bold text-lg hover:bg-gray-200 transition-colors"
            >
              Find Matching Jobs
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6 mt-auto">
        <button
          onClick={() => setStep('homepage')}
          className="w-full bg-gray-100 text-gray-700 py-3 rounded-full font-medium"
        >
          Back to Homepage
        </button>
      </div>
    </div>
  );
}

// Contract Upload
function ContractUpload({ setStep }: { setStep: (step: FlowStep) => void }) {
  const [dragActive, setDragActive] = useState(false);

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Contract Review</h2>
        <p className="text-sm text-gray-600">Upload employment contracts or offer letters</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Upload Area */}
          <div 
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => { e.preventDefault(); setDragActive(false); }}
          >
            <div className="text-4xl mb-4">📋</div>
            <h3 className="font-semibold text-gray-900 mb-2">Upload Contract</h3>
            <p className="text-sm text-gray-600 mb-4">
              Drag and drop your contract file or click to browse
            </p>
            <button 
              onClick={() => setStep('contract-review')}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium"
            >
              Choose File
            </button>
            <p className="text-xs text-gray-500 mt-3">
              Supports PDF, Word, and text files
            </p>
          </div>

          {/* What We Analyze */}
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900 mb-3">What We Analyze</h3>
            <div className="space-y-2 text-sm text-gray-700">
              <div className="flex items-start">
                <span className="text-red-500 mr-2">⚠️</span>
                <span>Concerning clauses (non-compete, IP assignment)</span>
              </div>
              <div className="flex items-start">
                <span className="text-blue-500 mr-2">📍</span>
                <span>Jurisdictional enforceability</span>
              </div>
              <div className="flex items-start">
                <span className="text-green-500 mr-2">✅</span>
                <span>Benefits and compensation analysis</span>
              </div>
              <div className="flex items-start">
                <span className="text-purple-500 mr-2">💡</span>
                <span>Negotiation recommendations</span>
              </div>
            </div>
          </div>

          {/* Recent Reviews */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Recent Reviews</h3>
            <div className="space-y-2">
              <div className="bg-white border border-gray-200 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-sm">TechCorp_Offer_Letter.pdf</div>
                    <div className="text-xs text-gray-600">Risk Score: Medium • 2 days ago</div>
                  </div>
                  <span className="text-orange-600 text-xs">Review Again</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button
          onClick={() => setStep('homepage')}
          className="w-full bg-gray-300 text-gray-700 py-3 rounded-lg font-medium"
        >
          Back to Homepage
        </button>
      </div>
    </div>
  );
}

// Contract Review (Similar to PDF Edit but for contracts)
function ContractReview({ setStep }: { setStep: (step: FlowStep) => void }) {
  const [currentIssue, setCurrentIssue] = useState(0);
  const [reviewDecisions, setReviewDecisions] = useState<Array<'pending' | 'concern' | 'acceptable' | 'negotiate'>>([
    'pending', 'pending', 'pending'
  ]);
  const [showReviewModal, setShowReviewModal] = useState(false);

  const issues = [
    {
      id: 1,
      type: 'Non-Compete Clause',
      text: 'Employee agrees not to engage in any business that competes with Company for a period of 24 months following termination',
      risk: 'High',
      explanation: 'This non-compete period is longer than typical and may limit your career options',
      recommendation: 'Negotiate to reduce to 12 months or add geographical limitations'
    },
    {
      id: 2,
      type: 'IP Assignment',
      text: 'All intellectual property created during employment, including personal projects, shall belong to Company',
      risk: 'Medium',
      explanation: 'This clause extends to personal projects, which is broader than standard',
      recommendation: 'Request carve-out for personal projects unrelated to company business'
    },
    {
      id: 3,
      type: 'Arbitration Clause',
      text: 'Any disputes shall be resolved through binding arbitration rather than court proceedings',
      risk: 'Low',
      explanation: 'Standard arbitration clause, common in employment contracts',
      recommendation: 'This is typically acceptable but limits your legal options'
    }
  ];

  const handleHighlightClick = (issueIndex: number) => {
    setCurrentIssue(issueIndex);
    setShowReviewModal(true);
  };

  const handleDecision = (decision: 'concern' | 'acceptable' | 'negotiate') => {
    const newDecisions = [...reviewDecisions];
    newDecisions[currentIssue] = decision;
    setReviewDecisions(newDecisions);
    setShowReviewModal(false);
    
    // Auto-advance to next pending issue
    const nextPendingIndex = reviewDecisions.findIndex((decision, index) => 
      index > currentIssue && decision === 'pending'
    );
    if (nextPendingIndex !== -1) {
      setTimeout(() => {
        setCurrentIssue(nextPendingIndex);
        setShowReviewModal(true);
      }, 500);
    }
  };

  const isComplete = reviewDecisions.every(decision => decision !== 'pending');
  const currentIssueData = issues[currentIssue];

  const renderContractText = (text: string, issueId: number) => {
    const decision = reviewDecisions[issueId - 1];
    
    if (decision === 'concern') {
      return <span className="bg-red-100 border border-red-300 rounded px-1">{text}</span>;
    } else if (decision === 'acceptable') {
      return <span className="bg-green-100 border border-green-300 rounded px-1">{text}</span>;
    } else if (decision === 'negotiate') {
      return <span className="bg-orange-100 border border-orange-300 rounded px-1">{text}</span>;
    } else {
      return (
        <span 
          className="bg-yellow-200 border-2 border-yellow-400 rounded px-1 cursor-pointer hover:bg-yellow-300 transition-colors"
          onClick={() => handleHighlightClick(issueId - 1)}
        >
          {text}
        </span>
      );
    }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Contract Analysis</h2>
        <p className="text-sm text-gray-600">Tap highlighted clauses to review</p>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {/* Contract Document View */}
        <div className="p-6 bg-gray-50">
          <div className="bg-white rounded-lg p-6 shadow-sm border max-w-full">
            {/* Contract Header */}
            <div className="text-center mb-6 pb-4 border-b">
              <h1 className="text-xl font-bold text-gray-900">EMPLOYMENT AGREEMENT</h1>
              <p className="text-sm text-gray-600">TechCorp Inc.</p>
              <p className="text-xs text-gray-500">Effective Date: January 1, 2024</p>
            </div>

            {/* Contract Sections */}
            <div className="space-y-6 text-sm text-gray-800">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">1. EMPLOYMENT TERMS</h3>
                <p>Employee shall serve as Senior Product Manager with responsibilities including product strategy, roadmap development, and cross-functional team leadership.</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">2. COMPENSATION</h3>
                <p>Base salary of $180,000 annually, plus performance bonus up to 20% of base salary, equity grant of 0.1% vesting over 4 years.</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">3. NON-COMPETE AGREEMENT</h3>
                <p>{renderContractText('Employee agrees not to engage in any business that competes with Company for a period of 24 months following termination', 1)} in any geographical area where Company conducts business.</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">4. INTELLECTUAL PROPERTY</h3>
                <p>{renderContractText('All intellectual property created during employment, including personal projects, shall belong to Company', 2)} unless specifically excluded in writing.</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">5. DISPUTE RESOLUTION</h3>
                <p>{renderContractText('Any disputes shall be resolved through binding arbitration rather than court proceedings', 3)} under the rules of the American Arbitration Association.</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-2">6. BENEFITS</h3>
                <p>Health insurance, dental, vision, 401(k) with 4% company match, 3 weeks PTO, professional development allowance of $2,000 annually.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="px-6 py-3 bg-blue-50 border-b">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-900">
              Issues reviewed: {reviewDecisions.filter(d => d !== 'pending').length}/{issues.length}
            </span>
            <div className="flex space-x-1">
              {issues.map((_, index) => (
                <div
                  key={index}
                  className={`w-3 h-3 rounded-full ${
                    reviewDecisions[index] === 'concern' ? 'bg-red-500' :
                    reviewDecisions[index] === 'acceptable' ? 'bg-green-500' :
                    reviewDecisions[index] === 'negotiate' ? 'bg-orange-500' :
                    'bg-gray-300'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {showReviewModal && (
        <div className="absolute inset-0 bg-black bg-opacity-50 flex items-end z-50">
          <div className="bg-white rounded-t-2xl w-full max-h-[80%] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">{currentIssueData.type}</h3>
                <button 
                  onClick={() => setShowReviewModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              
              <div className="space-y-4">
                <div className={`rounded-lg p-3 ${
                  currentIssueData.risk === 'High' ? 'bg-red-50 border border-red-200' :
                  currentIssueData.risk === 'Medium' ? 'bg-orange-50 border border-orange-200' :
                  'bg-yellow-50 border border-yellow-200'
                }`}>
                  <div className="flex items-center mb-2">
                    <span className={`text-xs font-medium px-2 py-1 rounded ${
                      currentIssueData.risk === 'High' ? 'bg-red-100 text-red-800' :
                      currentIssueData.risk === 'Medium' ? 'bg-orange-100 text-orange-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {currentIssueData.risk} Risk
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mb-2">{currentIssueData.explanation}</p>
                  <p className="text-sm text-blue-700 font-medium">💡 {currentIssueData.recommendation}</p>
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                  <h4 className="text-sm font-medium text-gray-800 mb-1">CONTRACT CLAUSE</h4>
                  <p className="text-sm text-gray-800 italic">"{currentIssueData.text}"</p>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-6">
                  <button
                    onClick={() => handleDecision('concern')}
                    className="bg-red-600 text-white py-3 rounded-lg text-sm font-medium"
                  >
                    🚨 Major Concern
                  </button>
                  <button
                    onClick={() => handleDecision('negotiate')}
                    className="bg-orange-600 text-white py-3 rounded-lg text-sm font-medium"
                  >
                    💬 Negotiate
                  </button>
                  <button
                    onClick={() => handleDecision('acceptable')}
                    className="bg-green-600 text-white py-3 rounded-lg text-sm font-medium"
                  >
                    ✓ Acceptable
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="px-6 pb-6">
        {isComplete ? (
          <div className="space-y-2">
            <div className="bg-blue-50 rounded-lg p-3 mb-3">
              <h3 className="font-semibold text-blue-900 mb-1">Contract Review Complete</h3>
              <p className="text-sm text-blue-700">
                Overall Risk: Medium • 2 items to negotiate • 1 major concern
              </p>
            </div>
            <button 
              onClick={() => setStep('homepage')}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
            >
              View Full Report
            </button>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Tap the highlighted yellow clauses above to review
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Step 1: Upload Resume
function UploadStep({ setStep, setHasResume }: { setStep: (step: FlowStep) => void; setHasResume: (has: boolean) => void }) {
  const [dragActive, setDragActive] = useState(false);

  const handleUpload = () => {
    setHasResume(true);
    setStep('feedback');
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Upload Resume</h2>
        <p className="text-sm text-gray-600">Get AI-powered analysis and optimization</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Upload Area */}
          <div 
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${
              dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300'
            }`}
            onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => { e.preventDefault(); setDragActive(false); handleUpload(); }}
          >
            <div className="text-4xl mb-4">📄</div>
            <h3 className="font-semibold text-gray-900 mb-2">Upload Your Resume</h3>
            <p className="text-sm text-gray-600 mb-4">
              Drag and drop your resume file or click to browse
            </p>
            <button 
              onClick={handleUpload}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium"
            >
              Choose File
            </button>
            <p className="text-xs text-gray-500 mt-3">
              Supports PDF, Word, and text files up to 10MB
            </p>
          </div>

          {/* What We Analyze */}
          <div className="bg-blue-50 rounded-xl p-4">
            <h3 className="font-semibold text-blue-900 mb-3">What We Analyze</h3>
            <div className="space-y-2 text-sm text-blue-700">
              <div className="flex items-center">
                <span className="mr-2">✓</span>
                <span>ATS compatibility and keyword optimization</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">✓</span>
                <span>Content strength and impact scoring</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">✓</span>
                <span>Industry-specific recommendations</span>
              </div>
              <div className="flex items-center">
                <span className="mr-2">✓</span>
                <span>Format and structure improvements</span>
              </div>
            </div>
          </div>

          {/* Alternative Options */}
          <div className="border-t pt-4">
            <h3 className="font-semibold text-gray-900 mb-3">Don't have a resume?</h3>
            <button
              onClick={() => setStep('no-resume-flow')}
              className="w-full bg-gray-200 text-gray-700 py-3 rounded-lg font-medium"
            >
              I Don't Have a Resume
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Step 2: AI Feedback
function FeedbackStep({ setStep }: { setStep: (step: FlowStep) => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">AI Analysis Results</h2>
        <p className="text-sm text-gray-600">Comprehensive resume evaluation</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Overall Score */}
          <div className="bg-blue-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-blue-900">Overall Score</h3>
              <span className="text-2xl font-bold text-blue-600">87/100</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-3">
              <div className="bg-blue-600 h-3 rounded-full" style={{width: '87%'}}></div>
            </div>
            <p className="text-sm text-blue-700 mt-2">Excellent foundation with room for optimization</p>
          </div>

          {/* Detailed Scores */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <div className="text-lg font-bold text-green-600">92%</div>
              <div className="text-sm text-green-700">ATS Compatibility</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-3 border border-orange-200">
              <div className="text-lg font-bold text-orange-600">78%</div>
              <div className="text-sm text-orange-700">Content Impact</div>
            </div>
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <div className="text-lg font-bold text-blue-600">89%</div>
              <div className="text-sm text-blue-700">Keyword Match</div>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
              <div className="text-lg font-bold text-purple-600">85%</div>
              <div className="text-sm text-purple-700">Format Quality</div>
            </div>
          </div>

          {/* Key Insights */}
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Key Insights</h3>
            
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <h4 className="font-medium text-green-800 mb-1">✓ Strengths</h4>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• Strong technical keywords presence</li>
                <li>• Clear career progression shown</li>
                <li>• Professional formatting structure</li>
              </ul>
            </div>
            
            <div className="bg-orange-50 rounded-lg p-3 border border-orange-200">
              <h4 className="font-medium text-orange-800 mb-1">⚠ Areas to Improve</h4>
              <ul className="text-sm text-orange-700 space-y-1">
                <li>• Add quantified achievements (metrics, numbers)</li>
                <li>• Strengthen action verbs in bullet points</li>
                <li>• Include more industry-specific keywords</li>
              </ul>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="space-y-2">
            <h3 className="font-semibold text-gray-900">Next Steps</h3>
            <button
              onClick={() => setStep('pdf-edit')}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium flex items-center justify-center"
            >
              <span className="mr-2">✏️</span>
              Review AI Improvements
            </button>
            <button
              onClick={() => setStep('rebrand-setup')}
              className="w-full bg-green-600 text-white py-3 rounded-lg font-medium flex items-center justify-center"
            >
              <span className="mr-2">💼</span>
              Find Matching Jobs
            </button>
          </div>
        </div>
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
        <h2 className="text-lg font-bold text-gray-900">Customize Your Brand</h2>
        <p className="text-sm text-gray-600">Tailor your resume for this specific role</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Target Job */}
          <div className="bg-blue-50 rounded-xl p-4">
            <h3 className="font-semibold text-blue-900 mb-2">Target Role</h3>
            <div className="text-sm">
              <div className="font-medium">Senior Product Manager</div>
              <div className="text-blue-700">Google • Mountain View, CA</div>
              <div className="text-blue-600 text-xs mt-1">94% match • Strong candidate</div>
            </div>
          </div>

          {/* Customization Options */}
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Resume Style</h3>
              <div className="grid grid-cols-2 gap-2">
                {['Professional', 'Modern', 'Creative', 'Minimal'].map((style) => (
                  <button
                    key={style}
                    className={`p-3 border rounded-lg text-sm ${
                      style === 'Modern' 
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Industry Focus</h3>
              <div className="grid grid-cols-2 gap-2">
                {['Big Tech', 'Startup', 'Enterprise', 'Consulting'].map((industry) => (
                  <button
                    key={industry}
                    className={`p-3 border rounded-lg text-sm ${
                      industry === 'Big Tech' 
                        ? 'border-green-500 bg-green-50 text-green-700'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    {industry}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-gray-900 mb-3">Emphasis Areas</h3>
              <div className="space-y-2">
                {[
                  'Technical Leadership',
                  'Data-Driven Decisions', 
                  'Cross-Functional Collaboration',
                  'Product Strategy'
                ].map((area) => (
                  <label key={area} className="flex items-center">
                    <input 
                      type="checkbox" 
                      className="mr-2"
                      defaultChecked={['Technical Leadership', 'Data-Driven Decisions'].includes(area)}
                    />
                    <span className="text-sm text-gray-700">{area}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Preview Changes */}
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Optimization Preview</h3>
            <div className="text-sm text-gray-700 space-y-1">
              <div className="flex items-center">
                <span className="text-green-500 mr-2">+</span>
                <span>Added "machine learning" keyword 3 times</span>
              </div>
              <div className="flex items-center">
                <span className="text-blue-500 mr-2">↗</span>
                <span>Promoted technical leadership examples</span>
              </div>
              <div className="flex items-center">
                <span className="text-orange-500 mr-2">~</span>
                <span>Reframed startup experience for big tech appeal</span>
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
          Apply Changes & Review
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
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Cover Letter AI</h2>
        <p className="text-sm text-gray-600">Personalized letters for your applications</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Available Jobs */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Generate Letters For:</h3>
            <div className="space-y-3">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-blue-900">Google - Senior Product Manager</h4>
                    <p className="text-sm text-blue-700">94% match • Strong candidate</p>
                  </div>
                  <button className="bg-blue-600 text-white px-3 py-1 rounded text-xs">
                    Generate
                  </button>
                </div>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">Microsoft - Principal PM</h4>
                    <p className="text-sm text-gray-600">89% match • Good candidate</p>
                  </div>
                  <button className="bg-gray-600 text-white px-3 py-1 rounded text-xs">
                    Generate
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Generated Letters */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Recent Letters</h3>
            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-green-900">Google Cover Letter</h4>
                    <p className="text-sm text-green-700">Generated 2 minutes ago</p>
                  </div>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Ready</span>
                </div>
                <p className="text-sm text-green-700 mb-3">
                  "Dear Hiring Manager, I'm excited to apply for the Senior Product Manager role at Google..."
                </p>
                <div className="flex gap-2">
                  <button className="bg-green-600 text-white px-3 py-1 rounded text-xs">
                    Download
                  </button>
                  <button className="bg-white text-green-600 border border-green-600 px-3 py-1 rounded text-xs">
                    Edit
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Customization Options */}
          <div className="bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Letter Customization</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700">Tone</label>
                <div className="flex gap-2 mt-1">
                  {['Professional', 'Enthusiastic', 'Technical'].map((tone) => (
                    <button
                      key={tone}
                      className={`px-2 py-1 rounded text-xs ${
                        tone === 'Professional' 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Focus</label>
                <div className="flex gap-2 mt-1">
                  {['Technical Skills', 'Leadership', 'Results'].map((focus) => (
                    <button
                      key={focus}
                      className={`px-2 py-1 rounded text-xs ${
                        focus === 'Results' 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {focus}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button 
          onClick={() => setStep('job-manager')}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium"
        >
          Manage Job Applications
        </button>
      </div>
    </div>
  );
}

// Step 7: Job Manager  
function JobManager({ savedJobs, setSavedJobs }: { savedJobs: any[], setSavedJobs: (jobs: any[]) => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-4 border-b">
        <h2 className="text-lg font-bold text-gray-900">Job Application Manager</h2>
        <p className="text-sm text-gray-600">Track your applications and deadlines</p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-blue-50 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-blue-600">5</div>
              <div className="text-xs text-blue-700">Applied</div>
            </div>
            <div className="bg-green-50 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-green-600">2</div>
              <div className="text-xs text-green-700">Interviews</div>
            </div>
            <div className="bg-orange-50 rounded-lg p-3 text-center">
              <div className="text-lg font-bold text-orange-600">3</div>
              <div className="text-xs text-orange-700">Pending</div>
            </div>
          </div>

          {/* Application Pipeline */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Application Pipeline</h3>
            <div className="space-y-3">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-green-900">Google - Senior PM</h4>
                    <p className="text-sm text-green-700">Interview scheduled for Jan 15</p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                        Phone Screen
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-green-600">✓ Applied</span>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-blue-900">Microsoft - Principal PM</h4>
                    <p className="text-sm text-blue-700">Application under review</p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                        Under Review
                      </span>
                    </div>
                  </div>
                  <span className="text-xs text-blue-600">→ Pending</span>
                </div>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-orange-900">Airbnb - PM II</h4>
                    <p className="text-sm text-orange-700">Application deadline: Jan 20</p>
                    <div className="flex gap-2 mt-2">
                      <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">
                        Draft Ready
                      </span>
                    </div>
                  </div>
                  <button className="text-xs bg-orange-600 text-white px-2 py-1 rounded">
                    Submit
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Actions */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Upcoming Actions</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between bg-yellow-50 rounded-lg p-3">
                <div className="flex items-center">
                  <span className="text-yellow-600 mr-2">📅</span>
                  <span className="text-sm text-gray-700">Google interview prep</span>
                </div>
                <span className="text-xs text-yellow-600">Tomorrow</span>
              </div>
              <div className="flex items-center justify-between bg-red-50 rounded-lg p-3">
                <div className="flex items-center">
                  <span className="text-red-600 mr-2">⏰</span>
                  <span className="text-sm text-gray-700">Airbnb application deadline</span>
                </div>
                <span className="text-xs text-red-600">5 days</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-6">
        <button className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium">
          Add New Application
        </button>
      </div>
    </div>
  );
}