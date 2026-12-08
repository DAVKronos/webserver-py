import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { FormPageSkeleton } from '../Generic/Skeletons'
import { useHistory } from 'react-router-dom'
import EditObjectComponent from '../Generic/EditObjectComponent'
import { getDocumentById, updateDocument } from './queries'
import documentForm from './DocumentForm'

const EditdocumentWithData = (props) => {
  const id = parseInt(props.match.params.id)
  const { isLoading, isError, data, error } = useQuery(['documents', id], getDocumentById)
  if (isLoading) {
    return <FormPageSkeleton />
  }
  return data && <Editdocument document={data} />
}

const Editdocument = ({ document }) => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { id, name, folder_id } = document
  const isPublic = document.public
  const editableFields = { name, folder_id, public: isPublic }
  const onSuccess = (saveddocument) => {
    queryCache.setQueryData(['documents', saveddocument.id], saveddocument)
    if (saveddocument.folder_id) {
      history.push(`/folders/${saveddocument.folder_id}`)
    } else {
      history.push('/folders')
    }
  }

  return (
    <EditObjectComponent
      id={id}
      existingObject={editableFields}
      objectName='document'
      updateFunction={updateDocument}
      onSuccess={onSuccess}
      FormComponent={documentForm}
      formProps={{ isEditing: true }}
      pageLayout
      requiredFields={['name', 'folder_id']}
    />
  )
}

export default EditdocumentWithData
