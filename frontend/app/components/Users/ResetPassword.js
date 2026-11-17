import React, { useState } from 'react'
import { Row, Col, Form, Button, Alert } from 'react-bootstrap'
import { FieldControl } from '../Generic/FormField'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'
import { resetPassword } from '../../utils/auth-helper'
import { Link, useLocation } from 'react-router-dom'

const MIN_PASSWORD_LENGTH = 8

// Opened from the link in the "set your password" / "forgot password" email.
const ResetPasswordPage = () => {
  const { search } = useLocation()
  const token = new URLSearchParams(search).get('token')
  const { t } = useTranslation('userpage')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [linkInvalid, setLinkInvalid] = useState(!token)
  const [message, setMessage] = useState(null)

  const onSubmit = (e) => {
    e.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH) {
      setMessage(t('passwordTooShort', { min: MIN_PASSWORD_LENGTH }))
      return
    }
    if (password !== passwordConfirmation) {
      setMessage(t('unEqualPassword'))
      return
    }
    setMessage(null)
    setLoading(true)
    resetPassword(token, password).then(
      () => {
        setLoading(false)
        setDone(true)
      },
      (error) => {
        setLoading(false)
        const status = error.response && error.response.status
        if (status === 400) {
          setLinkInvalid(true)
        } else if (status === 422) {
          setMessage(t('passwordRejected', { min: MIN_PASSWORD_LENGTH }))
        } else {
          setMessage(t('somethingWentWrong'))
        }
      }
    )
  }

  let content
  if (done) {
    content = <Alert variant='success'>{t('passwordSetMessage')} <Link to='/'>{t('toHomePage')}</Link></Alert>
  } else if (linkInvalid) {
    content = <Alert variant='danger'>{t('invalidResetLink')} <Link to='/users/forgot_password'>{t('requestNewLink')}</Link></Alert>
  } else if (loading) {
    content = <DefaultSpinner />
  } else {
    content = (
      <Form onSubmit={onSubmit}>
        {message && <Alert variant='danger'>{message}</Alert>}
        <Form.Group>
          <FieldControl
            type='password'
            placeholder={t('newPassword')}
            autoComplete='new-password'
            value={password}
            setValue={setPassword}
          />
        </Form.Group>
        <Form.Group>
          <FieldControl
            type='password'
            placeholder={t('newPasswordConfirmation')}
            autoComplete='new-password'
            value={passwordConfirmation}
            setValue={setPasswordConfirmation}
          />
        </Form.Group>
        <Button type='submit'>{t('setPassword')}</Button>
      </Form>
    )
  }

  return (
    <>
      <Row>
        <Col>
          <h1>{t('setPassword')}</h1>
        </Col>
      </Row>
      <Row>
        <Col md={6}>{content}</Col>
      </Row>
    </>
  )
}

export default ResetPasswordPage
