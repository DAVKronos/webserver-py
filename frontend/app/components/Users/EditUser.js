import React, { useEffect, useMemo } from 'react'
import { Image } from 'react-bootstrap'
import missingAvatar from '../../images/avatar-missing.png'
import './User.scss' // .user-header / .user-avatar, shared with the profile page
import { useQuery, useQueryCache } from 'react-query'
import { FormPageSkeleton } from '../Generic/Skeletons'
import { useHistory } from 'react-router-dom'
import EditObjectComponent from '../Generic/EditObjectComponent'
import { getUser, updateUser } from './queries'
import { ability } from '../../utils/auth-helper'
import { subject } from '@casl/ability'
import UserForm, { adminEditUserFields, limitedEditUserFields } from './UserForm'

const EditUserWithData = (props) => {
  const id = parseInt(props.match.params.id)
  const { isLoading, isError, data, error } = useQuery(['users', id], getUser)
  if (isLoading) {
    return <FormPageSkeleton fields={8} />
  }
  return data && <EditUser user={data} />
}

// Profile photo in the header, like on the profile page (User.scss: .user-header / .user-avatar).
// Shows a newly chosen image straight away.
const HeaderAvatar = ({ file, current, name }) => {
  const fileUrl = useMemo(() => (file instanceof File && file.type.startsWith('image/') ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => fileUrl && URL.revokeObjectURL(fileUrl), [fileUrl])
  return <Image src={fileUrl || current || missingAvatar} alt={name} roundedCircle className='user-avatar' />
}

const EditUser = ({ user }) => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { id } = user
  const admin = ability.can('edit.extended', subject('User', user))
  const fields = admin ? adminEditUserFields : limitedEditUserFields
  const editableFields = Object.fromEntries(
    fields
      .filter((fieldObject) => fieldObject.type != 'file')
      .map((fieldObject) => [fieldObject.name, user[fieldObject.name] ?? ''])
  )

  const onSuccess = (savedUser) => {
    queryCache.setQueryData(['users', savedUser.id], savedUser)
    history.push(`/users/${savedUser.id}`)
  }

  return (
    <EditObjectComponent
      id={id}
      existingObject={editableFields}
      objectName='user'
      updateFunction={updateUser}
      onSuccess={onSuccess}
      FormComponent={UserForm}
      fields={fields}
      pageLayout
      formProps={{ currentAvatar: user.avatar_file?.path }}
      headerClassName='user-header position-relative'
      headerExtra={(values) => <HeaderAvatar file={values.avatar} current={user.avatar_file?.path} name={user.name} />}
    />
  )
}

export default EditUserWithData
export { HeaderAvatar }
