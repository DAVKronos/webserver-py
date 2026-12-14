import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col, ProgressBar } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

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
              <div className='small text-muted mb-1'>
                {t('uploadProgress', { progress: Math.round(createProgress.loaded * 100 / createProgress.total) })}
              </div>
              <ProgressBar
                now={createProgress.loaded * 100 / createProgress.total}
                label={`${Math.round(createProgress.loaded * 100 / createProgress.total)}%`}
                aria-label={t('uploadProgress', { progress: Math.round(createProgress.loaded * 100 / createProgress.total) })}
              />
            </div>
          )}
        </Form.Group>
      )}

      {photosSection}
      {children}
    </Form>
  )
}

export default PhotoAlbumForm
