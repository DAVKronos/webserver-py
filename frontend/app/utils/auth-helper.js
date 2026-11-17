import { http } from './rest-helper'
import { Ability } from '@casl/ability'
import { createCanBoundTo } from '@casl/react'

function getAbilities () {
  return http.get('/auth/permissions').then(res => res.data)
}

function updateAbilities (ability) {
  return getAbilities().then(rules => {
    ability.update(rules)
    return rules
  })
}

const ability = new Ability()
const updateAbility = () => { 
  return updateAbilities(ability) 
}

function login (email, password, rememberMe) {
    const form = new FormData();
    form.append("username", email)
    form.append("password", password)
    return http.post('/auth/login', form)
      .then((response) => {
        const data = response.data
        if ('access_token' in data) {
          return data.access_token
        }
        return null
    })
}

function logout () {
  return http.post('/auth/logout', {})
}

// The backend emails a link to /users/reset_password?token=...
function forgotPassword (email) {
  return http.post('/auth/forgot-password', { email })
}

function changePassword (password, password_confirmation) {
  return http.put('/auth/password', { password, password_confirmation })
}

// token comes from the link in the email
function resetPassword (token, password) {
  return http.post('/auth/reset-password', { token, password })
}

const Can = createCanBoundTo(ability)

export {
  login,
  logout,
  ability,
  Can,
  updateAbility,
  forgotPassword,
  resetPassword,
  changePassword
}
