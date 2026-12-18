import React, { useState } from 'react'
import { Alert, Button, Form, Table } from 'react-bootstrap'
import { useQuery, useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import DefaultSpinner from '../Generic/Spinner'
import { getUsers } from '../Users/queries'
import {
  addMailingListEmail,
  addMailingListMember,
  getMailingList,
  removeMailingListEmail,
  removeMailingListMember,
  updateMailingList
} from './queries'

const errorMessage = (error) => {
  const detail = error.response?.data?.detail
  if (detail) return typeof detail === 'string' ? detail : JSON.stringify(detail)
  return error.message || 'An unexpected error occurred.'
}

const EditMailingListWithData = (props) => {
  const id = parseInt(props.match.params.id, 10)
  const { isLoading, isError, data, error } = useQuery(
    ['mailinglists', id],
    getMailingList
  )

  if (isLoading) return <DefaultSpinner />
  if (isError) return <Alert variant='danger'>{errorMessage(error)}</Alert>
  if (!data) return <Alert variant='warning'>Mailing list not found.</Alert>
  return <EditMailingList mailingList={data} />
}

const EditMailingList = ({ mailingList }) => {
  const id = mailingList.id
  const queryCache = useQueryCache()
  const history = useHistory()
  const { t } = useTranslation('generic')
  const {
    data: users = [],
    isLoading: usersLoading,
    isError: usersError,
    error: usersQueryError
  } = useQuery('users', getUsers)
  const [values, setValues] = useState({
    name: mailingList.name || '',
    description: mailingList.description || '',
    local_part: mailingList.local_part || ''
  })
  const [selectedUserId, setSelectedUserId] = useState('')
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refreshMailingList = () =>
    queryCache.invalidateQueries(['mailinglists', id])

  const saveDetails = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const saved = await updateMailingList(id, values)
      queryCache.setQueryData(['mailinglists', id], saved)
      await refreshMailingList()
      setMessage(t('models:mailingLists.saved'))
    } catch (saveError) {
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const addUser = async (event) => {
    event.preventDefault()
    if (!selectedUserId) return
    setWorking(true)
    setError('')
    setMessage('')
    try {
      await addMailingListMember(id, Number(selectedUserId))
      setSelectedUserId('')
      await refreshMailingList()
    } catch (addError) {
      setError(errorMessage(addError))
    } finally {
      setWorking(false)
    }
  }

  const removeUser = async (membershipId) => {
    setWorking(true)
    setError('')
    setMessage('')
    try {
      await removeMailingListMember(id, membershipId)
      await refreshMailingList()
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setWorking(false)
    }
  }

  const addEmail = async (event) => {
    event.preventDefault()
    setWorking(true)
    setError('')
    setMessage('')
    try {
      await addMailingListEmail(id, email.trim())
      setEmail('')
      await refreshMailingList()
    } catch (addError) {
      setError(errorMessage(addError))
    } finally {
      setWorking(false)
    }
  }

  const removeEmail = async (emailId) => {
    setWorking(true)
    setError('')
    setMessage('')
    try {
      await removeMailingListEmail(id, emailId)
      await refreshMailingList()
    } catch (removeError) {
      setError(errorMessage(removeError))
    } finally {
      setWorking(false)
    }
  }

  const memberIds = new Set(
    (mailingList.memberships || []).map((membership) => membership.user_id)
  )
  const availableUsers = users.filter((user) => !memberIds.has(user.id))

  return (
    <>
      <h1>{t('editModel', { model: mailingList.name })}</h1>
      {error && <Alert variant='danger'>{error}</Alert>}
      {message && <Alert variant='success'>{message}</Alert>}

      <Form onSubmit={saveDetails}>
        <Form.Group controlId='mailing-list-name'>
          <Form.Label>{t('models:mailingList.name')}</Form.Label>
          <Form.Control
            required
            value={values.name}
            onChange={(event) => setValues({ ...values, name: event.target.value })}
          />
        </Form.Group>
        <Form.Group controlId='mailing-list-description'>
          <Form.Label>{t('models:mailingList.description')}</Form.Label>
          <Form.Control
            as='textarea'
            value={values.description}
            onChange={(event) => setValues({ ...values, description: event.target.value })}
          />
        </Form.Group>
        <Form.Group controlId='mailing-list-local-part'>
          <Form.Label>{t('models:mailingList.local_part')}</Form.Label>
          <Form.Control
            value={values.local_part}
            onChange={(event) => setValues({ ...values, local_part: event.target.value })}
          />
        </Form.Group>
        <Button type='submit' disabled={saving}>
          {saving ? <DefaultSpinner inline size='sm' /> : t('save')}
        </Button>{' '}
        <Button variant='secondary' onClick={() => history.push('/admin/mailinglists')}>
          {t('cancel')}
        </Button>
      </Form>

      <h2 className='mt-4'>{t('models:mailingLists.users')}</h2>
      {usersError && <Alert variant='danger'>{errorMessage(usersQueryError)}</Alert>}
      <Form inline onSubmit={addUser} className='mb-3'>
        <Form.Control
          as='select'
          required
          value={selectedUserId}
          disabled={usersLoading || working || availableUsers.length === 0}
          onChange={(event) => setSelectedUserId(event.target.value)}
          aria-label={t('models:mailingLists.selectUser')}
        >
          <option value=''>{t('models:mailingLists.selectUser')}</option>
          {availableUsers.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.email})
            </option>
          ))}
        </Form.Control>{' '}
        <Button type='submit' disabled={working || usersLoading || !selectedUserId}>
          {t('models:mailingLists.addUser')}
        </Button>
      </Form>
      <Table striped size='sm'>
        <thead>
          <tr>
            <th>{t('models:mailingLists.member')}</th>
            <th>{t('models:mailingLists.email')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(mailingList.memberships || []).map((membership) => (
            <tr key={membership.id}>
              <td>{membership.user.name}</td>
              <td>{membership.user.email}</td>
              <td>
                <Button
                  variant='danger'
                  size='sm'
                  disabled={working}
                  onClick={() => removeUser(membership.id)}
                >
                  {t('remove')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>

      <h2 className='mt-4'>{t('models:mailingLists.standaloneEmails')}</h2>
      <Form inline onSubmit={addEmail} className='mb-3'>
        <Form.Control
          type='email'
          required
          value={email}
          disabled={working}
          onChange={(event) => setEmail(event.target.value)}
          aria-label={t('models:mailingLists.email')}
        />{' '}
        <Button type='submit' disabled={working || !email.trim()}>
          {t('models:mailingLists.addEmail')}
        </Button>
      </Form>
      <Table striped size='sm'>
        <thead>
          <tr>
            <th>{t('models:mailingLists.email')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(mailingList.emails || []).map((memberEmail) => (
            <tr key={memberEmail.id}>
              <td>{memberEmail.email}</td>
              <td>
                <Button
                  variant='danger'
                  size='sm'
                  disabled={working}
                  onClick={() => removeEmail(memberEmail.id)}
                >
                  {t('remove')}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </>
  )
}

export default EditMailingListWithData
