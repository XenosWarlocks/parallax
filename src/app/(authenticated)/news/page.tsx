'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { 
  Rss, 
  Sparkles, 
  Search, 
  RefreshCw, 
  Loader2, 
  ExternalLink, 
  FileText, 
  Copy, 
  Check, 
  Calendar,
  AlertCircle,
  TrendingUp,
  MessageSquare,
  Bookmark
} from 'lucide-react'

export default function NewsHubPage() {
  const [articles, setArticles] = useState<any[]>([])
  const [drafts, setDrafts] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [generatingDraftId, setGeneratingDraftId] = useState<string | null>(null)
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null)
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  
  // Sync results state
  const [syncResult, setSyncResult] = useState<{ added: number } | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const supabase = createClient()
  const categories = ['All', 'AI', 'Cybersecurity', 'Cloud', 'SaaS', 'Partnerships', 'Startups']

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch news articles ordered by score desc, date desc
      const { data: articlesData, error: articlesErr } = await supabase
        .from('news_articles')
        .select('*')
        .order('relevance_score', { ascending: false })
        .order('published_at', { ascending: false })

      if (articlesErr) throw articlesErr

      // Fetch existing drafts for the user
      const { data: draftsData, error: draftsErr } = await supabase
        .from('linkedin_drafts')
        .select('*')
        .eq('user_id', user.id)

      if (draftsErr) throw draftsErr

      // Map drafts by article_id; safely parse content in case Supabase returns it as a string
      const draftsMap: Record<string, any> = {}
      draftsData?.forEach((d) => {
        draftsMap[d.article_id] = {
          ...d,
          content: typeof d.content === 'string' ? JSON.parse(d.content) : d.content,
        }
      })

      setArticles(articlesData || [])
      setDrafts(draftsMap)
    } catch (err) {
      console.error('Error fetching news hub data:', err)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSyncFeeds = async () => {
    try {
      setSyncing(true)
      setSyncResult(null)
      setErrorMessage(null)
      const res = await fetch('/api/news/sync', {
        method: 'POST'
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Feed sync failed')

      setSyncResult({ added: data.added_articles })
      
      // Refresh articles list
      await fetchData()
    } catch (err: any) {
      console.error(err)
      setErrorMessage(err.message || 'Feed sync failed. Please try again.')
    } finally {
      setSyncing(false)
    }
  }

  const handleGenerateDraft = async (articleId: string) => {
    try {
      setGeneratingDraftId(articleId)
      setErrorMessage(null)
      const res = await fetch('/api/news/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleId })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate draft')

      // Save draft in state
      setDrafts(prev => ({
        ...prev,
        [articleId]: data.draft
      }))
    } catch (err: any) {
      console.error(err)
      setErrorMessage(err.message || 'Draft generation failed. Please try again.')
    } finally {
      setGeneratingDraftId(null)
    }
  }

  const handleCopyDraft = (articleId: string, draftContent: any) => {
    // Formulate copy text
    const textToCopy = `
${draftContent.hook}

${draftContent.analysis}

Business Impact:
${draftContent.business_impact}

Key Takeaway:
${draftContent.takeaway}

${draftContent.question}
`.trim()

    navigator.clipboard.writeText(textToCopy)
    setCopiedDraftId(articleId)
    setTimeout(() => {
      setCopiedDraftId(null)
    }, 2000)
  }

  // Filters logic
  const filteredArticles = articles.filter((art) => {
    const matchesSearch = 
      (art.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (art.summary || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (art.source || '').toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = selectedCategory === 'All' || art.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-indigo-100 to-purple-200">
            AI Tech News Hub
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            AI-curated business, cloud, cybersecurity, and SaaS updates scored for partnerships.
          </p>
        </div>
        <button
          onClick={handleSyncFeeds}
          disabled={syncing}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition-all duration-300 shadow-lg shadow-indigo-600/20 cursor-pointer self-start disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          <span>{syncing ? 'Syncing Feeds...' : 'Sync RSS Feeds'}</span>
        </button>
      </div>

      {/* Sync Results Banner */}
      {syncResult && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>Successfully updated news channels! Added <strong>{syncResult.added}</strong> new articles.</span>
          </div>
          <button
            onClick={() => setSyncResult(null)}
            className="text-emerald-500 hover:text-emerald-300 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Error Banner */}
      {errorMessage && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-300 cursor-pointer ml-4 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-4">
        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search news title, summary, source..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 glass-input text-xs"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 pb-2 border-b border-slate-900">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 text-xs font-semibold rounded-2xl border transition-all duration-200 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300 font-bold'
                  : 'border-slate-900 text-slate-400 hover:text-slate-200 hover:border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Stream */}
      {loading ? (
        <div className="py-24 text-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
          <p className="text-sm text-slate-500">Curating global technology news...</p>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="glass-panel rounded-3xl p-16 text-center space-y-3">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl w-12 h-12 flex items-center justify-center text-slate-400 mx-auto">
            <Rss className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-200">No articles found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try resetting search keywords or click "Sync RSS Feeds" above to fetch new industry updates.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredArticles.map((art) => {
            const hasDraft = !!drafts[art.id]
            const draft = drafts[art.id]
            const isGenerating = generatingDraftId === art.id
            const isCopied = copiedDraftId === art.id

            return (
              <div 
                key={art.id} 
                className="glass-panel rounded-3xl p-6 border border-slate-900 space-y-6 transition hover:border-slate-800"
              >
                {/* Meta header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900 pb-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded">
                      {art.category}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-400 font-semibold">{art.source}</span>
                    <span className="text-slate-550 shrink-0 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(art.published_at).toLocaleDateString()}</span>
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">Gemini BD Score:</span>
                    <span className="px-2.5 py-1 text-xs font-bold bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 rounded-lg flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{art.relevance_score}/100</span>
                    </span>
                  </div>
                </div>

                {/* Article Info */}
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-slate-200 leading-snug">
                    {art.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed max-w-4xl">
                    {art.summary}
                  </p>
                  <a 
                    href={art.url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold pt-1 cursor-pointer"
                  >
                    <span>Read Original Article</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Actions & Draft section */}
                <div className="pt-4 border-t border-slate-900/60 space-y-4">
                  {!hasDraft ? (
                    <button
                      onClick={() => handleGenerateDraft(art.id)}
                      disabled={isGenerating}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-2xl text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition cursor-pointer disabled:opacity-50"
                    >
                      {isGenerating ? (
                        <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      <span>{isGenerating ? 'Writing LinkedIn Post...' : 'Generate LinkedIn Draft'}</span>
                    </button>
                  ) : (
                    <div className="bg-slate-950/60 border border-indigo-500/15 rounded-3xl p-5 md:p-6 space-y-5">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                          <FileText className="w-4 h-4" />
                          <span>Generated LinkedIn Post</span>
                        </div>
                        <button
                          onClick={() => handleCopyDraft(art.id, draft.content)}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-900 hover:border-slate-800 rounded-xl text-xs font-semibold text-slate-300 hover:text-indigo-400 transition cursor-pointer"
                        >
                          {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          <span>{isCopied ? 'Copied Post!' : 'Copy to Clipboard'}</span>
                        </button>
                      </div>

                      {/* Post Contents */}
                      <div className="space-y-4 text-xs md:text-sm text-slate-350 leading-relaxed font-sans select-all whitespace-pre-line">
                        <p className="font-semibold text-slate-200">{draft.content.hook}</p>
                        <p>{draft.content.analysis}</p>
                        <div>
                          <p className="font-semibold text-indigo-400 flex items-center gap-1.5 text-xs mb-1 uppercase tracking-wider">
                            <TrendingUp className="w-3.5 h-3.5" />
                            <span>Business Impact</span>
                          </p>
                          <p className="bg-slate-900/40 p-3 rounded-2xl border border-slate-900">{draft.content.business_impact}</p>
                        </div>
                        <div>
                          <p className="font-semibold text-indigo-400 flex items-center gap-1.5 text-xs mb-1 uppercase tracking-wider">
                            <Bookmark className="w-3.5 h-3.5" />
                            <span>Key Takeaway</span>
                          </p>
                          <p className="bg-slate-900/40 p-3 rounded-2xl border border-slate-900">{draft.content.takeaway}</p>
                        </div>
                        <p className="font-semibold text-slate-200 border-t border-slate-900/80 pt-3">{draft.content.question}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
