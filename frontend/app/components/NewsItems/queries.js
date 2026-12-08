import { restCall } from '../../utils/rest-helper'

// ----------------------
// NEWS ITEMS
// ----------------------

function getNewsItem(queryKey, id) {
  return restCall(`newsitems/${id}`).then(res => res.data)
}

function getUnapprovedNewsItem(queryKey, id) {
  return restCall(`newsitems/unapproved/${id}`).then(res => res.data)
}

function getNewsItems(queryKey, params = null) {
  return restCall('newsitems').then(res => res.data)
}

function uploadNewsItemPhoto(id, photo) {
  const formData = new FormData()
  formData.append('photo', photo)
  return restCall(`newsitems/${id}/photo`, {
    method: 'PUT',
    data: formData
  }).then(res => res.data)
}

function removeNewsItemPhoto(id) {
  return restCall(`newsitems/${id}/photo`, {}, 'delete').then(res => res.data)
}

function createNewsItem(data) {
  const { articlephoto, ...newsItemData } = data
  return restCall('newsitems', {
    method: 'POST',
    data: newsItemData
  }).then(res => {
    if (articlephoto) {
      return uploadNewsItemPhoto(res.data.id, articlephoto)
    }
    return res.data
  })
}

function updateNewsItem(id, data) {
  const { articlephoto, removeArticlePhoto, ...newsItemData } = data
  return restCall(`newsitems/${id}`, {
    method: 'PATCH',
    data: newsItemData
  }).then(res => {
    if (articlephoto) {
      return uploadNewsItemPhoto(id, articlephoto)
    }
    if (removeArticlePhoto) {
      return removeNewsItemPhoto(id)
    }
    return res.data
  })
}

function removeNewsItem(id) {
  return restCall(`newsitems/${id}`, {}, 'delete').then(res => res.data)
}

function approveNewsItem(id) {
  return restCall(`newsitems/${id}/approve`, {
    method: 'POST'
  }).then(res => res.data)
}

// ----------------------
// COMMENTS
// ----------------------

function getNewsItemComments(queryKey, newsItemId) {
  return restCall(`newsitems/${newsItemId}/comments`).then(res => res.data)
}

function createNewsItemComment(newsItemId, data) {
  return restCall(`newsitems/${newsItemId}/comments`, {
    method: 'POST',
    data
  }).then(res => res.data)
}

function removeNewsItemComment(id) {
  return restCall(
    `newsitems/comments/${id}`,
    {},
    'delete'
  ).then(res => res.data)
}
// ----------------------
// EXPORTS
// ----------------------

export {
  getNewsItem,
  getUnapprovedNewsItem,
  getNewsItems,
  createNewsItem,
  updateNewsItem,
  removeNewsItem,
  approveNewsItem,
  getNewsItemComments,
  createNewsItemComment,
  removeNewsItemComment
}