'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { 
  Calendar, 
  MapPin, 
  Plus, 
  Users, 
  ArrowRight, 
  Loader2, 
  FileText,
  Clock,
  Sparkles,
  Trash2
} from 'lucide-react'

export default function EventsPage() {
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Create Event Form state
  const [showForm, setShowForm] = useState(false)
  const [eventName, setEventName] = useState('')
  const [location, setLocation] = useState('')
  const [date, setDate] = useState('')
  const [notes, setNotes] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch events and join leads (to aggregate count)
      const { data, error: err } = await supabase
        .from('events')
        .select('*, leads(id)')
        .eq('user_id', user.id)
        .order('date', { ascending: false })

      if (err) throw err
      setEvents(data || [])
    } catch (err) {
      console.error('Error fetching events:', err)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchEvents()
  }, [fetchEvents])

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!eventName.trim()) return

    try {
      setCreating(true)
      setError(null)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Unauthenticated')

      const { data: newEvent, error: err } = await supabase
        .from('events')
        .insert([{
          event_name: eventName.trim(),
          location: location.trim() || null,
          date: date || null,
          notes: notes.trim() || null,
          user_id: user.id
        }])
        .select()
        .single()

      if (err) throw err

      // Update state
      setEvents(prev => [{ ...newEvent, leads: [] }, ...prev])
      setShowForm(false)
      setEventName('')
      setLocation('')
      setDate('')
      setNotes('')
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to create event')
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteEvent = async (eventId: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!confirm('Are you sure you want to delete this event? This will delete all leads assigned to it!')) return

    try {
      const { error: err } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId)

      if (err) throw err
      setEvents(prev => prev.filter(e => e.id !== eventId))
    } catch (err: any) {
      console.error(err)
      alert('Failed to delete event')
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-indigo-100 to-purple-200">
            Event Management
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Log, plan, and analyze leads captured across conferences and exhibitions.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 font-semibold text-sm transition-all duration-300 shadow-lg shadow-indigo-600/20 cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Event</span>
        </button>
      </div>

      {/* Inline Create Event Form */}
      {showForm && (
        <form 
          onSubmit={handleCreateEvent}
          className="glass-panel-glow rounded-3xl p-6 md:p-8 space-y-4 max-w-2xl"
        >
          <h3 className="text-lg font-bold text-slate-200">Log Event Details</h3>
          
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Event Name *</label>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                className="w-full glass-input text-xs"
                placeholder="e.g. Web Summit 2026"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full glass-input text-xs"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full glass-input text-xs"
                placeholder="e.g. Lisbon, Portugal"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <label className="text-xs text-slate-400 font-semibold">Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full glass-input text-xs resize-none"
                placeholder="e.g. Focused on AI infrastructure and partnerships"
                rows={3}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2.5 border border-slate-900 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold text-slate-100 flex items-center gap-1.5 cursor-pointer"
            >
              {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Save Event</span>
            </button>
          </div>
        </form>
      )}

      {/* Events Listing */}
      {loading ? (
        <div className="py-24 text-center space-y-4">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
          <p className="text-sm text-slate-500">Loading events calendar...</p>
        </div>
      ) : events.length === 0 ? (
        <div className="glass-panel rounded-3xl p-16 text-center space-y-3">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl w-12 h-12 flex items-center justify-center text-slate-400 mx-auto">
            <Calendar className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-200">No events logged yet</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Start by logging a networking event or conference where you plan to capture leads.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((evt) => {
            const leadsCount = evt.leads?.length || 0
            const hasSummary = !!evt.summary
            return (
              <Link
                key={evt.id}
                href={`/events/${evt.id}`}
                className="glass-panel glass-card-hover rounded-3xl p-6 flex flex-col justify-between border border-slate-900 group"
              >
                <div className="space-y-4">
                  {/* Event Name */}
                  <div className="flex justify-between items-start gap-3">
                    <h3 className="font-bold text-lg text-slate-150 group-hover:text-indigo-400 transition-colors duration-200 line-clamp-2">
                      {evt.event_name}
                    </h3>
                    <button
                      onClick={(e) => handleDeleteEvent(evt.id, e)}
                      className="p-1.5 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded-lg transition shrink-0 cursor-pointer"
                      title="Delete Event"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Metadata */}
                  <div className="space-y-2 text-xs text-slate-400">
                    {evt.date && (
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        <span>{new Date(evt.date).toLocaleDateString('en-US', { dateStyle: 'medium' })}</span>
                      </div>
                    )}
                    {evt.location && (
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span className="truncate">{evt.location}</span>
                      </div>
                    )}
                  </div>

                  {/* Notes */}
                  {evt.notes && (
                    <p className="text-xs text-slate-550 italic line-clamp-2">
                      {evt.notes}
                    </p>
                  )}
                </div>

                {/* Footer Metrics */}
                <div className="mt-6 pt-4 border-t border-slate-900 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                    <Users className="w-4 h-4 text-indigo-400" />
                    <span>{leadsCount} {leadsCount === 1 ? 'lead' : 'leads'}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {hasSummary && (
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded">
                        AI Summary
                      </span>
                    )}
                    <span className="text-slate-500 group-hover:text-indigo-400 transition-colors duration-200">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
