import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { 
  Users, 
  Calendar, 
  Sparkles, 
  TrendingUp, 
  Rss, 
  ArrowRight,
  Plus,
  Briefcase,
  FileText
} from 'lucide-react'

export const revalidate = 0 // Disable cache to ensure dashboard remains real-time

export default async function DashboardPage() {
  const supabase = await createClient()
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // 1. Fetch Metrics
  const { count: totalLeads } = await supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: totalEvents } = await supabase
    .from('events')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const firstDayOfMonth = new Date()
  firstDayOfMonth.setDate(1)
  firstDayOfMonth.setHours(0, 0, 0, 0)
  
  const { count: leadsThisMonth } = await supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('created_at', firstDayOfMonth.toISOString())

  // 2. Fetch all leads to compute Top Companies
  const { data: allLeads } = await supabase
    .from('leads')
    .select('company')
    .eq('user_id', user.id)

  const companyCounts: Record<string, number> = {}
  allLeads?.forEach((lead) => {
    const company = lead.company?.trim()
    if (company) {
      companyCounts[company] = (companyCounts[company] || 0) + 1
    }
  })
  const topCompanies = Object.entries(companyCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)

  // 3. Fetch Recent Uploads
  const { data: recentLeads } = await supabase
    .from('leads')
    .select('*, events(event_name)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5)

  // 4. Fetch Top Scored News
  const { data: topStories } = await supabase
    .from('news_articles')
    .select('*')
    .order('relevance_score', { ascending: false })
    .limit(3)

  // 5. Fetch Recent Drafts
  const { data: recentDrafts } = await supabase
    .from('linkedin_drafts')
    .select('id, created_at, content, news_articles(title)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(3)

  return (
    <div className="space-y-10">
      {/* Header and Welcome */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-indigo-100 to-purple-200">
            Executive Dashboard
          </h1>
          <p className="text-slate-400 mt-2">
            Welcome back! Here is a summary of your event leads and AI news intelligence.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link
            href="/leads/upload"
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition-all duration-300 shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Photo Lead</span>
          </Link>
          <Link
            href="/events"
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 font-semibold text-sm transition-all duration-300 cursor-pointer"
          >
            <span>Events Calendar</span>
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Metric 1 */}
        <div className="glass-panel rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all duration-500" />
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Total Leads</span>
            <div className="p-3 bg-indigo-500/10 rounded-2xl text-indigo-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-100">{totalLeads || 0}</span>
            <p className="text-xs text-indigo-400 mt-2 font-medium">Scanned and registered</p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-panel rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl group-hover:bg-purple-500/10 transition-all duration-500" />
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Leads This Month</span>
            <div className="p-3 bg-purple-500/10 rounded-2xl text-purple-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-100">{leadsThisMonth || 0}</span>
            <p className="text-xs text-purple-400 mt-2 font-medium">Captured in June 2026</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-panel rounded-3xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all duration-500" />
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Events Attended</span>
            <div className="p-3 bg-emerald-500/10 rounded-2xl text-emerald-400">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-3xl font-bold text-slate-100">{totalEvents || 0}</span>
            <p className="text-xs text-emerald-400 mt-2 font-medium">Conferences & networking</p>
          </div>
        </div>
      </div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Recent Uploads & Top Companies (Col span 2) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Recent Uploads */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <span>Recent Captured Leads</span>
              </h2>
              <Link href="/leads" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1">
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            
            <div className="divide-y divide-slate-900">
              {!recentLeads || recentLeads.length === 0 ? (
                <div className="py-6 text-center text-slate-500 text-sm">
                  No leads captured yet. Start uploading business card photos.
                </div>
              ) : (
                recentLeads.map((lead) => (
                  <div key={lead.id} className="py-4 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 uppercase font-semibold shrink-0">
                        {lead.full_name?.charAt(0) || lead.company?.charAt(0) || 'L'}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-200 truncate">{lead.full_name || 'Unnamed Lead'}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {lead.designation ? `${lead.designation} at ` : ''}
                          <span className="text-indigo-300 font-medium">{lead.company || 'Unknown Company'}</span>
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="px-2.5 py-1 text-[10px] font-semibold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-full">
                        {lead.status}
                      </span>
                      <p className="text-[10px] text-slate-500 mt-1">
                        {(lead.events as any)?.event_name || 'N/A'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Top Companies Represented */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-indigo-400" />
              <span>Top Companies in Pipeline</span>
            </h2>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {topCompanies.length === 0 ? (
                <div className="col-span-2 py-4 text-center text-slate-500 text-sm">
                  Companies list will populate as leads are captured.
                </div>
              ) : (
                topCompanies.map(([company, count]) => (
                  <div key={company} className="flex items-center justify-between p-4 bg-slate-900/40 border border-slate-900 rounded-2xl">
                    <span className="font-semibold text-slate-200 truncate pr-2">{company}</span>
                    <span className="px-2.5 py-1 text-xs font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-lg shrink-0">
                      {count} {count === 1 ? 'lead' : 'leads'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Column: AI news & drafts (Col span 1) */}
        <div className="space-y-8">
          
          {/* Curated AI/Tech News */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <Rss className="w-5 h-5 text-indigo-400" />
                <span>Top Ranked News</span>
              </h2>
              <Link href="/news" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1">
                <span>Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-4">
              {!topStories || topStories.length === 0 ? (
                <div className="py-6 text-center text-slate-500 text-sm">
                  No news articles collected yet. Hit sync in the News Hub.
                </div>
              ) : (
                topStories.map((story) => (
                  <a
                    key={story.id}
                    href={story.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block p-4 rounded-2xl bg-slate-900/40 border border-slate-900 hover:border-indigo-500/20 hover:bg-slate-900/60 transition-all duration-300 group"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-md">
                        {story.category}
                      </span>
                      <span className="text-xs font-semibold text-emerald-400 shrink-0 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        <span>{story.relevance_score}/100</span>
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-200 mt-2 line-clamp-2 group-hover:text-indigo-300 transition-colors">
                      {story.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 truncate">
                      {story.source} • {new Date(story.published_at).toLocaleDateString()}
                    </p>
                  </a>
                ))
              )}
            </div>
          </div>

          {/* Recent Generated Drafts */}
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-400" />
              <span>Recent LinkedIn Posts</span>
            </h2>

            <div className="space-y-4">
              {!recentDrafts || recentDrafts.length === 0 ? (
                <div className="py-6 text-center text-slate-500 text-sm">
                  No LinkedIn drafts generated yet.
                </div>
              ) : (
                recentDrafts.map((draft) => {
                  const content = (draft.content as any)
                  const hookText = typeof content === 'string' ? content : content?.hook || ''
                  return (
                    <div
                      key={draft.id}
                      className="p-4 rounded-2xl bg-slate-900/40 border border-slate-900 space-y-2"
                    >
                      <p className="text-[10px] text-slate-400 font-semibold truncate uppercase">
                        {(draft.news_articles as any)?.title || 'News Update'}
                      </p>
                      <p className="text-xs text-slate-300 line-clamp-3 italic">
                        "{hookText}"
                      </p>
                      <p className="text-[9px] text-indigo-400">
                        Generated {new Date(draft.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  )
                })
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  )
}
