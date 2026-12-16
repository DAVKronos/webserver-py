import React from 'react'
import { Link } from 'react-router-dom'
import { format } from '../../utils/date-format'
import { useTranslation } from 'react-i18next'
import { BsClockFill, BsPeopleFill } from 'react-icons/bs'
import MultiLanguageText from '../Generic/MultiLanguageText'

// Month as "Dec." / "Dec." (capital, always ending with a dot)
const shortMonth = (date, lang) => {
  const month = format(date, 'MMM', lang)
  const capital = month.charAt(0).toUpperCase() + month.slice(1)
  return capital.endsWith('.') ? capital : capital + '.'
}

// Date in a dark green circle: day number with the month underneath (also used for birthdays)
export const DateCircle = ({ date }) => {
  const { i18n } = useTranslation()
  return (
    <div className='upcoming-activity__date' aria-label={format(date, 'PPP', i18n.language)}>
      <span className='upcoming-activity__day'>{date.getDate()}</span>
      <span className='upcoming-activity__month'>{shortMonth(date, i18n.language)}</span>
    </div>
  )
}

// One activity in the "Upcoming activities" card: date in a dark green circle,
// name next to it, time and number of sign-ups underneath. Styling: HomePage.scss
// showDate={false}: without the circle (selected day card on the agenda page)
const AgendaItem = ({ item, showDate = true }) => {
  const date = new Date(item.date)
  const { t, i18n } = useTranslation('homepage')
  const signUps = item.subscriptions?.length || 0

  return (
    <Link to={`/agendaitems/${item.id}`} className='upcoming-activity d-flex align-items-center'>
      {showDate && <DateCircle date={date} />}
      <div className='min-w-0'>
        <h6 className='upcoming-activity__title mb-1'>
          <MultiLanguageText nl={item.name_nl} en={item.name_en} />
        </h6>
        <div className='upcoming-activity__meta green'>
          <span className='mr-3'><BsClockFill className='mr-1' aria-hidden='true' />{format(date, 'HH:mm', i18n.language)}</span>
          {(item.can_subscribe || signUps > 0) && (
            <span title={t('signUps')}><BsPeopleFill className='mr-1' aria-label={t('signUps')} />{signUps}</span>
          )}
        </div>
      </div>
    </Link>
  )
}

export default AgendaItem
