'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { 
  UploadCloud, 
  Camera, 
  Sparkles, 
  Loader2, 
  ArrowLeft,
  Image as ImageIcon,
  CheckCircle2
} from 'lucide-react'
import LeadForm from '@/components/LeadForm'

export default function LeadUploadPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  
  // App states
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'uploading' | 'extracting' | 'review' | 'success'>('idle')
  const [extractedData, setExtractedData] = useState<any | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)

  const supabase = createClient()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.')
      return
    }
    setSelectedFile(file)
    setError(null)

    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const triggerExtraction = async () => {
    if (!selectedFile) return

    try {
      setStatus('uploading')
      setError(null)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('You must be logged in to upload leads.')

      // 1. Upload to Supabase Storage
      const fileExt = selectedFile.name.split('.').pop() || 'jpg'
      const fileName = `${user.id}/${Date.now()}.${fileExt}`
      
      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from('lead-photos')
        .upload(fileName, selectedFile, {
          cacheControl: '3600',
          upsert: true
        })

      if (uploadErr) {
        throw new Error(`Storage upload failed: ${uploadErr.message}`)
      }

      // 2. Fetch the Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('lead-photos')
        .getPublicUrl(fileName)

      setUploadedUrl(publicUrl)
      setStatus('extracting')

      // 3. Invoke Gemini Vision Extractor
      const res = await fetch('/api/leads/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: publicUrl })
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json.error || 'Gemini extraction failed.')

      // 4. Update state to review form
      setExtractedData({
        ...json.data,
        image_url: publicUrl
      })
      setStatus('review')

    } catch (err: any) {
      console.error(err)
      setError(err.message || 'An error occurred during processing.')
      setStatus('idle')
    }
  }

  const handleSaveSuccess = () => {
    setStatus('success')
    setTimeout(() => {
      router.push('/leads')
    }, 2000)
  }

  const handleReset = () => {
    setSelectedFile(null)
    setImagePreview(null)
    setExtractedData(null)
    setUploadedUrl(null)
    setStatus('idle')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-200 via-indigo-100 to-purple-200">
            Event Lead Capture
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Capture lead info instantly by taking a photo of a business card or event badge.
          </p>
        </div>
      </div>

      {status === 'idle' && (
        <div className="space-y-6">
          {/* Drag and Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-800 hover:border-indigo-500/50 bg-slate-900/20 hover:bg-slate-900/40 rounded-3xl p-12 text-center transition-all duration-300 cursor-pointer flex flex-col items-center justify-center gap-4 group"
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />
            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-2xl group-hover:scale-110 transition-transform duration-300">
              <UploadCloud className="w-8 h-8" />
            </div>
            <div>
              <p className="text-lg font-bold text-slate-200">Upload business card or event photo</p>
              <p className="text-xs text-slate-400 mt-1">Drag and drop here, or click to browse files</p>
            </div>
          </div>

          {/* Quick Camera Capture Button (useful for mobile) */}
          <div className="flex justify-center">
            <button
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.setAttribute('capture', 'environment')
                  fileInputRef.current.click()
                }
              }}
              className="flex items-center gap-2 px-6 py-3 border border-slate-800 hover:border-indigo-500/30 rounded-2xl text-sm font-semibold text-slate-300 bg-slate-950 transition cursor-pointer"
            >
              <Camera className="w-4 h-4 text-indigo-400" />
              <span>Take Photo (Camera)</span>
            </button>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-300 text-sm text-center">
              {error}
            </div>
          )}

          {/* Image Preview & Extract Actions */}
          {imagePreview && (
            <div className="glass-panel rounded-3xl p-6 space-y-6">
              <h2 className="text-lg font-bold text-slate-200">Image Preview</h2>
              <div className="relative max-h-96 overflow-hidden rounded-2xl border border-slate-900 flex justify-center bg-slate-950">
                <img
                  src={imagePreview}
                  alt="Lead Source"
                  className="max-h-96 object-contain"
                />
              </div>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={handleReset}
                  className="px-5 py-3 border border-slate-900 rounded-2xl text-sm font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  Clear Image
                </button>
                <button
                  onClick={triggerExtraction}
                  className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-2xl text-sm font-semibold text-slate-100 shadow-lg shadow-indigo-600/20 transition-all duration-300 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Extract Info with Gemini</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Uploading / Extracting Spinner Screen */}
      {(status === 'uploading' || status === 'extracting') && (
        <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center gap-6">
          <div className="relative flex items-center justify-center">
            <Loader2 className="w-12 h-12 text-indigo-400 animate-spin" />
            <Sparkles className="w-5 h-5 text-indigo-400 absolute animate-pulse" />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold text-slate-200">
              {status === 'uploading' ? 'Uploading Lead Photo...' : 'Extracting Lead Data...'}
            </h2>
            <p className="text-sm text-slate-400 max-w-sm">
              {status === 'uploading' 
                ? 'Securing the photo in Supabase encrypted storage bucket.' 
                : 'Gemini is reading the image and parsing coordinates, name tags, titles, and handles.'}
            </p>
          </div>
        </div>
      )}

      {/* Lead Form Review Screen */}
      {status === 'review' && extractedData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Photo on the Left/Top */}
          <div className="glass-panel rounded-3xl p-4 space-y-3">
            <h3 className="font-bold text-xs text-slate-400 uppercase tracking-wider">Source Photo</h3>
            <div className="rounded-2xl border border-slate-900 overflow-hidden bg-slate-950 flex justify-center">
              <img
                src={uploadedUrl || imagePreview || ''}
                alt="Lead Source"
                className="max-h-72 object-contain"
              />
            </div>
            <button
              onClick={handleReset}
              className="w-full py-2 border border-slate-900 hover:border-slate-800 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              Start Over
            </button>
          </div>

          {/* Form on the Right (Col span 2) */}
          <div className="lg:col-span-2">
            <LeadForm
              initialData={extractedData}
              onSuccess={handleSaveSuccess}
              onCancel={handleReset}
            />
          </div>
        </div>
      )}

      {/* Success Screen */}
      {status === 'success' && (
        <div className="glass-panel-glow rounded-3xl p-16 flex flex-col items-center justify-center gap-6 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center animate-bounce">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-200">Lead Saved Successfully!</h2>
            <p className="text-sm text-slate-400 max-w-sm">
              The record has been updated, deduplicated, and synced to Google Sheets. Redirecting to Lead Board...
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
