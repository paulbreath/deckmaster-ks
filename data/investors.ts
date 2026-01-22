
import { InvestmentFirm } from '../types';

export const INVESTOR_DB: InvestmentFirm[] = [
  // --- TIER 1: Pure Play Gaming (Priority) ---
  {
    id: 'bitkraft',
    name: 'Bitkraft Ventures',
    tier: 'tier_1',
    website: 'https://www.bitkraft.vc',
    focus_industries: ['gaming', 'web3', 'interactive_media'],
    focus_sub_industries: ['gaming_platforms', 'esports', 'game_studios'],
    stages: ['Seed', 'Series A'],
    regions: ['Global'],
    investment_thesis: "Synthetic reality, gaming infrastructure, and immersive interactive media.",
    exclusion_rules: ["No pure gambling", "No hardware without software"],
    priority_score: 10,
    contact_methods: [
      { type: 'contact_form', value: 'https://www.bitkraft.vc/contact', notes: 'Preferred' },
      { type: 'role_email', value: 'pitch@bitkraft.vc' }
    ]
  },
  {
    id: 'makers_fund',
    name: 'Makers Fund',
    tier: 'tier_1',
    website: 'https://makersfund.com',
    focus_industries: ['gaming', 'entertainment'],
    focus_sub_industries: ['content', 'tech', 'social'],
    stages: ['Seed', 'Series A', 'Series B'],
    regions: ['Global'],
    investment_thesis: "Deep belief in the evolution of interactive entertainment.",
    exclusion_rules: [],
    priority_score: 10,
    contact_methods: [
      { type: 'contact_form', value: 'https://makersfund.com/contact' }
    ]
  },
  {
    id: 'play_ventures',
    name: 'Play Ventures',
    tier: 'tier_1',
    website: 'https://www.playventures.vc',
    focus_industries: ['gaming'],
    focus_sub_industries: ['mobile', 'f2p', 'web3'],
    stages: ['Pre-Seed', 'Seed'],
    regions: ['Global'],
    investment_thesis: "We invest in the best early stage game studios and games services startups.",
    exclusion_rules: [],
    priority_score: 9,
    contact_methods: [
        { type: 'contact_form', value: 'https://www.playventures.vc/contact' }
    ]
  },
  {
    id: 'griffin_gaming',
    name: 'Griffin Gaming Partners',
    tier: 'tier_1',
    website: 'https://griffingp.com',
    focus_industries: ['gaming'],
    focus_sub_industries: ['platform', 'infrastructure', 'content'],
    stages: ['Series A', 'Series B'],
    regions: ['Global'],
    investment_thesis: "Investing at the intersection of gaming, media, and technology.",
    exclusion_rules: ["Too early stage (Pre-seed)"],
    priority_score: 9,
    contact_methods: [
        { type: 'contact_form', value: 'https://griffingp.com/contact' }
    ]
  },
  {
    id: 'konvoy',
    name: 'Konvoy Ventures',
    tier: 'tier_1',
    website: 'https://konvoy.vc',
    focus_industries: ['gaming'],
    focus_sub_industries: ['technology', 'platforms', 'infrastructure'],
    stages: ['Seed', 'Series A'],
    regions: ['Global'],
    investment_thesis: " investing in the infrastructure and technology of the gaming industry.",
    exclusion_rules: [],
    priority_score: 9,
    contact_methods: [
        { type: 'contact_form', value: 'https://konvoy.vc/contact' }
    ]
  },

  // --- TIER 2: Tech & Crossover (Requires Tech/Platform Angle) ---
  {
    id: 'a16z_games',
    name: 'a16z Games',
    tier: 'tier_2',
    website: 'https://a16z.com/games',
    focus_industries: ['gaming', 'tech'],
    focus_sub_industries: ['consumer', 'metaverse', 'infrastructure'],
    stages: ['Seed', 'Series A'],
    regions: ['Global'],
    investment_thesis: "Games as the next major social network.",
    exclusion_rules: ["No simple reskins"],
    priority_score: 9,
    contact_methods: [
      { type: 'contact_form', value: 'https://a16z.com/contact' }
    ]
  },
  {
    id: 'lightspeed',
    name: 'Lightspeed Venture',
    tier: 'tier_2',
    website: 'https://lsvp.com',
    focus_industries: ['gaming', 'consumer', 'enterprise'],
    focus_sub_industries: ['platform', 'saas'],
    stages: ['Seed', 'Series A', 'Growth'],
    regions: ['Global'],
    investment_thesis: "Backing bold innovations in consumer and enterprise sectors.",
    exclusion_rules: [],
    priority_score: 8,
    contact_methods: [
        { type: 'contact_form', value: 'https://lsvp.com/contact' }
    ]
  },
  {
    id: 'index_ventures',
    name: 'Index Ventures',
    tier: 'tier_2',
    website: 'https://www.indexventures.com',
    focus_industries: ['gaming', 'tech'],
    focus_sub_industries: ['creator_economy', 'mobile'],
    stages: ['Seed', 'Series A'],
    regions: ['Europe', 'US'],
    investment_thesis: "Relationship-driven investing for tech-enabled businesses.",
    exclusion_rules: [],
    priority_score: 8,
    contact_methods: [
        { type: 'contact_form', value: 'https://www.indexventures.com/contact' }
    ]
  },

  // --- TIER 3: Strategic (Requires Synergy) ---
  {
    id: 'tencent_games',
    name: 'Tencent Investment',
    tier: 'tier_3',
    website: 'https://www.tencent.com',
    focus_industries: ['gaming'],
    focus_sub_industries: ['mobile_games', 'pc_games'],
    stages: ['Series A', 'Series B', 'Acquisition'],
    regions: ['Global', 'Asia'],
    investment_thesis: "Strategic synergy with Tencent's publishing and ecosystem.",
    exclusion_rules: ["No direct competitors to core IP"],
    priority_score: 7,
    contact_methods: [
        { type: 'contact_form', value: 'https://www.tencent.com/contact' }
    ]
  },
  {
    id: 'sony_innovation',
    name: 'Sony Innovation Fund',
    tier: 'tier_3',
    website: 'https://www.sonyinnovationfund.com',
    focus_industries: ['entertainment', 'fintech'],
    focus_sub_industries: ['console', 'vr', 'ip'],
    stages: ['Seed', 'Series A'],
    regions: ['Global'],
    investment_thesis: "Next generation entertainment and technology.",
    exclusion_rules: [],
    priority_score: 7,
    contact_methods: [
        { type: 'contact_form', value: 'https://www.sonyinnovationfund.com/contact' }
    ]
  },

  // --- TIER 4: Regional / Generalist (Backup) ---
  {
    id: 'cherry_ventures',
    name: 'Cherry Ventures',
    tier: 'tier_4',
    website: 'https://www.cherry.vc',
    focus_industries: ['tech', 'software'],
    focus_sub_industries: ['consumer'],
    stages: ['Pre-Seed', 'Seed'],
    regions: ['Europe'],
    investment_thesis: "Founders first, European focus.",
    exclusion_rules: [],
    priority_score: 6,
    contact_methods: [
        { type: 'contact_form', value: 'https://www.cherry.vc/pitch' },
        { type: 'role_email', value: 'hello@cherry.vc' }
    ]
  },
  {
    id: 'founders_fund',
    name: 'Founders Fund',
    tier: 'tier_4',
    website: 'https://foundersfund.com',
    focus_industries: ['hard_tech', 'consumer'],
    focus_sub_industries: [],
    stages: ['Seed', 'Series A'],
    regions: ['US'],
    investment_thesis: "Building the future, not just apps.",
    exclusion_rules: [],
    priority_score: 6,
    contact_methods: [
        { type: 'contact_form', value: 'https://foundersfund.com/contact' }
    ]
  }
];
