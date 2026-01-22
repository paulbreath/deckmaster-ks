
import { GoogleGenAI, Type, Schema, Chat, Modality, LiveServerMessage } from "@google/genai";
import { ProjectDetails, InvestorPersonaId, FeedbackReport, ChatMessage, Language, IdeaAnalysis, InvestmentFirm, InvestorMatch } from "../types";

const getApiKey = (): string => {
  // Support Vite (import.meta.env) and Standard (process.env)
  // Zeabur/Vite requires variables to start with VITE_ to be exposed to the client
  const key = (import.meta as any).env?.VITE_API_KEY || process.env.API_KEY;
  
  if (!key) {
    console.error("API Key is missing. Please ensure VITE_API_KEY is set in your environment variables.");
    throw new Error("API Key is missing.");
  }
  return key;
};

// ... (Existing Schemas: analysisSchema, deckSchema, feedbackSchema) ...
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    isValid: { type: Type.BOOLEAN, description: "Set to false if input is nonsense, too short (e.g. '111', 'test', 'asdf'), or clearly not a business idea." },
    validationMessage: { type: Type.STRING, description: "If invalid, explain why politely. If valid, set to empty string." },
    summary: { type: Type.STRING, description: "A concise summary of what the user is trying to build. If invalid, return empty string." },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 strong points. If invalid, return empty array." },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 critical gaps. If invalid, return empty array." },
    suggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3 suggestions. If invalid, return empty array." },
    refinedOneLiner: { type: Type.STRING, description: "Improved one-liner. If invalid, return empty string." },
    strategicAngle: { type: Type.STRING, description: "Strategic narrative. If invalid, return empty string." }
  },
  required: ["isValid", "validationMessage", "summary", "strengths", "weaknesses", "suggestions", "refinedOneLiner", "strategicAngle"]
};

const deckSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: "Suggested Project Name" },
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.ARRAY, items: { type: Type.STRING } },
          speakerNotes: { type: Type.STRING },
          imagePrompt: { type: Type.STRING, description: "A creative, artistic prompt to generate a high-quality, abstract or photorealistic background/illustration for this slide using generative AI. Avoid text in the image." }
        },
        required: ["title", "content", "speakerNotes", "imagePrompt"]
      }
    },
    visualStyle: { 
      type: Type.STRING, 
      enum: ['minimal', 'tech', 'professional', 'creative'],
      description: "The visual aesthetic that best fits this startup's brand identity. 'tech' for AI/SaaS/Web3. 'minimal' for Modern/Clean. 'professional' for Corporate/Finance. 'creative' for Consumer/Design." 
    },
    highlights: { type: Type.STRING, description: "Summary of key highlights" },
    businessModel: { type: Type.STRING, description: "Summary of business model" },
    traction: { type: Type.STRING, description: "Realistic placeholder traction if missing" },
    ask: { type: Type.STRING, description: "Realistic ask structure if missing" },
    targetMarket: { type: Type.STRING, description: "Defined Target Market" }
  },
  required: ["name", "slides", "highlights", "businessModel", "traction", "ask", "targetMarket", "visualStyle"]
};

const feedbackSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    readinessScore: { type: Type.INTEGER, description: "Total score from 0 to 100" },
    scores: {
      type: Type.OBJECT,
      properties: {
        clarity: { type: Type.INTEGER, description: "Clarity of communication (0-20)" },
        logic: { type: Type.INTEGER, description: "Internal logic consistency (0-20)" },
        marketPotential: { type: Type.INTEGER, description: "Market size and opportunity (0-20)" },
        executionStrategy: { type: Type.INTEGER, description: "Go-to-market and operations (0-20)" },
        investmentAppeal: { type: Type.INTEGER, description: "Overall attractiveness to investors (0-20)" }
      },
      required: ["clarity", "logic", "marketPotential", "executionStrategy", "investmentAppeal"]
    },
    rejectionReasons: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Top 3 brutal reasons for rejection" },
    risks: { type: Type.ARRAY, items: { type: Type.STRING }, description: "High risk assumptions identified" },
    improvements: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Actionable next steps" },
    closingThoughts: { type: Type.STRING, description: "Professional, candid verdict" }
  },
  required: ["readinessScore", "scores", "rejectionReasons", "risks", "improvements", "closingThoughts"]
};

