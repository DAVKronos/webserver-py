import React from 'react'
import { Row, Col, Button } from 'react-bootstrap'
import NewsItems from './HomePageNewsItems'
import AgendaItemsSidebar from './AgendaItemsSidebar'
import StravaSidebar from './StravaSidebar'
import UserBirthdays from './UserBirthdays'
import { useTranslation } from 'react-i18next'
import { Can } from '../../utils/auth-helper'
import { Link } from 'react-router-dom'
import { BsPlusLg } from 'react-icons/bs'


const HomePage = () => {
  const { t } = useTranslation('homepage')
  return (
    <>
      {/* Phones: Agenda title + upcoming activities first, above the news.
          (From md they're in the right column; Strava and birthdays stay at the bottom on phones.) */}
      <div className='d-md-none'>
        <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-2'>
          <h1 className='m-0 mr-3'><Link to='/agendaitems'>{t('agenda')}</Link></h1>
          <Can I='create' a='AgendaItem'>
            <Button size='sm' variant='warning' className='my-2' as={Link} to='/agendaitems/new'>
              <BsPlusLg />{' '}{t('addNew')}
            </Button>
          </Can>
        </div>
        <AgendaItemsSidebar />
      </div>

      {/* Heading in its own row, so the news cards and the agenda cards below start at the same height */}
      <Row>
        <Col md={8}>
          {/* News title with the "new article" button on the right, in line with it */}
          <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-2'>
            <h1 className='m-0 mr-3'><Link to='/newsitems'>{t('news')}</Link></h1>
            <Can I='create' a='Newsitem'>
              <Button size='sm' variant='warning' className='my-2' as={Link} to='/newsitems/new'>
                <BsPlusLg />{' '}
                {t('addNew')}
              </Button>
            </Can>
          </div>
        </Col>
        {/* Agenda title, clickable like the news title (from md; on phones it sits above the agenda cards, see below) */}
        <Col md={4} className='d-none d-md-block'>
          {/* Agenda title with a short "add new" button for a new activity */}
          <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-2'>
            <h1 className='m-0 mr-3'><Link to='/agendaitems'>{t('agenda')}</Link></h1>
            <Can I='create' a='AgendaItem'>
              <Button size='sm' variant='warning' className='my-2' as={Link} to='/agendaitems/new'>
                <BsPlusLg />{' '}{t('addNew')}
              </Button>
            </Can>
          </div>
        </Col>
      </Row>
      <Row>
        <Col md={8}>
          <NewsItems />
        </Col>
        <Col md={4}>
          {/* Upcoming activities here only from md (phones: above the news) */}
          <div className='d-none d-md-block'>
            <AgendaItemsSidebar />
          </div>
          <StravaSidebar />
          <Can I='view' a='User'>
            <UserBirthdays />
          </Can>
        </Col>
      </Row>
    </>
  )
}

export default HomePage
