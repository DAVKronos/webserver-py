import React from 'react'
import { useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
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

  const onSuccess = (savedUser) => {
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
      fields={newUserFields}
      pageLayout
      requiredFields={newUserFields.filter(f => f.required).map(f => f.name)}
      headerClassName='user-header position-relative'
      headerExtra={(values) => <HeaderAvatar file={values.avatar} name={values.name} />}
    />
  )
}

export default NewUser
