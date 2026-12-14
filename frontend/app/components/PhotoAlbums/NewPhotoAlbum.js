import React from 'react'
import NewObjectComponent from '../Generic/NewObjectComponent'
import { useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import { createPhotoAlbum, addPhotosToAlbums } from './queries'
import PhotoAlbumForm from './PhotoAlbumForm'

// The album form with the optional photos field (defined once, outside the page component,
// so the form isn't rebuilt on every keystroke)
const NewPhotoAlbumForm = (props) => <PhotoAlbumForm {...props} withPhotos />

// Create the album, then upload the chosen photos (optional) one by one
const createWithPhotos = (data, onUploadProgress) => {
  const { photos, photosChosen, ...albumFields } = data
  return createPhotoAlbum(albumFields).then(album => {
    if (photos && photos.length > 0) {
      return addPhotosToAlbums(album.id, photos, onUploadProgress).then(() => album)
    }
    return album
  })
}

const NewPhotoAlbum = () => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const onSuccess = (photoAlbum) => {
    queryCache.setQueryData(['photoalbums', photoAlbum.id], photoAlbum)
    queryCache.invalidateQueries('photoalbums')
    queryCache.invalidateQueries(['photos', photoAlbum.id])
    history.push(`/photoalbums/${photoAlbum.id}`)
  }

  return (
    <NewObjectComponent
      objectName='photoAlbum'
      createFunction={createWithPhotos}
      onSuccess={onSuccess}
      FormComponent={NewPhotoAlbumForm}
      pageLayout
      initialValues={{ is_public: false, event_date: new Date() }}
      requiredFields={['name_nl', 'name_en', 'is_public', 'event_date']}
    />
  )
}

export default NewPhotoAlbum
