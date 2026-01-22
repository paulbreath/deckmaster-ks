
import React, { useEffect, useRef, useState } from 'react';
import { ProjectDetails, InvestorPersonaId, ChatMessage, FeedbackReport, Language } from '../types';
import { Send, FileBarChart, Mic, Phone, PhoneOff, Volume2, VolumeX, BarChart3, Loader2 } from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { useTranslation } from '../i18n';
import { LiveServerMessage } from '@google/genai';

interface SimulationViewProps {
  project: ProjectDetails;
  persona: InvestorPersonaId;
  language: Language;
  onComplete: (report: FeedbackReport, audioBlob?: Blob) => void;
  onCancel: () => void;
}

// Audio Helpers
function base64ToUint8Array(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function float32ToInt16(float32Array: Float32Array) {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return int16Array;
}

function arrayBufferToBase64(buffer: ArrayBuffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const SlideView: React.FC<SimulationViewProps> = ({ project, persona, language, onComplete, onCancel }) => {
  const t = useTranslation(language);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Live Audio State
  const [isCallActive, setIsCallActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Live API Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioQueueRef = useRef<AudioBufferSourceNode[]>([]);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  // Recording Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const recordingDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  // Initialize Text Chat Session on Mount
  useEffect(() => {
    // This ensures sendMessage works even if Live Call is not started.
    // Also provides the initial greeting.
    let mounted = true;
    const initChat = async () => {
        try {
            const initialMsg = await geminiService.startSimulation(persona, project, language);
            if (mounted && messages.length === 0) {
                setMessages([{ id: 'init', role: 'model', content: initialMsg, timestamp: Date.now() }]);
            }
        } catch (e) {
            console.error("Failed to init simulation", e);
        }
    };
    initChat();
    return () => { mounted = false; };
  }, []); // Run once on mount

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCall();
    };
  }, []);

  // --- Live API Logic ---

  const startCall = async () => {
    setIsConnecting(true);
    try {
      // 1. Setup Audio Input
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass({ sampleRate: 16000 }); // Downsample to 16k preferred
      audioContextRef.current = audioContext;

      // 2. Setup Recording Destination
      const recDest = audioContext.createMediaStreamDestination();
      recordingDestRef.current = recDest;
      
      // Connect Microphone to Recorder
      const micSource = audioContext.createMediaStreamSource(stream);
      micSource.connect(recDest);
      
      // Setup MediaRecorder
      const recorder = new MediaRecorder(recDest.stream, { mimeType: 'audio/webm' });
      recorder.ondataavailable = (e) => {
          if (e.data.size > 0) recordingChunksRef.current.push(e.data);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      recordingChunksRef.current = []; // Clear old recordings

      // 3. Connect to Gemini Live
      sessionPromiseRef.current = geminiService.connectLiveSession(
        persona, 
        project, 
        language,
        {
          onOpen: () => {
             console.log("Live Session Connected");
             setIsCallActive(true);
             setIsConnecting(false);
             processAudioInput(stream, audioContext);
          },
          onMessage: handleLiveMessage,
          onClose: () => {
             console.log("Live Session Closed");
             stopCall();
          },
          onError: (err) => {
             console.error("Live Session Error", err);
             stopCall();
          }
        }
      );

    } catch (e) {
      console.error("Failed to start call", e);
      setIsConnecting(false);
      alert("Could not access microphone or connect to AI.");
    }
  };

  const processAudioInput = (stream: MediaStream, audioContext: AudioContext) => {
    const source = audioContext.createMediaStreamSource(stream);
    // Buffer size 4096 is a good balance for latency/stability in ScriptProcessor
    const processor = audioContext.createScriptProcessor(4096, 1, 1);
    
    processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      // Convert Float32 to Int16 PCM
      const pcmInt16 = float32ToInt16(inputData);
      const base64Data = arrayBufferToBase64(pcmInt16.buffer);
      
      sessionPromiseRef.current?.then(session => {
        session.sendRealtimeInput({
          media: {
            mimeType: 'audio/pcm;rate=16000',
            data: base64Data
          }
        });
      });
    };

    source.connect(processor);
    processor.connect(audioContext.destination); // Necessary for script processor to run
    
    inputSourceRef.current = source;
    processorRef.current = processor;
  };

  const handleLiveMessage = async (message: LiveServerMessage) => {
    // 1. Handle Audio Output
    const audioData = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
    if (audioData && audioContextRef.current) {
        const ctx = audioContextRef.current;
        try {
            const audioBytes = base64ToUint8Array(audioData);
            
            // Re-interpret bytes as Int16
            const dataInt16 = new Int16Array(audioBytes.buffer);
            const float32 = new Float32Array(dataInt16.length);
            for(let i=0; i<dataInt16.length; i++) {
                float32[i] = dataInt16[i] / 32768.0;
            }
            
            const audioBuffer = ctx.createBuffer(1, float32.length, 24000); // Model output is usually 24k
            audioBuffer.copyToChannel(float32, 0);

            const source = ctx.createBufferSource();
            source.buffer = audioBuffer;
            
            // Connect to Speakers
            source.connect(ctx.destination);
            
            // Connect to Recorder (if active)
            if (recordingDestRef.current) {
                source.connect(recordingDestRef.current);
            }
            
            // Scheduling
            const currentTime = ctx.currentTime;
            const startTime = Math.max(currentTime, nextStartTimeRef.current);
            source.start(startTime);
            nextStartTimeRef.current = startTime + audioBuffer.duration;
            
            audioQueueRef.current.push(source);
            source.onended = () => {
                const idx = audioQueueRef.current.indexOf(source);
                if (idx > -1) audioQueueRef.current.splice(idx, 1);
            };

        } catch(e) {
            console.error("Audio decode error", e);
        }
    }

    // 2. Handle Interruption
    if (message.serverContent?.interrupted) {
        // Stop all currently playing audio
        audioQueueRef.current.forEach(source => {
            try { source.stop(); } catch(e){}
        });
        audioQueueRef.current = [];
        nextStartTimeRef.current = 0;
    }

    // 3. Handle Transcripts (for UI & Report)
    const serverContent = message.serverContent as any; 
    
    if (serverContent?.outputTranscription?.text) {
         appendMessage('model', serverContent.outputTranscription.text);
    }
    
    if (serverContent?.inputTranscription?.text) {
        appendMessage('user', serverContent.inputTranscription.text);
    }
  };

  const appendMessage = (role: 'user' | 'model', text: string) => {
    setMessages(prev => {
        const lastMsg = prev[prev.length - 1];
        if (lastMsg && lastMsg.role === role) {
            return [
                ...prev.slice(0, -1),
                { ...lastMsg, content: lastMsg.content + text }
            ];
        }
        return [...prev, {
            id: Date.now().toString(),
            role,
            content: text,
            timestamp: Date.now()
        }];
    });
  };

  const stopCall = () => {
    // Stop Recorder
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current = null;
    }

    if (processorRef.current) {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
    }
    if (inputSourceRef.current) {
        inputSourceRef.current.disconnect();
    }
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
    }
    
    setIsCallActive(false);
    setIsConnecting(false);
    
    sessionPromiseRef.current?.then((session: any) => {
        if(session.close) session.close();
    });
    sessionPromiseRef.current = null;
  };

  // --- Text Fallback Logic ---

  const handleSendText = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      if (isCallActive) {
         sessionPromiseRef.current?.then(session => {
            session.sendRealtimeInput({ text: { text: input } });
         });
      } else {
         const responseText = await geminiService.sendMessage(input);
         setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'model', content: responseText, timestamp: Date.now() }]);
      }
    } catch (e) {
      console.error(e);
      // If session not started error occurs here, it means useEffect init failed or wasn't fast enough, 
      // but usually the useEffect handles it.
    } finally {
      setIsTyping(false);
    }
  };

  const handleEndSimulation = async () => {
    stopCall();
    setIsAnalyzing(true);
    
    // Create Audio Blob if recording exists
    let audioBlob: Blob | undefined = undefined;
    if (recordingChunksRef.current.length > 0) {
        audioBlob = new Blob(recordingChunksRef.current, { type: 'audio/webm' });
    }

    try {
      const report = await geminiService.analyzeSession(messages, project, language);
      onComplete(report, audioBlob);
    } catch (e) {
      alert("Error analyzing session. Please try again.");
      console.error(e);
      setIsAnalyzing(false);
    }
  };

  const getPersonaLabel = (id: InvestorPersonaId) => {
      switch(id) {
          case 'friendly-angel': return t.personas.angel.label;
          case 'tier1-vc': return t.personas.vc.label;
          case 'corporate-vc': return t.personas.corp.label;
          case 'skeptical-analyst': return t.personas.analyst.label;
          case 'hard-mode': return t.personas.dragon.label;
          default: return id;
      }
  };

  return (
    <div className="flex flex-col h-full bg-zinc-100 dark:bg-zinc-950 transition-colors duration-300 relative">
      {/* Header Info */}
      <div className="flex-none p-4 border-b border-zinc-200 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/50 flex justify-between items-center z-10 backdrop-blur-md">
        <div>
           <div className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{t.sim.progress}</div>
           <div className="font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
                {project.name} vs. {getPersonaLabel(persona)}
                {isCallActive && <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>}
           </div>
        </div>
        <div className="flex gap-3 items-center">
            {/* Call Toggle */}
            {!isCallActive ? (
                <button 
                    onClick={startCall}
                    disabled={isConnecting}
                    className="flex items-center gap-2 px-4 py-2 bg-zinc-900 dark:bg-white text-white dark:text-black rounded-full font-medium shadow-lg hover:scale-105 transition disabled:opacity-50"
                >
                    {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
                    {isConnecting ? t.sim.connecting : t.sim.startCall}
                </button>
            ) : (
                <button 
                    onClick={stopCall}
                    className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-full font-medium shadow-lg hover:bg-red-600 transition animate-in fade-in"
                >
                    <PhoneOff className="w-4 h-4" />
                    {t.sim.endCall}
                </button>
            )}

            <div className="h-6 w-px bg-zinc-300 dark:bg-zinc-700 mx-2"></div>

            <button onClick={onCancel} className="px-3 py-2 text-sm text-zinc-500 hover:text-zinc-800 dark:hover:text-white transition">
                {t.sim.cancel}
            </button>
            <button 
                onClick={handleEndSimulation}
                disabled={isAnalyzing || messages.length < 1}
                className="flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg text-sm font-medium shadow-md shadow-brand-500/10 transition disabled:opacity-50"
            >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileBarChart className="w-4 h-4" />}
                {t.sim.end}
            </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        
        {/* Messages */}
        {messages.length === 0 && !isCallActive && (
             <div className="flex flex-col items-center justify-center h-full text-zinc-400 dark:text-zinc-600 opacity-50">
                 <BarChart3 className="w-16 h-16 mb-4" />
                 <p>{t.sim.hint}</p>
             </div>
        )}

        {messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] md:max-w-[70%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed shadow-sm whitespace-pre-wrap ${
              m.role === 'user' 
                ? 'bg-brand-600 text-white rounded-br-none' 
                : 'bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-bl-none border border-zinc-200 dark:border-zinc-700'
            }`}>
              {m.content}
            </div>
          </div>
        ))}

        {/* Call Visualizer (Overlay or Inline) */}
        {isCallActive && (
            <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 flex flex-col items-center gap-4 z-20 pointer-events-none">
                <div className="flex items-center gap-1.5 h-12">
                     {/* Fake visualizer bars */}
                     {[...Array(5)].map((_, i) => (
                         <div key={i} className="w-1.5 bg-brand-500 rounded-full animate-pulse" style={{ height: `${Math.random() * 20 + 10}px`, animationDuration: `${0.5 + Math.random() * 0.5}s` }}></div>
                     ))}
                </div>
                <div className="bg-black/60 backdrop-blur text-white px-4 py-1 rounded-full text-xs font-mono">
                    {t.sim.voiceOn}
                </div>
            </div>
        )}
      </div>

      {/* Input Area (Hidden/Disabled during call to encourage voice, or kept for mixed mode) */}
      <div className={`flex-none p-4 bg-white dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 transition-colors duration-300 ${isCallActive ? 'opacity-50 pointer-events-none' : ''}`}>
        <div className="relative max-w-4xl mx-auto flex gap-3">
            <input 
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendText()}
                placeholder={isCallActive ? "Voice call active..." : t.sim.inputPlace}
                disabled={isTyping || isAnalyzing || isCallActive}
                className="flex-1 bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl px-4 py-3 text-zinc-900 dark:text-white placeholder:text-zinc-500 dark:placeholder:text-zinc-600 focus:outline-none focus:border-brand-500 transition disabled:opacity-50"
            />
            <button 
                onClick={handleSendText}
                disabled={!input.trim() || isTyping || isAnalyzing || isCallActive}
                className="bg-zinc-900 dark:bg-zinc-200 hover:bg-black dark:hover:bg-white text-white dark:text-black p-3 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition shadow-sm"
            >
                <Send className="w-5 h-5" />
            </button>
        </div>
      </div>
    </div>
  );
};
