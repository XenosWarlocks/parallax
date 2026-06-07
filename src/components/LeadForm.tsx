'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { 
  Save, 
  AlertTriangle, 
  Plus, 
  Loader2, 
  X, 
  Sparkles,
  Calendar,
  Building2,
  Mail,
  Phone,
  Globe,
  Tag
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


interface EventItem {
  id: string;
  event_name: string;
}

interface LeadData {
  first_name: string;
  last_name: string;
  full_name: string;
  designation: string;
  company: string;
  email: string;
  phone: string;
  linkedin_url: string;
  website: string;
  notes: string;
  image_url: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Opportunity' | 'Closed';
  tags: string[];
  event_id: string;
  source: string;
}

interface LeadFormProps {
  initialData: Partial<LeadData>;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function LeadForm({ initialData, onSuccess, onCancel }: LeadFormProps) {
  const [lead, setLead] = useState<LeadData>({
    first_name: initialData.first_name || '',
    last_name: initialData.last_name || '',
    full_name: initialData.full_name || '',
    designation: initialData.designation || '',
    company: initialData.company || '',
    email: initialData.email || '',
    phone: initialData.phone || '',
    linkedin_url: initialData.linkedin_url || '',
    website: initialData.website || '',
    notes: initialData.notes || '',
    image_url: initialData.image_url || '',
    status: initialData.status || 'New',
    tags: initialData.tags || [],
    event_id: initialData.event_id || '',
    source: initialData.source || 'business_card',
  })

  const [events, setEvents] = useState<EventItem[]>([])
  const [tagInput, setTagInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Duplicate detection state
  const [duplicates, setDuplicates] = useState<any[] | null>(null)
  
  // Inline event creation state
  const [showNewEventForm, setShowNewEventForm] = useState(false)
  const [newEventName, setNewEventName] = useState('')
  const [newEventLocation, setNewEventLocation] = useState('')
  const [newEventDate, setNewEventDate] = useState('')
  const [creatingEvent, setCreatingEvent] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchEvents()
  }, [])

