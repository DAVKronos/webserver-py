import React, { useState } from 'react'
import { Card, Table, Button, Dropdown } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { BsChevronLeft, BsChevronRight, BsChevronUp, BsChevronDown, BsGiftFill } from 'react-icons/bs'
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

// Colour category of an activity, based on its type name (NL or EN):
// social (drinks, activities) = Kronos green, competition = Track red, training = Old green
export const eventCategory = (item) => {
  const type = item.agendaitem_type || {}
  const name = `${type.name_en || ''} ${type.name_nl || ''} ${type.name || ''}`.toLowerCase()
  if (name.includes('train')) return 'training'
  if (/meeting|race|cross|competition|wedstrijd|indoor|loop/.test(name)) return 'competition'
  return 'social' // drinks, activities and anything else
}

// Month + year picker: opens from the month title in the card header.
// Year with small up/down arrows, then the 12 months; clicking a month goes there.
const MonthYearPicker = ({ year, month, onChangeMonth }) => {
  const { i18n } = useTranslation()
  const lang = i18n.language
  const [show, setShow] = useState(false)
  const [pickerYear, setPickerYear] = useState(year)

  const onToggle = (isOpen) => {
    if (isOpen) setPickerYear(year) // start at the year that is shown
    setShow(isOpen)
  }

  const pickMonth = (m) => {
    onChangeMonth(pickerYear, m)
    setShow(false)
  }

  return (
    <Dropdown show={show} onToggle={onToggle}>
      <Dropdown.Toggle variant='link' className='text-white text-decoration-none p-0'>
        <span className='h6 mb-0 text-capitalize'>{format(new Date(year, month, 1), 'MMMM yyyy', lang)}</span>
      </Dropdown.Toggle>

      <Dropdown.Menu className='p-3' style={{ minWidth: '16rem' }}>
        {/* Year with up/down arrows */}
        <div className='d-flex justify-content-center align-items-center mb-3'>
          <span className='h5 mb-0 mr-2'>{pickerYear}</span>
          <div className='d-flex flex-column'>
            <Button size='sm' variant='link' className='p-0' onClick={() => setPickerYear(pickerYear + 1)} aria-label='+1'>
              <BsChevronUp />
            </Button>
            <Button size='sm' variant='link' className='p-0' onClick={() => setPickerYear(pickerYear - 1)} aria-label='-1'>
              <BsChevronDown />
            </Button>
          </div>
        </div>

        {/* The 12 months, 3 per row */}
        <div className='d-flex flex-wrap justify-content-between'>
          {[...Array(12)].map((_, m) => (
            <Button
              key={m}
              size='sm'
              variant={m === month && pickerYear === year ? 'primary' : 'outline-primary'}
              className='mb-2 text-capitalize'
              style={{ width: '31%' }}
              onClick={() => pickMonth(m)}
            >
              {format(new Date(pickerYear, m, 1), 'MMM', lang)}
            </Button>
          ))}
        </div>
      </Dropdown.Menu>
    </Dropdown>
  )
}

// Month calendar (weeks start on Monday).
// - year/month (0-11): the month shown; onChangeMonth(year, month) to go to another month
// - agendaItems: activities of this month; birthdays: users with a birthdate (may be empty)
// - selectedDate / onSelectDate: the highlighted day, shown in the side card on the agenda page
// - isLoading: the day cells glow in a calm checkerboard pattern while this month's activities are being fetched
const AgendaCalendar = ({ year, month, agendaItems = [], birthdays = [], selectedDate, onSelectDate, onChangeMonth, isLoading = false }) => {
  const { t, i18n } = useTranslation('agendaItemPage')
  const lang = i18n.language
  const today = new Date()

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

  return (
    <>
      {/* Heading on the grey background, "Today" on the right */}
      <div className='d-flex justify-content-between align-items-center mb-2'>
        <h3 className='dark-green mb-0'>{t('calendar')}</h3>
        <Button
          size='sm' variant='outline-primary'
          onClick={() => { onChangeMonth(today.getFullYear(), today.getMonth()); onSelectDate(today) }}
        >
          {t('today')}
        </Button>
      </div>

      <Card className='agenda-calendar-card mb-4'>
        {/* Green header: previous | month + year (picker) | next */}
        <Card.Header className='bg-primary text-white d-flex justify-content-between align-items-center'>
          <Button size='sm' variant='outline-light' onClick={() => goToMonth(-1)} aria-label={t('previousMonth')}>
            <BsChevronLeft />
          </Button>
          <MonthYearPicker year={year} month={month} onChangeMonth={onChangeMonth} />
          <Button size='sm' variant='outline-light' onClick={() => goToMonth(1)} aria-label={t('nextMonth')}>
            <BsChevronRight />
          </Button>
        </Card.Header>

        {/* The month grid */}
        <Table responsive className={`agenda-calendar mb-0${isLoading ? ' is-loading' : ''}`} aria-busy={isLoading}>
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
                      {/* Column: number + activities at the top, birthdays pushed to the bottom */}
                      <div className='calendar-cell'>
                        <span className='calendar-day-number'>{day.getDate()}</span>

                        {/* Larger screens: activity titles as pills, coloured by type */}
                        <div className='d-none d-md-block'>
                          {dayItems.map(item => (
                            <div key={item.id} className={`calendar-event calendar-event--${eventCategory(item)} text-truncate`}>
                              <MultiLanguageText nl={item.name_nl} en={item.name_en} />
                            </div>
                          ))}
                        </div>

                        {/* Larger screens: birthdays as subtle green text at the bottom */}
                        <div className='d-none d-md-block mt-auto'>
                          {dayBirthdays.map(user => (
                            <div key={`b${user.id}`} className='calendar-birthday text-truncate'>
                              <BsGiftFill /> {(user.name || '').split(' ')[0]}
                            </div>
                          ))}
                        </div>

                        {/* Phones: small dots only (details in the day card) */}
                        <div className='d-md-none'>
                          {dayItems.map(item => <span key={item.id} className={`calendar-dot calendar-dot--${eventCategory(item)}`} />)}
                          {dayBirthdays.length > 0 && <span className='calendar-dot calendar-dot--birthday' />}
                        </div>
                      </div>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  )
}

export default AgendaCalendar
