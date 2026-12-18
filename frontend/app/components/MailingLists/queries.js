import { restCall } from '../../utils/rest-helper'

function getMailingList (queryKey, id) {
  return restCall(`mailinglists/${id}`).then((res) => res.data)
}

function getMailingLists () {
  return restCall('mailinglists').then((res) => res.data)
}

function createMailingList (data) {
  return restCall('mailinglists', {
    method: 'POST',
    data
  }).then((res) => res.data)
}

function updateMailingList (id, data) {
  return restCall(`mailinglists/${id}`, {
    method: 'PATCH',
    data
  }).then((res) => res.data)
}

function addMailingListMember (id, userId) {
  return restCall(`mailinglists/${id}/members`, {
    method: 'POST',
    data: { user_id: userId }
  }).then((res) => res.data)
}

function removeMailingListMember (id, membershipId) {
  return restCall(`mailinglists/${id}/memberships/${membershipId}`, {
    method: 'DELETE'
  })
}

function addMailingListEmail (id, email) {
  return restCall(`mailinglists/${id}/emails`, {
    method: 'POST',
    data: { email }
  }).then((res) => res.data)
}

function removeMailingListEmail (id, emailId) {
  return restCall(`mailinglists/${id}/emails/${emailId}`, {
    method: 'DELETE'
  })
}

function removeMailingList (id) {
  return restCall(`mailinglists/${id}`, { method: 'DELETE' })
}

export {
  getMailingLists,
  removeMailingList,
  updateMailingList,
  getMailingList,
  createMailingList,
  addMailingListMember,
  removeMailingListMember,
  addMailingListEmail,
  removeMailingListEmail
}
