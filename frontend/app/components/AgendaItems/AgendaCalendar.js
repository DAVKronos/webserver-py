import React, { useState } from 'react'
import { Card, Table, Button, Form } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { BsChevronLeft, BsChevronRight, BsGiftFill } from 'react-icons/bs'
import { format } from '../../utils/date-format'
import MultiLanguageText from '../Generic/MultiLanguageText'

// Same calendar day? (ignores the time)
export const isSameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

// Birthday on this day of the year? (ignores the birth year)
export const isBirthdayOn = (user, day) => {
  if (!user.birthdate) return false
  const birth = new Date(user.birthdate)
  return birth.getMonth() === day.getMonth() && birth.getDate() === day.getDate()
}

// Month calendar (weeks start on Monday).
// - year/month (0-11): the month shown; onChangeMonth(year, month) to go to another month
// - agendaItems: activities of this month; birthdays: users with a birthdate (may be empty)
// - selectedDate / onSelectDate: the highlighted day, shown in the side card on the agenda page
const AgendaCalendar = ({ year, month, agendaItems = [], birthdays = [], selectedDate, onSelectDate, onChangeMonth }) => {
  const { t, i18n } = useTranslation('agendaItemPage')
  const lang = i18n.language
  const today = new Date()
  const [yearInput, setYearInput] = useState('')

  // Weekday names, Monday first (1 Jan 2024 was a Monday)
  const weekdays = [...Array(7)].map((_, i) => format(new Date(2024, 0, 1 + i), 'EEEEEE', lang))

  // Build the weeks: empty cells before the 1st, then all days of the month, padded to full weeks
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const leadingEmpty = (firstDay.getDay() + 6) % 7 // Monday = 0
  const cells = [
    ...Array(leadingEmpty).fill(null),
    ...[...Array(daysInMonth)].map((_, i) => new Date(year, month, i + 1))
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))

  const goToMonth = (offset) => {
    const target = new Date(year, month + offset, 1)
    onChangeMonth(target.getFullYear(), target.getMonth())
  }

  const onSearchYear = (e) => {
    e.preventDefault()
    const y = parseInt(yearInput)
    if (y > 1900 && y < 2200) {
      onChangeMonth(y, month)
      setYearInput('')
    }
  }

  return (
    <Card className='agenda-calendar-card mb-4'>
      {/* Month navigation + year search */}
      <Card.Header className='d-flex flex-wrap align-items-center justify-content-between'>
        <div className='d-flex align-items-center mb-2 mb-sm-0'>
          <Button size='sm' variant='outline-primary' onClick={() => goToMonth(-1)} aria-label={t('previousMonth')}>
            <BsChevronLeft />
          </Button>
          <h4 className='mb-0 mx-3 text-capitalize'>{format(firstDay, 'MMMM yyyy', lang)}</h4>
          <Button size='sm' variant='outline-primary' onClick={() => goToMonth(1)} aria-label={t('nextMonth')}>
            <BsChevronRight />
          </Button>
          <Button
            size='sm' variant='link' className='ml-2'
            onClick={() => { onChangeMonth(today.getFullYear(), today.getMonth()); onSelectDate(today) }}
          >
            {t('today')}
          </Button>
        </div>

        <Form inline onSubmit={onSearchYear}>
          <Form.Control
            size='sm' type='number' placeholder={t('year')} value={yearInput}
            onChange={e => setYearInput(e.target.value)}
            className='mr-2' style={{ width: '6rem' }} aria-label={t('year')}
          />
          <Button size='sm' type='submit' variant='primary'>{t('go')}</Button>
        </Form>
      </Card.Header>

      {/* The month grid */}
      <Table responsive className='agenda-calendar mb-0'>
        <thead>
          <tr>
            {weekdays.map(day => <th key={day} className='text-capitalize'>{day}</th>)}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((day, d) => {
                if (!day) return <td key={d} className='calendar-empty' />

                const dayItems = agendaItems.filter(item => isSameDay(new Date(item.date), day))
                const dayBirthdays = birthdays.filter(user => isBirthdayOn(user, day))
                const classes = [
                  'calendar-day',
                  isSameDay(day, today) ? 'is-today' : '',
                  selectedDate && isSameDay(day, selectedDate) ? 'is-selected' : ''
                ].join(' ')

                return (
                  <td
                    key={d}
                    className={classes}
                    onClick={() => onSelectDate(day)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectDate(day) } }}
                    tabIndex={0}
                    aria-label={format(day, 'PPPP', lang)}
                  >
                    <span className='calendar-day-number'>{day.getDate()}</span>

                    {/* Larger screens: titles and birthdays */}
                    <div className='d-none d-md-block'>
                      {dayItems.map(item => (
                        <div key={item.id} className='calendar-event text-truncate'>
                          <MultiLanguageText nl={item.name_nl} en={item.name_en} />
                        </div>
                      ))}
                      {dayBirthdays.map(user => (
                        <div key={`b${user.id}`} className='calendar-birthday text-truncate'>
                          <BsGiftFill /> {(user.name || '').split(' ')[0]}
                        </div>
                      ))}
                    </div>

                    {/* Phones: small dots only (details in the card below the calendar) */}
                    <div className='d-md-none'>
                      {dayItems.length > 0 && <span className='calendar-dot' />}
                      {dayBirthdays.length > 0 && <span className='calendar-dot calendar-dot--birthday' />}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  )
}

export default AgendaCalendar
