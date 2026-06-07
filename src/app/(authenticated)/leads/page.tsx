'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { 
  Plus, 
  Search, 
  Trash2, 
  Mail, 
  Phone, 
  Globe, 
  Calendar,
  Building2,
  AlertTriangle,
  Loader2,
  Tag,
  Briefcase
} from 'lucide-react'

const LinkedinIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
)


export default function LeadsPage() {
  const [leads, setLeads] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [eventFilter, setEventFilter] = useState('All')
  
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch leads with events joined
      const { data: leadsData, error: leadsErr } = await supabase
        .from('leads')
        .select('*, events(event_name)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (leadsErr) throw leadsErr

      // Fetch events for filter list
      const { data: eventsData, error: eventsErr } = await supabase
        .from('events')
        .select('id, event_name')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (eventsErr) throw eventsErr

      setLeads(leadsData || [])
      setEvents(eventsData || [])
    } catch (error) {
      console.error('Error fetching leads:', error)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleStatusChange = async (leadId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('leads')
        .update({ status: newStatus })
        .eq('id', leadId)

      if (error) throw error

      // Update in-memory state
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus } : l))
    } catch (err) {
      console.error('Failed to update status:', err)
      alert('Failed to update status')
    }
  }

  const handleDeleteLead = async (leadId: string) => {
    if (!confirm('Are you sure you want to delete this lead? This will also remove any linked storage files manually if needed.')) return

    try {
      const { error } = await supabase
        .from('leads')
        .delete()
        .eq('id', leadId)

      if (error) throw error

      // Update in-memory state
      setLeads(prev => prev.filter(l => l.id !== leadId))
    } catch (err) {
      console.error('Failed to delete lead:', err)
      alert('Failed to delete lead')
    }
  }

  // Filter logic
  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = 
      (lead.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.company || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.designation || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (lead.email || '').toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === 'All' || lead.status === statusFilter
    const matchesEvent = eventFilter === 'All' || lead.event_id === eventFilter

    return matchesSearch && matchesStatus && matchesEvent
  })

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'New': return 'bg-blue-500/10 border-blue-500/20 text-blue-400'
      case 'Contacted': return 'bg-amber-500/10 border-amber-500/20 text-amber-400'
      case 'Qualified': return 'bg-purple-500/10 border-purple-500/20 text-purple-400'
      case 'Opportunity': return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
      case 'Closed': return 'bg-slate-500/10 border-slate-500/20 text-slate-400'
      default: return 'bg-slate-500/10 text-slate-400'
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-indigo-100 to-purple-200">
            Leads Pipeline
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Manage your network contacts, follow-up progress, and pipeline statuses.
          </p>
        </div>
        <Link
          href="/leads/upload"
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition-all duration-300 shadow-lg shadow-indigo-600/20 self-start cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Capture Lead</span>
        </Link>
      </div>

      {/* Search and Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-900/40 p-4 border border-slate-900 rounded-3xl backdrop-blur-md">
        
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search leads name, company, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 glass-input text-xs"
          />
        </div>

        {/* Status Filter */}
        <div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full glass-input text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Contacted">Contacted</option>
            <option value="Qualified">Qualified</option>
            <option value="Opportunity">Opportunity</option>
            <option value="Closed">Closed</option>
          </select>
        </div>

        {/* Event Filter */}
        <div>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="w-full glass-input text-xs"
          >
            <option value="All">All Events</option>
            {events.map((evt) => (
              <option key={evt.id} value={evt.id}>
                {evt.event_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Leads Grid */}
      {loading ? (
        <div className="py-24 text-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
          <p className="text-sm text-slate-500">Loading leads database...</p>
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="glass-panel rounded-3xl p-16 text-center space-y-3">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl w-12 h-12 flex items-center justify-center text-slate-400 mx-auto">
            <Briefcase className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-200">No leads match filters</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try resetting your searches, filter lists, or upload a new lead card photo to populate this dashboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLeads.map((lead) => (
            <div 
              key={lead.id} 
              className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between border border-slate-900 relative group"
            >
              <div className="space-y-4">
                {/* Image and Header */}
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden shrink-0 flex items-center justify-center">
                    {lead.image_url ? (
                      <img 
                        src={lead.image_url} 
                        alt={lead.full_name || 'Lead Image'} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-slate-400 uppercase font-bold text-lg">
                        {lead.full_name?.charAt(0) || lead.company?.charAt(0) || 'L'}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-200 truncate" title={lead.full_name || 'Unnamed Lead'}>
                      {lead.full_name || 'Unnamed Lead'}
                    </h3>
                    <p className="text-xs text-slate-400 truncate flex items-center gap-1.5 mt-0.5">
                      <Briefcase className="w-3.5 h-3.5 text-indigo-400" />
                      <span>
                        {lead.designation ? `${lead.designation} at ` : ''}
                        <span className="text-indigo-300 font-semibold">{lead.company || 'Unknown Company'}</span>
                      </span>
                    </p>
                  </div>
                </div>

                {/* Event Assignment */}
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">Event: <strong>{lead.events?.event_name || 'None'}</strong></span>
                </div>

                {/* Details */}
                <div className="space-y-2 pt-2 border-t border-slate-900 text-xs">
                  {/* Email */}
                  {lead.email && (
                    <a href={`mailto:${lead.email}`} className="flex items-center gap-2 text-slate-400 hover:text-indigo-400 transition min-w-0">
                      <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{lead.email}</span>
                    </a>
                  )}
                  {/* Phone */}
                  {lead.phone && (
                    <a href={`tel:${lead.phone}`} className="flex items-center gap-2 text-slate-400 hover:text-indigo-400 transition min-w-0">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{lead.phone}</span>
                    </a>
                  )}
                  {/* LinkedIn */}
                  {lead.linkedin_url && (
                    <a 
                      href={lead.linkedin_url.startsWith('http') ? lead.linkedin_url : `https://linkedin.com/in/${lead.linkedin_url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-slate-400 hover:text-indigo-400 transition min-w-0"
                    >
                      <LinkedinIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">LinkedIn Profile</span>
                    </a>
                  )}
                  {/* Website */}
                  {lead.website && (
                    <a 
                      href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-slate-400 hover:text-indigo-400 transition min-w-0"
                    >
                      <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{lead.website}</span>
                    </a>
                  )}
                </div>

                {/* Tags */}
                {lead.tags && lead.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                    {lead.tags.map((tag: string) => (
                      <span 
                        key={tag} 
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-[9px] font-bold bg-slate-900 border border-slate-800 text-slate-400 rounded"
                      >
                        <Tag className="w-2.5 h-2.5" />
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Notes */}
                {lead.notes && (
                  <div className="p-3 bg-slate-950/50 rounded-2xl border border-slate-900 text-xs text-slate-400 italic mt-2 line-clamp-3">
                    {lead.notes}
                  </div>
                )}
              </div>

              {/* Status Selector & Deletion Panel */}
              <div className="mt-6 pt-4 border-t border-slate-900 flex items-center justify-between gap-4">
                <select
                  value={lead.status}
                  onChange={(e) => handleStatusChange(lead.id, e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold focus:outline-none cursor-pointer ${getStatusBadgeClass(lead.status)}`}
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Qualified">Qualified</option>
                  <option value="Opportunity">Opportunity</option>
                  <option value="Closed">Closed</option>
                </select>

                <button
                  onClick={() => handleDeleteLead(lead.id)}
                  className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-slate-900 hover:border-rose-500/20 rounded-xl transition cursor-pointer"
                  title="Delete Lead"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
