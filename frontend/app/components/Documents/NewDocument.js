import React from 'react'
import { useQueryCache } from 'react-query'
import { useHistory, useLocation } from 'react-router-dom'
import NewObjectComponent from '../Generic/NewObjectComponent'
import { createDocument } from './queries'
import DocumentForm from './DocumentForm'

const NewDocument = () => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const location = useLocation()
  const folderId = Number(new URLSearchParams(location.search).get('folder'))
  const initialValues = { date: new Date(), public: false }
  if (Number.isInteger(folderId) && folderId > 0) {
    initialValues.folder_id = folderId
  }

  const onSuccess = (saveddocument) => {
    queryCache.setQueryData(['documents', saveddocument.id], saveddocument)
    queryCache.invalidateQueries('documents')
    if (saveddocument.folder_id) {
      history.push(`/folders/${saveddocument.folder_id}`)
    } else {
      history.push('/folders')
    }
  }

  return (
    <NewObjectComponent
      objectName='document'
      createFunction={createDocument}
      onSuccess={onSuccess}
      initialValues={initialValues}
      requiredFields={['name', 'date', 'public', 'folder_id', 'file']}
      FormComponent={DocumentForm}
      pageLayout
    />
  )
}

export default NewDocument
