import React, { useState, useEffect, useRef } from 'react';
import { ProjectDetails, Language, ChatMessage } from '../types';
import { useTranslation } from '../i18n';
import { geminiService } from '../services/geminiService';
import { Sparkles, Send, Mic, Loader2, StopCircle, ArrowRight } from 'lucide-react';

interface IdeaWizardProps {
  language: Language;
  onClose: () => void;
  onComplete: (details: ProjectDetails) => void;
}

export const IdeaWizard: React.FC<IdeaWizardProps> = ({ language, onClose, onComplete }) => {
  const t = useTranslation(language);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const startChat = async () => {
      setIsTyping(true);
      try {
        const welcomeText = await geminiService.startCoFounderChat(language);
        setMessages([{
          id: 'init',
          role: 'model',
          content: welcomeText,
          timestamp: Date.now()
        }]);
      } catch (e) {
        console.error("Failed to start chat", e);
      } finally {
        setIsTyping(false);
      }
    };
    startChat();
  }, [language]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const responseText = await geminiService.sendCoFounderMessage(input);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'model',
        content: responseText,
        timestamp: Date.now()
      }]);
    } catch (e) {
      console.error(e);
    } finally {
      setIsTyping(false);
    }
  };

  const toggleVoice = () => {
    if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in this browser. Please use Chrome/Edge/Safari.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language === 'zh' ? 'zh-CN' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => {
        console.error("Speech error", event);
        setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => (prev ? prev + ' ' : '') + transcript);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const details = await geminiService.generateDeckFromChat(messages, language);
      onComplete(details);
    } catch (e) {
      console.error(e);
      alert("Failed to generate deck. Please try again or provide more details.");
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-4xl h-[85vh] rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex-none p-4 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2 text-zinc-900 dark:text-white">
              <Sparkles className="w-5 h-5 text-brand-500" />
              {t.wizard.title}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.wizard.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
             {messages.length > 2 && (
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="hidden md:flex items-center gap-2 px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-black font-semibold rounded-lg text-sm hover:opacity-90 transition disabled:opacity-50"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {t.wizard.generateBtn}
                </button>
             )}
             <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white transition p-2">✕</button>
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-4 bg-zinc-50/50 dark:bg-zinc-950/50" ref={scrollRef}>
          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl px-5 py-3 text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
                m.role === 'user' 
                  ? 'bg-brand-600 text-white rounded-br-none' 
                  : 'bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-bl-none border border-zinc-200 dark:border-zinc-700'
              }`}>
                {m.content}
              </div>
            </div>
          ))}
          {isTyping && (
             <div className="flex justify-start">
               <div className="bg-white dark:bg-zinc-800 rounded-2xl rounded-bl-none px-4 py-3 flex gap-1 items-center border border-zinc-200 dark:border-zinc-700 shadow-sm">
                 <div className="w-1.5 h-1.5 bg-zinc-400 dark:bg-zinc-500 rounded-full typing-dot"></div>
                 <div className="w-1.5 h-1.5 bg-zinc-400 dark:bg-zinc-500 rounded-full typing-dot"></div>
                 <div className="w-1.5 h-1.5 bg-zinc-400 dark:bg-zinc-500 rounded-full typing-dot"></div>
               </div>
             </div>
          )}
          {isGenerating && (
             <div className="flex flex-col items-center justify-center py-8 space-y-3 animate-in fade-in">
                 <div className="relative">
                    <div className="absolute inset-0 bg-brand-500 blur-xl opacity-20 rounded-full animate-pulse"></div>
                    <Loader2 className="w-8 h-8 text-brand-500 animate-spin relative z-10" />
                 </div>
                 <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{t.wizard.refining}</p>
             </div>
          )}
        </div>

        {/* Input Area */}
        <div className="flex-none p-4 bg-white dark:bg-zinc-900 border-t border-zinc-200 dark:border-zinc-800">
           {messages.length > 2 && (
              <button 
                onClick={handleGenerate}
                disabled={isGenerating}
                className="md:hidden w-full mb-3 flex items-center justify-center gap-2 px-4 py-3 bg-zinc-900 dark:bg-white text-white dark:text-black font-semibold rounded-xl text-sm shadow-lg disabled:opacity-50"
              >
                 {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                 {t.wizard.generateBtn}
              </button>
           )}
           
           <div className="relative flex gap-2">
              <button
                onClick={toggleVoice}
                disabled={isGenerating || isTyping}
                className={`p-3 rounded-xl transition flex-shrink-0 flex items-center justify-center ${
                    isListening 
                    ? 'bg-red-500 text-white animate-pulse' 
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                }`}
                title="Voice Input"
              >
                  {isListening ? <StopCircle className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={isListening ? "Listening..." : "Type your idea..."}
                disabled={isGenerating || isTyping}
                className="flex-1 bg-zinc-100 dark:bg-zinc-800 border-0 rounded-xl px-4 py-3 text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:ring-2 focus:ring-brand-500 outline-none transition"
              />
              
              <button
                onClick={handleSend}
                disabled={!input.trim() || isGenerating || isTyping}
                className="p-3 bg-brand-600 hover:bg-brand-500 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm"
              >
                <Send className="w-5 h-5" />
              </button>
           </div>
           <p className="text-center text-[10px] text-zinc-400 mt-2">
             {t.wizard.step1Desc}
           </p>
        </div>
      </div>
    </div>
  );
};