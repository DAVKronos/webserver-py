import React from 'react'
import { Col, Row, Image, Button, ListGroup } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { UserTypeName } from './UserType'
import { useQuery } from 'react-query'
import { Can } from '../../utils/auth-helper'
import { getUserCommittees, getUser } from './queries'
import { subject } from '@casl/ability'

import { Link, useHistory } from 'react-router-dom'
import missingAvatar from '../../images/avatar-missing.png'
import AdminCard from '../Generic/AdminCard'

import './User.scss'

const User = (props) => {
  const id = parseInt(props.match.params.id)
  const { isLoadingUser, data: user } = useQuery(['users', id], getUser)
  const { isLoadingCommittees, data: committees } = useQuery(['users', id, 'committees'], getUserCommittees)
  const { t, i18n } = useTranslation('userpage')
  const lang = i18n.language
  if (!user) return null
  const date = new Date(user.birthdate)
  const created_at = new Date(user.created_at)
  const userType = i18n.language === 'nl' ? user.user_type && user.user_type.name_nl : user.user_type && user.user_type.name_en

  // Helpers for the info block
  const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '-')
  const formatYear = (value) => (value ? new Date(value).getFullYear() : '-')
  const show = (value) => value || '-'
  // "t.n.v. Hr./Mw." based on gender, nothing for other
  const salutation = (sex) => (sex === 'Male' ? 'Hr. ' : sex === 'Female' ? 'Mw. ' : '')

  return (
    <Row>
      {/* Left column: back to the members overview, scrolled to this member */}
      <Col md={2} className='text-center'>
        <Can I='view' a='User'>
          <Button variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' as={Link} to={`/users#user-${user.id}`} aria-label={t('backToMembers')}>
            &lt;&lt;&lt; {t('generic:back')}
          </Button>
        </Can>
      </Col>

      <Col md={8} className='bg-white px-0'>
        <div className='kronos-header user-header'>
          <h1>{user.name}</h1>
          {/* Profile picture: circle, its centre on the bottom edge of the header */}
          <Image src={user.avatar_file?.path || missingAvatar} alt={user.name} roundedCircle className='user-avatar' />
        </div>
        <div className='page-content user-info'>
          {/* General */}
          <Row>
            <Col md={6}>
              <p className='mb-1'>{t('sex')}: <b>{show(user.sex)}</b></p>
              <p>{t('birthdate')}: <b>{formatDate(user.birthdate)}</b></p>
            </Col>
          </Row>

          {/* Contact & address */}
          <Can I='view' this={subject('User', user)}>
          <Row>
            <Col md={6}>
              <h3>{t('contact')}</h3>
              <p>
                {t('email')}: <b><a href={`mailto:${user.email}`}>{user.email}</a></b><br />
                {t('phone')}: <b>{show(user.phonenumber)}</b>
              </p>
            </Col>
              <Col md={6}>
                <h3>{t('address')}</h3>
                <p>
                  {user.address}<br />
                  {user.postalcode}, {user.city}
                </p>
              </Col>
          </Row>
          </Can>
          <hr />

          {/* Membership & study */}
          <Row>
            <Col md={6}>
              <h3>{t('membership')}</h3>
              <p>
                <em>{show(userType)}</em><br />
                {t('kronautSince')} {formatYear(user.created_at)}
                <Can I='view.extended' this='User'>
                  <br />{t('auLicensenumber')}: <b>{show(user.license_number)}</b>
                </Can>
              </p>
            </Col>
            <Col md={6}>
              <h3>{t('study')}</h3>
              <p>
                <em>{show(user.study)}</em><br />
                {t('studentAt')} {show(user.institution)} {t('since')} {show(user.joined_in)}
                <Can I='view.extended' this='User'>
                  <br />{t('studentnumber')}: <b>{show(user.unioncard_number)}</b>
                </Can>
              </p>
            </Col>
          </Row>

          {/* Bank info */}
          <Can I='view.extended' this='User'>
            <h3>{t('bankInfo')}</h3>
            <p>
              IBAN: <b>{show(user.bank_account_number)}</b><br />
              <em>{t('accountHolder')} {salutation(user.sex)}{user.initials}</em>
            </p>
          </Can>

          {/* Committees */}
          <h3>{t('Committees')}</h3>
          {/* List with dividers (like the upcoming activities): each committee links to its page,
              with the member's function on the right when the server sends it */}
          {committees && committees.length > 0
            ? (
              <ListGroup>
                {committees.map((committee) => (
                  <ListGroup.Item
                    key={committee.id}
                    action
                    as={Link}
                    to={`/committees/${committee.id}`}
                    className='d-flex justify-content-between align-items-center'
                  >
                    <span>{lang === 'nl' ? (committee.name_nl || committee.name_en) : (committee.name_en || committee.name_nl)}</span>
                    {committee.function && <small className='text-muted ml-3'>{committee.function}</small>}
                  </ListGroup.Item>
                ))}
              </ListGroup>
              )
            : <p>-</p>}

        </div>
      </Col>

      {/* Settings card on the side, like the news, info and committee pages */}
      <Col md={2}>
        <Can I='edit' this={subject('User', user)}>
          <AdminCard>
            <Button size='sm' variant='warning' block as={Link} to={`/users/${user.id}/edit`}>
              {t('generic:edit')}
            </Button>
          </AdminCard>
        </Can>
      </Col>
    </Row>
  )
}

export default User
