
import React, { useState, useRef } from 'react';
import { ProjectDetails, InvestorPersonaId, Language } from '../types';
import { UserCircle, Sparkles, Loader2, FileText, Upload, File as FileIcon, Play, PenTool, Mail, ArrowRight, ChevronRight, Building2, Zap, Linkedin, Twitter, Globe, Mic } from 'lucide-react';
import { useTranslation } from '../i18n';
import { IdeaWizard } from './IdeaWizard';
import { geminiService } from '../services/geminiService';

interface HeroProps {
  onStart: (details: ProjectDetails, persona: InvestorPersonaId) => void;
  onDeckGenerated: (details: ProjectDetails) => void;
  onOutreach: (details: ProjectDetails) => void;
  language: Language;
}

interface ImportedFile {
  name: string;
  data: string; // base64
  mimeType: string;
}

type ViewMode = 'home' | 'import_sim' | 'import_outreach' | 'persona_select';

const DEMO_PROJECT: ProjectDetails = {
    name: "ParkShare (Demo)",
    oneLiner: "Airbnb for private parking spots in urban centers.",
    targetMarket: "Urban commuters and homeowners with underutilized driveways.",
    highlights: "Network effects in high-density areas. 15% cheaper than garages.",
    businessModel: "20% commission per transaction. $5/mo host SaaS fee.",
    traction: "500 monthly active users, $2.5k MRR, launched in Seattle.",
    ask: "$500k Pre-Seed for market expansion.",
    visualStyle: 'tech',
    slides: [
      {
        title: "The Problem",
        content: ["Parking in cities is a nightmare.", "Average driver spends 20 mins searching.", "Commercial garages are overpriced."],
        speakerNotes: "Start with the emotional pain point. Everyone hates parking.",
        imagePrompt: "Chaotic city traffic and frustrated drivers looking for parking, abstract, moody"
      },
      {
        title: "The Solution",
        content: ["Unlock private driveways.", "Seamless mobile booking app.", "Guaranteed spots, 20% cheaper."],
        speakerNotes: "Simple solution: unlock existing supply.",
        imagePrompt: "A glowing futuristic parking spot in a city driveway, clean, tech aesthetic"
      },
       {
        title: "Business Model",
        content: ["Marketplace Commission: 20%", "Host Premium Features: $5/mo", "Projected LTV: $150"],
        speakerNotes: "Standard marketplace economics with a SaaS kicker.",
        imagePrompt: "Digital financial growth chart overlaying a city map, holographic style"
      },
      {
        title: "The Ask",
        content: ["Raising $500k Pre-Seed", "Runway: 18 Months", "Focus: Marketing & Host Acquisition"],
        speakerNotes: "Clear ask aligned with milestones.",
        imagePrompt: "Futuristic growth arrow pointing up, minimal geometric style"
      }
    ]
};

