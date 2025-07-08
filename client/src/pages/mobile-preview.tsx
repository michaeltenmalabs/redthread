import React, { useState } from 'react';

type PreviewScreen = 'landing' | 'questionnaire' | 'paywall' | 'dashboard';

export default function MobilePreview() {
  const [currentScreen, setCurrentScreen] = useState<PreviewScreen>('landing');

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
              RedThread Mobile App Preview
            </h1>
            <p className="text-gray-600 mb-6">
              Preview the mobile app experience on different screens
            </p>
            
            {/* Screen Navigation */}
            <div className="flex justify-center gap-2 mb-8">
              {[
                { id: 'landing', label: 'Landing' },
                { id: 'questionnaire', label: 'Questionnaire' },
                { id: 'paywall', label: 'Paywall' },
                { id: 'dashboard', label: 'Dashboard' }
              ].map((screen) => (
                <button
                  key={screen.id}
                  onClick={() => setCurrentScreen(screen.id as PreviewScreen)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    currentScreen === screen.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {screen.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mobile Frame */}
          <div className="flex justify-center">
            <div className="bg-black rounded-[3rem] p-2 shadow-2xl">
              <div className="bg-white rounded-[2.5rem] w-[375px] h-[812px] overflow-hidden relative">
                {currentScreen === 'landing' && <LandingScreen onNext={() => setCurrentScreen('questionnaire')} />}
                {currentScreen === 'questionnaire' && <QuestionnaireScreen onNext={() => setCurrentScreen('paywall')} onBack={() => setCurrentScreen('landing')} />}
                {currentScreen === 'paywall' && <PaywallScreen onNext={() => setCurrentScreen('dashboard')} onBack={() => setCurrentScreen('questionnaire')} />}
                {currentScreen === 'dashboard' && <DashboardScreen onBack={() => setCurrentScreen('paywall')} />}
              </div>
            </div>
          </div>
        </div>
      </div>
  );
}

function LandingScreen({ onNext }: { onNext: () => void }) {
  return (
    <div className="h-full flex flex-col bg-white">
      <div className="flex-1 px-6 pt-16">
        <div className="text-center mb-16">
          <h1 className="text-2xl font-bold text-blue-600 mb-2">RedThread</h1>
          <p className="text-gray-600">Career Intelligence Platform</p>
        </div>

        <div className="text-center mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 leading-tight">
            Navigate Your Career with{' '}
            <span className="text-blue-600">AI-Powered Insights</span>
          </h2>
          <p className="text-gray-600 text-sm leading-relaxed">
            Get expert analysis of your resume, job opportunities, and contracts. 
            Make informed career decisions with confidence.
          </p>
        </div>

        <div className="space-y-6 mb-16">
          <FeatureItem title="Resume Analysis" description="ATS optimization and improvement suggestions" />
          <FeatureItem title="Job Analysis" description="Uncover red flags and compensation insights" />
          <FeatureItem title="Contract Review" description="Legal clause analysis and risk assessment" />
        </div>

        <div className="space-y-4">
          <button
            onClick={onNext}
            className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold"
          >
            Get Started
          </button>
          <button className="w-full border border-gray-300 text-gray-700 py-4 rounded-xl font-semibold">
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex items-center">
      <div className="w-12 h-12 bg-blue-100 rounded-xl mr-4 flex-shrink-0"></div>
      <div>
        <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
        <p className="text-gray-600 text-xs">{description}</p>
      </div>
    </div>
  );
}

function QuestionnaireScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);

  const question = {
    title: "Career Stage",
    question: "What best describes your current career stage?",
    options: [
      "Recent graduate / Entry level",
      "Early career (1-3 years)",
      "Mid-career (4-10 years)",
      "Senior level (10+ years)",
      "Executive / Leadership"
    ]
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="px-6 pt-12 pb-6">
        <button onClick={onBack} className="text-blue-600 text-sm font-medium mb-4">
          ← Back
        </button>
        
        <div className="mb-6">
          <div className="w-full h-1 bg-gray-200 rounded mb-2">
            <div className="w-1/4 h-full bg-blue-600 rounded"></div>
          </div>
          <p className="text-sm text-gray-600 text-center">1 of 25</p>
        </div>
      </div>

      <div className="flex-1 px-6 overflow-y-auto">
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-blue-600 mb-2">{question.title}</h3>
          <h2 className="text-xl font-bold text-gray-900 leading-tight">{question.question}</h2>
        </div>

        <div className="space-y-4 pb-6">
          {question.options.map((option) => (
            <button
              key={option}
              onClick={() => {
                setSelectedAnswer(option);
                setTimeout(onNext, 500);
              }}
              className={`w-full p-5 rounded-xl text-left border-2 transition-colors ${
                selectedAnswer === option
                  ? 'bg-blue-50 border-blue-600'
                  : 'bg-gray-50 border-transparent hover:bg-gray-100'
              }`}
            >
              <span className={`font-medium ${
                selectedAnswer === option ? 'text-blue-600' : 'text-gray-700'
              }`}>
                {option}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function PaywallScreen({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  return (
    <div className="h-full flex flex-col bg-white overflow-y-auto">
      <div className="px-6 pt-16 pb-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          Unlock Your Career Potential
        </h1>
        <p className="text-sm text-gray-600">
          Get unlimited access to AI-powered career analysis and insights
        </p>
      </div>

      <div className="px-6 space-y-4 mb-8">
        <FeatureRow icon="✓" title="Unlimited Resume Analysis" description="ATS optimization and scoring" />
        <FeatureRow icon="✓" title="Job Posting Analysis" description="Red flag detection and insights" />
        <FeatureRow icon="✓" title="Contract Review" description="Legal clause analysis" />
        <FeatureRow icon="✓" title="Expert Career Insights" description="Personalized recommendations" />
      </div>

      <div className="px-6 space-y-4 mb-8">
        <PricingPlan
          title="Yearly"
          price="$99.99"
          period="per year"
          description="Best value - Save 58%"
          isPopular={true}
          onPress={onNext}
        />
        <PricingPlan
          title="Monthly"
          price="$19.99"
          period="per month"
          description="Perfect for active job seekers"
          isPopular={false}
          onPress={onNext}
        />
      </div>

      <div className="px-6 pb-6 text-center">
        <p className="text-xs text-gray-500 mb-4">
          Cancel anytime. 7-day free trial included.
        </p>
        <button className="text-blue-600 text-sm">Restore Purchases</button>
      </div>
    </div>
  );
}

function FeatureRow({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="flex items-center">
      <span className="text-green-500 mr-3 font-bold">{icon}</span>
      <div>
        <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
        <p className="text-gray-600 text-xs">{description}</p>
      </div>
    </div>
  );
}

function PricingPlan({ 
  title, 
  price, 
  period, 
  description, 
  isPopular, 
  onPress 
}: {
  title: string;
  price: string;
  period: string;
  description: string;
  isPopular: boolean;
  onPress: () => void;
}) {
  return (
    <button
      onClick={onPress}
      className={`w-full p-5 rounded-xl text-left border-2 relative ${
        isPopular 
          ? 'bg-blue-50 border-blue-600' 
          : 'bg-gray-50 border-gray-200'
      }`}
    >
      {isPopular && (
        <div className="absolute -top-2 left-4 bg-blue-600 text-white text-xs px-3 py-1 rounded-full">
          Most Popular
        </div>
      )}
      <h3 className="font-bold text-gray-900 mb-1">{title}</h3>
      <div className="flex items-baseline mb-1">
        <span className="text-2xl font-bold text-blue-600">{price}</span>
        <span className="text-sm text-gray-600 ml-1">{period}</span>
      </div>
      <p className="text-xs text-gray-600">{description}</p>
    </button>
  );
}

function DashboardScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="h-full flex flex-col bg-white overflow-y-auto">
      <div className="px-6 pt-16 pb-8 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Welcome to RedThread
        </h1>
        <p className="text-sm text-gray-600">
          Your AI Career Intelligence Platform
        </p>
      </div>

      <div className="px-6 space-y-4 mb-8">
        <AnalysisTool
          title="Resume Analysis"
          description="Get AI-powered insights on your resume with ATS optimization"
          icon="📄"
        />
        <AnalysisTool
          title="Job Analysis"
          description="Analyze job postings for red flags and compensation insights"
          icon="💼"
        />
        <AnalysisTool
          title="Contract Review"
          description="Legal analysis of contracts and offer letters"
          icon="📋"
        />
      </div>

      <div className="px-6 mb-8">
        <h2 className="font-bold text-gray-900 mb-4">Recent Analysis</h2>
        <div className="bg-gray-50 p-8 rounded-xl text-center">
          <p className="text-sm text-gray-600">
            No recent analysis yet. Start by uploading a resume or analyzing a job posting.
          </p>
        </div>
      </div>
    </div>
  );
}

function AnalysisTool({ title, description, icon }: { title: string; description: string; icon: string }) {
  return (
    <div className="flex items-center p-4 bg-gray-50 rounded-xl">
      <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mr-4">
        <span className="text-xl">{icon}</span>
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-gray-900 text-sm">{title}</h3>
        <p className="text-gray-600 text-xs">{description}</p>
      </div>
      <span className="text-gray-400 text-lg">→</span>
    </div>
  );
}