
import React, { useState, useEffect } from 'react';
import { ProjectDetails, Language, FeedbackReport, InvestorMatch, OutreachState, InvestorTier } from '../types';
import { INVESTOR_DB } from '../data/investors';
import { geminiService } from '../services/geminiService';
import { useTranslation } from '../i18n';
import { Search, Mail, AlertTriangle, CheckCircle, XCircle, Send, Copy, ExternalLink, Loader2, Lock, ShieldCheck, BadgeCheck } from 'lucide-react';

interface OutreachViewProps {
  project: ProjectDetails;
  report: FeedbackReport | null;
  language: Language;
}

export const OutreachView: React.FC<OutreachViewProps> = ({ project, report, language }) => {
  const t = useTranslation(language);
  const [matches, setMatches] = useState<InvestorMatch[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFirmId, setSelectedFirmId] = useState<string | null>(null);
  const [outreachStates, setOutreachStates] = useState<Record<string, OutreachState>>({});
  const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);

  // Quality Control & Anti-Spam Logic
  const canBatchSend = (report?.readinessScore || 0) >= 60;
  const sentCount = Object.values(outreachStates).filter(s => s.status === 'sent').length;
  const dailyLimit = 5;
  const isDailyLimitReached = sentCount >= dailyLimit;
  const isRestricted = !canBatchSend && sentCount >= 1;

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    try {
        const results = await geminiService.matchInvestors(project, INVESTOR_DB, language);
        setMatches(results);
    } catch (e) {
        console.error(e);
        alert("Matching failed. Please try again.");
    } finally {
        setIsAnalyzing(false);
    }
  };

  const handleDraftEmail = async (firmId: string) => {
      const firm = INVESTOR_DB.find(f => f.id === firmId);
      if (!firm) return;

      setIsGeneratingDraft(true);
      try {
          const content = await geminiService.generateTailoredOutreach(project, firm, language);
          
          setOutreachStates(prev => ({
              ...prev,
              [firmId]: {
                  firmId,
                  status: 'drafted',
                  draftSubject: content.subject,
                  draftContent: content.body,
                  lastUpdated: Date.now()
              }
          }));
          setSelectedFirmId(firmId);
      } catch (e) {
          console.error(e);
      } finally {
          setIsGeneratingDraft(false);
      }
  };

  const handleMarkSent = (firmId: string) => {
      if (isDailyLimitReached) return;
      setOutreachStates(prev => ({
          ...prev,
          [firmId]: {
              ...prev[firmId],
              status: 'sent',
              lastUpdated: Date.now()
          }
      }));
  };

  const getTierLabel = (tier: InvestorTier) => {
      switch(tier) {
          case 'tier_1': return { label: t.outreach.tier1, color: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
          case 'tier_2': return { label: t.outreach.tier2, color: 'bg-blue-100 text-blue-800 border-blue-200' };
          case 'tier_3': return { label: t.outreach.tier3, color: 'bg-purple-100 text-purple-800 border-purple-200' };
          case 'tier_4': return { label: t.outreach.tier4, color: 'bg-zinc-100 text-zinc-800 border-zinc-200' };
      }
  };

  // Render Logic
  const selectedFirm = INVESTOR_DB.find(f => f.id === selectedFirmId);
  const selectedMatch = matches.find(m => m.firmId === selectedFirmId);
  const selectedState = selectedFirmId ? outreachStates[selectedFirmId] : undefined;

  return (
    <div className="flex flex-col h-full bg-zinc-50 dark:bg-zinc-950 transition-colors duration-300">
        
        {/* Anti-Spam & Compliance Banner */}
        <div className="bg-emerald-50 dark:bg-emerald-900/20 border-b border-emerald-200 dark:border-emerald-800 px-6 py-2 flex items-center justify-between text-xs md:text-sm">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-400 font-medium">
                <ShieldCheck className="w-4 h-4" />
                <span>{t.outreach.pledgeText}</span>
            </div>
            <div className={`font-mono font-bold px-2 py-0.5 rounded ${isDailyLimitReached ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'}`}>
                {sentCount} / {dailyLimit} Sent
            </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
            {/* Left: Investor List */}
            <div className="w-80 md:w-96 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex flex-col">
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
                    <h2 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                        <Search className="w-5 h-5 text-brand-500" />
                        {t.outreach.title}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{t.outreach.subtitle}</p>
                    
                    {matches.length === 0 && !isAnalyzing && (
                        <button 
                            onClick={handleAnalyze}
                            className="mt-4 w-full py-2 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-lg text-sm font-semibold hover:opacity-90 transition"
                        >
                            {t.outreach.analyze}
                        </button>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-2">
                    {isAnalyzing && (
                        <div className="flex flex-col items-center justify-center py-10 text-zinc-400">
                            <Loader2 className="w-8 h-8 animate-spin mb-2" />
                            <span className="text-xs">{t.outreach.analyzing}</span>
                        </div>
                    )}

                    {matches.sort((a,b) => b.matchScore - a.matchScore).map(match => {
                        const firm = INVESTOR_DB.find(f => f.id === match.firmId);
                        if (!firm) return null;
                        const state = outreachStates[firm.id];
                        const isSent = state?.status === 'sent';
                        const tierInfo = getTierLabel(firm.tier);

                        return (
                            <div 
                                key={firm.id}
                                onClick={() => setSelectedFirmId(firm.id)}
                                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                                    selectedFirmId === firm.id 
                                    ? 'bg-brand-50 dark:bg-brand-900/20 border-brand-500 ring-1 ring-brand-500' 
                                    : 'bg-zinc-50 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 hover:border-zinc-300'
                                }`}
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="font-bold text-sm text-zinc-900 dark:text-white">{firm.name}</h3>
                                    {isSent && <CheckCircle className="w-4 h-4 text-green-500" />}
                                </div>
                                
                                <div className="flex gap-2 mb-2">
                                     <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${tierInfo.color}`}>
                                        {tierInfo.label}
                                     </span>
                                </div>
                                
                                {/* Match Score Bar */}
                                <div className="flex items-center gap-2 mb-2">
                                    <div className="flex-1 h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                        <div 
                                            className={`h-full rounded-full ${match.matchScore > 70 ? 'bg-green-500' : match.matchScore > 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                                            style={{ width: `${match.matchScore}%` }}
                                        ></div>
                                    </div>
                                    <span className="text-xs font-mono text-zinc-500">{match.matchScore}%</span>
                                </div>

                                <div className="flex flex-wrap gap-1">
                                    {firm.focus_industries.slice(0,2).map(tag => (
                                        <span key={tag} className="text-[10px] px-1.5 py-0.5 bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 rounded">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                    
                    {matches.length > 0 && matches.length === 0 && (
                        <div className="text-center p-4 text-sm text-zinc-500">
                            {t.outreach.noMatches}
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Details & Action */}
            <div className="flex-1 flex flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950">
                {selectedFirm && selectedMatch ? (
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-10">
                        
                        {/* Header */}
                        <div className="mb-6">
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">{selectedFirm.name}</h1>
                                <a href={selectedFirm.website} target="_blank" rel="noopener noreferrer" className="text-brand-500 hover:text-brand-600">
                                    <ExternalLink className="w-4 h-4" />
                                </a>
                                <span className={`ml-2 text-xs font-bold px-2 py-1 rounded border ${getTierLabel(selectedFirm.tier).color}`}>
                                    {getTierLabel(selectedFirm.tier).label}
                                </span>
                            </div>
                            <p className="text-zinc-600 dark:text-zinc-400 italic text-sm border-l-2 border-brand-500 pl-3">
                                "{selectedFirm.investment_thesis}"
                            </p>
                        </div>

                        {/* AI Analysis Box */}
                        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-5 mb-8 shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-semibold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
                                    <Loader2 className="w-4 h-4 text-purple-500" />
                                    {t.outreach.reason}
                                </h3>
                                <span className={`px-2 py-1 rounded text-xs font-bold ${selectedMatch.matchScore > 70 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                    {selectedMatch.matchScore > 70 ? t.outreach.scoreHigh : t.outreach.scoreLow}
                                </span>
                            </div>
                            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed mb-3">
                                {selectedMatch.reason}
                            </p>
                            {selectedMatch.dealBreakers && selectedMatch.dealBreakers.length > 0 && (
                                <div className="bg-red-50 dark:bg-red-900/10 p-3 rounded-lg">
                                    <span className="text-xs font-bold text-red-600 uppercase mb-1 block">Risks</span>
                                    <ul className="list-disc list-inside text-xs text-red-700 dark:text-red-400">
                                        {selectedMatch.dealBreakers.map((r, i) => <li key={i}>{r}</li>)}
                                    </ul>
                                </div>
                            )}
                        </div>

                        {/* Action Area */}
                        <div className="space-y-4">
                            <h3 className="font-bold text-zinc-900 dark:text-white">{t.outreach.action}</h3>
                            
                            {/* Restriction Warnings */}
                            {!canBatchSend && (
                                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-900/50 p-4 rounded-xl flex gap-3 items-start">
                                    <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                                    <div>
                                        <h4 className="font-bold text-sm text-yellow-700 dark:text-yellow-400 mb-1">{t.outreach.warning}</h4>
                                        <p className="text-xs text-yellow-600 dark:text-yellow-500 leading-relaxed">
                                            {t.outreach.warningDesc}
                                        </p>
                                    </div>
                                </div>
                            )}
                            
                            {isDailyLimitReached && (
                                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 p-4 rounded-xl flex gap-3 items-start">
                                    <Lock className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                                    <div>
                                        <h4 className="font-bold text-sm text-red-700 dark:text-red-400 mb-1">{t.outreach.dailyLimit}</h4>
                                        <p className="text-xs text-red-600 dark:text-red-500 leading-relaxed">
                                            You have reached the daily limit of {dailyLimit} sends. Please optimize your pitch and try again tomorrow.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Contact Methods */}
                            <div className="grid gap-3">
                                {selectedFirm.contact_methods.map((method, idx) => {
                                    const isForm = method.type === 'contact_form';
                                    return (
                                        <div key={idx} className={`flex items-center justify-between p-4 rounded-xl border ${isForm ? 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-800' : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'}`}>
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isForm ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-600' : 'bg-zinc-100 dark:bg-zinc-800'}`}>
                                                    {isForm ? <BadgeCheck className="w-5 h-5" /> : method.type.includes('email') ? <Mail className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <div className="text-sm font-medium text-zinc-900 dark:text-white capitalize">
                                                            {method.type.replace('_', ' ')}
                                                        </div>
                                                        {isForm && <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 rounded font-bold">{t.outreach.officialChannel}</span>}
                                                    </div>
                                                    <div className="text-xs text-zinc-500 truncate max-w-[200px]">{method.value}</div>
                                                </div>
                                            </div>

                                            {method.type.includes('email') && (
                                                <button 
                                                    onClick={() => handleDraftEmail(selectedFirm.id)}
                                                    disabled={isRestricted || isGeneratingDraft || isDailyLimitReached}
                                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                                                        isRestricted || isDailyLimitReached 
                                                        ? 'bg-zinc-100 text-zinc-400 cursor-not-allowed' 
                                                        : 'bg-brand-600 hover:bg-brand-500 text-white shadow-md'
                                                    }`}
                                                >
                                                    {isRestricted || isDailyLimitReached ? <Lock className="w-3 h-3" /> : isGeneratingDraft ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                                                    {t.outreach.action}
                                                </button>
                                            )}
                                            
                                            {isForm && (
                                                <a 
                                                    href={method.value} 
                                                    target="_blank" 
                                                    rel="noopener noreferrer"
                                                    className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 hover:bg-emerald-500 text-white shadow-md flex items-center gap-2"
                                                >
                                                    Open Form <ExternalLink className="w-3 h-3" />
                                                </a>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Generated Draft */}
                            {selectedState?.draftContent && (
                                <div className="mt-6 animate-in fade-in slide-in-from-bottom-4">
                                    <div className="bg-brand-50 dark:bg-zinc-900 border border-brand-200 dark:border-brand-900/30 rounded-xl overflow-hidden shadow-lg">
                                        <div className="px-4 py-3 bg-brand-100/50 dark:bg-zinc-800 border-b border-brand-200 dark:border-zinc-700 flex justify-between items-center">
                                            <h4 className="font-bold text-sm text-brand-800 dark:text-brand-300">{t.outreach.draftTitle}</h4>
                                            <button 
                                                onClick={() => {
                                                    navigator.clipboard.writeText(`${selectedState.draftSubject}\n\n${selectedState.draftContent}`);
                                                    window.location.href = `mailto:?subject=${encodeURIComponent(selectedState.draftSubject || '')}&body=${encodeURIComponent(selectedState.draftContent || '')}`;
                                                    handleMarkSent(selectedFirm.id);
                                                }}
                                                className="flex items-center gap-1.5 text-xs bg-brand-600 hover:bg-brand-500 text-white px-3 py-1.5 rounded-md transition"
                                            >
                                                <Copy className="w-3 h-3" /> {t.outreach.copySend}
                                            </button>
                                        </div>
                                        <div className="p-5 text-sm space-y-4">
                                            <div>
                                                <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider block mb-1">Subject</span>
                                                <div className="font-medium text-zinc-900 dark:text-white">{selectedState.draftSubject}</div>
                                            </div>
                                            <div>
                                                <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider block mb-1">Body</span>
                                                <div className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-300 font-mono text-xs leading-relaxed">
                                                    {selectedState.draftContent}
                                                </div>
                                            </div>
                                        </div>
                                        {selectedState.status === 'sent' && (
                                            <div className="px-4 py-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-bold text-center">
                                                {t.outreach.sent}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-zinc-400 p-8 text-center">
                        <Search className="w-16 h-16 mb-4 opacity-20" />
                        <p className="text-sm max-w-xs">{t.outreach.analyzing || "Select a firm to view details."}</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};
