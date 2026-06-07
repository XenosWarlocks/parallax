import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { appendLeadToSheet } from '@/lib/google-sheets'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { 
      action, // 'check', 'merge', 'save_new'
      lead, 
      mergeId // ID of existing lead if merging
    } = body

    if (!lead || !lead.event_id) {
      return NextResponse.json({ error: 'Missing lead details or event_id' }, { status: 400 })
    }

    // 1. Fetch Event Name for Google Sheets and verification
    const { data: eventData, error: eventError } = await supabase
      .from('events')
      .select('event_name')
      .eq('id', lead.event_id)
      .single()

    if (eventError || !eventData) {
      return NextResponse.json({ error: 'Assigned event not found' }, { status: 404 })
    }
    const eventName = eventData.event_name

    // Prepare lead data with correct user_id
    const leadData = {
      ...lead,
      user_id: user.id,
      full_name: lead.full_name || `${lead.first_name || ''} ${lead.last_name || ''}`.trim() || null
    }

    // 2. DUPLICATE DETECTION (Email or Phone check)
    const hasEmail = !!lead.email?.trim()
    const hasPhone = !!lead.phone?.trim()

    if (action === 'check' && (hasEmail || hasPhone)) {
      let query = supabase.from('leads').select('*').eq('user_id', user.id)
      
      if (hasEmail && hasPhone) {
        query = query.or(`email.eq."${lead.email.trim()}",phone.eq."${lead.phone.trim()}"`)
      } else if (hasEmail) {
        query = query.eq('email', lead.email.trim())
      } else {
        query = query.eq('phone', lead.phone.trim())
      }

      const { data: duplicates, error: dupError } = await query
      
      if (dupError) {
        throw new Error(dupError.message)
      }

      if (duplicates && duplicates.length > 0) {
        // Return duplicates for UI review
        return NextResponse.json({
          status: 'duplicate',
          duplicates: duplicates
        })
      }
    }

    // 3. EXECUTE ACTION
    let savedLead = null

    if (action === 'merge' && mergeId) {
      // Fetch the existing lead to merge fields
      const { data: existingLead, error: fetchErr } = await supabase
        .from('leads')
        .select('*')
        .eq('id', mergeId)
        .eq('user_id', user.id)
        .single()

      if (fetchErr || !existingLead) {
        return NextResponse.json({ error: 'Existing lead to merge not found' }, { status: 404 })
      }

      // Merge: keep existing values unless they are null/empty, in which case use new values
      const mergedFields = {
        first_name: existingLead.first_name || leadData.first_name,
        last_name: existingLead.last_name || leadData.last_name,
        full_name: existingLead.full_name || leadData.full_name,
        designation: existingLead.designation || leadData.designation,
        company: existingLead.company || leadData.company,
        email: existingLead.email || leadData.email,
        phone: existingLead.phone || leadData.phone,
        linkedin_url: existingLead.linkedin_url || leadData.linkedin_url,
        website: existingLead.website || leadData.website,
        notes: existingLead.notes ? `${existingLead.notes}\nMerged Notes: ${leadData.notes || ''}` : leadData.notes,
        image_url: existingLead.image_url || leadData.image_url,
        source: existingLead.source || leadData.source,
        status: leadData.status || existingLead.status, // take status from submission or keep existing
        tags: Array.from(new Set([...(existingLead.tags || []), ...(leadData.tags || [])]))
      }

      const { data: updatedLead, error: mergeErr } = await supabase
        .from('leads')
        .update(mergedFields)
        .eq('id', mergeId)
        .select()
        .single()

      if (mergeErr) throw mergeErr
      savedLead = updatedLead
    } else {
      // Create new lead record (for action: 'save_new' or force)
      const { data: newLead, error: insertErr } = await supabase
        .from('leads')
        .insert([leadData])
        .select()
        .single()

      if (insertErr) throw insertErr
      savedLead = newLead
    }

    // 4. GOOGLE SHEETS SYNC
    if (savedLead) {
      await appendLeadToSheet({
        eventName: eventName,
        fullName: savedLead.full_name || `${savedLead.first_name || ''} ${savedLead.last_name || ''}`.trim() || 'N/A',
        designation: savedLead.designation || 'N/A',
        company: savedLead.company || 'N/A',
        email: savedLead.email || 'N/A',
        phone: savedLead.phone || 'N/A',
        linkedinUrl: savedLead.linkedin_url || 'N/A',
        notes: savedLead.notes || ''
      })
    }

    return NextResponse.json({
      success: true,
      status: action === 'merge' ? 'merged' : 'saved_new',
      lead: savedLead
    })
  } catch (error: any) {
    console.error('Error saving lead:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to save lead' },
      { status: 500 }
    )
  }
}
