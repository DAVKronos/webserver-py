import React, { useState } from 'react'
import { Table, Button } from 'react-bootstrap'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import { createCommitteeMembership, getCommitteeMemberships, removeCommitteeMembership } from './queries'
import { getUsers } from '../Users/queries'
import { FieldControl } from '../Generic/FormField'
import DefaultSpinner from '../Generic/Spinner'
import RemoveButton from '../Generic/RemoveButton'
import { Can } from '../../utils/auth-helper'

// Members of a committee on the edit page: table with name, function and Remove,
// plus a row to add a member. Changes are saved straight away (separate from Save).

const NewCommitteeMember = ({ committeeId, refresh }) => {
  const { t } = useTranslation('committeePage')
  const [userId, setUserId] = useState(null)
  const [committeeFunction, setCommitteeFunction] = useState('')
  const [creating, setCreating] = useState(false)

  const onClickAdd = () => {
    if (!userId || !committeeFunction) return
    setCreating(true)
    createCommitteeMembership(committeeId, { user_id: userId, function: committeeFunction, committee_id: committeeId })
      .then(() => {
        refresh()
        setUserId(null)
        setCommitteeFunction('')
      })
      .finally(() => setCreating(false))
  }

  return (
    <tr>
      <td className='align-middle'>
        <FieldControl value={userId} setValue={setUserId} type='reference' required itemQuery={[['users'], getUsers]} />
      </td>
      <td className='align-middle'>
        <FieldControl value={committeeFunction} setValue={setCommitteeFunction} type='text' required placeholder={t('functionPlaceholder')} />
      </td>
      <td className='align-middle text-right'>
        <Button onClick={onClickAdd} size='sm' variant='primary' disabled={creating || !userId || !committeeFunction}>
          {creating ? <DefaultSpinner inline size='sm' /> : t('generic:add')}
        </Button>
      </td>
    </tr>
  )
}

const CommitteeMembersEditor = ({ committeeId }) => {
  const { t } = useTranslation('committeePage')
  const queryCache = useQueryCache()
  const queryKey = ['committees', committeeId, 'committee_memberships']
  const { isLoading, data: memberships = [] } = useQuery(queryKey, getCommitteeMemberships)
  const refresh = () => queryCache.invalidateQueries(queryKey, { exact: true })

  const onRemove = (membershipId) => removeCommitteeMembership(committeeId, membershipId).then(refresh)

  return (
    <section className='mt-4'>
      <hr className='mb-4' />
      <h5>{t('membersTitle')}</h5>
      <p className='small text-muted'>{t('membersSavedImmediately')}</p>

      {isLoading && <DefaultSpinner />}
      <Table striped responsive>
        <thead>
          <tr>
            <th>{t('name')}</th>
            <th>{t('function')}</th>
            <th className='text-right'>{t('actions')}</th>
          </tr>
        </thead>
        <tbody>
          {memberships.map(membership => (
            <tr key={membership.id}>
              <td className='align-middle'>{membership.user?.name || '-'}</td>
              <td className='align-middle'>{membership.function}</td>
              <td className='align-middle text-right'>
                <Can I='delete' a='CommitteeMembership'>
                  <RemoveButton size='sm' onRemove={() => onRemove(membership.id)}>{t('generic:remove')}</RemoveButton>
                </Can>
              </td>
            </tr>
          ))}
          <Can I='create' a='CommitteeMembership'>
            <NewCommitteeMember committeeId={committeeId} refresh={refresh} />
          </Can>
        </tbody>
      </Table>
    </section>
  )
}

export default CommitteeMembersEditor
