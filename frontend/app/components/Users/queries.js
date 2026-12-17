import { restCall } from '../../utils/rest-helper'

function getUserCommittees (querykey, userId) {
  return restCall(`users/${userId}/committees`).then((res) => res.data)
}
function getUsers (queryKey) {
  return restCall('users').then((res) => res.data)
}

function getUser (queryKey, id) {
  return restCall(`users/${id}`).then((res) => res.data)
}

function getUserType (queryKey, id) {
  return restCall(`user_types/${id}`).then((res) => res.data)
}

function getUserTypes () {
  return restCall('user_types').then((res) => res.data)
}

function formatDateOnly (value) {
  if (!(value instanceof Date)) return value
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
}

function prepareUserPayload (data) {
  const { avatar, ...otherFields } = data
  if (Object.prototype.hasOwnProperty.call(otherFields, 'joined_in')) {
    if (otherFields.joined_in === '') {
      otherFields.joined_in = null
    } else if (typeof otherFields.joined_in === 'string') {
      const joinedIn = Number(otherFields.joined_in)
      otherFields.joined_in = Number.isInteger(joinedIn) ? joinedIn : otherFields.joined_in
    }
  }
  if (otherFields.birthdate instanceof Date) {
    otherFields.birthdate = formatDateOnly(otherFields.birthdate)
  }
  return { avatar, payload: otherFields }
}

function uploadUserAvatar (user, avatar) {
  if (!(avatar instanceof File)) {
    return user
  }
  const formData = new FormData()
  formData.append('avatar', avatar)

  return restCall(`users/${user.id}/avatar`, {
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  }).then((avatarRes) => (
    user.invite_email !== undefined
      ? { ...avatarRes.data, invite_email: user.invite_email }
      : avatarRes.data
  ))
}

function createUser (data) {
  const { avatar, payload } = prepareUserPayload(data)
  return restCall('users', {
    method: 'POST',
    data: payload
  }).then((res) => uploadUserAvatar(res.data, avatar))
}

function updateUser (id, data) {
  const { avatar, payload } = prepareUserPayload(data)
  return restCall(`users/${id}`, {
    method: 'PATCH',
    data: payload,
  }).then((res) => uploadUserAvatar(res.data, avatar))
}

function removeUser (id) {
  return restCall(`users/${id}`, { method: 'DELETE' })
}

export {
  getUserCommittees,
  getUser,
  getUsers,
  getUserType,
  getUserTypes,
  createUser,
  updateUser,
  removeUser
}
