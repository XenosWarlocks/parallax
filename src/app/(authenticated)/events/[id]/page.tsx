'use client'

import { useState, useEffect, useCallback, use } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  Sparkles, 
  Loader2, 
  Plus, 
  User, 
  Building2, 
  Briefcase,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  FileText
} from 'lucide-react'

export default function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const eventId = resolvedParams.id

  const [event, setEvent] = useState<any | null>(null)
  const [leads, setLeads] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [summarizing, setSummarizing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchEventData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch Event details
      const { data: eventData, error: eventErr } = await supabase
        .from('events')
        .select('*')
        .eq('id', eventId)
        .eq('user_id', user.id)
        .single()

      if (eventErr) throw eventErr
      setEvent(eventData)

      // Fetch Leads at this event
      const { data: leadsData, error: leadsErr } = await supabase
        .from('leads')
        .select('*')
        .eq('event_id', eventId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (leadsErr) throw leadsErr
      setLeads(leadsData || [])
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to load event data.')
    } finally {
      setLoading(false)
    }
  }, [supabase, eventId])

  useEffect(() => {
    fetchEventData()
  }, [fetchEventData])

  const handleGenerateSummary = async () => {
    try {
      setSummarizing(true)
      setError(null)

      const res = await fetch(`/api/events/${eventId}/summary`, {
        method: 'POST',
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate event summary')

      setEvent(data.event)
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'An error occurred during summary generation.')
    } finally {
      setSummarizing(false)
    }
  }

  if (loading) {
    return (
      <div className="py-32 text-center space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
        <p className="text-sm text-slate-500">Retrieving event intelligence...</p>
      </div>
    )
  }

  if (error && !event) {
    return (
      <div className="space-y-4 text-center max-w-md mx-auto py-24">
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-2xl text-sm">
          {error}
        </div>
        <Link href="/events" className="inline-flex items-center gap-2 text-indigo-400 hover:text-indigo-300 text-sm font-semibold">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Events</span>
        </Link>
      </div>
    )
  }

  const aiSummary = event?.summary

  return (
    <div className="space-y-10">
      {/* Back & Breadcrumb navigation */}
      <Link 
        href="/events" 
        className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-400 text-sm font-semibold transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Events</span>
      </Link>

      {/* Event Header Banner */}
      <div className="glass-panel-glow rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="space-y-3 min-w-0">
          <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight leading-tight truncate">
            {event?.event_name}
          </h1>
          
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
            {event?.date && (
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>{new Date(event.date).toLocaleDateString('en-US', { dateStyle: 'long' })}</span>
              </div>
            )}
            {event?.location && (
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>{event.location}</span>
              </div>
            )}
          </div>

          {event?.notes && (
            <p className="text-sm text-slate-300 max-w-2xl pt-2 border-t border-slate-900/60">
              {event.notes}
            </p>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-3">
          <Link
            href="/leads/upload"
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Capture Lead</span>
          </Link>
        </div>
      </div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left/Main Column: Event Leads (Col span 2) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel rounded-3xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-200">Leads Captured ({leads.length})</h2>
            </div>

            {leads.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No leads captured for this event yet. Start scanning business cards!
              </div>
            ) : (
              <div className="space-y-4">
                {leads.map((lead) => (
                  <div 
                    key={lead.id} 
                    className="p-4 rounded-2xl bg-slate-900/30 border border-slate-900/60 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:border-slate-800 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-400 font-semibold uppercase">
                        {lead.full_name?.charAt(0) || lead.company?.charAt(0) || 'L'}
                      </div>
                      <div>
                        <p className="font-bold text-slate-200 text-sm">{lead.full_name || 'Unnamed Lead'}</p>
                        <p className="text-xs text-slate-400">
                          {lead.designation ? `${lead.designation} at ` : ''}
                          <span className="text-indigo-300 font-medium">{lead.company}</span>
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4 justify-between sm:justify-end shrink-0">
                      <span className="px-2.5 py-1 text-[10px] font-bold bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-full">
                        {lead.status}
                      </span>
                      <Link 
                        href="/leads"
                        className="p-2 border border-slate-900 hover:border-slate-800 hover:bg-slate-900 rounded-xl text-slate-400 hover:text-slate-200 transition cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: AI Intelligence Report Summary */}
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-6 space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-indigo-400" />
                <span>AI intelligence Report</span>
              </h2>
            </div>

            {/* Error in AI block */}
            {error && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl">
                {error}
              </div>
            )}

            {summarizing ? (
              <div className="py-12 text-center space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-indigo-400 mx-auto" />
                <p className="text-xs text-slate-400">Gemini is synthesizing leads pipeline, company networks, and strategic partnership synergies...</p>
              </div>
            ) : aiSummary ? (
              <div className="space-y-6 text-sm">
                
                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-900/40 border border-slate-900 rounded-2xl">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Companies</span>
                    <span className="text-lg font-bold text-indigo-300 mt-1 block">
                      {aiSummary.companies?.length || 0}
                    </span>
                  </div>
                  <div className="p-4 bg-slate-900/40 border border-slate-900 rounded-2xl">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">Industries</span>
                    <span className="text-lg font-bold text-indigo-300 mt-1 block">
                      {aiSummary.industries?.length || 0}
                    </span>
                  </div>
                </div>

                {/* Industries Represented */}
                {aiSummary.industries?.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-400">Industries Present:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {aiSummary.industries.map((ind: string) => (
                        <span key={ind} className="px-2 py-0.5 text-[10px] font-bold bg-slate-950 border border-slate-900 text-indigo-400 rounded">
                          {ind}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Strategic Synergy */}
                <div className="space-y-2 border-t border-slate-900 pt-4">
                  <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Partnership Synergy:</span>
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed italic bg-slate-950/45 p-3 rounded-2xl border border-slate-900">
                    {aiSummary.partnership_opportunities}
                  </p>
                </div>

                {/* Recommended Actions */}
                {aiSummary.recommended_actions?.length > 0 && (
                  <div className="space-y-2 border-t border-slate-900 pt-4">
                    <span className="text-xs font-semibold text-slate-400 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Recommended Actions:</span>
                    </span>
                    <ul className="space-y-1.5 list-disc pl-4 text-xs text-slate-300">
                      {aiSummary.recommended_actions.map((act: string, idx: number) => (
                        <li key={idx} className="leading-normal">{act}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Regenerate Trigger */}
                <button
                  onClick={handleGenerateSummary}
                  disabled={leads.length === 0}
                  className="w-full py-3 border border-indigo-500/20 hover:border-indigo-500/40 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/5 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Update AI Intelligence Report</span>
                </button>
              </div>
            ) : (
              <div className="py-6 text-center space-y-4 text-sm">
                <p className="text-slate-400 text-xs">
                  Generate a strategic executive summary of companies, industries, synergies, and action items for this event.
                </p>
                <button
                  onClick={handleGenerateSummary}
                  disabled={leads.length === 0}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-slate-100 rounded-2xl text-xs font-bold transition shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate AI Report</span>
                </button>
                {leads.length === 0 && (
                  <p className="text-[10px] text-slate-500 italic">
                    Capture at least 1 lead to run AI summary analysis.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
