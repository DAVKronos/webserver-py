import { convertToFormData, restCall } from '../../utils/rest-helper'
import { toLocalDateTime } from '../../utils/date-format'

// Event date as local time without timezone (otherwise the server crashes, see toLocalDateTime)
const prepareDates = (data) => ({
  ...data,
  ...('event_date' in data && { event_date: toLocalDateTime(data.event_date) })
})

// Date of an album: the event date, or (older albums) the creation date
const albumDate = (album) => new Date(album.event_date || album.created_at || 0)
// Year of an album, for the year filter on the overview
export const albumYear = (album) => (album.event_date || album.created_at ? albumDate(album).getFullYear() : null)

// All albums, newest first. The overview and the previous / next album links use this order.
function getPhotoAlbums () {
  return restCall('photoalbums')
    .then(res => [...(res.data || [])].sort((a, b) => albumDate(b) - albumDate(a)))
}

function getPhotoAlbum (queryKey, id) {
  return restCall(`photoalbums/${id}`).then(res => res.data)
}

function createPhotoAlbum (data) {
  return restCall('photoalbums/', { method: 'POST', data: prepareDates(data) }) // no wrapping in "photoalbum"
    .then(res => res.data)
}

function updatePhotoAlbum (id, data) {
  return restCall(`photoalbums/${id}`, { method: 'PUT', data: prepareDates(data) }) // no "photoalbum" wrapper
    .then(res => res.data)
}

function removePhotoAlbum (id) {
  return restCall(`photoalbums/${id}`, { method: 'DELETE' }).then(res => res.data)
}

// Photos in upload order (lowest id first). The server returns them newest first, which
// put the album in reverse. Used by the album page, the edit page and the cover (first photo).
function getPhotos (queryKey, photoAlbumId) {
  return restCall(`photoalbums/${photoAlbumId}/photos`)
    .then(res => [...(res.data || [])].sort((a, b) => a.id - b.id))
}

function getPhoto (queryKey, photoAlbumId, photoId) {
  return restCall(`photoalbums/${photoAlbumId}/${photoId}`).then(res => res.data)
}

// Upload order = order in the album. The file picker doesn't hand files over in a fixed order
// (on Windows often the reverse of how they're listed), so sort them by file name first,
// with numbers compared as numbers: IMG_2 before IMG_10.
const byFileName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

// options.signal (AbortController): stops after / during the current photo (used by "discard" on
// the add album page). Resolves with the ids of the photos that were uploaded.
async function addPhotosToAlbums(photoAlbumId, photos, progressCallBack, { signal } = {}) {
  const uploadedIds = []
  if (!photos) return uploadedIds
  const sorted = Array.from(photos).sort(byFileName)
  const total = sorted.length
  progressCallBack({ loaded: 0, total })

  for (let idx = 0; idx < total; idx++) {
    if (signal && signal.aborted) break
    const photo = sorted[idx]
    const formData = new FormData()
    formData.append('photo', photo)

    const onUploadProgress = (e) => {
      if (e.lengthComputable) {
        progressCallBack({ loaded: idx + 0.9 * (e.loaded / e.total), total })
      }
    }

    try {
      const res = await restCall(`photoalbums/${photoAlbumId}/photos`, {
        method: 'POST',
        data: formData,
        onUploadProgress,
        signal
      })
      if (res.data && res.data.id) uploadedIds.push(res.data.id)
      progressCallBack({ loaded: idx + 1, total })
    } catch (e) {
      if (signal && signal.aborted) break // stopped on purpose
      console.error(`❌ Upload failed for photo ${idx + 1}`, e)
    }
  }

  return uploadedIds
}

function deletePhoto (photoAlbumId, photoId) {
  return restCall(`photoalbums/${photoAlbumId}/photos/${photoId}`, { method: 'DELETE' }).then(res => res.data)
}




// The backend's PhotoTag model calls the field `name`.
export function addTagToPhoto (photoAlbumId, photoId, tag) {
  return restCall(`photoalbums/${photoAlbumId}/${photoId}/tags`, { method: 'POST', data: { name: tag } })
    .then(res => res.data)
}

export function getPhotosByTagSearch (tag) {
  return restCall('photoalbums/photos/search', { params: { tag } }).then(res => res.data)
}

export { getPhotoAlbums, getPhotoAlbum, createPhotoAlbum, updatePhotoAlbum, removePhotoAlbum, getPhotos, getPhoto, addPhotosToAlbums, deletePhoto }