const PERSONA_INSTRUCTIONS: Record<InvestorPersonaId, string> = {
  'friendly-angel': "Role: Friendly Angel Investor. Preference: Founder stories, motivation, team chemistry. Tolerance: High. Rejection Trigger: Unclear logic or lack of hustle. Tone: Warm but asking clarifying questions to help the founder.",
  'tier1-vc': "Role: Partner at Tier-1 VC (like Sequoia/a16z). Preference: Massive TAM, exponential growth, moats. Tolerance: Low. Rejection Trigger: Market too small, growth too slow. Tone: Professional, impatient, cutting straight to the metrics.",
  'corporate-vc': "Role: Corporate VC (e.g., Google Ventures, Salesforce Ventures). Preference: Strategic synergy with parent company, ecosystem value. Tolerance: Medium. Rejection Trigger: No strategic fit or competitive threat. Tone: Professional, looking for integration angles.",
  'skeptical-analyst': "Role: Senior Analyst. Preference: Hard data, unit economics, validation. Tolerance: Extremely Low. Rejection Trigger: Unproven assumptions, fuzzy math. Tone: Critical, forensic, drilling into details.",
  'hard-mode': "Role: 'Dragon' Investor. Preference: None (stress test). Tolerance: Zero. Rejection Trigger: Any weakness. Tone: Aggressive, interrupts, challenges every claim."
};

const PERSONA_VOICES: Record<InvestorPersonaId, string> = {
  'friendly-angel': 'Puck',    // Tenor, lighter, friendlier
  'tier1-vc': 'Kore',          // Baritone, serious
  'corporate-vc': 'Fenrir',    // Deep, authoritative
  'skeptical-analyst': 'Charon', // Analytical
  'hard-mode': 'Kore'          // Assertive
};

