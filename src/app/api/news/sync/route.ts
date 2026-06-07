import { NextResponse } from 'next/server'
import Parser from 'rss-parser'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import { scoreAndCategorizeArticle } from '@/lib/gemini'

// List of high-quality RSS feeds for tech, AI, cloud, and startups news
const FEEDS = [
  { name: 'OpenAI Blog', url: 'https://hnrss.org/frontpage?q=OpenAI', defaultCategory: 'AI' },
  { name: 'Anthropic Blog', url: 'https://hnrss.org/frontpage?q=Anthropic', defaultCategory: 'AI' },
  { name: 'AWS News Blog', url: 'https://aws.amazon.com/blogs/aws/feed/', defaultCategory: 'Cloud' },
  { name: 'Google News AI', url: 'https://hnrss.org/frontpage?q=Google+AI', defaultCategory: 'AI' },
  { name: 'Cloudflare Blog', url: 'https://blog.cloudflare.com/rss/', defaultCategory: 'Cloud' },
  { name: 'Hacker News Show', url: 'https://hnrss.org/show', defaultCategory: 'Startups' },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/', defaultCategory: 'AI' },
  { name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews', defaultCategory: 'Cybersecurity' }
]

export async function GET(request: Request) {
  return await handleSync(request)
}

export async function POST(request: Request) {
  return await handleSync(request)
}

async function handleSync(request: Request) {
  try {
    // 1. Authorization Check (Bearer Token OR Authenticated User Session)
    const { searchParams } = new URL(request.url)
    const authHeader = request.headers.get('Authorization')
    const querySecret = searchParams.get('secret')
    const cronSecret = process.env.CRON_SECRET

    let isAuthorized = false

    // Check if token matching Cron Secret is provided
    if (cronSecret) {
      if (querySecret === cronSecret) {
        isAuthorized = true
      } else if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7)
        if (token === cronSecret) {
          isAuthorized = true
        }
      }
    }

    // Fallback: Check if there's a logged-in user triggering manual sync from UI
    if (!isAuthorized) {
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        isAuthorized = true
      }
    }

    if (!isAuthorized) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Initialize Parser and Admin Client
    const parser = new Parser()
    const adminSupabase = createAdminClient()
    const syncLogs: string[] = []
    let addedCount = 0

    syncLogs.push(`Starting sync at ${new Date().toISOString()}`)

    // 3. Process feeds sequentially
    for (const feedConfig of FEEDS) {
      syncLogs.push(`Processing feed: ${feedConfig.name}`)
      try {
        const feed = await parser.parseURL(feedConfig.url)
        
        // Take the top 3 newest items from each feed to respect limits & rate-limiting
        const items = feed.items.slice(0, 3)

        for (const item of items) {
          const title = item.title?.trim()
          const url = item.link?.trim()
          const publishedAt = item.pubDate || item.isoDate || new Date().toISOString()
          const contentSnippet = item.contentSnippet || item.content || item.summary || ''

          if (!title || !url) continue

          // Check if article is already stored
          const { data: existing, error: existError } = await adminSupabase
            .from('news_articles')
            .select('id')
            .eq('url', url)
            .maybeSingle()

          if (existError) {
            syncLogs.push(`Error checking existence of ${url}: ${existError.message}`)
            continue
          }

          if (existing) {
            // Article already parsed and stored, skip
            continue
          }

          // Evaluate with Gemini to categorize, rank, and summarize
          syncLogs.push(`Evaluating new article: ${title}`)
          let scoredData
          try {
            scoredData = await scoreAndCategorizeArticle(title, contentSnippet)
          } catch (geminiError: any) {
            syncLogs.push(`Gemini evaluation failed for "${title}": ${geminiError.message || geminiError}`)
            scoredData = {
              category: feedConfig.defaultCategory as any,
              relevance_score: 50,
              summary: contentSnippet.substring(0, 150) + '...'
            }
          }
          // Respect Gemini rate limits (free tier: 15 RPM → 500 ms keeps us well under 2 RPS)
          await new Promise(resolve => setTimeout(resolve, 500))

          // Write to database
          const { error: insertError } = await adminSupabase
            .from('news_articles')
            .insert([{
              title,
              source: feedConfig.name,
              url,
              published_at: new Date(publishedAt).toISOString(),
              summary: scoredData.summary,
              relevance_score: scoredData.relevance_score,
              category: scoredData.category
            }])

          if (insertError) {
            syncLogs.push(`Error inserting "${title}": ${insertError.message}`)
          } else {
            addedCount++
            syncLogs.push(`Successfully added: "${title}" (Relevance: ${scoredData.relevance_score})`)
          }
        }
      } catch (feedError: any) {
        syncLogs.push(`Failed to parse feed ${feedConfig.name}: ${feedError.message || feedError}`)
      }
    }

    return NextResponse.json({
      success: true,
      added_articles: addedCount,
      logs: syncLogs
    })
  } catch (error: any) {
    console.error('Error during RSS news sync:', error)
    return NextResponse.json(
      { error: error.message || 'RSS news sync failed' },
      { status: 500 }
    )
  }
}
