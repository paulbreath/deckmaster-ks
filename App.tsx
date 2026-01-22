
import React, { useState, useEffect } from 'react';
import { Hero } from './components/Hero';
import { SlideView } from './components/SlideView';
import { ReportView } from './components/ReportView';
import { DeckBuilder } from './components/DeckBuilder';
import { OutreachView } from './components/OutreachView';
import { AppState, ProjectDetails, InvestorPersonaId, FeedbackReport, Language } from './types';
import { Layers, Moon, Sun, Globe, Send, ChevronRight } from 'lucide-react';
import { useTranslation } from './i18n';

function App() {
  const [state, setState] = useState<AppState>('onboarding');
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [persona, setPersona] = useState<InvestorPersonaId>('friendly-angel');
  const [report, setReport] = useState<FeedbackReport | null>(null);
  const [recordingBlob, setRecordingBlob] = useState<Blob | undefined>(undefined);
  const [heroKey, setHeroKey] = useState(0); // Force re-render of Hero to reset view
  
  // Theme & Language State
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [language, setLanguage] = useState<Language>('en');

  const t = useTranslation(language);

  // Initialize Theme
  useEffect(() => {
    // Check system preference or default to dark
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'zh' : 'en');
  };

  const handleGoHome = () => {
    setState('onboarding');
    setHeroKey(prev => prev + 1); // Reset Hero state (e.g. back to main menu from sub-views)
  };

  const handleStartSimulation = (details: ProjectDetails, selectedPersona: InvestorPersonaId) => {
    setProject(details);
    setPersona(selectedPersona);
    setRecordingBlob(undefined); // Reset recording
    setState('simulation');
  };

  const handleDeckGenerated = (details: ProjectDetails) => {
    setProject(details);
    setState('deck-building');
  };

  const handleOutreachStart = (details: ProjectDetails) => {
    setProject(details);
    setState('outreach');
  };

  const handleSimulationComplete = (feedback: FeedbackReport, audioBlob?: Blob) => {
    setReport(feedback);
    setRecordingBlob(audioBlob);
    setState('report');
  };

  const handleRestart = () => {
    handleGoHome();
    setReport(null);
    setRecordingBlob(undefined);
  };

  return (
    <div className="flex flex-col h-screen font-sans bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-300">
      {/* Header */}
      <header className="flex-none h-14 border-b border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-950/50 backdrop-blur-md flex items-center justify-between px-6 z-20">
        <div className="flex items-center gap-2 cursor-pointer group" onClick={handleGoHome}>
          <div className="bg-gradient-to-tr from-brand-500 to-purple-600 p-1.5 rounded-lg group-hover:scale-105 transition-transform">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">
            {t.appTitle} <span className="text-brand-600 dark:text-brand-400 font-normal">{t.subtitle}</span>
          </span>
        </div>
        
        <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-500">
                <button 
                  onClick={handleGoHome}
                  className={`px-2 py-1 rounded transition-colors cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-200 ${state === 'onboarding' ? "text-brand-600 dark:text-brand-400 font-bold" : ""}`}
                >
                  {t.steps.prep}
                </button>
                
                {state !== 'onboarding' && (
                  <>
                    <ChevronRight className="w-3 h-3 text-zinc-300 dark:text-zinc-700" />
                    <span className={`px-2 py-1 rounded transition-colors ${state === 'deck-building' ? "text-brand-600 dark:text-brand-400 font-bold" : ""}`}>
                      {t.steps.deck}
                    </span>
                  </>
                )}
                
                {(state === 'simulation' || state === 'report' || state === 'outreach') && (
                  <>
                    <ChevronRight className="w-3 h-3 text-zinc-300 dark:text-zinc-700" />
                    <span className={`px-2 py-1 rounded transition-colors ${state === 'simulation' ? "text-brand-600 dark:text-brand-400 font-bold" : ""}`}>
                      {t.steps.sim}
                    </span>
                  </>
                )}

                {(state === 'report' || state === 'outreach') && (
                  <>
                    <ChevronRight className="w-3 h-3 text-zinc-300 dark:text-zinc-700" />
                    <span className={`px-2 py-1 rounded transition-colors ${state === 'report' ? "text-brand-600 dark:text-brand-400 font-bold" : ""}`}>
                      {t.steps.feedback}
                    </span>
                  </>
                )}

                {state === 'outreach' && (
                  <>
                    <ChevronRight className="w-3 h-3 text-zinc-300 dark:text-zinc-700" />
                    <span className="px-2 py-1 rounded text-brand-600 dark:text-brand-400 font-bold">
                      {t.steps.outreach}
                    </span>
                  </>
                )}
            </div>

            {/* Outreach Shortcut Button (Visible if project exists) */}
            {project && state !== 'outreach' && (
                <button 
                    onClick={() => setState('outreach')}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md text-xs font-medium text-zinc-900 dark:text-white transition"
                >
                    <Send className="w-3 h-3" />
                    <span className="hidden sm:inline">Outreach</span>
                </button>
            )}
            
            <div className="h-4 w-px bg-zinc-300 dark:bg-zinc-700 mx-2"></div>
            
            <button 
                onClick={toggleLanguage}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition text-zinc-600 dark:text-zinc-400"
                title="Switch Language"
            >
                <div className="flex items-center gap-1 text-xs font-bold">
                    <Globe className="w-4 h-4" />
                    <span>{language === 'en' ? 'EN' : '中'}</span>
                </div>
            </button>

            <button 
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition text-zinc-600 dark:text-zinc-400"
                title="Toggle Theme"
            >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden">
        {state === 'onboarding' && (
          <Hero 
            key={heroKey}
            onStart={handleStartSimulation} 
            onDeckGenerated={handleDeckGenerated}
            onOutreach={handleOutreachStart}
            language={language} 
          />
        )}

        {state === 'deck-building' && project && (
          <DeckBuilder 
            project={project}
            language={language}
            onBack={handleGoHome}
            onSimulate={handleStartSimulation}
          />
        )}
        
        {state === 'simulation' && project && (
          <SlideView 
            project={project} 
            persona={persona} 
            language={language}
            onComplete={handleSimulationComplete}
            onCancel={handleGoHome}
          />
        )}

        {state === 'report' && report && project && (
          <ReportView 
            report={report} 
            project={project}
            language={language}
            onRestart={handleRestart}
            recordingBlob={recordingBlob}
          />
        )}

        {state === 'outreach' && project && (
            <OutreachView 
                project={project}
                report={report}
                language={language}
            />
        )}
      </main>
    </div>
  );
}

export default App;
