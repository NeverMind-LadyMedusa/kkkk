import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const MAX_CONCURRENT = 3

export default function Upload() {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [summary, setSummary] = useState(null)

  function handleFileSelect(e) {
    const selected = Array.from(e.target.files)
    setFiles(selected.map(f => ({ file: f, status: 'pending', message: '' })))
    setSummary(null)
  }

  function handleDrop(e) {
    e.preventDefault()
    const dropped = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'))
    setFiles(dropped.map(f => ({ file: f, status: 'pending', message: '' })))
    setSummary(null)
  }

  function handleDragOver(e) {
    e.preventDefault()
  }

  async function computeHash(file) {
    const buffer = await file.arrayBuffer()
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  }

  async function convertToWebP(file) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0)
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error('WebP conversion failed'))
          },
          'image/webp',
          0.85
        )
      }
      img.onerror = () => reject(new Error('Failed to load image'))
      img.src = URL.createObjectURL(file)
    })
  }

  async function uploadSingleFile(index) {
    const item = files[index]
    setFiles(prev => {
      const copy = [...prev]
      copy[index] = { ...copy[index], status: 'uploading' }
      return copy
    })

    try {
      // Compute hash
      const hash = await computeHash(item.file)

      // Check for duplicate
      const { data: existing } = await supabase
        .from('images')
        .select('id')
        .eq('file_hash', hash)
        .maybeSingle()

      if (existing) {
        setFiles(prev => {
          const copy = [...prev]
          copy[index] = { ...copy[index], status: 'duplicate', message: 'Duplicate, skipped' }
          return copy
        })
        return 'duplicate'
      }

      // Convert to WebP
      const webpBlob = await convertToWebP(item.file)

      // Upload to Supabase Storage
      const filename = `${hash}.webp`
      const { error: uploadError } = await supabase.storage
        .from('screenshots')
        .upload(filename, webpBlob, {
          contentType: 'image/webp',
          upsert: false,
        })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('screenshots')
        .getPublicUrl(filename)

      // Insert DB row
      const { error: dbError } = await supabase.from('images').insert({
        image_url: urlData.publicUrl,
        file_hash: hash,
        original_filename: item.file.name,
      })

      if (dbError) throw dbError

      setFiles(prev => {
        const copy = [...prev]
        copy[index] = { ...copy[index], status: 'done', message: 'Uploaded' }
        return copy
      })
      return 'uploaded'
    } catch (err) {
      setFiles(prev => {
        const copy = [...prev]
        copy[index] = { ...copy[index], status: 'error', message: err.message }
        return copy
      })
      return 'error'
    }
  }

  async function startUpload() {
    setUploading(true)
    setSummary(null)

    let uploaded = 0
    let duplicates = 0
    let errors = 0

    // Process in batches of MAX_CONCURRENT
    const indices = files.map((_, i) => i)
    let i = 0

    while (i < indices.length) {
      const batch = indices.slice(i, i + MAX_CONCURRENT)
      const results = await Promise.all(batch.map(idx => uploadSingleFile(idx)))
      for (const r of results) {
        if (r === 'uploaded') uploaded++
        else if (r === 'duplicate') duplicates++
        else errors++
      }
      i += MAX_CONCURRENT
    }

    setSummary({ uploaded, duplicates, errors })
    setUploading(false)
  }

  return (
    <div className="upload-page">
      <h2>Bulk Upload</h2>

      <div
        className="drop-zone"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <p>Drag & drop images here, or click to select</p>
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
        />
      </div>

      {files.length > 0 && (
        <>
          <div className="upload-controls">
            <span>{files.length} file(s) selected</span>
            <button onClick={startUpload} disabled={uploading}>
              {uploading ? 'Uploading...' : 'Start Upload'}
            </button>
          </div>

          <div className="upload-queue">
            {files.map((item, i) => (
              <div key={i} className={`upload-item status-${item.status}`}>
                <span className="upload-filename">{item.file.name}</span>
                <span className="upload-status">
                  {item.status === 'pending' && '⏳ Pending'}
                  {item.status === 'uploading' && '⬆️ Uploading...'}
                  {item.status === 'done' && '✅ Done'}
                  {item.status === 'duplicate' && '⚠️ Duplicate'}
                  {item.status === 'error' && `❌ ${item.message}`}
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {summary && (
        <div className="upload-summary">
          <h3>Upload Complete</h3>
          <p>{summary.uploaded} uploaded, {summary.duplicates} duplicates skipped, {summary.errors} failed</p>
        </div>
      )}
    </div>
  )
}
