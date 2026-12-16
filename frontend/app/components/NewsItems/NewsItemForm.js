import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col, Button, Alert } from 'react-bootstrap'
import NewsImage from './NewsImage'
import { useTranslation } from 'react-i18next'

const newsItemFields = [{
  name: 'title_nl',
  type: 'text',
  required: true
}, {
  name: 'title_en',
  type: 'text',
  required: true
}, {

  name: 'content_nl',
  type: 'markdown',
  required: true
}, {
  name: 'content_en',
  type: 'markdown',
  required: true
}, {
  name: 'articlephoto',
  type: 'file'
}]

const NewsItemForm = ({ values, setValue, children, invalidFields = [], currentImage }) => {
  const { t } = useTranslation('generic')

  // One form field, using the definition from newsItemFields
  const field = (name, extraProps = {}) => {
    const definition = newsItemFields.find(f => f.name === name)
    return (
      <FormField
        modelName='newsitem'
        fieldName={name}
        value={values[name]}
        setValue={(v) => setValue(name, v)}
        type={definition.type}
        required={definition.required}
        invalid={invalidFields.includes(name)}
        {...extraProps}
      />
    )
  }

  return (
    <Form>
      {/* Titles NL / EN next to each other */}
      <Row>
        <Col md={6}>{field('title_nl')}</Col>
        <Col md={6}>{field('title_en')}</Col>
      </Row>

      {/* Image below the titles */}
      {field('articlephoto', {
        preview: values.removeArticlePhoto ? null : currentImage,
        // Same 3:1 crop as on the news cards and the article page
        renderPreview: (url) => <div className='mb-2'><NewsImage src={url} title='' /></div>,
        setValue: (file) => {
          setValue('articlephoto', file)
          setValue('removeArticlePhoto', false)
        }
      })}
      {currentImage && !values.articlephoto && (
        values.removeArticlePhoto
          ? (
            <Alert variant='warning'>
              {t('imageWillBeRemoved')}
              {' '}
              <Button variant='link' className='p-0' onClick={() => setValue('removeArticlePhoto', false)}>
                {t('restoreImage')}
              </Button>
            </Alert>
            )
          : (
            <Button
              type='button'
              variant='outline-danger'
              className='mb-3'
              onClick={() => setValue('removeArticlePhoto', true)}
            >
              {t('removeImage')}
            </Button>
            )
      )}

      {/* Content: full width */}
      {field('content_nl')}
      {field('content_en')}
      {children}
    </Form>
  )
}

export default NewsItemForm
