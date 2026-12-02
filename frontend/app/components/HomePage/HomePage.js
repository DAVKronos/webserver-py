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
      {/* Heading in its own row, so the news cards and the agenda cards below start at the same height */}
      <Row>
        <Col md={8}>
          {/* News title with the "new article" button on the right, in line with it */}
          <div className='d-flex justify-content-between align-items-center mt-4 mb-2'>
            <h1 className='m-0'><Link to='/newsitems'>{t('news')}</Link></h1>
            <Can I='create' a='Newsitem'>
              <Button size='sm' variant='warning' as={Link} to='/newsitems/new'>
                <BsPlusLg />{' '}
                {t('addNewsItem')}
              </Button>
            </Can>
          </div>
          <p>{t('newsSubtitle')}</p>
        </Col>
        {/* Agenda title, clickable like the news title (from md; on phones it sits above the agenda cards, see below) */}
        <Col md={4} className='d-none d-md-block'>
          <div className='d-flex align-items-center mt-4 mb-2'>
            <h1 className='m-0'><Link to='/agendaitems'>{t('agenda')}</Link></h1>
          </div>
        </Col>
      </Row>
      <Row>
        <Col md={8}>
          <NewsItems />
        </Col>
        <Col md={4}>
          {/* Phones: Agenda title directly above its own cards */}
          <h1 className='d-md-none mt-4'><Link to='/agendaitems'>{t('agenda')}</Link></h1>
          <AgendaItemsSidebar />
          {/* <StravaSidebar /> */}
          <Can I='view' a='User'>
            <UserBirthdays />
          </Can>
        </Col>
      </Row>
    </>
  )
}

export default HomePage
