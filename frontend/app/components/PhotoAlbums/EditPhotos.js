import React, { useState } from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { addPhotosToAlbums, deletePhoto, getPhotos } from './queries'
import { Alert, Button, Card, Col, Form, ProgressBar, Row } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import UploadGuard from './UploadGuard'
import { currentPhoto } from './PhotoAlbumForm'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'

const EditPhotos = ({ photoAlbumId, onUploadingChange = () => {} }) => {
  const { t } = useTranslation('photoAlbumPage')
  const queryCache = useQueryCache()
  const { isLoading, isError, data: photos, error } = useQuery(['photos', photoAlbumId], getPhotos)
  const [files, setFiles] = useState(null)
  const [progress, setProgress] = useState(null) // { loaded, total } in photos
  const [uploading, setUploading] = useState(false)
  const [done, setDone] = useState(false) // "Uploading done!" after an upload

  const handleFileUpload = (e) => {
    setProgress(null)
    setDone(false)

    const selectedFiles = Array.from(e.target.files)

    const validFiles = selectedFiles.filter(
      file => file.type === 'image/png' || file.type === 'image/jpeg'
    )

    if (validFiles.length !== selectedFiles.length) {
      alert('Only PNG, JPG, and JPEG files are allowed.')
      e.target.value = ''
      setFiles(null)
      return
    }

    setFiles(validFiles)
  }


  const onClickUpload = () => {
    setUploading(true)
    setDone(false)
    onUploadingChange(true)
    addPhotosToAlbums(photoAlbumId, files, onUploadProgress).then(() => {
      setUploading(false)
      setDone(true)
      setFiles(null)
      onUploadingChange(false)
      return queryCache.invalidateQueries(['photos', photoAlbumId])
    })
  }

  const onUploadProgress = (e) => {
    setProgress(e)
  }

  const onClickRemove = (id) => {
    deletePhoto(photoAlbumId, id).then(() => {
      return queryCache.invalidateQueries(['photos', photoAlbumId])
    })
  }

  // Inside the edit album page (PhotoAlbumForm's photosSection). Uploads / removals happen
  // straight away, separate from the album's Save button.
  return (
    <section className='mt-4'>
      <hr className='mb-4' />
      <h5>{t('editPhotos')}</h5>
      <p className='small text-muted'>{t('photosSavedImmediately')}</p>

      <Form.Group controlId='add-photos'>
        <Form.File
          custom
          multiple
          accept='.png,.jpg,.jpeg,image/png,image/jpeg'
          label={files && files.length ? t('photosChosen', { count: files.length }) : t('noPhotosChosen')}
          data-browse={t('generic:browse')}
          onChange={handleFileUpload}
          disabled={uploading}
        />
      </Form.Group>
      {/* "Photo 3 of 12" above the bar (only while / after uploading) */}
      {progress && (
        <div className='small mb-1'>{t('photoProgress', { current: currentPhoto(progress), total: progress.total })}</div>
      )}
      <div className='d-flex align-items-center mb-4'>
        <ProgressBar
          className='flex-grow-1 mr-3'
          now={progress ? progress.loaded * 100 / progress.total : 0}
          aria-label={progress ? t('photoProgress', { current: currentPhoto(progress), total: progress.total }) : t('upload')}
          variant={progress && progress.loaded >= progress.total ? 'success' : undefined}
          animated={uploading}
        />
        <Button variant='primary' onClick={onClickUpload} disabled={uploading || !files || files.length === 0} aria-label={t('upload')}>
          {uploading ? <DefaultSpinner inline size='sm' /> : t('upload')}
        </Button>
      </div>

      {/* While uploading: warning (and a confirmation when leaving); afterwards: done + link to the album */}
      <UploadGuard active={uploading} />
      {uploading && <Alert variant='danger'>{t('doNotLeave')}</Alert>}
      {done && !uploading && (
        <Alert variant='success'>
          {t('uploadDone')} <Alert.Link as={Link} to={`/photoalbums/${photoAlbumId}`}>{t('viewAlbum')}</Alert.Link>
        </Alert>
      )}

      <Row>
        {photos && photos.map(photo => (
          <Col key={photo.id} xs={6} md={3} className='mb-3'>
            <Card className='h-100'>
              <Card.Img src={photo.thumbnail_file?.path || photo.file?.path} alt='' />
              <Card.Body className='p-1 text-center'>
                <Button size='sm' variant='danger' onClick={() => onClickRemove(photo.id)}>{t('generic:remove')}</Button>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </section>
  )
}

export default EditPhotos