export const Hero: React.FC<HeroProps> = ({ onStart, onDeckGenerated, onOutreach, language }) => {
  const t = useTranslation(language);
  const [viewMode, setViewMode] = useState<ViewMode>('home');
  const [showWizard, setShowWizard] = useState(false);
  const [persona, setPersona] = useState<InvestorPersonaId>('tier1-vc');
  
  // Import State (Shared for Sim and Outreach)
  const [importText, setImportText] = useState('');
  const [importedFile, setImportedFile] = useState<ImportedFile | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [details, setDetails] = useState<ProjectDetails | null>(null);

  const getPersonaData = (id: InvestorPersonaId) => {
    switch(id) {
        case 'friendly-angel': return { icon: <span className="text-2xl">😇</span>, ...t.personas.angel };
        case 'tier1-vc': return { icon: <span className="text-2xl">🏛️</span>, ...t.personas.vc };
        case 'corporate-vc': return { icon: <Building2 className="w-8 h-8 text-blue-500" />, ...t.personas.corp };
        case 'skeptical-analyst': return { icon: <span className="text-2xl">🧐</span>, ...t.personas.analyst };
        case 'hard-mode': return { icon: <span className="text-2xl">🐉</span>, ...t.personas.dragon };
        default: return { icon: <span className="text-2xl">🏛️</span>, ...t.personas.vc };
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
        alert("Please upload a PDF file.");
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        const result = e.target?.result as string;
        const base64 = result.split(',')[1];
        setImportedFile({ 
            name: file.name, 
            data: base64, 
            mimeType: file.type 
        });
        setImportText(''); 
    };
    reader.readAsDataURL(file);
  };

  const handleImport = async () => {
    if (!importText.trim() && !importedFile) return;
    setIsAnalyzing(true);
    try {
        let extracted: ProjectDetails;
        if (importedFile) {
            extracted = await geminiService.extractProjectDetails(importedFile, language);
        } else {
            extracted = await geminiService.extractProjectDetails(importText, language);
        }
        
        setDetails(extracted);
        setIsAnalyzing(false);

        // Navigation Logic based on intent
        if (viewMode === 'import_outreach') {
            onOutreach(extracted);
        } else if (viewMode === 'import_sim') {
            setViewMode('persona_select');
        }
        
        // Reset inputs
        setImportText('');
        setImportedFile(null);
    } catch (e) {
        console.error(e);
        alert("Failed to analyze content. Please try again.");
        setIsAnalyzing(false);
    }
  };

  const PERSONA_IDS: InvestorPersonaId[] = ['friendly-angel', 'tier1-vc', 'corporate-vc', 'skeptical-analyst', 'hard-mode'];

  // --- Render Functions ---

  const renderImportView = () => (
    <div className="max-w-2xl w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 md:p-8 shadow-xl animate-in fade-in slide-in-from-bottom-4">
         <h2 className="text-xl font-bold mb-2 text-zinc-900 dark:text-white flex items-center gap-2">
             <FileText className="w-5 h-5 text-brand-500" />
             {t.hero.import.title}
         </h2>
         <p className="text-zinc-500 dark:text-zinc-400 mb-6 text-sm">
             {t.hero.import.desc}
         </p>
         
         {/* File Upload Area */}
         <div 
            className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl p-8 mb-6 flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition relative overflow-hidden group"
            onClick={() => !importedFile && fileInputRef.current?.click()}
         >
            <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept="application/pdf" 
                className="hidden" 
            />
            
            {importedFile ? (
                <div className="flex flex-col items-center z-10">
                    <FileIcon className="w-12 h-12 text-brand-500 mb-2" />
                    <div className="text-sm font-medium text-zinc-900 dark:text-white mb-1">
                        {t.hero.import.fileSelected} {importedFile.name}
                    </div>
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            setImportedFile(null);
                            if(fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-xs text-red-500 hover:text-red-600 font-medium underline mt-2"
                    >
                        {t.hero.import.changeFile}
                    </button>
                </div>
            ) : (
                <>
                    <Upload className="w-10 h-10 text-zinc-400 dark:text-zinc-500 mb-3 group-hover:scale-110 transition" />
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium text-center">
                        {t.hero.import.dropzone}
                    </p>
                </>
            )}
         </div>

         <div className="flex items-center gap-4 mb-6">
            <div className="h-px bg-zinc-200 dark:bg-zinc-800 flex-1"></div>
            <span className="text-xs text-zinc-400 uppercase font-bold">{t.hero.import.or}</span>
            <div className="h-px bg-zinc-200 dark:bg-zinc-800 flex-1"></div>
         </div>

         <textarea 
            className="w-full h-32 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl p-4 mb-4 focus:ring-2 focus:ring-brand-500 outline-none transition text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
            placeholder={t.hero.import.placeholder}
            value={importText}
            onChange={e => {
                setImportText(e.target.value);
                if (e.target.value) setImportedFile(null); 
            }}
            disabled={!!importedFile}
         />

         <div className="flex gap-3">
             <button 
                onClick={() => {
                    setViewMode('home');
                    setImportedFile(null);
                    setImportText('');
                }}
                disabled={isAnalyzing}
                className="px-4 py-2 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 transition disabled:opacity-50"
             >
                 {t.hero.import.cancel}
             </button>
             <button 
                onClick={handleImport}
                disabled={(!importText.trim() && !importedFile) || isAnalyzing}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg font-medium shadow-md transition disabled:opacity-50"
             >
                 {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                 {isAnalyzing ? t.hero.import.processing : t.hero.import.analyze}
             </button>
         </div>
    </div>
  );

  const renderPersonaSelect = () => (
    <div className="max-w-2xl w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 md:p-8 shadow-xl animate-in fade-in slide-in-from-right-4">
       <h2 className="text-xl font-semibold flex items-center gap-2 text-zinc-900 dark:text-white mb-6">
         <UserCircle className="w-5 h-5 text-brand-500" /> {t.hero.steps.opponent}
       </h2>
       <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
          {PERSONA_IDS.map(id => {
            const p = getPersonaData(id);
            return (
              <button
                key={id}
                onClick={() => setPersona(id)}
                className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden group ${
                  persona === id 
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/10 ring-1 ring-brand-500' 
                  : 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                   <div className="w-8 h-8 flex items-center justify-center">{p.icon}</div>
                   <div className="font-medium text-zinc-900 dark:text-white">{p.label}</div>
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400 pl-1">{p.desc}</div>
              </button>
            );
          })}
       </div>
       <div className="flex gap-3">
          <button onClick={() => setViewMode('import_sim')} className="px-4 py-3 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 transition">{t.hero.buttons.back}</button>
          <button 
            onClick={() => details && onStart(details, persona)}
            className="flex-1 py-3 bg-gradient-to-r from-brand-600 to-brand-500 hover:to-brand-400 text-white font-semibold rounded-lg shadow-lg shadow-brand-500/20"
          >
            {t.hero.buttons.start}
          </button>
       </div>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto custom-scrollbar bg-zinc-50 dark:bg-zinc-950 flex flex-col items-center py-12 px-4 transition-colors duration-300 relative">
      
      {showWizard && (
        <IdeaWizard 
          language={language} 
          onClose={() => setShowWizard(false)} 
          onComplete={(d) => {
            setShowWizard(false);
            onDeckGenerated(d);
          }}
        />
      )}

      {/* Main Title Area */}
      {viewMode === 'home' && (
        <div className="flex flex-col items-center text-center space-y-4 mb-16 max-w-3xl mt-8 md:mt-16">
            
            {/* Social Proof Badge */}
            <div className="flex items-center gap-2 mb-2 px-4 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-100 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
                <span className="flex h-2 w-2 rounded-full bg-indigo-500 animate-pulse"></span>
                {t.hero.socialProof}
            </div>

            <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-zinc-900 dark:text-white leading-tight">
              {t.hero.title}
            </h1>
            <p className="text-lg md:text-xl text-zinc-500 dark:text-zinc-400 max-w-2xl leading-relaxed">
              {t.hero.subtitle}
            </p>
            
            {/* Try Demo Button - ZERO THRESHOLD */}
            <div className="pt-6 flex flex-col sm:flex-row items-center gap-4">
                 <button 
                    onClick={() => onDeckGenerated(DEMO_PROJECT)}
                    className="group relative inline-flex items-center gap-3 px-8 py-3.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 hover:border-brand-500 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 shadow-md hover:shadow-lg transition-all"
                 >
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-brand-500"></span>
                    </span>
                    <span className="text-sm font-bold text-zinc-700 dark:text-zinc-200 group-hover:text-brand-600 dark:group-hover:text-brand-400">
                        {language === 'zh' ? '查看演示 Deck (免费)' : 'View Sample Deck (Instant)'}
                    </span>
                    <ArrowRight className="w-4 h-4 ml-1 opacity-60 group-hover:opacity-100 transform group-hover:translate-x-1 transition-all" />
                 </button>
            </div>
        </div>
      )}

      {viewMode === 'home' && (
         <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-700 mb-20">
            
            {/* 1. Build Deck Card */}
            <div 
                onClick={() => setShowWizard(true)}
                className="group relative bg-white dark:bg-zinc-900/80 backdrop-blur-sm border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 hover:border-purple-500/50 dark:hover:border-purple-500/50 hover:shadow-2xl hover:shadow-purple-500/10 transition-all cursor-pointer flex flex-col transform hover:-translate-y-1 overflow-hidden"
            >
                {/* Visual Mock - Deck */}
                <div className="w-full aspect-[16/9] bg-zinc-100 dark:bg-zinc-800 rounded-xl mb-6 p-3 flex flex-col gap-2 relative overflow-hidden shadow-inner group-hover:scale-[1.02] transition-transform duration-500">
                   <div className="h-2 w-1/2 bg-zinc-300 dark:bg-zinc-700 rounded-full mb-1"></div>
                   <div className="flex-1 flex gap-2">
                      <div className="flex-1 space-y-2">
                         <div className="h-1.5 w-full bg-zinc-200 dark:bg-zinc-700/50 rounded-full"></div>
                         <div className="h-1.5 w-3/4 bg-zinc-200 dark:bg-zinc-700/50 rounded-full"></div>
                         <div className="h-1.5 w-5/6 bg-zinc-200 dark:bg-zinc-700/50 rounded-full"></div>
                      </div>
                      <div className="w-1/3 bg-purple-100 dark:bg-purple-900/20 rounded-md"></div>
                   </div>
                   <div className="absolute bottom-2 right-2 bg-purple-500 text-[8px] text-white px-1.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                      <Sparkles className="w-2 h-2" /> AI
                   </div>
                </div>

                <div className="flex items-center gap-3 mb-2 px-2">
                    <div className="p-2 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-lg">
                        <PenTool className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white">{t.hero.modes.deck.title}</h3>
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6 px-2">
                    {t.hero.modes.deck.desc}
                </p>
                <div className="mt-auto px-2 flex items-center text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 group-hover:underline">
                    {t.hero.modes.deck.action} <ChevronRight className="w-3 h-3 ml-1" />
                </div>
            </div>

            {/* 2. Cold Outreach Card */}
            <div 
                onClick={() => setViewMode('import_outreach')}
                className="group relative bg-white dark:bg-zinc-900/80 backdrop-blur-sm border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 hover:border-blue-500/50 dark:hover:border-blue-500/50 hover:shadow-2xl hover:shadow-blue-500/10 transition-all cursor-pointer flex flex-col transform hover:-translate-y-1 overflow-hidden"
            >
                {/* Visual Mock - Outreach */}
                <div className="w-full aspect-[16/9] bg-zinc-100 dark:bg-zinc-800 rounded-xl mb-6 p-3 flex flex-col gap-2 relative overflow-hidden shadow-inner group-hover:scale-[1.02] transition-transform duration-500">
                   {[1,2,3].map(i => (
                      <div key={i} className="flex items-center gap-2 p-1.5 bg-white dark:bg-zinc-700/50 rounded border border-zinc-200 dark:border-zinc-700/50">
                         <div className="w-4 h-4 rounded-full bg-blue-100 dark:bg-blue-900/50"></div>
                         <div className="flex-1 h-1.5 bg-zinc-200 dark:bg-zinc-600 rounded-full"></div>
                         <div className="px-1.5 py-0.5 bg-green-100 dark:bg-green-900/30 text-[6px] text-green-600 dark:text-green-400 flex items-center justify-center rounded font-mono">98%</div>
                      </div>
                   ))}
                </div>

                <div className="flex items-center gap-3 mb-2 px-2">
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
                        <Mail className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white">{t.hero.modes.outreach.title}</h3>
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6 px-2">
                    {t.hero.modes.outreach.desc}
                </p>
                 <div className="mt-auto px-2 flex items-center text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 group-hover:underline">
                    {t.hero.modes.outreach.action} <ChevronRight className="w-3 h-3 ml-1" />
                </div>
            </div>

            {/* 3. Simulate Pitch Card */}
            <div 
                onClick={() => setViewMode('import_sim')}
                className="group relative bg-white dark:bg-zinc-900/80 backdrop-blur-sm border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 hover:border-emerald-500/50 dark:hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-500/10 transition-all cursor-pointer flex flex-col transform hover:-translate-y-1 overflow-hidden"
            >
                {/* Visual Mock - Sim */}
                <div className="w-full aspect-[16/9] bg-zinc-100 dark:bg-zinc-800 rounded-xl mb-6 p-3 flex flex-col gap-2 relative overflow-hidden shadow-inner justify-end group-hover:scale-[1.02] transition-transform duration-500">
                   <div className="self-start bg-zinc-200 dark:bg-zinc-700 rounded-2xl rounded-bl-none px-2 py-1.5 max-w-[80%]">
                      <div className="h-1.5 w-20 bg-zinc-300 dark:bg-zinc-600 rounded-full"></div>
                   </div>
                   <div className="self-end bg-emerald-500 text-white rounded-2xl rounded-br-none px-2 py-1.5 max-w-[80%]">
                      <div className="h-1.5 w-16 bg-white/50 rounded-full"></div>
                   </div>
                   <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur px-2 py-0.5 rounded-full text-[8px] text-white flex items-center gap-1 shadow-sm">
                      <Mic className="w-2 h-2" /> Live
                   </div>
                </div>

                <div className="flex items-center gap-3 mb-2 px-2">
                    <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-lg">
                        <Play className="w-5 h-5 ml-0.5" />
                    </div>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white">{t.hero.modes.sim.title}</h3>
                </div>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6 px-2">
                    {t.hero.modes.sim.desc}
                </p>
                 <div className="mt-auto px-2 flex items-center text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 group-hover:underline">
                    {t.hero.modes.sim.action} <ChevronRight className="w-3 h-3 ml-1" />
                </div>
            </div>

         </div>
      )}

      {(viewMode === 'import_sim' || viewMode === 'import_outreach') && renderImportView()}
      
      {viewMode === 'persona_select' && renderPersonaSelect()}

      {/* Footer (Only visible in Home mode) */}
      {viewMode === 'home' && (
        <footer className="w-full max-w-6xl mt-auto border-t border-zinc-200 dark:border-zinc-800 pt-8 pb-4 flex flex-col md:flex-row justify-between items-center text-sm text-zinc-500 dark:text-zinc-500">
            <div className="flex flex-col md:flex-row items-center gap-4 md:gap-8 mb-4 md:mb-0">
                <span>{t.hero.footer.rights}</span>
                <span className="hidden md:inline">•</span>
                <span>{t.hero.footer.builtBy}</span>
                <span className="hidden md:inline">•</span>
                <span>{t.hero.footer.madeIn}</span>
            </div>
            <div className="flex items-center gap-4">
                <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-300 transition"><Twitter className="w-4 h-4" /></a>
                <a href="#" className="hover:text-zinc-900 dark:hover:text-zinc-300 transition"><Linkedin className="w-4 h-4" /></a>
                <a href="mailto:hello@deckmaster.ai" className="hover:text-zinc-900 dark:hover:text-zinc-300 transition"><Mail className="w-4 h-4" /></a>
            </div>
        </footer>
      )}

    </div>
  );
};
