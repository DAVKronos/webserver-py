import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col, ProgressBar, Alert } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import UploadGuard from './UploadGuard'

const photoAlbumFields = [{
  name: 'name_nl',
  type: 'text',
  required: true
}, {
  name: 'name_en',
  type: 'text',
  required: true
}, {
  name: 'is_public',
  type: 'boolean',
  required: true
}, {
  name: 'event_date',
  type: 'date',
  required: true
}, {
  name: 'url',
  type: 'text'
}]

// Upload progress { loaded, total } (loaded counts photos, with a fraction for the one being sent):
// the number of the photo being uploaded now, 1 ... total
export const currentPhoto = (progress) => Math.min(Math.floor(progress.loaded) + 1, progress.total)

// Only PNG / JPG photos
const isPhoto = (file) => file.type === 'image/png' || file.type === 'image/jpeg'

// Layout: names NL | EN, date | public, external URL.
// withPhotos (new album): optional field to choose photos, uploaded right after the album is created.
// photosSection (edit album): the photo manager (EditPhotos) below the fields.
const PhotoAlbumForm = ({ values, setValue, children, invalidFields = [], withPhotos = false, photosSection = null, creating = false, createProgress = null }) => {
  const { t } = useTranslation('photoAlbumPage')

  const field = (name) => {
    const definition = photoAlbumFields.find(f => f.name === name)
    return (
      <FormField
        modelName='photoalbum'
        fieldName={name}
        value={values[name]}
        setValue={(v) => setValue(name, v)}
        type={definition.type}
        required={definition.required}
        invalid={invalidFields.includes(name)}
      />
    )
  }

  const photos = values.photos || []
  const onChoosePhotos = (e) => {
    const chosen = Array.from(e.target.files || [])
    setValue('photosChosen', chosen.length)
    setValue('photos', chosen.filter(isPhoto))
  }
  const skipped = (values.photosChosen || 0) - photos.length

  let photosLabel = t('noPhotosChosen')
  if (photos.length === 1) photosLabel = photos[0].name
  if (photos.length > 1) photosLabel = t('photosChosen', { count: photos.length })

  return (
    <Form>
      <Row>
        <Col md={6}>{field('name_nl')}</Col>
        <Col md={6}>{field('name_en')}</Col>
      </Row>
      <Row>
        <Col md={6}>{field('event_date')}</Col>
        <Col md={6} className='d-flex align-items-end pb-md-2'>{field('is_public')}</Col>
      </Row>
      {field('url')}

      {/* New album: photos are optional and can also be added later via Edit */}
      {withPhotos && (
        <Form.Group controlId='photos'>
          <Form.Label>{t('photosOptional')}</Form.Label>
          <Form.File
            custom
            multiple
            accept='.png,.jpg,.jpeg,image/png,image/jpeg'
            label={photosLabel}
            data-browse={t('generic:browse')}
            onChange={onChoosePhotos}
            disabled={creating}
          />
          <Form.Text muted>{t('photosHint')}</Form.Text>
          {skipped > 0 && <Form.Text className='text-danger'>{t('onlyPngJpg')}</Form.Text>}
          {createProgress && (
            <div className='mt-3'>
              {/* "Photo 3 of 12" above the bar: the photo being uploaded now; the bar fills per photo */}
              <div className='small mb-1'>{t('photoProgress', { current: currentPhoto(createProgress), total: createProgress.total })}</div>
              <ProgressBar
                now={createProgress.loaded * 100 / createProgress.total}
                aria-label={t('photoProgress', { current: currentPhoto(createProgress), total: createProgress.total })}
              />
            </div>
          )}
          {/* Creating with photos: warning (and a confirmation when leaving). When done, the page
              goes to the new album (NewPhotoAlbum's onSuccess). */}
          <UploadGuard active={creating && photos.length > 0} />
          {creating && photos.length > 0 && <Alert variant='danger' className='mt-3 mb-0'>{t('doNotLeave')}</Alert>}
        </Form.Group>
      )}

      {photosSection}
      {children}
    </Form>
  )
}

export default PhotoAlbumForm
