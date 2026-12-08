import { restCall } from '../../utils/rest-helper'
import { getLocalSettings } from '../../utils/local-settings'

function getLatestNewsItems () {
  return restCall('newsitems/latest').then(res => res.data)
}

function getNewsItems () {
  return restCall('newsitems').then(res => res.data)
}

function getUserBirthdays () {
  return restCall('users/birthdays').then(res => res.data)
}

function getCurrentAnnouncement () {
  const hidden_ids = getLocalSettings('hiddenAnnouncements') || []

  return restCall('announcements/current', { params: { hidden_ids } }).then(res => res.data)
}

export { getLatestNewsItems, getNewsItems, getUserBirthdays, getCurrentAnnouncement }
