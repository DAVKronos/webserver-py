import React, { useState } from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { FormPageSkeleton } from '../Generic/Skeletons'
import { useHistory } from 'react-router-dom'
import EditObjectComponent from '../Generic/EditObjectComponent'
import PhotoAlbumForm from './PhotoAlbumForm'
import { getPhotoAlbum, updatePhotoAlbum } from './queries'
import EditPhotos from './EditPhotos'

const EditPhotoAlbumWithData = (props) => {
  const id = parseInt(props.match.params.id)
  const { isLoading, isError, data, error } = useQuery(['photoalbums', id], getPhotoAlbum)
  if (isLoading) {
    return <FormPageSkeleton fields={4} />
  }
  return data && <EditPhotoAlbum photoAlbum={data} />
}

const EditPhotoAlbum = ({ photoAlbum }) => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const [uploading, setUploading] = useState(false)
  // Same names as the form and the server (is_public, event_date); the old names
  // (public, date) left the checkbox and date empty when editing
  const { id, name_nl, name_en, url } = photoAlbum
  const editableFields = {
    name_nl,
    name_en,
    is_public: Boolean(photoAlbum.is_public ?? photoAlbum.public),
    event_date: photoAlbum.event_date ?? photoAlbum.date ?? null,
    url: url || ''
  }
  const onSuccess = (savedPhotoAlbum) => {
    queryCache.setQueryData(['photoalbums', savedPhotoAlbum.id], savedPhotoAlbum)
    history.push(`/photoalbums/${savedPhotoAlbum.id}`)
  }

  return (
    <EditObjectComponent
      id={id}
      existingObject={editableFields}
      objectName='photoAlbum'
      updateFunction={updatePhotoAlbum}
      onSuccess={onSuccess}
      FormComponent={PhotoAlbumForm}
      pageLayout
      requiredFields={['name_nl', 'name_en', 'event_date']}
      // Photos are managed (uploaded / removed) directly, below Save / Discard.
      // While uploading, Save / Discard (and back) are disabled.
      afterActions={<EditPhotos photoAlbumId={id} onUploadingChange={setUploading} />}
      actionsDisabled={uploading}
    />
  )
}

export default EditPhotoAlbumWithData
