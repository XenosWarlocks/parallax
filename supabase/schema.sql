-- Supabase Database Schema for Event Intelligence Hub

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. EVENTS TABLE
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    event_name TEXT NOT NULL,
    location TEXT,
    date DATE,
    notes TEXT,
    summary JSONB DEFAULT NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid()
);

-- Index for user_id to speed up queries
CREATE INDEX IF NOT EXISTS idx_events_user_id ON public.events(user_id);

-- Enable RLS for events
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Policies for events
CREATE POLICY "Users can view their own events" 
    ON public.events FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own events" 
    ON public.events FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own events" 
    ON public.events FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own events" 
    ON public.events FOR DELETE 
    USING (auth.uid() = user_id);


-- 3. LEADS TABLE
CREATE TABLE IF NOT EXISTS public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    first_name TEXT,
    last_name TEXT,
    full_name TEXT,
    designation TEXT,
    company TEXT,
    email TEXT,
    phone TEXT,
    linkedin_url TEXT,
    website TEXT,
    notes TEXT,
    image_url TEXT,
    source TEXT DEFAULT 'manual', -- e.g., 'business_card', 'event_badge', 'manual'
    status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Qualified', 'Opportunity', 'Closed')),
    tags TEXT[] DEFAULT '{}',
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid()
);

-- Indexes for leads
CREATE INDEX IF NOT EXISTS idx_leads_user_id ON public.leads(user_id);
CREATE INDEX IF NOT EXISTS idx_leads_event_id ON public.leads(event_id);
CREATE INDEX IF NOT EXISTS idx_leads_email ON public.leads(email);
CREATE INDEX IF NOT EXISTS idx_leads_phone ON public.leads(phone);

-- Enable RLS for leads
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Policies for leads
CREATE POLICY "Users can view their own leads" 
    ON public.leads FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own leads" 
    ON public.leads FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own leads" 
    ON public.leads FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own leads" 
    ON public.leads FOR DELETE 
    USING (auth.uid() = user_id);


-- 4. CURATED AI NEWS ARTICLES TABLE (Shared across users)
CREATE TABLE IF NOT EXISTS public.news_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    title TEXT NOT NULL,
    source TEXT,
    url TEXT UNIQUE NOT NULL,
    published_at TIMESTAMPTZ,
    summary TEXT,
    relevance_score INTEGER CHECK (relevance_score BETWEEN 1 AND 100),
    category TEXT CHECK (category IN ('AI', 'Cybersecurity', 'Cloud', 'SaaS', 'Partnerships', 'Startups'))
);

CREATE INDEX IF NOT EXISTS idx_news_url ON public.news_articles(url);
CREATE INDEX IF NOT EXISTS idx_news_relevance ON public.news_articles(relevance_score DESC);

-- Enable RLS for news articles
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;

-- Policies for news articles
CREATE POLICY "Authenticated users can read news articles" 
    ON public.news_articles FOR SELECT 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can insert news articles" 
    ON public.news_articles FOR INSERT 
    WITH CHECK (auth.role() = 'authenticated');


-- 5. LINKEDIN DRAFTS TABLE
CREATE TABLE IF NOT EXISTS public.linkedin_drafts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    article_id UUID NOT NULL REFERENCES public.news_articles(id) ON DELETE CASCADE,
    content JSONB NOT NULL, -- Hook, Analysis, Business Impact, Takeaway, Question
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid()
);

CREATE INDEX IF NOT EXISTS idx_drafts_user_id ON public.linkedin_drafts(user_id);
CREATE INDEX IF NOT EXISTS idx_drafts_article_id ON public.linkedin_drafts(article_id);

-- Enable RLS for linkedin drafts
ALTER TABLE public.linkedin_drafts ENABLE ROW LEVEL SECURITY;

-- Policies for linkedin drafts
CREATE POLICY "Users can view their own drafts" 
    ON public.linkedin_drafts FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own drafts" 
    ON public.linkedin_drafts FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own drafts" 
    ON public.linkedin_drafts FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own drafts" 
    ON public.linkedin_drafts FOR DELETE 
    USING (auth.uid() = user_id);


-- 6. STORAGE BUCKET CONFIGURATION & RLS POLICIES FOR LEAD PHOTOS
-- (This assumes supabase storage.buckets table is present, standard in Supabase)
-- We insert the bucket config:
INSERT INTO storage.buckets (id, name, public)
VALUES ('lead-photos', 'lead-photos', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for storage objects (bucket: lead-photos)
CREATE POLICY "Allow authenticated users to read lead photos"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'lead-photos' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert lead photos"
    ON storage.objects FOR INSERT
    WITH CHECK (bucket_id = 'lead-photos' AND auth.role() = 'authenticated');

CREATE POLICY "Allow users to delete their own lead photos"
    ON storage.objects FOR DELETE
    USING (bucket_id = 'lead-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
