import React, { useState, useContext } from 'react'
import { Link, useLocation, useHistory } from 'react-router-dom'
import { Row, Col, Card, Button, ListGroup, Image } from 'react-bootstrap'
import { useQuery } from 'react-query'
import { useTranslation } from 'react-i18next'
import { BsPlusLg, BsGiftFill } from 'react-icons/bs'
import { getAgendaitems } from './queries'
import { getUsers } from '../Users/queries'
import { format } from '../../utils/date-format'
import { parseParams } from '../../utils/generic'
import DefaultSpinner from '../Generic/Spinner'
import { Can, ability } from '../../utils/auth-helper'
import { authContext } from '../../utils/AuthContext'
import MultiLanguageText from '../Generic/MultiLanguageText'
import AgendaCalendar, { isSameDay, isBirthdayOn } from './AgendaCalendar'
import AgendaItemsSidebar from '../HomePage/AgendaItemsSidebar'
import missingAvatar from '../../images/avatar-missing.png'

// Side card: activities and birthdays of the selected day
const SelectedDayCard = ({ date, agendaItems, birthdays }) => {
  const { t, i18n } = useTranslation('agendaItemPage')
  const lang = i18n.language
  const dayItems = agendaItems.filter(item => isSameDay(new Date(item.date), date))
  const dayBirthdays = birthdays.filter(user => isBirthdayOn(user, date))

  return (
    <Card className='side-panel'>
      <Card.Header><h6 className='mb-0 text-capitalize'>{format(date, 'EEEE d MMMM', lang)}</h6></Card.Header>
      <ListGroup variant='flush'>
        {dayItems.map(item => (
          <ListGroup.Item key={item.id} action as={Link} to={`/agendaitems/${item.id}`}>
            <small className='text-muted'>{format(new Date(item.date), 'p', lang)}</small><br />
            <MultiLanguageText nl={item.name_nl} en={item.name_en} />
          </ListGroup.Item>
        ))}
        {dayBirthdays.map(user => (
          <ListGroup.Item key={`b${user.id}`} action as={Link} to={`/users/${user.id}`} className='d-flex align-items-center'>
            <Image
              src={user.avatar_file?.path || missingAvatar} alt='' roundedCircle className='mr-2'
              style={{ width: 32, height: 32, objectFit: 'cover' }}
            />
            <span><BsGiftFill /> {user.name}</span>
          </ListGroup.Item>
        ))}
        {dayItems.length === 0 && dayBirthdays.length === 0 && (
          <ListGroup.Item className='text-muted'>{t('noActivities')}</ListGroup.Item>
        )}
      </ListGroup>
    </Card>
  )
}

const AgendaItems = () => {
  const { search } = useLocation()
  const history = useHistory()
  const { t } = useTranslation('generic')
  const { user } = useContext(authContext)

  // The month shown lives in the web address (?year=2026&month=12), so back/refresh keep it
  const queryParams = parseParams(search)
  const shown = queryParams.year && queryParams.month
    ? new Date(queryParams.year, queryParams.month - 1)
    : new Date()
  const year = shown.getFullYear()
  const month = shown.getMonth()

  const [selectedDate, setSelectedDate] = useState(new Date())

  const changeMonth = (newYear, newMonth) => {
    history.replace({ pathname: '/agendaitems', search: `?year=${newYear}&month=${newMonth + 1}` })
    // Select today when going to the current month, otherwise the 1st
    const now = new Date()
    setSelectedDate(now.getFullYear() === newYear && now.getMonth() === newMonth ? now : new Date(newYear, newMonth, 1))
  }

  const { isLoading, data: agendaItems = [] } = useQuery(['agendaitems', { year, month }], getAgendaitems)

  // Birthdays: only for people who may see members
  const canSeeMembers = Boolean(user) && ability.can('view', 'User')
  const { data: users = [] } = useQuery('users', getUsers, { enabled: canSeeMembers })
  const birthdays = canSeeMembers ? users : []

  return (
    <>
      {/* Title with the "new agenda item" button on the right */}
      <div className='d-flex justify-content-between align-items-center mt-4 mb-3'>
        <h1 className='m-0'>{t('agendaItemPage:header')}</h1>
        <Can I='create' a='AgendaItem'>
          <Button size='sm' variant='warning' as={Link} to='/agendaitems/new'>
            <BsPlusLg />{' '}
            {t('addModel', { model: t('models:modelNames.agendaItem', { count: 1 }) })}
          </Button>
        </Can>
      </div>

      <Row className='mb-5'>
        <Col md={8}>
          {isLoading && <DefaultSpinner />}
          <AgendaCalendar
            year={year}
            month={month}
            agendaItems={agendaItems}
            birthdays={birthdays}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onChangeMonth={changeMonth}
          />
        </Col>
        <Col md={4}>
          <AgendaItemsSidebar />
          <SelectedDayCard date={selectedDate} agendaItems={agendaItems} birthdays={birthdays} />
        </Col>
      </Row>
    </>
  )
}

export default AgendaItems
