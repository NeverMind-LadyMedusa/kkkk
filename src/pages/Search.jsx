import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import ImageDetail from '../components/ImageDetail'

export default function Search() {
  const [allTags, setAllTags] = useState([])
  const [selectedTags, setSelectedTags] = useState([])
  const [input, setInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    loadAllTags()
  }, [])

  useEffect(() => {
    if (selectedTags.length > 0) {
      searchImages()
    } else {
      setResults([])
    }
  }, [selectedTags])

  async function loadAllTags() {
    const { data } = await supabase.from('tags').select('*').order('name')
    if (data) setAllTags(data)
  }

  function handleInputChange(e) {
    const value = e.target.value
    setInput(value)
    if (value.trim()) {
      const filtered = allTags.filter(
        t => t.name.toLowerCase().includes(value.toLowerCase()) &&
          !selectedTags.find(s => s.id === t.id)
      )
      setSuggestions(filtered.slice(0, 8))
    } else {
      setSuggestions([])
    }
  }

  function selectTag(tag) {
    setSelectedTags(prev => [...prev, tag])
    setInput('')
    setSuggestions([])
  }

  function removeSelectedTag(tagId) {
    setSelectedTags(prev => prev.filter(t => t.id !== tagId))
  }

  async function searchImages() {
    setLoading(true)

    // Find images that have ALL selected tags (intersection)
    const tagIds = selectedTags.map(t => t.id)

    // Get image_ids that match all tags
    const { data: matchingJoins } = await supabase
      .from('image_tags')
      .select('image_id, tag_id')
      .in('tag_id', tagIds)

    if (!matchingJoins) {
      setResults([])
      setLoading(false)
      return
    }

    // Group by image_id and filter for those that have ALL tags
    const imageCounts = {}
    for (const row of matchingJoins) {
      imageCounts[row.image_id] = (imageCounts[row.image_id] || 0) + 1
    }

    const matchingImageIds = Object.entries(imageCounts)
      .filter(([_, count]) => count === tagIds.length)
      .map(([id]) => id)

    if (matchingImageIds.length === 0) {
      setResults([])
      setLoading(false)
      return
    }

    const { data: images } = await supabase
      .from('images')
      .select('*, image_tags(tag_id, tags(id, name))')
      .in('id', matchingImageIds)
      .order('created_at', { ascending: false })

    setResults(images || [])
    setLoading(false)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && suggestions.length > 0) {
      e.preventDefault()
      selectTag(suggestions[0])
    }
  }

  function handleImageDeleted(imageId) {
    setResults(prev => prev.filter(img => img.id !== imageId))
    setSelectedImage(null)
  }

  function handleTagsUpdated(imageId, newTags) {
    setResults(prev => prev.map(img => {
      if (img.id === imageId) {
        return { ...img, image_tags: newTags.map(t => ({ tag_id: t.id, tags: t })) }
      }
      return img
    }))
  }

  return (
    <div className="search-page">
      <h2>Search by Tags</h2>

      <div className="search-bar">
        <div className="selected-tags">
          {selectedTags.map(tag => (
            <span key={tag.id} className="tag-pill removable">
              {tag.name}
              <button onClick={() => removeSelectedTag(tag.id)}>×</button>
            </span>
          ))}
        </div>
        <div className="tag-input-wrapper">
          <input
            type="text"
            placeholder="Type to search tags..."
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
          />
          {suggestions.length > 0 && (
            <ul className="tag-suggestions">
              {suggestions.map(s => (
                <li key={s.id} onClick={() => selectTag(s)}>{s.name}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {selectedTags.length > 0 && (
        <p className="search-info">
          Showing images with {selectedTags.length > 1 ? 'ALL' : ''} tag{selectedTags.length > 1 ? 's' : ''}: {selectedTags.map(t => t.name).join(' AND ')}
        </p>
      )}

      {loading && <p className="loading-text">Searching...</p>}

      <div className="gallery-grid">
        {results.map(image => (
          <div key={image.id} className="gallery-item" onClick={() => setSelectedImage(image)}>
            <img src={image.image_url} alt={image.original_filename || 'screenshot'} loading="lazy" />
          </div>
        ))}
      </div>

      {!loading && selectedTags.length > 0 && results.length === 0 && (
        <p className="loading-text">No images found with these tags.</p>
      )}

      {selectedImage && (
        <ImageDetail
          image={selectedImage}
          onClose={() => setSelectedImage(null)}
          onDeleted={handleImageDeleted}
          onTagsUpdated={handleTagsUpdated}
        />
      )}
    </div>
  )
}
