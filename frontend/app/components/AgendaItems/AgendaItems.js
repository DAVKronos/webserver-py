import React, { useState, useContext, useEffect } from 'react'
import { Link, useLocation, useHistory } from 'react-router-dom'
import { Row, Col, Card, Button, ListGroup, Image } from 'react-bootstrap'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import { BsPlusLg, BsGiftFill, BsChevronLeft, BsChevronRight } from 'react-icons/bs'
import { getAgendaitems } from './queries'
import { getUsers } from '../Users/queries'
import { format } from '../../utils/date-format'
import { parseParams } from '../../utils/generic'
import { Can, ability } from '../../utils/auth-helper'
import { authContext } from '../../utils/AuthContext'
import AgendaCalendar, { isSameDay, isBirthdayOn } from './AgendaCalendar'
import AgendaItemsSidebar from '../HomePage/AgendaItemsSidebar'
import UpcomingActivity from '../HomePage/AgendaItem'
import missingAvatar from '../../images/avatar-missing.png'

// Side card: activities and birthdays of the selected day, with arrows to go to the previous/next day
const SelectedDayCard = ({ date, agendaItems, birthdays, onChangeDay }) => {
  const { t, i18n } = useTranslation('agendaItemPage')
  const lang = i18n.language
  const dayItems = agendaItems.filter(item => isSameDay(new Date(item.date), date))
  const dayBirthdays = birthdays.filter(user => isBirthdayOn(user, date))

  return (
    <Card className='side-panel'>
      <Card.Header className='d-flex justify-content-between align-items-center'>
        <Button size='sm' variant='outline-light' onClick={() => onChangeDay(-1)} aria-label={t('previousDay')}>
          <BsChevronLeft />
        </Button>
        {/* Weekday (h5 = Poppins SemiBold Italic) on its own line above the date,
            so the date never runs into the arrows */}
        <div className='mx-2 text-center text-capitalize'>
          <h5 className='mb-0'>{format(date, 'EEEE', lang)}</h5>
          <h6 className='mb-0'>{format(date, 'd MMMM', lang)}</h6>
        </div>
        <Button size='sm' variant='outline-light' onClick={() => onChangeDay(1)} aria-label={t('nextDay')}>
          <BsChevronRight />
        </Button>
      </Card.Header>
      <ListGroup variant='flush'>
        {/* Activities: same layout as "Upcoming activities", without the date circle */}
        {dayItems.length > 0 && (
          <ListGroup.Item className='border-bottom-0 pb-0'><h5 className='mb-0'>{t('dayActivities')}</h5></ListGroup.Item>
        )}
        {dayItems.map(item => (
          <ListGroup.Item key={item.id}>
            <UpcomingActivity item={item} showDate={false} />
          </ListGroup.Item>
        ))}

        {/* Birthdays: profile photo (size of the date circle), green gift icon + name */}
        {dayBirthdays.length > 0 && (
          <ListGroup.Item className='border-bottom-0 pb-0'><h5 className='mb-0'>{t('dayBirthdays')}</h5></ListGroup.Item>
        )}
        {dayBirthdays.map(user => (
          <ListGroup.Item key={`b${user.id}`}>
            <Link to={`/users/${user.id}`} className='upcoming-activity d-flex align-items-center'>
              <Image
                src={user.avatar_file?.path || missingAvatar} alt='' roundedCircle className='mr-3 flex-shrink-0'
                style={{ width: 56, height: 56, objectFit: 'cover' }}
              />
              <h6 className='upcoming-activity__title mb-0 min-w-0'>
                <BsGiftFill className='green mr-2' aria-hidden='true' />{user.name}
              </h6>
            </Link>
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

  // newSelected: optional day to select; otherwise today (current month) or the 1st
  const changeMonth = (newYear, newMonth, newSelected) => {
    history.replace({ pathname: '/agendaitems', search: `?year=${newYear}&month=${newMonth + 1}` })
    const now = new Date()
    setSelectedDate(newSelected ||
      (now.getFullYear() === newYear && now.getMonth() === newMonth ? now : new Date(newYear, newMonth, 1)))
  }

  // Previous/next day in the day card; when it crosses into another month, the calendar follows
  const changeDay = (offset) => {
    const next = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate() + offset)
    if (next.getMonth() !== month || next.getFullYear() !== year) {
      changeMonth(next.getFullYear(), next.getMonth(), next)
    } else {
      setSelectedDate(next)
    }
  }

  // Agenda data barely changes within minutes: keep loaded months fresh for 5 minutes (no refetch when going back)
  const AGENDA_STALE_TIME = 5 * 60 * 1000
  const { isLoading, data: agendaItems = [] } = useQuery(['agendaitems', { year, month }], getAgendaitems, { staleTime: AGENDA_STALE_TIME })

  // Prefetch the previous and next month in the background, so the < and > buttons are instant
  const queryCache = useQueryCache()
  useEffect(() => {
    [-1, 1].forEach(offset => {
      const neighbour = new Date(year, month + offset, 1)
      queryCache.prefetchQuery(
        ['agendaitems', { year: neighbour.getFullYear(), month: neighbour.getMonth() }],
        getAgendaitems,
        { staleTime: AGENDA_STALE_TIME }
      )
    })
  }, [year, month])

  // Birthdays: only for people who may see members
  const canSeeMembers = Boolean(user) && ability.can('view', 'User')
  const { data: users = [] } = useQuery('users', getUsers, { enabled: canSeeMembers })
  const birthdays = canSeeMembers ? users : []

  return (
    <>
      {/* Title with the "new agenda item" button on the right */}
      <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-3'>
        <h1 className='m-0 mr-3'>{t('agendaItemPage:header')}</h1>
        <Can I='create' a='AgendaItem'>
          <Button size='sm' variant='warning' className='my-2' as={Link} to='/agendaitems/new'>
            <BsPlusLg />{' '}
            {t('addModel', { model: t('models:modelNames.agendaItem', { count: 1 }) })}
          </Button>
        </Can>
      </div>

      {/* Phones: Schedule first (above the calendar). On larger screens it's in the right column. */}
      <div className='d-md-none mb-4'>
        <h3 className='dark-green mb-2'>{t('agendaItemPage:schedule')}</h3>
        <AgendaItemsSidebar />
      </div>

      <Row className='mb-5'>
        <Col md={8}>
          <AgendaCalendar
            year={year}
            month={month}
            agendaItems={agendaItems}
            birthdays={birthdays}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onChangeMonth={changeMonth}
            isLoading={isLoading}
          />
        </Col>
        <Col md={4}>
          {/* Schedule here only from md up (phones: above the calendar).
              Same height as the "Calendar" heading row, so both cards start at the same height */}
          <div className='d-none d-md-block'>
            <div className='d-flex align-items-center mb-2' style={{ minHeight: '31px' }}>
              <h3 className='dark-green mb-0'>{t('agendaItemPage:schedule')}</h3>
            </div>
            <AgendaItemsSidebar />
          </div>
          {/* Phones: Selected day directly below the calendar */}
          <h3 className='dark-green mb-2 mt-4 mt-md-0'>{t('agendaItemPage:selectedDay')}</h3>
          <SelectedDayCard date={selectedDate} agendaItems={agendaItems} birthdays={birthdays} onChangeDay={changeDay} />
        </Col>
      </Row>
    </>
  )
}

export default AgendaItems
