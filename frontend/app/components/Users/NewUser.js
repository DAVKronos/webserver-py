import React from 'react'
import { useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import NewObjectComponent from '../Generic/NewObjectComponent'
import { createUser } from './queries'
import UserForm, { newUserFields } from './UserForm'
import { HeaderAvatar } from './EditUser'
import './User.scss' // .user-header / .user-avatar, same header as the edit member page

// Same layout as the edit member page: back column, admin header with the profile photo
// (placeholder, or the chosen image) on the right, form in the white centre column.
const NewUser = () => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { t } = useTranslation('userpage')

  // Optional: left empty, the backend emails the new user a link to set their own password.
  // (Whether the board should be able to set a password at all is still open; see create_user.)
  const passwordField = { name: 'password', type: 'password', required: false, adminOnly: true, autoComplete: 'new-password', placeholder: t('newUserPasswordHint') }
  const fields = newUserFields.flatMap(field => field.name === 'email' ? [field, passwordField] : [field])

  const onSuccess = (savedUser) => {
    if (savedUser.invite_email === 'failed') {
      window.alert(t('inviteEmailFailed'))
    }
    queryCache.setQueryData(['users', savedUser.id], savedUser)
    queryCache.invalidateQueries('users')
    history.push(`/users/${savedUser.id}`)
  }

  return (
    <NewObjectComponent
      objectName='user'
      createFunction={createUser}
      onSuccess={onSuccess}
      FormComponent={UserForm}
      fields={fields}
      pageLayout
      requiredFields={newUserFields.filter(f => f.required).map(f => f.name)}
      headerClassName='user-header position-relative'
      headerExtra={(values) => <HeaderAvatar file={values.avatar} name={values.name} />}
    />
  )
}

export default NewUser
