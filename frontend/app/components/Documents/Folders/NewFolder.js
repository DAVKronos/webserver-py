import React from 'react'
import { useQueryCache } from 'react-query'
import { useHistory, useLocation } from 'react-router-dom'
import NewObjectComponent from '../../Generic/NewObjectComponent'
import { createFolder } from '../queries'
import FolderForm from './FolderForm'

const NewFolder = () => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const location = useLocation()
  // Opened from inside a folder (/folders/new?parent=12): that folder is the parent
  const parentId = Number(new URLSearchParams(location.search).get('parent'))
  const initialValues = Number.isInteger(parentId) && parentId > 0 ? { folder_id: parentId } : {}

  const onSuccess = (savedFolder) => {
    queryCache.setQueryData(['folders', savedFolder.id], savedFolder)
    queryCache.invalidateQueries('folders')
    history.push(`/folders/${savedFolder.id}`)
  }

  return (
    <NewObjectComponent
      objectName='folder'
      createFunction={createFolder}
      onSuccess={onSuccess}
      initialValues={initialValues}
      pageLayout
      FormComponent={FolderForm}
    />
  )
}

export default NewFolder
