import React, { useState, useEffect } from 'react'
import { Alert, Button, Modal, Row, Col } from 'react-bootstrap'
import { useHistory } from 'react-router-dom'
import DefaultSpinner from '../Generic/Spinner'
import AdminCard from './AdminCard'
import { useTranslation } from 'react-i18next'
import { getApiErrorMessage } from '../../utils/rest-helper'

// pageLayout: kronos-header + white content container in the centre column, Save/Cancel in a card on the side.
// Without it the edit page looks as before (used by all other edit pages).
const EditObjectComponent = ({ objectName, id, existingObject, updateFunction, FormComponent, onSuccess, pageLayout = false, requiredFields = [], ...rest }) => {
  const history = useHistory()

  const [values, setValues] = useState({ ...existingObject })

  // ✅ FIX: sync wanneer existingObject later binnenkomt
  useEffect(() => {
    if (existingObject) {
      setValues({ ...existingObject })
    }
  }, [existingObject])

  const setValue = (fieldName, value) => {
    const newValues = { ...values, [fieldName]: value }
    setValues(newValues)
  }

  const [saving, setSaved] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { t } = useTranslation('generic')

  const cancel = () => {
    history.goBack()
  }

  const update = () => {
    setError('')
    setMessage('')
    const missingFields = requiredFields.filter(fieldName => {
      const value = values[fieldName]
      return value === undefined || value === null || value === '' ||
        (typeof value === 'string' && value.trim() === '')
    })
    if (missingFields.length) {
      const fieldLabels = missingFields.map(fieldName =>
        t(`${objectName.toLowerCase()}.${fieldName}`, { ns: 'models', defaultValue: fieldName })
      )
      setError(t('missingFields', { fields: fieldLabels.join(', ') }))
      return
    }

    setSaved(true)
    updateFunction(id, { ...values }).then(result => {
      setSaved(false)
      setMessage(t('savedSuccessfully'))
      onSuccess(result)
    }).catch((saveError) => {
      setSaved(false)
      setError(getApiErrorMessage(saveError))
    })
  }

  const title = t('editModel', { model: t(`models:modelNames.${objectName}`, { count: 1 }) })
  const errorModal = (
    <Modal show={Boolean(error)} onHide={() => setError('')}>
      <Modal.Header closeButton>
        <Modal.Title>{t('error')}</Modal.Title>
      </Modal.Header>
      <Modal.Body><div role='alert'>{error}</div></Modal.Body>
      <Modal.Footer>
        <Button variant='secondary' onClick={() => setError('')}>{t('close')}</Button>
      </Modal.Footer>
    </Modal>
  )

  if (pageLayout) {
    return (
      <>
        <Row>
          {/* Left column: go back (= cancel) without scrolling down */}
          <Col md={2} className='text-center'>
            <Button variant='outline-primary' size='sm' className='mt-4 mb-3' onClick={() => cancel()} aria-label={t('goBack')}>
              &lt;&lt;&lt; {t('back')}
            </Button>
          </Col>

          <Col md={8} className='bg-white px-0'>
            {message && <Alert variant='success' dismissible onClose={() => setMessage('')}>{message}</Alert>}
            <div className='kronos-header'>
              <h1>{title}</h1>
            </div>
            <div className='page-content'>
              <FormComponent values={values} setValue={setValue} />
            </div>
          </Col>
          <Col md={2}>
            <AdminCard>
              <Button size='sm' block onClick={() => update()} disabled={saving}>
                {saving && <DefaultSpinner inline size='sm' />}
                {!saving && t('save')}
              </Button>
              <Button size='sm' block variant='secondary' onClick={() => cancel()}>{t('cancel')}</Button>
            </AdminCard>
          </Col>
        </Row>
        {errorModal}
      </>
    )
  }

  return (
    <>
      {message && <Alert variant='success' dismissible onClose={() => setMessage('')}>{message}</Alert>}
      <h1>{t('editModel', { model: t(`models:modelNames.${objectName}`, { count: 1 }) })}</h1>
      <FormComponent
        values={values}
        setValue={setValue}
        
        
      >
        <Button onClick={() => update()} disabled={saving}>
          {saving && <DefaultSpinner inline size='sm' />}
          {!saving && t('save')}
        </Button>
        <Button variant='secondary' onClick={() => cancel()}>{t('cancel')}</Button>
      </FormComponent>
      {errorModal}
    </>
  )
}

export default EditObjectComponent
