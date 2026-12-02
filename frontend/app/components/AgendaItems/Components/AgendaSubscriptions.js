import React, { useState, useContext } from 'react'
import { Button, Form, Image, Table } from 'react-bootstrap'
import { BsAlarmFill, BsPeopleFill } from 'react-icons/bs'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import { subject } from '@casl/ability'
import { authContext } from '../../../utils/AuthContext'
import { Can } from '../../../utils/auth-helper'
import { createSubscription, getSubscriptions, removeSubscription } from '../queries'
import DefaultSpinner from '../../Generic/Spinner'
import RemoveButton from '../../Generic/RemoveButton'
import { format } from '../../../utils/date-format'
import missingAvatar from '../../../images/avatar-missing.png'

// Sign-up form and participant list for an agenda item.
// Both use the same subscriptions query, so the data is loaded once.

const useSubscriptions = (agendaItem) => {
  const queryCache = useQueryCache()
  const queryKey = ['agendaitems', agendaItem.id, 'subscriptions']
  const { isLoading, data: subscriptions = [] } = useQuery(queryKey, getSubscriptions)
  const refresh = () => queryCache.invalidateQueries(queryKey)
  return { isLoading, subscriptions, refresh }
}

// "Sign up now!" with a comment box and the green Sign-up button (or Unsubscribe when already signed up)
export const SignUpForm = ({ agendaItem }) => {
  const { t, i18n } = useTranslation('agendaItemPage')
  const { user } = useContext(authContext)
  const { isLoading, subscriptions, refresh } = useSubscriptions(agendaItem)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)

  const deadlinePassed = agendaItem.subscription_deadline && new Date(agendaItem.subscription_deadline) <= new Date()
  const ownSubscription = user && subscriptions.find(sub => sub.user_id === user.id)
  const isFull = agendaItem.max_subscriptions && subscriptions.length >= agendaItem.max_subscriptions

  const onSignUp = () => {
    setBusy(true)
    createSubscription(agendaItem.id, { comment }).then(() => {
      setComment('')
      refresh()
    }).finally(() => setBusy(false))
  }

  const onUnsubscribe = () => {
    setBusy(true)
    removeSubscription(agendaItem.id, ownSubscription.id).then(refresh).finally(() => setBusy(false))
  }

  let body
  if (isLoading) {
    body = <DefaultSpinner inline />
  } else if (ownSubscription) {
    body = (
      <div className='d-flex justify-content-between align-items-center'>
        <p className='mb-0 green'>{t('youAreSignedUp')}</p>
        {!deadlinePassed && (
          <Button size='sm' variant='danger' onClick={onUnsubscribe} disabled={busy}>
            {t('subscriptions.unsubscribe')}
          </Button>
        )}
      </div>
    )
  } else if (deadlinePassed || isFull) {
    body = <p className='text-muted mb-0'>{t('subscriptions.closed')}</p>
  } else {
    body = (
      <>
        <Form.Control
          as='textarea' rows={3} value={comment} onChange={e => setComment(e.target.value)}
          placeholder={t('commentPlaceholder')} aria-label={t('commentPlaceholder')}
        />
        <div className='text-right mt-2'>
          <Button size='sm' variant='primary' onClick={onSignUp} disabled={busy}>
            {busy ? <DefaultSpinner inline size='sm' /> : t('signUp')}
          </Button>
        </div>
      </>
    )
  }

  const deadline = agendaItem.subscription_deadline ? new Date(agendaItem.subscription_deadline) : null
  const showPlacesLeft = !isLoading && !deadlinePassed && agendaItem.max_subscriptions

  return (
    <section className='mt-4'>
      <h4 className='green'>{t('signUpTitle')}</h4>
      <ul className='list-unstyled mb-3'>
        {deadline && (
          <li className='d-flex align-items-start mb-1'>
            <span className='text-primary mr-2' aria-hidden='true'><BsAlarmFill /></span>
            <span>{t('signUpCloses', { date: format(deadline, 'PPP p', i18n.language) })}</span>
          </li>
        )}
        {showPlacesLeft && (
          <li className='d-flex align-items-start mb-1'>
            <span className='text-primary mr-2' aria-hidden='true'><BsPeopleFill /></span>
            <span>{t('subscriptions.placesLeft', { places: Math.max(agendaItem.max_subscriptions - subscriptions.length, 0) })}</span>
          </li>
        )}
      </ul>
      {body}
    </section>
  )
}

// Everyone who signed up: profile photo, name (Poppins, small h6) and comment
export const Participants = ({ agendaItem }) => {
  const { t } = useTranslation('agendaItemPage')
  const { isLoading, subscriptions } = useSubscriptions(agendaItem)

  return (
    <section className='mt-4'>
      <h4 className='green'>{t('signUpsTitle')}</h4>
      {isLoading && <DefaultSpinner inline />}
      {!isLoading && subscriptions.length === 0 && <p className='text-muted'>{t('noParticipants')}</p>}
      <div className='d-flex flex-wrap'>
        {subscriptions.map(subscription => (
          <div key={subscription.id} className='text-center mr-3 mb-3' style={{ width: 110 }}>
            <Image
              src={subscription.user?.avatar_file?.path || missingAvatar} alt='' roundedCircle
              style={{ width: 64, height: 64, objectFit: 'cover' }}
            />
            <h6 className='small mt-1 mb-0'>{subscription.user?.name}</h6>
            {subscription.comment && <div className='small text-muted text-break'>{subscription.comment}</div>}
          </div>
        ))}
      </div>
    </section>
  )
}

// Sign-up list for organisers / admins: name, e-mail, phone and removing a sign-up
export const SubscriptionList = ({ agendaItem }) => {
  const { t } = useTranslation('agendaItemPage')
  const { isLoading, subscriptions, refresh } = useSubscriptions(agendaItem)

  return (
    <section className='mt-4'>
      <h4 className='green'>{t('subscriptionListTitle')}</h4>
      {isLoading && <DefaultSpinner inline />}
      {!isLoading && subscriptions.length === 0 && <p className='text-muted'>{t('noParticipants')}</p>}
      {!isLoading && subscriptions.length > 0 && (
        <Table striped hover responsive>
          <thead>
            <tr>
              <th>{t('subscriptions.name')}</th>
              <th>{t('subscriptions.email')}</th>
              <th>{t('subscriptions.phone')}</th>
              <th className='text-right'>{t('subscriptions.action')}</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.map(subscription => (
              <tr key={subscription.id}>
                <td className='align-middle'>{subscription.user?.name || '-'}</td>
                <td className='align-middle text-break'>
                  {subscription.user?.email ? <a href={`mailto:${subscription.user.email}`}>{subscription.user.email}</a> : '-'}
                </td>
                <td className='align-middle text-nowrap'>{subscription.user?.phonenumber || '-'}</td>
                <td className='align-middle text-right'>
                  <Can I='delete' this={subject('Subscription', subscription)}>
                    <RemoveButton size='sm' onRemove={() => removeSubscription(agendaItem.id, subscription.id).then(refresh)}>
                      {t('subscriptions.remove')}
                    </RemoveButton>
                  </Can>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </section>
  )
}
