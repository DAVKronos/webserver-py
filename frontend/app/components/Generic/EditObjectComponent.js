import React, { useState, useEffect } from 'react'
import { Alert, Button, Modal, Row, Col } from 'react-bootstrap'
import { useHistory } from 'react-router-dom'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'
import { getApiErrorMessage } from '../../utils/rest-helper'

// pageLayout: admin-header + white content container in the centre column, Cancel/Save at the bottom right.
// Without it the edit page looks as before (used by all other edit pages).
const EditObjectComponent = ({ objectName, id, existingObject, updateFunction, FormComponent, onSuccess, pageLayout = false, requiredFields = [], formProps = {}, fields, headerClassName = '', headerExtra, afterActions = null, actionsDisabled = false, title: customTitle, ...rest }) => {
  const history = useHistory()

  const [values, setValues] = useState({ ...existingObject })

  // ✅ FIX: sync wanneer existingObject later binnenkomt
  useEffect(() => {
    if (existingObject) {
      setValues({ ...existingObject })
    }
  }, [existingObject])

  const [invalidFields, setInvalidFields] = useState([])
  const setValue = (fieldName, value) => {
    // Functional update: forms can set several fields right after each other (e.g. date + deadline)
    setValues(previous => ({ ...previous, [fieldName]: value }))
    // Field filled in: remove its highlight
    setInvalidFields(previous => previous.filter(name => name !== fieldName))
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
      if (pageLayout) {
        // Highlight the empty required fields and jump to the first one (no pop-up)
        setInvalidFields(missingFields)
        const firstField = document.getElementById(missingFields[0])
        if (firstField) {
          firstField.scrollIntoView({ block: 'center' })
          firstField.focus()
        }
      } else {
        const fieldLabels = missingFields.map(fieldName =>
          t(`${objectName.toLowerCase()}.${fieldName}`, { ns: 'models', defaultValue: fieldName })
        )
        setError(t('missingFields', { fields: fieldLabels.join(', ') }))
      }
      return
    }
    setInvalidFields([])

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

  const title = customTitle || t('editModel', { model: t(`models:modelNames.${objectName}`, { count: 1 }) })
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
            <Button variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' onClick={() => cancel()} aria-label={t('goBack')} disabled={actionsDisabled}>
              &lt;&lt;&lt; {t('back')}
            </Button>
          </Col>

          <Col md={8} className='bg-white px-0'>
            {message && <Alert variant='success' dismissible onClose={() => setMessage('')}>{message}</Alert>}
            {/* Edit pages: calm grey admin header instead of the green kronos-header */}
            {/* headerExtra(values): extra content in the header, e.g. the profile photo on the edit member page */}
            <div className={`admin-header ${headerClassName}`.trim()}>
              <h1>{title}</h1>
              {headerExtra && headerExtra(values)}
            </div>
            <div className='page-content'>
              <FormComponent values={values} setValue={setValue} invalidFields={invalidFields} fields={fields} {...formProps} />

              {/* Buttons at the bottom right: done editing -> save, or cancel */}
              <div className='d-flex justify-content-end align-items-center mt-4'>
                {invalidFields.length > 0 && (
                  <span className='text-danger small mr-auto'>{t('fillInHighlighted')}</span>
                )}
                {/* actionsDisabled: e.g. while photos are uploading on the edit album page */}
                <Button variant='danger' className='mr-2' onClick={() => cancel()} disabled={actionsDisabled}>{t('discard')}</Button>
                <Button onClick={() => update()} disabled={saving || actionsDisabled}>
                  {saving && <DefaultSpinner inline size='sm' />}
                  {!saving && t('save')}
                </Button>
              </div>

              {/* Extra content below the buttons (edit album page: the photos section) */}
              {afterActions}
            </div>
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
        invalidFields={invalidFields}
        fields={fields}
        {...formProps}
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
