import { restCall } from '../../utils/rest-helper'
import { toLocalDateTime } from '../../utils/date-format'

// Start/end date as local time without timezone (otherwise the server crashes, see toLocalDateTime)
const prepareDates = (data) => ({
  ...data,
  ...('starts_at' in data && { starts_at: toLocalDateTime(data.starts_at) }),
  ...('ends_at' in data && { ends_at: toLocalDateTime(data.ends_at) })
})

function getAnnouncement (queryKey, id) {
  return restCall(`announcements/${id}`).then(res => res.data)
}

function getAnnouncements (queryKey) {
  return restCall('announcements').then(res => res.data)
}

function createAnnouncement(data) {
  const { photo_file_id, ...announcementData } = data
  return restCall('announcements/', {
    method: 'POST',
    data: prepareDates(announcementData)
  }).then(res => {
    if (photo_file_id instanceof File) {
      const formData = new FormData()
      formData.append('photo', photo_file_id)
      return restCall(`announcements/${res.data.id}/photo`, {
        method: 'PUT',
        data: formData
      }).then(photoRes => photoRes.data)
    }
    return res.data
  })
}

function updateAnnouncement(id, data) {
  const { photo_file_id, ...announcementData } = data
  return restCall(`announcements/${id}`, {
    method: 'PATCH',
    data: prepareDates(announcementData)
  }).then(res => {
    if (photo_file_id instanceof File) {
      const formData = new FormData()
      formData.append('photo', photo_file_id)
      return restCall(`announcements/${id}/photo`, {
        method: 'PUT',
        data: formData
      }).then(photoRes => photoRes.data)
    }
    return res.data
  })
}

function removeAnnouncement (id) {
  return restCall(`announcements/${id}`, { method: 'DELETE' })
}

export { getAnnouncement, getAnnouncements, createAnnouncement, updateAnnouncement, removeAnnouncement }
