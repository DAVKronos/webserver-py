import React, { useState } from 'react'
import { Button, Modal, Row, Col } from 'react-bootstrap'
import { useHistory } from 'react-router-dom'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'
import { getApiErrorMessage } from '../../utils/rest-helper'

// pageLayout: admin-header + white content container in the centre column, Discard/Create at the bottom right.
// Without it the page looks as before (used by all other "new" pages).
// title: optional own page title (default: "New <model>")
// requiredFields: empty required fields are highlighted in the form (forms pass `invalidFields` on to FormField)
// headerClassName / headerExtra(values): like EditObjectComponent (e.g. the profile photo on the new member page)
const NewObjectComponent = ({ FormComponent, createFunction, onSuccess, objectName, initialValues = {}, pageLayout = false, requiredFields = [], title: customTitle, onDiscard, headerClassName = '', headerExtra, ...rest }) => {
  const history = useHistory()

  const [values, setValues] = useState(initialValues)
  const [invalidFields, setInvalidFields] = useState([])
  const setValue = (fieldName, value) => {
    // Functional update: forms can set several fields right after each other (e.g. date + deadline)
    setValues(previous => ({ ...previous, [fieldName]: value }))
    // Field filled in: remove its highlight
    setInvalidFields(previous => previous.filter(name => name !== fieldName))
  }
  const [creating, setCreating] = useState(false)
  const [createProgress, setCreateProgress] = useState(null)
  const [error, setError] = useState(null)
  const { t } = useTranslation('generic')

  // onDiscard (optional): the page can take over Discard (e.g. ask to stop an upload).
  // Return true when handled, then we don't leave the page.
  const cancel = () => {
    if (onDiscard && onDiscard()) return
    history.goBack()
  }

  const create = () => {
    setError(null)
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

    setCreating(true)
    setCreateProgress(null)
    createFunction({ ...values }, setCreateProgress).then(result => {
      setCreating(false)
      onSuccess(result)
    }).catch((error) => {
      setCreating(false)
      setCreateProgress(null)
      if (error && error.cancelled) return // stopped on purpose (e.g. discarded upload): no error pop-up
      setError(getApiErrorMessage(error))
    })
  }

  const title = customTitle || t('addModel', { model: t(`models:modelNames.${objectName}`) })
  const errorModal = (
    <Modal show={Boolean(error)} onHide={() => setError(null)}>
      <Modal.Header closeButton>
        <Modal.Title>{t('error')}</Modal.Title>
      </Modal.Header>
      <Modal.Body><div role='alert'>{error}</div></Modal.Body>
      <Modal.Footer>
        <Button variant='secondary' onClick={() => setError(null)}>{t('close')}</Button>
      </Modal.Footer>
    </Modal>
  )

  if (pageLayout) {
    return (
      <>
        <Row>
          {/* Left column: go back (= cancel) without scrolling down */}
          <Col md={2} className='text-center'>
            <Button variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' onClick={() => cancel()} aria-label={t('goBack')}>
              &lt;&lt;&lt; {t('back')}
            </Button>
          </Col>

          <Col md={8} className='bg-white px-0'>
            {/* New-item pages: calm grey admin header instead of the green kronos-header */}
            <div className={`admin-header ${headerClassName}`.trim()}>
              <h1>{title}</h1>
              {headerExtra && headerExtra(values)}
            </div>
            <div className='page-content'>
              <FormComponent values={values} setValue={setValue} invalidFields={invalidFields} creating={creating} createProgress={createProgress} {...rest} />

              {/* Buttons at the bottom right: done editing -> create, or discard */}
              <div className='d-flex justify-content-end align-items-center mt-4'>
                {invalidFields.length > 0 && (
                  <span className='text-danger small mr-auto'>{t('fillInHighlighted')}</span>
                )}
                <Button variant='danger' className='mr-2' onClick={() => cancel()}>{t('discard')}</Button>
                <Button onClick={() => create()} disabled={creating}>
                  {creating && <DefaultSpinner inline size='sm' />}
                  {!creating && t('create')}
                </Button>
              </div>
            </div>
          </Col>
        </Row>
        {errorModal}
      </>
    )
  }

  return (
    <>
      <h1>{t('addModel', { model: t(`models:modelNames.${objectName}`) })}</h1>
      <FormComponent 
      values={values} 
      setValue={setValue}
      creating={creating}
      createProgress={createProgress}
      {...rest}
      />
      <Button onClick={() => create()} disabled={creating}>
        {creating && <DefaultSpinner inline size='sm' />}
        {!creating && t('create')}
      </Button>
      <Button variant='secondary' onClick={() => cancel()}>{t('cancel')}</Button>
      {errorModal}
    </>
  )
}

export default NewObjectComponent
