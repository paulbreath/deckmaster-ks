import React, { useState, useEffect } from 'react';
import { ProjectDetails, InvestorPersonaId, Language, VisualStyle, Slide } from '../types';
import { useTranslation } from '../i18n';
import { ArrowLeft, Play, Building2, ChevronRight, UserCircle, Download, Loader2, Image as ImageIcon, Palette, RefreshCw, Layout, Edit3, MonitorPlay, Maximize2, Type } from 'lucide-react';
import pptxgen from "pptxgenjs";
import { geminiService } from '../services/geminiService';

interface DeckBuilderProps {
  project: ProjectDetails;
  language: Language;
  onBack: () => void;
  onSimulate: (project: ProjectDetails, persona: InvestorPersonaId) => void;
}

// Theme Configuration Types
interface ThemeConfig {
  mode: 'dark' | 'light';
  overlayColor: string; // e.g., 'bg-black/50'
  font: string;
  accentHex: string;
}

const THEMES: Record<VisualStyle, ThemeConfig> = {
  minimal: {
    mode: 'light',
    overlayColor: "bg-white/80", 
    font: "Arial",
    accentHex: "#000000"
  },
  tech: {
    mode: 'dark',
    overlayColor: "bg-black/70",
    font: "Courier New",
    accentHex: "#3b82f6"
  },
  professional: {
    mode: 'light',
    overlayColor: "bg-slate-50/90", 
    font: "Georgia",
    accentHex: "#2563eb"
  },
  creative: {
    mode: 'dark',
    overlayColor: "bg-rose-900/60",
    font: "Verdana",
    accentHex: "#e11d48"
  }
};

