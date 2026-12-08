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
  return restCall('announcements/', {
    method: 'POST',
    data: prepareDates(data)
  }).then(res => res.data)
}

function updateAnnouncement(id, data) {
  return restCall(`announcements/${id}`, {
    method: 'PATCH',
    data: prepareDates(data)
  }).then(res => res.data)
}

function removeAnnouncement (id) {
  return restCall(`announcements/${id}`, { method: 'DELETE' })
}

export { getAnnouncement, getAnnouncements, createAnnouncement, updateAnnouncement, removeAnnouncement }
