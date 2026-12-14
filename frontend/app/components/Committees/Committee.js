import React, { useState } from 'react'
import { Table, Button, Row, Col } from 'react-bootstrap'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import {
  createCommitteeMembership,
  getCommittee,
  getCommitteeMemberships,
  removeCommitteeMembership,
  removeCommittee
} from './queries'
import DefaultSpinner from '../Generic/Spinner'
import MultiLanguageText from '../Generic/MultiLanguageText'
import { FieldControl } from '../Generic/FormField'
import { Can } from '../../utils/auth-helper'
import { Link, useHistory } from 'react-router-dom'
import AdminCard from '../Generic/AdminCard'

import { getUsers } from '../Users/queries'
import RemoveButton from '../Generic/RemoveButton'


const NewCommitteeMember = ({ CommitteeId }) => {
  const [userId, setUserId] = useState(null)
  const [CommitteeFunction, setCommitteeFunction] = useState(null)
  const [creating, setCreating] = useState(false)
  const { t } = useTranslation('generic')
  const queryCache = useQueryCache()

  const onClickCreate = () => {
    if (userId && CommitteeFunction) {
      setCreating(true)

      const data = {
        user_id: userId,
        function: CommitteeFunction,
        committee_id: CommitteeId
      }

      createCommitteeMembership(CommitteeId, data).then(() => {
        setCreating(false)
        queryCache.invalidateQueries(
          ['committees', CommitteeId, 'committee_memberships'],
          { exact: true }
        )
        setUserId(null)
        setCommitteeFunction(null)
      })
    }
  }

  return (
    <tr>
      <td>
        <FieldControl
          value={userId}
          setValue={(v) => setUserId(v)}
          type='reference'
          required
          size='sm'
          itemQuery={[['users'], getUsers]}
        />
      </td>
      <td>
        <FieldControl
          value={CommitteeFunction}
          setValue={(v) => setCommitteeFunction(v)}
          type='text'
          required
        />
      </td>
      <td>
        <Button onClick={onClickCreate} size='sm' variant='success'>
          {creating ? <DefaultSpinner inline size='sm' /> : t('add')}
        </Button>
      </td>
    </tr>
  )
}


const CommitteeMembershipRow = ({ membership, removeFunction }) => {
  const name = membership.user && membership.user.name
  const [removing, setRemoving] = useState(false)

  const onClickRemove = () => {
    setRemoving(true)
    removeFunction(membership.id).then(() => {
      setRemoving(false)
    })
  }

  return (
    <tr key={membership.id}>
      <td>{name}</td>
      <td>{membership.function}</td>
      <td>
        <Can I='delete' a='CommitteeMembership'>
          <RemoveButton
            variant='danger'
            disabled={removing}
            size='sm'
            onRemove={onClickRemove}
          >
            {removing ? <DefaultSpinner inline size='sm' /> : 'Verwijder'}
          </RemoveButton>
        </Can>
      </td>
    </tr>
  )
}


function Committee (props) {
  const id = parseInt(props.match.params.id)
  const queryCache = useQueryCache()
  const history = useHistory()
  const { t } = useTranslation('generic')

  const { isLoading, data } = useQuery(
    ['committees', id],
    getCommittee
  )

  const { isLoading: isMembershipsLoading, data: memberships } = useQuery(
    ['committees', id, 'committee_memberships'],
    getCommitteeMemberships
  )

  if (isLoading) {
    return <DefaultSpinner />
  }

  const Committee = data

  if (!Committee) {
    return <h1>Committee not found</h1>
  }

  // Remove the whole committee (Settings card), then back to the overview
  const onClickRemoveCommittee = () => {
    return removeCommittee(Committee.id).then(() => {
      queryCache.invalidateQueries(['committees'], { exact: true })
      history.push('/committees')
    })
  }

  const removeFunction = (membershipId) => {
    return removeCommitteeMembership(Committee.id, membershipId).then(() => {
      queryCache.invalidateQueries(
        ['committees', Committee.id, 'committee_memberships'],
        { exact: true }
      )
    })
  }

  return (
    <Row>
      {/* Left column: back to the committees overview, scrolled to this committee */}
      <Col md={2} className='text-center'>
        <Button variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' as={Link} to={`/committees#committee-${Committee.id}`} aria-label={t('committeePage:backToCommittees')}>
          &lt;&lt;&lt; {t('back')}
        </Button>
      </Col>

      <Col md={8} className='bg-white px-0'>
        <div className='kronos-header'>
          <h1>
            <MultiLanguageText nl={Committee.name_nl} en={Committee.name_en} />
          </h1>
        </div>

        <div className='page-content'>
          <p className='lead'>
            <MultiLanguageText
              nl={Committee.description_nl}
              en={Committee.description_en}
            />
          </p>

          <Table striped>
            <thead>
              <tr>
                <th>Naam</th>
                <th>Functie</th>
                <Can I='delete' a='CommitteeMembership'>
                  <th>Action</th>
                </Can>
              </tr>
            </thead>

            <tbody>
              {memberships &&
                memberships.map((membership) => {
                  return (
                    <CommitteeMembershipRow
                      key={membership.id}
                      removeFunction={removeFunction}
                      membership={membership}
                    />
                  )
                })}

              <Can I='create' a='CommitteeMembership'>
                <NewCommitteeMember CommitteeId={Committee.id} />
              </Can>
            </tbody>
          </Table>

          {isMembershipsLoading && <DefaultSpinner />}
        </div>
      </Col>

      {/* Settings card on the side, like the news and info pages */}
      <Col md={2}>
        <Can I='update' a='Committee'>
          <AdminCard>
            <Button size='sm' variant='warning' block as={Link} to={`/committees/${Committee.id}/edit`}>
              {t('edit')}
            </Button>
            <Can I='delete' a='Committee'>
              <RemoveButton size='sm' block onRemove={onClickRemoveCommittee}>
                {t('remove')}
              </RemoveButton>
            </Can>
          </AdminCard>
        </Can>
      </Col>
    </Row>
  )
}

export default Committee