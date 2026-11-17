import React, { useState } from 'react'
import { Row, Col, Form, Button, Alert } from 'react-bootstrap'
import { forgotPassword } from '../../utils/auth-helper'
import { FieldControl } from '../Generic/FormField'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'

const ForgotPasswordPage = () => {
  const { t } = useTranslation('loginMenu')
  const [email, setEmail] = useState('')
  const [resetSent, setResetSent] = useState({ loading: false, succesfull: false, failed: false })

  const onSubmit = (e) => {
    e.preventDefault()
    setResetSent({ loading: true, succesfull: false, failed: false })
    forgotPassword(email.trim()).then(() => {
      setResetSent({ loading: false, succesfull: true, failed: false })
    }, () => {
      setResetSent({ loading: false, succesfull: false, failed: true })
    })
  }

  return (
    <>
      <Row>
        <Col>
          <h1>{t('forgotPassword')}</h1>
        </Col>
      </Row>
      <Row>
        <Col md={6}>
          {resetSent.loading && <DefaultSpinner />}
          {resetSent.failed && <Alert variant='danger'>{t('resetPasswordFailedMessage')}</Alert>}
          {!resetSent.loading && !resetSent.succesfull &&
            <Form onSubmit={onSubmit}>
              <p>{t('forgotPasswordExplanation')}</p>
              <Form.Group>
                <FieldControl
                  type='email'
                  placeholder={t('email')}
                  autoComplete='email'
                  value={email}
                  setValue={setEmail}
                />
              </Form.Group>

              <Button type='submit'>{t('resetPassword')}</Button>
            </Form>}
          {!resetSent.loading && resetSent.succesfull &&
            <Alert variant='success'>{t('resetPasswordSentMessage')}</Alert>}
        </Col>
      </Row>
    </>
  )
}

export default ForgotPasswordPage
