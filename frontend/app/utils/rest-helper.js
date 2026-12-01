import axios from 'axios'
import { getAccessToken } from './token-store'

const API_HOST = '/api/v1'

// The one HTTP client for the whole app. Use `restCall` for /api/v1 endpoints
// and `http` directly for the few routes outside it (/auth/...).
const http = axios.create({
  headers: { Accept: 'application/json' }
})

http.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let onUnauthorized = () => {}

// Called once by AuthContext so an expired/invalid token logs the user out.
function setUnauthorizedHandler (handler) {
  onUnauthorized = handler
}

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getAccessToken()) {
      onUnauthorized()
    }
    return Promise.reject(error)
  }
)

function convertToFormData (objectName, data) {
  const formData = new FormData()
  Object.keys(data).forEach((field) => {
    if (data[field] !== undefined && data[field] !== null) {
      const value = data[field]
      const formValue = value instanceof Date
        ? `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`
        : value
      formData.append(`${objectName}[${field}]`, formValue)
    }
  })
  return formData
}

// restCall('newsitems'), restCall(`newsitems/${id}`, { method: 'PATCH', data }), ...
function restCall (url, params = {}, method = 'get') {
  return http.request({ method, ...params, url: `${API_HOST}/${url}` })
}

function getApiErrorMessage (error) {
  const data = error?.response?.data
  if (data) {
    if (typeof data.detail === 'string') {
      return data.detail
    }
    if (Array.isArray(data.detail) && data.detail.length) {
      return data.detail.map(item => {
        const field = Array.isArray(item.loc) ? item.loc.filter(part => part !== 'body').join('.') : null
        return field ? `${field}: ${item.msg || 'Invalid value'}` : (item.msg || 'Invalid value')
      }).join(', ')
    }
    if (typeof data.message === 'string') {
      return data.message
    }
    if (Array.isArray(data.message) && data.message.length) {
      return data.message.join(', ')
    }
    if (typeof data === 'string') {
      return data
    }
  }

  if (error?.request) {
    return 'Could not contact the server. Please try again.'
  }

  return error?.message || 'Something went wrong. Please try again.'
}

export {
  http,
  restCall,
  API_HOST,
  convertToFormData,
  setUnauthorizedHandler,
  getApiErrorMessage
}