export const DeckBuilder: React.FC<DeckBuilderProps> = ({ project, language, onBack, onSimulate }) => {
  const t = useTranslation(language);
  const [localProject, setLocalProject] = useState(project);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [persona, setPersona] = useState<InvestorPersonaId>('tier1-vc');
  const [showPersonaSelect, setShowPersonaSelect] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<Record<number, string>>({});
  const [loadingImages, setLoadingImages] = useState<Record<number, boolean>>({});

  // Auto-generate images on load (lazy)
  useEffect(() => {
    localProject.slides?.forEach((slide, index) => {
      if (slide.imagePrompt && !generatedImages[index] && !loadingImages[index]) {
        generateSlideImage(index, slide.imagePrompt);
      }
    });
  }, []);

  const themeName = localProject.visualStyle || 'minimal';
  const currentTheme = THEMES[themeName];

  const generateSlideImage = async (index: number, prompt: string) => {
    setLoadingImages(prev => ({ ...prev, [index]: true }));
    try {
      // Enhanced Prompt for Background Generation
      const bgStyle = currentTheme.mode === 'dark' ? "Dark mode, deep colors, glowing accents" : "Light mode, high key, clean white/grey background";
      const styledPrompt = `
        Create a professional presentation slide background. 
        Topic: ${prompt}. 
        Style: ${themeName} aesthetic, ${bgStyle}. 
        Composition: Abstract, minimalist, lots of negative space, texture-based, low contrast to ensure text readability overlay. 
        NO TEXT in the image. 8k resolution.
      `;
      const imgData = await geminiService.generateImage(styledPrompt);
      if (imgData) {
        setGeneratedImages(prev => ({ ...prev, [index]: imgData }));
      }
    } catch (e) {
      console.error("Image gen failed", e);
    } finally {
      setLoadingImages(prev => ({ ...prev, [index]: false }));
    }
  };

  const updateSlide = (index: number, updates: Partial<Slide>) => {
    const newSlides = [...(localProject.slides || [])];
    newSlides[index] = { ...newSlides[index], ...updates };
    setLocalProject({ ...localProject, slides: newSlides });
  };

  const updateSlideContent = (index: number, contentIndex: number, newValue: string) => {
    const newSlides = [...(localProject.slides || [])];
    const newContent = [...newSlides[index].content];
    newContent[contentIndex] = newValue;
    newSlides[index].content = newContent;
    setLocalProject({ ...localProject, slides: newSlides });
  };

  const handleExportPPT = async () => {
    if (exportStatus) return;
    try {
      setExportStatus(t.deck.exporting || "Initializing...");
      const pres = new pptxgen();
      
      const theme = THEMES[themeName];

      pres.title = localProject.name;
      pres.subject = "Pitch Deck";
      pres.author = "DeckMaster AI";

      // Styles
      const textColor = theme.mode === 'dark' ? "FFFFFF" : "111111";
      const titleColor = theme.mode === 'dark' ? "FFFFFF" : "000000";

      // 1. Create Slides
      for (let i = 0; i < (localProject.slides?.length || 0); i++) {
        const slideData = localProject.slides![i];
        setExportStatus(`${t.deck.generatingSlide || "Generating Slide"} ${i + 1}/${localProject.slides?.length}`);

        const slide = pres.addSlide();
        const imgData = generatedImages[i];

        // Background Image
        if (imgData) {
            slide.background = { data: imgData };
            // Add a semi-transparent shape for readability if it's a busy image
            // Note: pptxgenjs doesn't support 'overlay' on background easily, 
            // so we add a full screen rect with transparency
            slide.addShape(pres.ShapeType.rect, { 
                x: 0, y: 0, w: '100%', h: '100%', 
                fill: { color: theme.mode === 'dark' ? "000000" : "FFFFFF", transparency: 20 }
            });
        } else {
            slide.background = { color: theme.mode === 'dark' ? "111827" : "FFFFFF" };
        }
        
        // Title
        slide.addText(slideData.title, { 
            x: 0.5, y: 0.5, w: '90%', h: 1.0, 
            fontSize: 32, bold: true, color: titleColor, fontFace: theme.font, align: 'left'
        });

        // Content
        slide.addText(slideData.content.map(c => `• ${c}`).join('\n'), {
            x: 0.5, y: 1.8, w: '90%', h: 4.5,
            fontSize: 20, color: textColor, lineSpacing: 32, fontFace: theme.font, valign: 'top', align: 'left' 
        });

        // Slide Number
        slide.addText(`${i + 1}`, {
             x: '95%', y: '95%', fontSize: 10, color: textColor
        });

        if (slideData.speakerNotes) {
            slide.addNotes(slideData.speakerNotes);
        }
      }

      setExportStatus("Saving...");
      const fileName = `${localProject.name.replace(/[^a-z0-9]/gi, '_')}_Deck.pptx`;
      await pres.writeFile({ fileName });
    } catch (e) {
      console.error(e);
      alert("Export failed.");
    } finally {
      setExportStatus(null);
    }
  };

  const getPersonaData = (id: InvestorPersonaId) => {
    switch(id) {
        case 'friendly-angel': return { icon: <span className="text-xl">😇</span>, ...t.personas.angel };
        case 'tier1-vc': return { icon: <span className="text-xl">🏛️</span>, ...t.personas.vc };
        case 'corporate-vc': return { icon: <Building2 className="w-6 h-6 text-blue-500" />, ...t.personas.corp };
        case 'skeptical-analyst': return { icon: <span className="text-xl">🧐</span>, ...t.personas.analyst };
        case 'hard-mode': return { icon: <span className="text-xl">🐉</span>, ...t.personas.dragon };
        default: return { icon: <span className="text-xl">🏛️</span>, ...t.personas.vc };
    }
  };

  const PERSONA_IDS: InvestorPersonaId[] = ['friendly-angel', 'tier1-vc', 'corporate-vc', 'skeptical-analyst', 'hard-mode'];

  // --- Components for the Editor ---

  const SlideThumbnail = ({ slide, index, isActive }: { slide: Slide, index: number, isActive: boolean }) => {
    const img = generatedImages[index];
    
    return (
      <div 
        className={`group relative aspect-video bg-zinc-200 dark:bg-zinc-800 overflow-hidden rounded-md transition-all duration-200 cursor-pointer border-2 ${
          isActive ? 'border-brand-500 ring-2 ring-brand-500/20 z-10 scale-105 shadow-md' : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700 opacity-80 hover:opacity-100'
        }`}
        onClick={() => setCurrentSlideIndex(index)}
      >
        {img && <img src={img} className="absolute inset-0 w-full h-full object-cover opacity-80" alt="thumb" />}
        <div className={`absolute inset-0 ${currentTheme.overlayColor}`} />

        {/* Thumbnail Content */}
        <div className="absolute inset-0 p-2 overflow-hidden pointer-events-none select-none flex flex-col justify-center">
           <h4 className={`font-bold text-[6px] leading-tight mb-1 truncate ${currentTheme.mode === 'dark' ? 'text-white' : 'text-black'}`} style={{ fontFamily: currentTheme.font }}>{slide.title}</h4>
           <div className="flex-1 space-y-0.5">
             {slide.content.slice(0, 3).map((c, i) => (
               <div key={i} className={`h-0.5 w-3/4 rounded-full ${currentTheme.mode === 'dark' ? 'bg-white/40' : 'bg-black/20'}`} />
             ))}
           </div>
        </div>
        
        {/* Number Badge */}
        <div className={`absolute bottom-1 right-1 text-[8px] font-mono px-1 rounded ${isActive ? 'bg-brand-500 text-white' : 'bg-black/40 text-white'}`}>
            {index + 1}
        </div>
      </div>
    );
  };

  const MainEditor = () => {
    const slide = localProject.slides![currentSlideIndex];
    const img = generatedImages[currentSlideIndex];
    const isLoading = loadingImages[currentSlideIndex];

    const textColor = currentTheme.mode === 'dark' ? 'text-white' : 'text-zinc-900';
    const subTextColor = currentTheme.mode === 'dark' ? 'text-zinc-300' : 'text-zinc-600';
    const borderColor = currentTheme.mode === 'dark' ? 'border-white/20 hover:border-white/50' : 'border-black/10 hover:border-black/30';
    const focusBg = currentTheme.mode === 'dark' ? 'focus:bg-white/10' : 'focus:bg-black/5';

    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-4 md:p-8 bg-zinc-100/50 dark:bg-zinc-950/50 overflow-hidden">
        
        {/* The Canvas (Fixed 16:9) */}
        <div 
          className="relative w-full max-w-6xl aspect-video shadow-2xl rounded-sm overflow-hidden transition-all duration-300 group"
          style={{ fontFamily: currentTheme.font }}
        >
            {/* 1. Background Layer (AI Generated) */}
            <div className={`absolute inset-0 ${themeName === 'tech' ? 'bg-zinc-950' : 'bg-white'}`}>
                {img ? (
                    <img src={img} alt="Background" className="w-full h-full object-cover transition-opacity duration-700 ease-in-out" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center opacity-10">
                        <ImageIcon className="w-24 h-24" />
                    </div>
                )}
            </div>

            {/* 2. Overlay Layer (For Readability) */}
            <div className={`absolute inset-0 ${currentTheme.overlayColor} backdrop-blur-[1px] transition-colors duration-300`} />

            {/* 3. Content Layer (Interactive) */}
            <div className="absolute inset-0 flex flex-col p-[6%] z-10">
                
                {/* Title */}
                <div className="mb-6 group/title relative">
                     <input 
                        value={slide.title}
                        onChange={(e) => updateSlide(currentSlideIndex, { title: e.target.value })}
                        className={`w-full bg-transparent text-4xl md:text-5xl font-bold focus:outline-none rounded px-2 py-2 border border-transparent ${borderColor} ${focusBg} transition-all ${textColor}`}
                        placeholder="Slide Title"
                        spellCheck={false}
                    />
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-4">
                    {slide.content.map((point, i) => (
                    <div key={i} className="flex gap-4 group/item relative items-start mb-4">
                        <span className="mt-3 w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: currentTheme.accentHex }} />
                        <textarea 
                        value={point}
                        onChange={(e) => updateSlideContent(currentSlideIndex, i, e.target.value)}
                        className={`w-full bg-transparent resize-none overflow-hidden focus:outline-none rounded px-2 py-1 text-xl md:text-2xl leading-relaxed border border-transparent ${borderColor} ${focusBg} transition-all ${textColor}`}
                        style={{ minHeight: '3rem' }}
                        rows={1}
                        spellCheck={false}
                        // Auto-resize height
                        onInput={(e) => {
                            (e.target as HTMLTextAreaElement).style.height = 'auto';
                            (e.target as HTMLTextAreaElement).style.height = (e.target as HTMLTextAreaElement).scrollHeight + 'px';
                        }}
                        />
                    </div>
                    ))}
                </div>
            </div>

            {/* Floating Tools (Visible on Hover) */}
            <div className="absolute top-6 right-6 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col gap-2">
                 <button 
                   onClick={() => generateSlideImage(currentSlideIndex, slide.imagePrompt!)}
                   disabled={isLoading}
                   className="p-3 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-full hover:bg-white/20 shadow-lg"
                   title={t.deck.regenImage}
                 >
                   {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                 </button>
                 <div className="p-3 bg-black/60 backdrop-blur-md rounded-lg text-[10px] text-white max-w-[200px] shadow-lg pointer-events-none">
                    <span className="font-bold block mb-1">AI Prompt:</span>
                    {slide.imagePrompt}
                 </div>
            </div>

            {/* Slide Number */}
            <div className={`absolute bottom-6 right-8 text-lg font-mono font-bold opacity-50 z-10 ${textColor}`}>
                {currentSlideIndex + 1}
            </div>
        </div>
        
        {/* Navigation Bar */}
        <div className="mt-6 flex items-center gap-6 bg-white dark:bg-zinc-900 px-6 py-3 rounded-full shadow-xl border border-zinc-200 dark:border-zinc-800 z-10">
            <button 
              onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
              disabled={currentSlideIndex === 0}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full disabled:opacity-30 text-zinc-600 dark:text-zinc-300 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex flex-col items-center">
                <span className="text-sm font-bold text-zinc-900 dark:text-white">
                    {t.deck.slide} {currentSlideIndex + 1} <span className="text-zinc-400 font-normal">/ {localProject.slides?.length}</span>
                </span>
            </div>
            <button 
              onClick={() => setCurrentSlideIndex(Math.min((localProject.slides?.length || 1) - 1, currentSlideIndex + 1))}
              disabled={currentSlideIndex === ((localProject.slides?.length || 1) - 1)}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full disabled:opacity-30 text-zinc-600 dark:text-zinc-300 transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-zinc-50 dark:bg-zinc-950 transition-colors duration-300">
      {/* Top Bar */}
      <div className="flex-none h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between px-6 z-20 shadow-sm">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-600 dark:text-zinc-400 transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <h2 className="font-bold text-lg text-zinc-900 dark:text-white truncate max-w-[200px]">
                {localProject.name}
            </h2>
            <div className="h-4 w-px bg-zinc-300 dark:bg-zinc-700"></div>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-md">
                <Palette className="w-3 h-3" /> 
                <span className="capitalize">{themeName}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-3">
           <button 
            onClick={handleExportPPT}
            disabled={!!exportStatus}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 rounded-lg text-sm font-medium transition hover:bg-zinc-50 dark:hover:bg-zinc-700 disabled:opacity-50"
          >
             {exportStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
             {exportStatus || t.deck.export}
          </button>
          <button 
            onClick={() => setShowPersonaSelect(true)}
            className="flex items-center gap-2 px-5 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-semibold shadow-lg shadow-brand-500/20 transition hover:scale-105 active:scale-95"
          >
            <MonitorPlay className="w-4 h-4" /> {t.deck.simulate}
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Sidebar: Thumbnails */}
        <div className="w-56 flex-none border-r border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-xl flex flex-col z-10">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
             <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
               <Layout className="w-3 h-3" /> {t.deck.thumbnails}
             </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
             {/* Cover Slide Thumbnail (Static Representation) */}
             <div 
               className="aspect-video bg-zinc-100 dark:bg-zinc-800 rounded-md flex items-center justify-center text-xs text-zinc-500 border-2 border-transparent hover:border-zinc-300 cursor-not-allowed opacity-50 relative overflow-hidden group"
             >
               <div className="absolute inset-0 bg-gradient-to-br from-brand-500/20 to-purple-500/20" />
               <div className="text-center px-2 relative z-10">
                   <div className="font-bold text-[8px] mb-1 truncate text-zinc-900 dark:text-white">{localProject.name}</div>
                   <div className="text-[6px] italic opacity-70">Cover Slide</div>
               </div>
             </div>

             {localProject.slides?.map((slide, i) => (
                <SlideThumbnail key={i} slide={slide} index={i} isActive={i === currentSlideIndex} />
             ))}
             
             {/* Add Slide Placeholder */}
             <div className="aspect-video border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-md flex items-center justify-center text-zinc-300 dark:text-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition cursor-not-allowed">
                 <span className="text-xl">+</span>
             </div>
          </div>
        </div>

        {/* Center: Editor */}
        <div className="flex-1 relative flex flex-col bg-zinc-200 dark:bg-zinc-900">
           <MainEditor />
        </div>

      </div>

      {/* Persona Selection Modal */}
      {showPersonaSelect && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl scale-100">
                <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50">
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                        <UserCircle className="w-5 h-5 text-brand-500" />
                        {t.hero.steps.opponent}
                    </h3>
                    <button onClick={() => setShowPersonaSelect(false)} className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition">✕</button>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto custom-scrollbar">
                    {PERSONA_IDS.map(id => {
                        const p = getPersonaData(id);
                        return (
                          <button
                            key={id}
                            onClick={() => setPersona(id)}
                            className={`p-4 rounded-xl border text-left transition-all relative overflow-hidden group ${
                              persona === id 
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/10 ring-1 ring-brand-500 shadow-lg' 
                              : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-md'
                            }`}
                          >
                            <div className="flex items-center gap-3 mb-2">
                               <div className="w-8 h-8 flex items-center justify-center text-2xl">{p.icon}</div>
                               <div className="font-bold text-zinc-900 dark:text-white">{p.label}</div>
                            </div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400 pl-1 leading-relaxed">{p.desc}</div>
                          </button>
                        );
                    })}
                </div>
                <div className="p-6 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3 bg-zinc-50 dark:bg-zinc-900/50">
                    <button 
                        onClick={() => setShowPersonaSelect(false)}
                        className="px-5 py-2.5 text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition"
                    >
                        {t.sim.cancel}
                    </button>
                    <button 
                        onClick={() => onSimulate(localProject, persona)}
                        className="flex items-center gap-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-500 text-white font-semibold rounded-lg shadow-lg shadow-brand-500/25 transition transform hover:translate-y-px"
                    >
                        {t.hero.buttons.start} <ChevronRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};