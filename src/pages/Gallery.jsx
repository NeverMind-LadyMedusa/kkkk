import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '../lib/supabase'
import ImageDetail from '../components/ImageDetail'

const PAGE_SIZE = 30

export default function Gallery() {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [filter, setFilter] = useState('all') // 'all' or 'untagged'
  const [selectedImage, setSelectedImage] = useState(null)
  const observerRef = useRef(null)
  const pageRef = useRef(0)

  const fetchImages = useCallback(async (reset = false) => {
    if (loading) return
    setLoading(true)

    const page = reset ? 0 : pageRef.current
    const from = page * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('images')
      .select('*, image_tags(tag_id, tags(id, name))')
      .order('created_at', { ascending: false })
      .range(from, to)

    const { data, error } = await query

    if (error) {
      console.error(error)
      setLoading(false)
      return
    }

    let filtered = data
    if (filter === 'untagged') {
      filtered = data.filter(img => !img.image_tags || img.image_tags.length === 0)
    }

    if (reset) {
      setImages(filtered)
      pageRef.current = 1
    } else {
      setImages(prev => [...prev, ...filtered])
      pageRef.current = page + 1
    }

    setHasMore(data.length === PAGE_SIZE)
    setLoading(false)
  }, [filter, loading])

  useEffect(() => {
    pageRef.current = 0
    setImages([])
    setHasMore(true)
    fetchImages(true)
  }, [filter])

  // Infinite scroll observer
  const lastImageRef = useCallback((node) => {
    if (loading) return
    if (observerRef.current) observerRef.current.disconnect()
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchImages()
      }
    })
    if (node) observerRef.current.observe(node)
  }, [loading, hasMore, fetchImages])

  function handleImageDeleted(imageId) {
    setImages(prev => prev.filter(img => img.id !== imageId))
    setSelectedImage(null)
  }

  function handleTagsUpdated(imageId, newTags) {
    setImages(prev => prev.map(img => {
      if (img.id === imageId) {
        return { ...img, image_tags: newTags.map(t => ({ tag_id: t.id, tags: t })) }
      }
      return img
    }))
  }

  // For untagged filter, we need to re-fetch properly
  const displayImages = filter === 'untagged'
    ? images.filter(img => !img.image_tags || img.image_tags.length === 0)
    : images

  return (
    <div className="gallery-page">
      <div className="gallery-header">
        <h2>Gallery</h2>
        <div className="gallery-filters">
          <button
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={filter === 'untagged' ? 'active' : ''}
            onClick={() => setFilter('untagged')}
          >
            Untagged
          </button>
        </div>
      </div>

      <div className="gallery-grid">
        {displayImages.map((image, index) => (
          <div
            key={image.id}
            className="gallery-item"
            ref={index === displayImages.length - 1 ? lastImageRef : null}
            onClick={() => setSelectedImage(image)}
          >
            <img src={image.image_url} alt={image.original_filename || 'screenshot'} loading="lazy" />
            {image.image_tags && image.image_tags.length > 0 && (
              <div className="gallery-item-tags">
                {image.image_tags.slice(0, 3).map(it => (
                  <span key={it.tag_id} className="tag-pill">{it.tags.name}</span>
                ))}
                {image.image_tags.length > 3 && <span className="tag-pill">+{image.image_tags.length - 3}</span>}
              </div>
            )}
          </div>
        ))}
      </div>

      {loading && <p className="loading-text">Loading...</p>}
      {!hasMore && images.length > 0 && <p className="loading-text">No more images</p>}
      {!loading && images.length === 0 && <p className="loading-text">No images yet. Upload some!</p>}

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
