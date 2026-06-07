import { GoogleGenerativeAI } from '@google/generative-ai'

// Initialize Gemini API Client
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in environment variables.')
  }
  return new GoogleGenerativeAI(apiKey)
}

export interface ExtractedLead {
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  designation: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  website: string | null;
  notes: string | null;
}

/**
 * Extracts structured lead information from an image of a business card/badge/banner
 */
export async function extractLeadFromImage(
  base64Data: string,
  mimeType: string
): Promise<ExtractedLead> {
  const genAI = getGenAI()
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  })

  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType: mimeType,
    },
  }

  const prompt = `
    You are an AI assistant that extracts structured contact and lead information from images of business cards, event badges, booth banners, or other contact-sharing visuals.
    Analyze the provided image and extract all contact details.
    
    You must respond with a JSON object that strictly matches the following schema:
    {
      "first_name": "string or null",
      "last_name": "string or null",
      "full_name": "string or null. If not directly available, construct it by combining first and last name if possible.",
      "designation": "string or null (job title or role)",
      "company": "string or null (organization/company name)",
      "email": "string or null (valid email address)",
      "phone": "string or null (phone number)",
      "linkedin_url": "string or null (LinkedIn profile URL or handle)",
      "website": "string or null (company or personal website)",
      "notes": "string or null (additional context, e.g. services, booth information, or visual descriptions)"
    }

    Rules:
    - If a field is not present or cannot be determined from the image, return null for it.
    - Clean up phone numbers to standard format if possible.
    - Clean up website links (ensure http/https prefix or domain name).
    - Handle noisy, angled, or low-resolution images. Extract as much partial information as you can.
  `

  const result = await model.generateContent([prompt, imagePart])
  const text = result.response.text()
  return JSON.parse(text) as ExtractedLead
}

export interface EventSummary {
  total_leads: number;
  companies: string[];
  industries: string[];
  partnership_opportunities: string;
  recommended_actions: string[];
}

/**
 * Generates an AI summary for an event based on its associated leads
 */
export async function generateEventSummary(
  eventName: string,
  eventNotes: string,
  leads: any[]
): Promise<EventSummary> {
  const genAI = getGenAI()
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  })

  const prompt = `
    You are a strategic partnerships and business development director.
    You attended the event: "${eventName}" (Notes: "${eventNotes || 'None'}").
    Here is a list of leads you collected at the event (represented as a JSON list):
    ${JSON.stringify(leads, null, 2)}

    Based on these leads, analyze and compile an executive summary.
    Identify the companies represented, the main industries involved, potential partnership or sales opportunities, and recommend actionable follow-up steps.

    You must respond with a JSON object that strictly matches the following schema:
    {
      "total_leads": number (count of leads provided),
      "companies": ["string"] (unique, deduplicated list of company names),
      "industries": ["string"] (industries represented by the leads, e.g. SaaS, Fintech, AI, Healthtech),
      "partnership_opportunities": "string" (a detailed analysis of 2-3 paragraphs explaining the strategic partnership opportunities and synergies discovered),
      "recommended_actions": ["string"] (a list of 3-5 concrete, actionable follow-up actions for these leads)
    }
  `

  const result = await model.generateContent(prompt)
  const text = result.response.text()
  return JSON.parse(text) as EventSummary
}

export interface ScoredArticle {
  category: 'AI' | 'Cybersecurity' | 'Cloud' | 'SaaS' | 'Partnerships' | 'Startups';
  relevance_score: number;
  summary: string;
}

/**
 * Evaluates, categorizes, and scores a tech news article for partnerships/sales significance
 */
export async function scoreAndCategorizeArticle(
  title: string,
  content: string
): Promise<ScoredArticle> {
  const genAI = getGenAI()
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  })

  const prompt = `
    You are an AI intelligence analyst for a business development, sales, and partnerships professional.
    Analyze the following tech news article:
    Title: "${title}"
    Snippet/Content: "${content}"

    Determine the primary category: AI, Cybersecurity, Cloud, SaaS, Partnerships, or Startups.
    Evaluate the relevance score (1 to 100) based on how valuable this news is for:
    - Identifying new technology trends
    - Discovering business development & strategic partnership opportunities
    - Understanding cybersecurity and cloud infrastructure updates
    - Generating engaging, authoritative content for a LinkedIn audience of sales/partnerships professionals.

    Scoring Guidelines:
    - 80-100: Major breakthroughs, big partnership announcements (e.g. Anthropic partnering with AWS, OpenAI launching major API models, critical zero-days).
    - 50-79: Moderate interest, incremental product releases, minor cloud updates, standard funding rounds.
    - 1-49: Low relevance, niche features, highly technical code details, opinions.

    Generate a concise 1-2 sentence summary of the news in your own words.

    You must respond with a JSON object that strictly matches the following schema:
    {
      "category": "AI" | "Cybersecurity" | "Cloud" | "SaaS" | "Partnerships" | "Startups",
      "relevance_score": number (1 to 100),
      "summary": "string" (1-2 sentence clear summary focusing on business impact)
    }
  `

  const result = await model.generateContent(prompt)
  const text = result.response.text()
  return JSON.parse(text) as ScoredArticle;
}

export interface LinkedInDraft {
  hook: string;
  analysis: string;
  business_impact: string;
  takeaway: string;
  question: string;
}

/**
 * Generates a high-engagement LinkedIn draft based on an article's details
 */
export async function generateLinkedInDraft(
  title: string,
  summary: string,
  category: string,
  url: string
): Promise<LinkedInDraft> {
  const genAI = getGenAI()
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      responseMimeType: 'application/json',
    },
  })

  const prompt = `
    You are a thought leader in tech sales, partnerships, and business development.
    Write an engaging, high-impact LinkedIn post draft analyzing the following news article:
    Category: ${category}
    Title: ${title}
    Summary: ${summary}
    URL: ${url}

    Tone guidelines:
    - Professional, insightful, authentic, and direct.
    - NOT typical corporate PR speak.
    - NOT generic or full of buzzwords.
    - Engaging for sales, alliances, and partnership executives.

    Structure the draft precisely as a JSON object with these components:
    {
      "hook": "string (a bold statement, question, or surprising stat to grab attention in the first 2 lines)",
      "analysis": "string (1-2 short paragraphs explaining what this news actually means and why it matters)",
      "business_impact": "string (the commercial or strategic implications of this development for businesses)",
      "takeaway": "string (the main lesson or tactical advice for sales/partnership professionals)",
      "question": "string (an open-ended, thought-provoking question to drive comments and engagement)"
    }
  `

  const result = await model.generateContent(prompt)
  const text = result.response.text()
  return JSON.parse(text) as LinkedInDraft
}
