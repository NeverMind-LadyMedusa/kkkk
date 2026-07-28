import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function Tags() {
  const [tags, setTags] = useState([])
  const [newTag, setNewTag] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  useEffect(() => {
    loadTags()
  }, [])

  async function loadTags() {
    const { data } = await supabase
      .from('tags')
      .select('*, image_tags(count)')
      .order('name')

    if (data) setTags(data)
  }

  async function createTag(e) {
    e.preventDefault()
    const name = newTag.trim().toLowerCase()
    if (!name) return

    const { error } = await supabase.from('tags').insert({ name })
    if (error) {
      if (error.code === '23505') {
        alert('Tag already exists')
      }
      return
    }

    setNewTag('')
    loadTags()
  }

  async function deleteTag(id) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id)
      return
    }

    await supabase.from('tags').delete().eq('id', id)
    setConfirmDeleteId(null)
    loadTags()
  }

  return (
    <div className="tags-page">
      <h2>Tags</h2>

      <form className="tag-create-form" onSubmit={createTag}>
        <input
          type="text"
          placeholder="New tag name..."
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
        />
        <button type="submit">Create Tag</button>
      </form>

      <div className="tags-list">
        {tags.map(tag => (
          <div key={tag.id} className="tag-row">
            <span className="tag-name">{tag.name}</span>
            <span className="tag-count">
              {tag.image_tags?.[0]?.count || 0} image(s)
            </span>
            <button
              className={`delete-btn-small ${confirmDeleteId === tag.id ? 'confirm' : ''}`}
              onClick={() => deleteTag(tag.id)}
              onBlur={() => setConfirmDeleteId(null)}
            >
              {confirmDeleteId === tag.id ? 'Confirm?' : 'Delete'}
            </button>
          </div>
        ))}
        {tags.length === 0 && <p className="loading-text">No tags yet.</p>}
      </div>
    </div>
  )
}
