# DeckMaster KS

An AI-powered fundraising coach for startups. Turn your raw idea into an investor-ready pitch deck, simulate investor meetings, and find the right VCs.

## Features

- **Deck Builder**: AI-generated slide structure, content, and visuals (using Gemini 2.5 Flash Image).
- **Pitch Simulator**: Real-time voice or chat simulation with AI investor personas (Tier-1 VC, Angel, etc.).
- **Smart Outreach**: Match with investors based on your project details and generate personalized cold emails.

## Tech Stack

- **Framework**: React + Vite
- **Language**: TypeScript
- **AI**: Google Gemini API (Multimodal: Text, Image, Audio)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

## Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/deckmaster-ks.git
   cd deckmaster-ks
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Environment Variables**
   Create a `.env` file in the root directory:
   ```env
   VITE_API_KEY=your_google_gemini_api_key
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

## Deployment

This project is ready to be deployed on Vercel, Netlify, or Zeabur.
