import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractLeadFromImage } from '@/lib/gemini'

export async function POST(request: Request) {
  try {
    // 1. Authenticate user
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 2. Parse request payload
    const { imageUrl } = await request.json()
    if (!imageUrl) {
      return NextResponse.json({ error: 'Missing imageUrl' }, { status: 400 })
    }

    console.log('Fetching lead photo for AI extraction:', imageUrl)

    // 3. Fetch image and convert to base64
    const imageRes = await fetch(imageUrl)
    if (!imageRes.ok) {
      throw new Error(`Failed to fetch image from URL: ${imageUrl}`)
    }

    const contentType = imageRes.headers.get('content-type') || 'image/jpeg'
    const arrayBuffer = await imageRes.arrayBuffer()
    const base64Data = Buffer.from(arrayBuffer).toString('base64')

    // 4. Run Gemini extraction
    const extractedData = await extractLeadFromImage(base64Data, contentType)

    return NextResponse.json({ success: true, data: extractedData })
  } catch (error: any) {
    console.error('Error extracting lead information:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to extract lead information' },
      { status: 500 }
    )
  }
}
