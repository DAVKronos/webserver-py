import React, { useEffect, useState } from 'react'
import { Row, Col, Form, Button, Alert } from 'react-bootstrap'
import { forgotPassword } from '../../utils/auth-helper'
import { FieldControl } from '../Generic/FormField'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'

const DEFAULT_RESEND_COOLDOWN_SECONDS = 120

const formatCountdown = (seconds) => {
  const mins = Math.floor(seconds / 60)
  const secs = String(seconds % 60).padStart(2, '0')
  return `${mins}:${secs}`
}

const ForgotPasswordPage = () => {
  const { t } = useTranslation('loginMenu')
  const [email, setEmail] = useState('')
  const [resetState, setResetState] = useState({ loading: false, sent: false, resent: false, failed: false })
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const isCoolingDown = cooldownRemaining > 0

  useEffect(() => {
    if (!isCoolingDown) return undefined
    const timer = window.setInterval(() => {
      setCooldownRemaining((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isCoolingDown])

  const sendResetLink = (isResend = false) => {
    setResetState((prev) => ({ ...prev, loading: true, failed: false }))
    forgotPassword(email.trim()).then((res) => {
      const serverCooldown = res?.data?.cooldown_seconds
      const seconds = Number.isFinite(serverCooldown)
        ? Math.max(0, Math.ceil(serverCooldown))
        : DEFAULT_RESEND_COOLDOWN_SECONDS
      setCooldownRemaining(seconds)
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
              <div className='d-flex flex-wrap align-items-center'>
                <Button
                  variant='outline-primary'
                  onClick={() => sendResetLink(true)}
                  disabled={resetState.loading || isCoolingDown}
                >
                  {resetState.loading
                    ? <DefaultSpinner inline size='sm' />
                    : (isCoolingDown
                        ? t('resendResetLinkCooldown', { time: formatCountdown(cooldownRemaining) })
                        : t('resendResetLink'))}
                </Button>
                {isCoolingDown && (
                  <small className='text-muted ml-2 mt-2 mt-sm-0'>
                    {t('resendWaitHint', { time: formatCountdown(cooldownRemaining) })}
                  </small>
                )}
              </div>
            </>
          )}
        </Col>
      </Row>
    </>
  )
}

export default ForgotPasswordPage
