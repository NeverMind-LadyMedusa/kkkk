import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'

export default function ImageDetail({ image, onClose, onDeleted, onTagsUpdated }) {
  const [tags, setTags] = useState([])
  const [allTags, setAllTags] = useState([])
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const inputRef = useRef(null)

  useEffect(() => {
    // Load current tags for this image
    loadImageTags()
    // Load all existing tags for autocomplete
    loadAllTags()
  }, [image.id])

  async function loadImageTags() {
    const { data } = await supabase
      .from('image_tags')
      .select('tag_id, tags(id, name)')
      .eq('image_id', image.id)

    if (data) {
      setTags(data.map(it => it.tags))
    }
  }

  async function loadAllTags() {
    const { data } = await supabase
      .from('tags')
      .select('*')
      .order('name')

    if (data) setAllTags(data)
  }

  function handleInputChange(e) {
    const value = e.target.value
    setInput(value)

    if (value.trim()) {
      const filtered = allTags.filter(
        t => t.name.toLowerCase().includes(value.toLowerCase()) &&
          !tags.find(existing => existing.id === t.id)
      )
      setSuggestions(filtered.slice(0, 8))
    } else {
      setSuggestions([])
    }
  }

  async function addTag(tagName) {
    const name = tagName.trim().toLowerCase()
    if (!name) return

    // Check if tag already exists
    let tag = allTags.find(t => t.name === name)

    if (!tag) {
      // Create new tag
      const { data, error } = await supabase
        .from('tags')
        .insert({ name })
        .select()
        .single()

      if (error) return
      tag = data
      setAllTags(prev => [...prev, tag].sort((a, b) => a.name.localeCompare(b.name)))
    }

    // Check if already assigned
    if (tags.find(t => t.id === tag.id)) {
      setInput('')
      setSuggestions([])
      return
    }

    // Create junction
    const { error } = await supabase
      .from('image_tags')
      .insert({ image_id: image.id, tag_id: tag.id })

    if (!error) {
      const newTags = [...tags, tag]
      setTags(newTags)
      onTagsUpdated(image.id, newTags)
    }

    setInput('')
    setSuggestions([])
  }

  async function removeTag(tagId) {
    const { error } = await supabase
      .from('image_tags')
      .delete()
      .eq('image_id', image.id)
      .eq('tag_id', tagId)

    if (!error) {
      const newTags = tags.filter(t => t.id !== tagId)
      setTags(newTags)
      onTagsUpdated(image.id, newTags)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }

    // Extract filename from URL for storage deletion
    const urlParts = image.image_url.split('/')
    const filename = urlParts[urlParts.length - 1]

    // Delete from storage
    await supabase.storage.from('screenshots').remove([filename])

    // Delete from DB (cascade will remove image_tags)
    await supabase.from('images').delete().eq('id', image.id)

    onDeleted(image.id)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (suggestions.length > 0) {
        addTag(suggestions[0].name)
      } else if (input.trim()) {
        addTag(input)
      }
    }
    if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="modal-image">
          <img src={image.image_url} alt={image.original_filename || 'screenshot'} />
        </div>

        <div className="modal-meta">
          <p className="modal-filename">{image.original_filename}</p>

          <div className="tag-section">
            <div className="tag-list">
              {tags.map(tag => (
                <span key={tag.id} className="tag-pill removable">
                  {tag.name}
                  <button onClick={() => removeTag(tag.id)}>×</button>
                </span>
              ))}
            </div>

            <div className="tag-input-wrapper">
              <input
                ref={inputRef}
                type="text"
                placeholder="Add tag..."
                value={input}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
              />
              {suggestions.length > 0 && (
                <ul className="tag-suggestions">
                  {suggestions.map(s => (
                    <li key={s.id} onClick={() => addTag(s.name)}>{s.name}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="modal-actions">
            <button
              className={`delete-btn ${confirmDelete ? 'confirm' : ''}`}
              onClick={handleDelete}
              onBlur={() => setConfirmDelete(false)}
            >
              {confirmDelete ? 'Click again to confirm delete' : 'Delete Image'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
