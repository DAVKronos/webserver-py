import React from 'react'
import { Card } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

// Recent activities of Kronos members on Strava (Strava's own club widget).
// The widget has a fixed size inside: a taller iframe only gives it more room, the content does not grow.
// 468px = Strava's 454px + 14px for the rounded bottom corners; overflow-hidden keeps it inside the card.
const StravaSidebar = () => {
  const { t } = useTranslation('homepage')
  return (
    <Card className='side-panel strava overflow-hidden'>
      <Card.Header className='bg-primary text-white'><h6 className='mb-0'>{t('strava')}</h6></Card.Header>
      <Card.Body>
        <iframe
          title={t('strava')}
          src='https://www.strava.com/clubs/37924/latest-rides/962ac0041c05503286c8e79fb39538c4577229a0?show_rides=true'
          width='100%'
          height='468' // 454px widget + 14px room for the card's rounded bottom corners
          scrolling='no'
          frameBorder='0'
          allowTransparency
          loading='lazy'
          className='d-block'
        />
      </Card.Body>
    </Card>
  )
}

export default StravaSidebar
