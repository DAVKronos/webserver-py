import React, { useState } from 'react'
import { Button, Row, Col, Image } from 'react-bootstrap'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import {
  getCommittee,
  getCommitteeMemberships,
  removeCommittee
} from './queries'
import MultiLanguageText from '../Generic/MultiLanguageText'
import { Can } from '../../utils/auth-helper'
import { Link, useHistory } from 'react-router-dom'
import AdminCard from '../Generic/AdminCard'
import RemoveButton from '../Generic/RemoveButton'
import missingAvatar from '../../images/avatar-missing.png'


// Members, one below the other: large round profile photo, name and function next to it.
// Each member links to their profile (name turns green on hover: .link-subtle in App.scss).
const MemberGrid = ({ memberships }) => (
  <div>
    {memberships.map(membership => {
      const user = membership.user || {}
      return (
        <Link key={membership.id} to={`/users/${user.id}`} className='link-subtle d-flex align-items-center mb-3 text-decoration-none'>
          <Image
            src={user.avatar_file?.path || missingAvatar}
            alt=''
            roundedCircle
            className='flex-shrink-0 mr-3'
            style={{ width: 100, height: 100, objectFit: 'cover' }}
          />
          <div className='min-w-0'>
            <h6 className='mb-0 text-break'>{user.name}</h6>
            <div className='text-muted'>{membership.function}</div>
          </div>
        </Link>
      )
    })}
  </div>
)

// Placeholder member rows: round photo with two bars next to it (same shape as MemberGrid)
const MemberRowsSkeleton = ({ count = 4 }) => (
  <div className='placeholder-glow' aria-hidden='true'>
    {[...Array(count)].map((_, i) => (
      <div key={i} className='d-flex align-items-center mb-3'>
        <span className='placeholder rounded-circle flex-shrink-0 mr-3' style={{ width: 100, height: 100 }} />
        <div className='flex-grow-1'>
          <span className={`placeholder d-block mb-2 ${i % 2 ? 'w-25' : 'w-50'}`} style={{ height: '1.1rem' }} />
          <span className='placeholder d-block w-25' />
        </div>
      </div>
    ))}
  </div>
)

// While the committee loads: the page layout with placeholders (back button, green header,
// description lines, divider and member rows). At least one screen high (no footer flash).
const CommitteePageSkeleton = () => (
  <Row aria-hidden='true'>
    <Col md={2} className='text-center placeholder-glow'>
      <span className='placeholder mt-4 mb-3 d-none d-md-inline-block' style={{ width: '5.5rem', height: '31px', borderRadius: '50rem' }} />
    </Col>
    <Col md={8} className='bg-white px-0 min-vh-100'>
      <div className='kronos-header' />
      <div className='page-content'>
        <p className='placeholder-glow'>
          <span className='placeholder w-100' />
          <span className='placeholder w-75' />
        </p>
        <hr className='my-4' />
        <MemberRowsSkeleton />
      </div>
    </Col>
  </Row>
)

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
    return <CommitteePageSkeleton />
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

          <hr className='my-4' />
          {/* Members (adding / removing: on the edit page) */}
          {isMembershipsLoading && <MemberRowsSkeleton />}
          {memberships && memberships.length > 0 && <MemberGrid memberships={memberships} />}
          {memberships && memberships.length === 0 && <p className='text-muted'>{t('committeePage:noMembers')}</p>}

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