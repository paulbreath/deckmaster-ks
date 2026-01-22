
import React from 'react';
import { FeedbackReport, ProjectDetails, Language } from '../types';
import { RefreshCw, Download, AlertTriangle, CheckCircle, XCircle, BarChart2 } from 'lucide-react';
import { useTranslation } from '../i18n';

interface ReportViewProps {
  report: FeedbackReport;
  project: ProjectDetails;
  language: Language;
  onRestart: () => void;
  recordingBlob?: Blob;
}

const ScoreBar: React.FC<{ label: string; score: number }> = ({ label, score }) => (
  <div className="flex flex-col gap-1">
    <div className="flex justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
      <span>{label}</span>
      <span>{score}/20</span>
    </div>
    <div className="h-2 w-full bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
      <div 
        className={`h-full rounded-full transition-all duration-1000 ${
          score >= 16 ? 'bg-green-500' : score >= 12 ? 'bg-yellow-500' : 'bg-red-500'
        }`}
        style={{ width: `${(score / 20) * 100}%` }}
      />
    </div>
  </div>
);

export const ReportView: React.FC<ReportViewProps> = ({ report, project, language, onRestart, recordingBlob }) => {
  const t = useTranslation(language);

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-500';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-500';
    return 'text-red-600 dark:text-red-500';
  };

  const handleDownloadRecording = () => {
      if (!recordingBlob) return;
      const url = URL.createObjectURL(recordingBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DeckMaster_Pitch_${project.name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0,10)}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
  };

  return (
    <div className="h-full overflow-y-auto custom-scrollbar bg-zinc-50 dark:bg-zinc-950 p-6 transition-colors duration-300">
      <div className="max-w-5xl mx-auto space-y-8 pb-12">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-zinc-900 dark:text-white mb-2">{t.report.title}</h1>
            <p className="text-zinc-500 dark:text-zinc-400">{t.report.subtitle}</p>
          </div>
          <button 
            onClick={onRestart}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-700 rounded-lg text-sm transition text-zinc-900 dark:text-zinc-100"
          >
            <RefreshCw className="w-4 h-4" /> {t.report.restart}
          </button>
        </div>

        {/* Score Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white/80 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center shadow-sm">
            <div className="text-sm text-zinc-500 dark:text-zinc-400 font-medium uppercase tracking-wider mb-2">{t.report.score}</div>
            <div className={`text-6xl font-bold mb-2 ${getScoreColor(report.readinessScore)}`}>
              {report.readinessScore}
            </div>
            <div className="text-xs text-zinc-500">out of 100</div>
          </div>

          <div className="lg:col-span-2 bg-white/80 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 flex flex-col justify-center shadow-sm">
             <div className="flex items-center gap-2 mb-4">
                <BarChart2 className="w-4 h-4 text-brand-500 dark:text-brand-400" />
                <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">{t.report.breakdown}</h3>
             </div>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                <ScoreBar label={t.dimensions.clarity} score={report.scores.clarity} />
                <ScoreBar label={t.dimensions.logic} score={report.scores.logic} />
                <ScoreBar label={t.dimensions.marketPotential} score={report.scores.marketPotential} />
                <ScoreBar label={t.dimensions.executionStrategy} score={report.scores.executionStrategy} />
                <ScoreBar label={t.dimensions.investmentAppeal} score={report.scores.investmentAppeal} />
             </div>
          </div>
        </div>
        
        <div className="bg-white/50 dark:bg-zinc-900/30 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 relative overflow-hidden shadow-sm">
             <div className="absolute top-0 left-0 w-1 h-full bg-brand-500"></div>
             <h3 className="text-lg font-semibold mb-3 text-zinc-900 dark:text-white">{t.report.verdict}</h3>
             <p className="text-zinc-600 dark:text-zinc-300 leading-relaxed italic text-lg">"{report.closingThoughts}"</p>
        </div>

        {/* Feedback Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Rejection Reasons */}
          <div className="bg-red-50/50 dark:bg-zinc-900/20 border border-red-200 dark:border-red-900/30 rounded-2xl p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-red-600 dark:text-red-400 font-semibold mb-4">
              <XCircle className="w-5 h-5" /> {t.report.dealBreakers}
            </h3>
            <ul className="space-y-3">
              {report.rejectionReasons.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <span className="text-red-500 mt-1 shrink-0">•</span> <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Risks */}
          <div className="bg-yellow-50/50 dark:bg-zinc-900/20 border border-yellow-200 dark:border-yellow-900/30 rounded-2xl p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400 font-semibold mb-4">
              <AlertTriangle className="w-5 h-5" /> {t.report.risks}
            </h3>
            <ul className="space-y-3">
              {report.risks.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <span className="text-yellow-500 mt-1 shrink-0">•</span> <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Improvements */}
          <div className="bg-green-50/50 dark:bg-zinc-900/20 border border-green-200 dark:border-green-900/30 rounded-2xl p-6 shadow-sm">
            <h3 className="flex items-center gap-2 text-green-600 dark:text-green-400 font-semibold mb-4">
              <CheckCircle className="w-5 h-5" /> {t.report.quickWins}
            </h3>
            <ul className="space-y-3">
              {report.improvements.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm text-zinc-700 dark:text-zinc-300">
                  <span className="text-green-500 mt-1 shrink-0">•</span> <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Tools: Download Recording */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-8">
            <h2 className="text-xl font-bold mb-6 text-zinc-900 dark:text-white">{t.report.tools}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <p className="text-zinc-500 dark:text-zinc-400 text-sm">{t.report.toolsDesc}</p>
                    <div className="flex gap-3">
                        {recordingBlob ? (
                            <button 
                                onClick={handleDownloadRecording}
                                className="flex items-center gap-2 px-4 py-3 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium transition w-full justify-center shadow-lg shadow-brand-500/20"
                            >
                                <Download className="w-4 h-4" />
                                {t.report.downloadRec} ({(recordingBlob.size / 1024 / 1024).toFixed(1)} MB)
                            </button>
                        ) : (
                             <div className="flex items-center gap-2 px-4 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 rounded-lg text-sm font-medium w-full justify-center border border-zinc-200 dark:border-zinc-700 cursor-not-allowed">
                                <Download className="w-4 h-4" />
                                {t.report.noRec}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
};