  const fetchEvents = async () => {
    const { data, error: err } = await supabase
      .from('events')
      .select('id, event_name')
      .order('created_at', { ascending: false })
    
    if (data) {
      setEvents(data)
      // Auto-select the first event if none selected
      if (data.length > 0 && !lead.event_id) {
        setLead(prev => ({ ...prev, event_id: data[0].id }))
      }
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setLead(prev => ({ ...prev, [name]: value }))
  }

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault()
      if (!lead.tags.includes(tagInput.trim())) {
        setLead(prev => ({ ...prev, tags: [...prev.tags, tagInput.trim()] }))
      }
      setTagInput('')
    }
  }

  const handleRemoveTag = (indexToRemove: number) => {
    setLead(prev => ({
      ...prev,
      tags: prev.tags.filter((_, idx) => idx !== indexToRemove)
    }))
  }

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newEventName.trim()) return

    try {
      setCreatingEvent(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Unauthenticated')

      const { data: newEvent, error: err } = await supabase
        .from('events')
        .insert([{
          event_name: newEventName.trim(),
          location: newEventLocation.trim() || null,
          date: newEventDate || null,
          user_id: user.id
        }])
        .select()
        .single()

      if (err) throw err

      if (newEvent) {
        setEvents(prev => [newEvent, ...prev])
        setLead(prev => ({ ...prev, event_id: newEvent.id }))
        setShowNewEventForm(false)
        setNewEventName('')
        setNewEventLocation('')
        setNewEventDate('')
      }
    } catch (err: any) {
      console.error('Error creating event:', err)
      setError(err.message || 'Failed to create event')
    } finally {
      setCreatingEvent(false)
    }
  }

  const handleSubmit = async (action: 'check' | 'merge' | 'save_new', mergeId?: string) => {
    if (!lead.event_id) {
      setError('Please select or create an event for this lead.')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const res = await fetch('/api/leads/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          lead,
          mergeId
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save lead')

      if (data.status === 'duplicate') {
        setDuplicates(data.duplicates)
      } else {
        // Success
        onSuccess()
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="glass-panel-glow rounded-3xl p-6 md:p-8 space-y-6">
      
      {/* Title */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-900">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <span>Review Extracted Lead</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">Review, edit, and assign the lead details before saving.</p>
        </div>
        <button 
          onClick={onCancel}
          className="p-2 border border-slate-800 rounded-xl hover:bg-slate-900 text-slate-400 hover:text-slate-200 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Error */}
      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-300 text-sm flex gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Duplicate Alert Panel */}
      {duplicates && duplicates.length > 0 && (
        <div className="p-6 bg-amber-500/10 border border-amber-500/20 rounded-3xl space-y-4">
          <div className="flex items-center gap-3 text-amber-400">
            <AlertTriangle className="w-6 h-6 animate-pulse" />
            <h3 className="font-bold text-lg">Possible Duplicate Detected</h3>
          </div>
          <p className="text-sm text-slate-300">
            A lead with this email or phone number already exists in your pipeline. How would you like to proceed?
          </p>

          <div className="divide-y divide-slate-800 bg-slate-950/50 rounded-2xl border border-slate-900 p-4">
            {duplicates.map((dup) => (
              <div key={dup.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-bold text-slate-200">{dup.full_name || 'Unnamed Lead'}</p>
                  <p className="text-slate-400 mt-0.5">{dup.company} • {dup.email || dup.phone}</p>
                </div>
                <button
                  onClick={() => handleSubmit('merge', dup.id)}
                  disabled={saving}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 text-amber-400 transition font-semibold cursor-pointer"
                >
                  Merge into this
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={() => handleSubmit('save_new')}
              disabled={saving}
              className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl text-xs font-semibold text-slate-300 transition cursor-pointer"
            >
              Save as New Anyway
            </button>
            <button
              onClick={() => setDuplicates(null)}
              className="px-4 py-2 border border-slate-900 hover:border-slate-800 rounded-xl text-xs font-semibold text-slate-400 transition cursor-pointer"
            >
              Cancel & Edit Info
            </button>
          </div>
        </div>
      )}

      {/* Event Selection & Inline Event Creator */}
      {!duplicates && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <span>Assigned Event</span>
            </label>
            <button
              type="button"
              onClick={() => setShowNewEventForm(!showNewEventForm)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Event</span>
            </button>
          </div>

          {showNewEventForm ? (
            <form onSubmit={handleCreateEvent} className="p-4 bg-slate-900/40 border border-slate-900 rounded-2xl space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Event Name"
                  value={newEventName}
                  onChange={(e) => setNewEventName(e.target.value)}
                  className="glass-input text-xs"
                  required
                />
                <input
                  type="text"
                  placeholder="Location"
                  value={newEventLocation}
                  onChange={(e) => setNewEventLocation(e.target.value)}
                  className="glass-input text-xs"
                />
                <input
                  type="date"
                  value={newEventDate}
                  onChange={(e) => setNewEventDate(e.target.value)}
                  className="glass-input text-xs"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowNewEventForm(false)}
                  className="px-3 py-1.5 border border-slate-800 rounded-xl text-[10px] font-semibold text-slate-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingEvent}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-[10px] font-semibold text-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  {creatingEvent ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                  <span>Save Event</span>
                </button>
              </div>
            </form>
          ) : (
            <select
              name="event_id"
              value={lead.event_id}
              onChange={handleInputChange}
              className="w-full glass-input text-sm"
            >
              {events.length === 0 ? (
                <option value="" disabled>No events available. Create one first!</option>
              ) : (
                events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.event_name}
                  </option>
                ))
              )}
            </select>
          )}
        </div>
      )}

      {/* Lead Information Fields Form */}
      {!duplicates && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* First Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">First Name</label>
              <input
                type="text"
                name="first_name"
                value={lead.first_name}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* Last Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Last Name</label>
              <input
                type="text"
                name="last_name"
                value={lead.last_name}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* Designation */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Job Title / Designation</span>
              </label>
              <input
                type="text"
                name="designation"
                value={lead.designation}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* Company */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                <span>Company</span>
              </label>
              <input
                type="text"
                name="company"
                value={lead.company}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-indigo-400" />
                <span>Email Address</span>
              </label>
              <input
                type="email"
                name="email"
                value={lead.email}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-indigo-400" />
                <span>Phone Number</span>
              </label>
              <input
                type="text"
                name="phone"
                value={lead.phone}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* LinkedIn */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <LinkedinIcon className="w-3.5 h-3.5 text-indigo-400" />
                <span>LinkedIn Profile URL</span>
              </label>
              <input
                type="text"
                name="linkedin_url"
                value={lead.linkedin_url}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>

            {/* Website */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-indigo-400" />
                <span>Website</span>
              </label>
              <input
                type="text"
                name="website"
                value={lead.website}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              />
            </div>
          </div>

          {/* Status Select & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Lead Status</label>
              <select
                name="status"
                value={lead.status}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
              >
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Qualified">Qualified</option>
                <option value="Opportunity">Opportunity</option>
                <option value="Closed">Closed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-400">Source</label>
              <input
                type="text"
                name="source"
                value={lead.source}
                onChange={handleInputChange}
                className="w-full glass-input text-sm"
                placeholder="e.g. business_card, conference_badge"
              />
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-indigo-400" />
              <span>Tags</span>
            </label>
            <input
              type="text"
              placeholder="Press Enter to add tags"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              className="w-full glass-input text-sm"
            />
            {lead.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {lead.tags.map((tag, idx) => (
                  <span 
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-900 border border-slate-800 text-slate-300 rounded-full"
                  >
                    <span>{tag}</span>
                    <button 
                      type="button" 
                      onClick={() => handleRemoveTag(idx)}
                      className="text-slate-500 hover:text-slate-300 focus:outline-none cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400">Notes & Context</label>
            <textarea
              name="notes"
              rows={4}
              value={lead.notes}
              onChange={handleInputChange}
              className="w-full glass-input text-sm resize-none"
              placeholder="Enter details, conversation takeaways, or booth information."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-4 pt-4 border-t border-slate-900">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-3 border border-slate-800 hover:bg-slate-900 rounded-2xl text-sm font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSubmit('check')}
              disabled={saving}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-sm font-semibold text-slate-100 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Saving...' : 'Save Lead'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
