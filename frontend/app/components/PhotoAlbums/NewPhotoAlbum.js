import React, { useRef, useState } from 'react'
import { Button, Modal } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import NewObjectComponent from '../Generic/NewObjectComponent'
import { useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import { createPhotoAlbum, addPhotosToAlbums, removePhotoAlbum, deletePhoto } from './queries'
import PhotoAlbumForm from './PhotoAlbumForm'

// The album form with the optional photos field (defined once, outside the page component,
// so the form isn't rebuilt on every keystroke)
const NewPhotoAlbumForm = (props) => <PhotoAlbumForm {...props} withPhotos />

const NewPhotoAlbum = () => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { t } = useTranslation('photoAlbumPage')

  // The running upload: to stop it when the user discards
  const upload = useRef({ active: false, controller: null })
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  // Create the album, then upload the chosen photos (optional) one by one.
  // If the upload is discarded: stop, remove the uploaded photos and the album, and reject with
  // `cancelled`, so the form stays as it is (no error pop-up) and can be sent or discarded again.
  const createWithPhotos = (data, onUploadProgress) => {
    const { photos, photosChosen, ...albumFields } = data
    const controller = new window.AbortController()
    upload.current = { active: Boolean(photos && photos.length), controller }

    return createPhotoAlbum(albumFields)
      .then(album => {
        if (!photos || photos.length === 0) return album
        return addPhotosToAlbums(album.id, photos, onUploadProgress, { signal: controller.signal })
          .then(uploadedIds => {
            if (!controller.signal.aborted) return album
            // Discarded: clean up what was already made
            return Promise.all(uploadedIds.map(photoId => deletePhoto(album.id, photoId).catch(() => {})))
              .then(() => removePhotoAlbum(album.id).catch(() => {}))
              .then(() => {
                queryCache.invalidateQueries('photoalbums')
                const cancelled = new Error('Upload discarded')
                cancelled.cancelled = true
                throw cancelled
              })
          })
      })
      .finally(() => { upload.current.active = false })
  }

  // Discard while uploading: ask first (site pop-up) instead of leaving the page
  const onDiscard = () => {
    if (!upload.current.active) return false
    setConfirmDiscard(true)
    return true
  }

  const discardUpload = () => {
    setConfirmDiscard(false)
    if (upload.current.controller) upload.current.controller.abort()
  }

  const onSuccess = (photoAlbum) => {
    queryCache.setQueryData(['photoalbums', photoAlbum.id], photoAlbum)
    queryCache.invalidateQueries('photoalbums')
    queryCache.invalidateQueries(['photos', photoAlbum.id])
    history.push(`/photoalbums/${photoAlbum.id}`)
  }

  return (
    <>
    <NewObjectComponent
      objectName='photoAlbum'
      createFunction={createWithPhotos}
      onSuccess={onSuccess}
      FormComponent={NewPhotoAlbumForm}
      pageLayout
      initialValues={{ is_public: false, event_date: new Date() }}
      requiredFields={['name_nl', 'name_en', 'is_public', 'event_date']}
      onDiscard={onDiscard}
    />

    {/* Discard during the upload: are you sure? */}
    <Modal show={confirmDiscard} onHide={() => setConfirmDiscard(false)}>
      <Modal.Body>{t('discardUploadConfirm')}</Modal.Body>
      <Modal.Footer>
        <Button variant='secondary' onClick={() => setConfirmDiscard(false)}>{t('generic:cancel')}</Button>
        <Button variant='danger' onClick={discardUpload}>{t('generic:discard')}</Button>
      </Modal.Footer>
    </Modal>
    </>
  )
}

export default NewPhotoAlbum
