import React, { useState } from 'react'
import { Row, Col, Form, Button, Alert } from 'react-bootstrap'
import { forgotPassword } from '../../utils/auth-helper'
import { FieldControl } from '../Generic/FormField'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'

const ForgotPasswordPage = () => {
  const { t } = useTranslation('loginMenu')
  const [email, setEmail] = useState('')
  const [resetState, setResetState] = useState({ loading: false, sent: false, resent: false, failed: false })

  const sendResetLink = (isResend = false) => {
    setResetState((prev) => ({ ...prev, loading: true, failed: false }))
    forgotPassword(email.trim()).then(() => {
      setResetState({ loading: false, sent: true, resent: isResend, failed: false })
    }, () => {
      setResetState((prev) => ({ ...prev, loading: false, failed: true }))
    })
  }

  const onSubmit = (e) => {
    e.preventDefault()
    sendResetLink(false)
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
          {resetState.loading && !resetState.sent && <DefaultSpinner />}
          {resetState.failed && <Alert variant='danger'>{t('resetPasswordFailedMessage')}</Alert>}
          {!resetState.loading && !resetState.sent &&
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
          {resetState.sent && (
            <>
              <Alert variant='success'>
                {resetState.resent ? t('resetPasswordResentMessage') : t('resetPasswordSentMessage')}
              </Alert>
              <Button
                variant='outline-primary'
                onClick={() => sendResetLink(true)}
                disabled={resetState.loading}
              >
                {resetState.loading ? <DefaultSpinner inline size='sm' /> : t('resendResetLink')}
              </Button>
            </>
          )}
        </Col>
      </Row>
    </>
  )
}

export default ForgotPasswordPage
