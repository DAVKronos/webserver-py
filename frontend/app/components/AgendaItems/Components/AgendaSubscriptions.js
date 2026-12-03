import React, { useState, useContext } from 'react'
import { Alert, Button, Form, Image, Table } from 'react-bootstrap'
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
    // Signed up: green alert, Unsubscribe below on the right (until the deadline)
    body = (
      <>
        <Alert variant='success' className='mb-2'>{t('youAreSignedUp')}</Alert>
        {!deadlinePassed && (
          <div className='text-right'>
            <Button size='sm' variant='danger' onClick={onUnsubscribe} disabled={busy}>
              {t('subscriptions.unsubscribe')}
            </Button>
          </div>
        )}
      </>
    )
  } else if (deadlinePassed || isFull) {
    // Closed or full: red alert
    body = <Alert variant='danger' className='mb-0'>{t('subscriptions.closed')}</Alert>
  } else {
    // Like the comment section: your photo + name, the comment field next to it, Sign-up below on the right
    body = (
      <>
        <div className='comment d-flex align-items-start mb-2'>
          <div className='comment-author'>
            <Image src={user?.avatar_file?.path || missingAvatar} alt='' roundedCircle className='comment-avatar' />
            <h6 className='small mt-1 mb-0 text-break'>{user?.name}</h6>
          </div>
          <Form.Control
            as='textarea' rows={2} className='comment-input' value={comment} onChange={e => setComment(e.target.value)}
            placeholder={t('commentPlaceholder')} aria-label={t('commentPlaceholder')}
          />
        </div>
        <div className='text-right'>
          <Button variant='primary' onClick={onSignUp} disabled={busy}>
            {busy ? <DefaultSpinner inline size='sm' /> : t('signUp')}
          </Button>
        </div>
      </>
    )
  }

  const deadline = agendaItem.subscription_deadline ? new Date(agendaItem.subscription_deadline) : null
  const showPlacesLeft = !isLoading && !deadlinePassed && agendaItem.max_subscriptions

  return (
    <section className='comments mt-4'>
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

// Everyone who signed up (directly under the sign-up form, no heading), in one column: photo + name, and when someone left a comment
// an Old Green bubble next to it (same design as the news comments, NewsItems/Comments.scss).
export const Participants = ({ agendaItem }) => {
  const { t } = useTranslation('agendaItemPage')
  const { isLoading, subscriptions } = useSubscriptions(agendaItem)

  return (
    // No heading: the list continues straight under the sign-up form, like comments
    <section className='comments mt-3' aria-label={t('signUpsTitle')}>
      {isLoading && <DefaultSpinner inline />}
      {!isLoading && subscriptions.length === 0 && <p className='text-muted'>{t('noParticipants')}</p>}

      <div>
        {subscriptions.map(subscription => {
          const comment = subscription.comment && subscription.comment.trim()
          return (
            <div key={subscription.id} className='comment d-flex align-items-start'>
              <div className='comment-author'>
                <Image src={subscription.user?.avatar_file?.path || missingAvatar} alt='' roundedCircle className='comment-avatar' />
                <h6 className='small mt-1 mb-0 text-break'>{subscription.user?.name}</h6>
              </div>
              {comment && (
                <div className='comment-bubble'>
                  <div className='comment-text'>{comment}</div>
                </div>
              )}
            </div>
          )
        })}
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
        <Table striped responsive>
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
