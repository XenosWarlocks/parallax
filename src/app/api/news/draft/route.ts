import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateLinkedInDraft } from '@/lib/gemini'

export async function POST(request: Request) {
  try {
    // 1. Authenticate User
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Parse request payload
    const { articleId } = await request.json()
    if (!articleId) {
      return NextResponse.json({ error: 'Missing articleId' }, { status: 400 })
    }

    // 3. Fetch Article details
    const { data: article, error: articleErr } = await supabase
      .from('news_articles')
      .select('*')
      .eq('id', articleId)
      .single()

    if (articleErr || !article) {
      return NextResponse.json({ error: 'Article not found' }, { status: 404 })
    }

    // 4. Generate draft using Gemini
    console.log(`Generating LinkedIn draft for article: ${article.title}`)
    const draftContent = await generateLinkedInDraft(
      article.title,
      article.summary || '',
      article.category || 'AI',
      article.url
    )

    // 5. Store draft in Supabase (upsert so re-generation updates rather than failing or duplicating)
    const { data: savedDraft, error: saveErr } = await supabase
      .from('linkedin_drafts')
      .upsert(
        { article_id: articleId, content: draftContent, user_id: user.id },
        { onConflict: 'user_id,article_id' }
      )
      .select()
      .single()

    if (saveErr) {
      throw new Error(saveErr.message)
    }

    return NextResponse.json({ success: true, draft: savedDraft })
  } catch (error: any) {
    console.error('Error generating LinkedIn draft:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate LinkedIn draft' },
      { status: 500 }
    )
  }
}