export class GeminiService {
  private ai: GoogleGenAI;
  private chatSession: Chat | null = null;
  private coFounderSession: Chat | null = null;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: getApiKey() });
  }

  // --- Idea Wizard / Co-Founder Mode ---

  async startCoFounderChat(language: Language): Promise<string> {
    const langInstruction = language === 'zh' 
      ? "Language: Chinese (Simplified). Speak naturally and professionally." 
      : "Language: English.";

    const systemInstruction = `
      You are an expert Startup Co-Founder and Strategist.
      
      GOAL:
      Help the user clarify their startup idea so we can generate a perfect pitch deck.
      
      BEHAVIOR:
      1. Ask for the idea.
      2. If the idea is vague (e.g., "111", "test"), politely ask for a real business concept.
      3. If the idea is good, ask 1-2 critical clarifying questions (e.g., about Market Size, Revenue Model, or Secret Sauce).
      4. Suggest a "Strategic Angle" or pivot if you see a weakness.
      5. Once you have enough info (Problem, Solution, Market, Biz Model), suggest: "I think we have enough to build a solid deck. Shall I generate it now?"
      
      TONE:
      Encouraging, smart, but critical when necessary. Like a YC Partner.
      ${langInstruction}
    `;

    this.coFounderSession = this.ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: { systemInstruction }
    });

    const response = await this.coFounderSession.sendMessage({ 
      message: language === 'zh' ? "Hi, introduce yourself and ask me what I'm building." : "Hi, introduce yourself and ask me what I'm building." 
    });

    return response.text || (language === 'zh' ? "你好！我是你的AI联合创始人。告诉我你想做什么项目？" : "Hi! I'm your AI Co-Founder. Tell me about your startup idea.");
  }

  async sendCoFounderMessage(message: string): Promise<string> {
    if (!this.coFounderSession) throw new Error("Co-Founder session not started");
    const response = await this.coFounderSession.sendMessage({ message });
    return response.text || "...";
  }

  async generateDeckFromChat(chatHistory: ChatMessage[], language: Language): Promise<ProjectDetails> {
    const transcript = chatHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    return this.extractProjectDetails(transcript, language);
  }

  async extractProjectDetails(input: string | { mimeType: string, data: string }, language: Language): Promise<ProjectDetails> {
    const langInstruction = language === 'zh' ? "Output in Chinese (Simplified)." : "Output in English.";

    const promptText = `
      You are an expert Pitch Deck Designer.
      
      TASK:
      Extract structured startup details from the input content and generate a pitch deck structure.
      The input might be a pitch deck (PDF/Image) or text notes.
      
      REQUIREMENTS:
      1. Infer missing details creatively if they weren't explicitly stated, based on the context.
      2. Create 8-10 slides.
      3. For each slide, you MUST provide an 'imagePrompt'. This prompt will be used by an AI image generator to create a stunning visual for that slide. It should be descriptive, artistic, and suitable for a business presentation.
      4. Select a 'visualStyle' that best fits the startup (minimal, tech, professional, creative).
      5. ${langInstruction}
    `;

    let parts: any[] = [{ text: promptText }];

    if (typeof input === 'string') {
        parts.push({ text: `INPUT CONTENT:\n${input}` });
    } else {
        parts.push({
            inlineData: {
                mimeType: input.mimeType,
                data: input.data
            }
        });
    }

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: deckSchema,
      }
    });

    const result = JSON.parse(response.text || "{}");
    
    return {
      name: result.name || "Untitled Project",
      oneLiner: result.oneLiner || "",
      targetMarket: result.targetMarket || "",
      highlights: result.highlights,
      businessModel: result.businessModel,
      traction: result.traction,
      ask: result.ask,
      slides: result.slides,
      visualStyle: result.visualStyle
    };
  }

  async generateImage(prompt: string): Promise<string | undefined> {
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
        config: {
          imageConfig: { aspectRatio: "16:9" }
        }
      });
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
           return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    } catch (e) {
      console.error("Image generation failed", e);
    }
    return undefined;
  }

  // --- Live API (Real-time Audio) ---

  async connectLiveSession(
    persona: InvestorPersonaId, 
    project: ProjectDetails, 
    language: Language,
    callbacks: {
        onOpen: () => void;
        onMessage: (message: LiveServerMessage) => void;
        onClose: () => void;
        onError: (err: any) => void;
    }
  ) {
    const langInstruction = language === 'zh' 
      ? "IMPORTANT: You MUST speak in Chinese (Simplified)." 
      : "IMPORTANT: You MUST speak in English.";

    const systemInstruction = `
      ${PERSONA_INSTRUCTIONS[persona]}
      
      ${langInstruction}

      You are currently talking to the founder of "${project.name}" in a LIVE VOICE CALL.
      
      PROJECT CONTEXT:
      - One Liner: ${project.oneLiner}
      - Market: ${project.targetMarket}
      - Highlights: ${project.highlights}
      - Business Model: ${project.businessModel}
      - Traction: ${project.traction}
      - Ask: ${project.ask}

      GOAL:
      Simulate a high-pressure investor meeting. 
      
      RULES:
      1. Keep your responses SHORT and conversational (max 1-2 sentences). This is a voice conversation, not a written email.
      2. Interrupt if the founder is rambling (the system handles this, but you can be verbally impatient).
      3. Ask ONE tough question at a time.
      4. If the founder gives a vague answer, drill down aggressively.
      
      START:
      Start by introducing yourself briefly (in character) and asking the first question.
    `;

    const voiceName = PERSONA_VOICES[persona] || 'Kore';

    return this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: callbacks.onOpen,
        onmessage: callbacks.onMessage,
        onclose: callbacks.onClose,
        onerror: callbacks.onError,
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
        systemInstruction: { parts: [{ text: systemInstruction }] },
        inputAudioTranscription: {}, 
        outputAudioTranscription: {}, 
      },
    });
  }

  // --- Text-based Simulation (Fallback or Hybrid) ---

  async startSimulation(persona: InvestorPersonaId, project: ProjectDetails, language: Language): Promise<string> {
    const langInstruction = language === 'zh' 
      ? "IMPORTANT: You MUST speak in Chinese (Simplified)." 
      : "IMPORTANT: You MUST speak in English.";

    const systemInstruction = `
      ${PERSONA_INSTRUCTIONS[persona]}
      ${langInstruction}
      
      Simulate a high-pressure investor meeting (Chat-based).
      Project: ${project.name}
      Context: ${project.oneLiner}
    `;

    this.chatSession = this.ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction,
        temperature: 0.8,
      }
    });

    const response = await this.chatSession.sendMessage({ 
      message: `Start the meeting now. Introduce yourself.` 
    });
    
    return response.text || (language === 'zh' ? "你好，准备好开始了吗？" : "Hello, I'm ready to hear your pitch.");
  }

  async sendMessage(message: string): Promise<string> {
    if (!this.chatSession) throw new Error("Session not started");
    const response = await this.chatSession.sendMessage({ message });
    return response.text || "...";
  }

  async analyzeSession(chatHistory: ChatMessage[], project: ProjectDetails, language: Language): Promise<FeedbackReport> {
    const transcript = chatHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n');
    const langInstruction = language === 'zh' ? "Output report in Chinese (Simplified)." : "Output in English.";

    const prompt = `
      Analyze this pitch simulation transcript.
      
      Project: ${project.name}
      One-Liner: ${project.oneLiner}

      TRANSCRIPT:
      ${transcript}

      TASK:
      Generate a brutal, honest feedback report.
      ${langInstruction}
      
      SCORING (0-20 each):
      1. Clarity
      2. Logic
      3. Market Potential
      4. Execution Strategy
      5. Investment Appeal
    `;

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: feedbackSchema,
      }
    });

    const text = response.text;
    if (!text) throw new Error("Failed to generate report");
    return JSON.parse(text) as FeedbackReport;
  }

  async generateContent(type: 'cold-email' | 'script', project: ProjectDetails, feedback: FeedbackReport, language: Language): Promise<string> {
    const langInstruction = language === 'zh' ? "Write in Chinese (Simplified)." : "Write in English.";
    
    const prompt = `
      You are a world-class fundraising copywriter.
      Project: ${project.name}
      Context: ${project.oneLiner}
      Weaknesses to fix: ${feedback.improvements.join(', ')}
      Task: Write a ${type === 'cold-email' ? 'Cold Email' : 'Phone Script'}.
      ${langInstruction}
    `;

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });

    return response.text || "Could not generate content.";
  }

  // --- Outreach / Matching ---

  async matchInvestors(project: ProjectDetails, investors: InvestmentFirm[], language: Language): Promise<InvestorMatch[]> {
    const langInstruction = language === 'zh' ? "Output in Chinese (Simplified)." : "Output in English.";
    
    // We send a simplified version of the investor list to save tokens/complexity, 
    // focusing on their thesis and focus areas.
    const investorContext = investors.map(inv => ({
        id: inv.id,
        name: inv.name,
        tier: inv.tier,
        thesis: inv.investment_thesis,
        focus: inv.focus_industries,
        stage: inv.stages
    }));

    const prompt = `
      You are a VC Matchmaking Expert.
      
      PROJECT:
      Name: ${project.name}
      OneLiner: ${project.oneLiner}
      Market: ${project.targetMarket}
      Traction: ${project.traction}

      INVESTOR LIST:
      ${JSON.stringify(investorContext)}

      TASK:
      Analyze which investors are a GOOD fit for this project.
      Return a JSON array of matches.
      
      TIER LOGIC:
      - TIER 1 (Pure Play): Prioritize if project is Gaming.
      - TIER 2 (Tech/Cross): Only prioritize if project has deep tech, platform, or social angle. If just a simple game content, lower score.
      - TIER 3 (Strategic): Only prioritize if there is obvious synergy (e.g. mobile game for mobile publisher).
      - TIER 4 (Regional): Only prioritize if region matches.

      RULES:
      1. If the investor focus matches the project industry/stage, give a high score (>80).
      2. If not, give a low score (<50).
      3. Provide a 'reason' for the score.
      4. List potential 'dealBreakers' if any.
      5. Set decision to 'allow' if score > 70, else 'reject'.
      
      ${langInstruction}
      
      OUTPUT SCHEMA:
      Array of objects: { firmId, matchScore, reason, dealBreakers, decision }
    `;

    // We can use a schema for robust JSON parsing
    const matchResultSchema: Schema = {
        type: Type.ARRAY,
        items: {
            type: Type.OBJECT,
            properties: {
                firmId: { type: Type.STRING },
                matchScore: { type: Type.INTEGER },
                reason: { type: Type.STRING },
                dealBreakers: { type: Type.ARRAY, items: { type: Type.STRING } },
                decision: { type: Type.STRING, enum: ['allow', 'reject'] }
            },
            required: ['firmId', 'matchScore', 'reason', 'decision']
        }
    };

    const response = await this.ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: matchResultSchema
      }
    });

    return JSON.parse(response.text || "[]") as InvestorMatch[];
  }

  async generateTailoredOutreach(project: ProjectDetails, firm: InvestmentFirm, language: Language): Promise<{ subject: string, body: string }> {
      const langInstruction = language === 'zh' ? "Write in Chinese (Simplified)." : "Write in English.";
      
      const prompt = `
        You are writing a cold outreach email to a specific VC.
        
        PROJECT:
        ${project.oneLiner}
        Highlights: ${project.highlights}
        Traction: ${project.traction}
        
        TARGET FIRM:
        Name: ${firm.name}
        Thesis: ${firm.investment_thesis}
        Tier: ${firm.tier}
        
        TASK:
        Write a hyper-personalized email.
        1. Reference their thesis specifically in the opening.
        2. Bridge it to our project's traction.
        3. Keep it under 150 words.
        4. Include a catchy Subject Line.
        5. If Tier 3 (Strategic), focus on synergy. If Tier 1 (Gaming), focus on fun/retention.
        
        ${langInstruction}
        
        OUTPUT FORMAT (JSON):
        { "subject": "...", "body": "..." }
      `;

      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: 'application/json' }
      });

      return JSON.parse(response.text || "{}");
  }
}

export const geminiService = new GeminiService();
