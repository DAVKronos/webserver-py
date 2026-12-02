import React, { useEffect } from 'react'
import { Card, Button, Row, Col, Image } from 'react-bootstrap'
import { Link, useLocation } from 'react-router-dom'
import { useQuery } from 'react-query'
import { useTranslation } from 'react-i18next'
import { BsPlusLg } from 'react-icons/bs'
import { getCommittees, getCommitteeMemberships } from './queries'
import MultiLanguageText from '../Generic/MultiLanguageText'
import { Can } from '../../utils/auth-helper'
import { CommitteeCardSkeleton, CommitteeMembersSkeleton } from '../Generic/Skeletons'
import missingAvatar from '../../images/avatar-missing.png'

// Max. number of words of the description shown in a card
const DESCRIPTION_WORDS = 200

// Cut a text after maxWords words and add "..."
const capWords = (text, maxWords) => {
  const words = (text || '').trim().split(/\s+/).filter(Boolean)
  return words.length > maxWords ? `${words.slice(0, maxWords).join(' ')}...` : words.join(' ')
}

// One committee as a card: name, description, members (photo, name, function), "Edit" for admins
const CommitteeCard = ({ committee }) => {
  const { t } = useTranslation('committeePage')

  // Same query key as the committee page, so the data is shared/cached
  const { isLoading, data: memberships } = useQuery(
    ['committees', committee.id, 'committee_memberships'],
    getCommitteeMemberships
  )

  const renderDescription = (text) => <p>{capWords(text, DESCRIPTION_WORDS)}</p>

  return (
    <Card className='mb-4'>
      <Card.Header className='kronos-header'>
        <h4>
          <MultiLanguageText nl={committee.name_nl} en={committee.name_en} />
        </h4>
      </Card.Header>

      <Card.Body>
        <MultiLanguageText
          nl={committee.description_nl}
          en={committee.description_en}
          renderFunction={renderDescription}
        />

        <hr />

        {/* Members: profile picture with full name and function below, wrapping onto new lines */}
        {isLoading && <CommitteeMembersSkeleton count={4} />}
        {memberships && memberships.length > 0
          ? (
            <div className='d-flex flex-wrap'>
              {memberships.map(membership => {
                const user = membership.user || {}
                return (
                  <div key={membership.id} className='text-center mr-3 mb-3' style={{ width: 110 }}>
                    <Image
                      src={user.avatar_file?.path || missingAvatar}
                      alt={user.name}
                      roundedCircle
                      style={{ width: 80, height: 80, objectFit: 'cover' }}
                    />
                    <div className='small mt-1'>{user.name}</div>
                    <div className='small text-muted'>{membership.function}</div>
                  </div>
                )
              })}
            </div>
            )
          : !isLoading && <p className='text-muted'>{t('noMembers')}</p>}

        {/* Edit (admins only), bottom right: goes to the committee page to manage members,
            and change name/description via its Settings card */}
        <Can I='update' a='Committee'>
          <div className='text-right'>
            <Button size='sm' variant='warning' as={Link} to={`/committees/${committee.id}`}>
              {t('generic:edit')}
            </Button>
          </div>
        </Can>
      </Card.Body>
    </Card>
  )
}

function Committees () {
  const { isLoading, data: committees } = useQuery('committees', getCommittees)
  const { t } = useTranslation('committeePage')
  const location = useLocation()

  // Coming back from a committee (#committee-12): scroll that card into view
  useEffect(() => {
    if (committees && location.hash) {
      const card = document.getElementById(location.hash.slice(1))
      if (card) card.scrollIntoView({ block: 'center' })
    }
  }, [committees, location.hash])

  return (
    <Row>
      <Col md={{ span: 8, offset: 2 }}>
        {/* Title with the "new committee" button on the right, like news and members */}
        <div className='d-flex justify-content-between align-items-center mt-4 mb-2'>
          <h1 className='m-0'>{t('headerText')}</h1>
          <Can I='create' a='Committee'>
            <Button size='sm' variant='warning' as={Link} to='/committees/new'>
              <BsPlusLg />{' '}
              {t('generic:addModel', {
                model: t('models:modelNames.Committee', { count: 1 })
              })}
            </Button>
          </Can>
        </div>
        <p className='lead'>{t('pageDescription')}</p>

        {/* While loading: placeholder cards in the shape of the real committee cards */}
        {isLoading && <CommitteeCardSkeleton count={3} />}

        {committees && committees.map(committee => (
          <div key={committee.id} id={`committee-${committee.id}`}>
            <CommitteeCard committee={committee} />
          </div>
        ))}
      </Col>
    </Row>
  )
}

export default Committees
