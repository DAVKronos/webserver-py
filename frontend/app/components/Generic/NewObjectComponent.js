import React, { useState } from 'react'
import { Button, Modal, Row, Col } from 'react-bootstrap'
import { useHistory } from 'react-router-dom'
import DefaultSpinner from '../Generic/Spinner'
import AdminCard from './AdminCard'
import { useTranslation } from 'react-i18next'
import { getApiErrorMessage } from '../../utils/rest-helper'

// pageLayout: kronos-header + white content container in the centre column, Create/Cancel in a card on the side.
// Without it the page looks as before (used by all other "new" pages).
const NewObjectComponent = ({ FormComponent, createFunction, onSuccess, objectName, initialValues = {}, pageLayout = false, requiredFields = [], ...rest }) => {
  const history = useHistory()

  const [values, setValues] = useState(initialValues)
  const setValue = (fieldName, value) => {
    const newValues = { ...values, [fieldName]: value }
    setValues(newValues)
  }
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState(null)
  const { t } = useTranslation('generic')

  const cancel = () => {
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
      const fieldLabels = missingFields.map(fieldName =>
        t(`${objectName.toLowerCase()}.${fieldName}`, { ns: 'models', defaultValue: fieldName })
      )
      setError(t('missingFields', { fields: fieldLabels.join(', ') }))
      return
    }

    setCreating(true)
    createFunction({ ...values }).then(result => {
      setCreating(false)
      onSuccess(result)
    }).catch((error) => {
      setCreating(false)
      setError(getApiErrorMessage(error))
    })
  }

  const title = t('addModel', { model: t(`models:modelNames.${objectName}`) })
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
          <Col md={{ span: 8, offset: 2 }} className='bg-white px-0'>
            <div className='kronos-header'>
              <h1>{title}</h1>
            </div>
            <div className='page-content'>
              <FormComponent values={values} setValue={setValue} {...rest} />
            </div>
          </Col>
          <Col md={2}>
            <AdminCard>
              <Button size='sm' block onClick={() => create()} disabled={creating}>
                {creating && <DefaultSpinner inline size='sm' />}
                {!creating && t('create')}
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
      <h1>{t('addModel', { model: t(`models:modelNames.${objectName}`) })}</h1>
      <FormComponent 
      values={values} 
      setValue={setValue}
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
