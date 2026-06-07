import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateEventSummary } from '@/lib/gemini'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: eventId } = await params
    if (!eventId) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 })
    }

    // 1. Fetch Event details
    const { data: event, error: eventErr } = await supabase
      .from('events')
      .select('*')
      .eq('id', eventId)
      .eq('user_id', user.id)
      .single()

    if (eventErr || !event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 })
    }

    // 2. Fetch Leads assigned to this event
    const { data: leads, error: leadsErr } = await supabase
      .from('leads')
      .select('*')
      .eq('event_id', eventId)
      .eq('user_id', user.id)

    if (leadsErr) {
      throw new Error(leadsErr.message)
    }

    if (!leads || leads.length === 0) {
      // Return a placeholder or message if no leads exist yet
      const fallbackSummary = {
        total_leads: 0,
        companies: [],
        industries: [],
        partnership_opportunities: 'No leads have been captured for this event yet. Capture leads to generate strategic partnership insights.',
        recommended_actions: ['Upload business cards or badges to start capturing leads.']
      }

      const { data: updatedEvent, error: updateErr } = await supabase
        .from('events')
        .update({ summary: fallbackSummary })
        .eq('id', eventId)
        .select()
        .single()

      if (updateErr) throw updateErr
      return NextResponse.json({ success: true, event: updatedEvent })
    }

    // 3. Generate AI summary via Gemini
    console.log(`Generating AI summary for event: ${event.event_name} with ${leads.length} leads`)
    const aiSummary = await generateEventSummary(event.event_name, event.notes || '', leads)

    // 4. Store summary in the event database record
    const { data: updatedEvent, error: updateErr } = await supabase
      .from('events')
      .update({ summary: aiSummary })
      .eq('id', eventId)
      .select()
      .single()

    if (updateErr) throw updateErr

    return NextResponse.json({ success: true, event: updatedEvent })
  } catch (error: any) {
    console.error('Error generating event summary:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate event summary' },
      { status: 500 }
    )
  }
}
