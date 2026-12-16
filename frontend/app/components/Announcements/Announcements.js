import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { Button, Row, Col } from 'react-bootstrap'
import { getAnnouncements, removeAnnouncement } from './queries'
import { Link } from 'react-router-dom'
import { BsPlusLg } from 'react-icons/bs'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import DefaultSpinner from '../Generic/Spinner'
import ListObjectsComponent from '../Generic/ListObjectsComponent'

const Announcements = () => {
  const { isLoading, data: announcements } = useQuery('announcements', getAnnouncements)
  const { t } = useTranslation('generic')
  const queryCache = useQueryCache()

  const columns = ['title']
  const removeFunction = (id) => {
    return removeAnnouncement(id).then(() => {
      queryCache.invalidateQueries(['announcements'], { exact: true })
    })
  }

  return (
    <Row>
      <Col md={{ span: 8, offset: 2 }}>
        {/* Title with the "new banner" button on the right, like the other overview pages */}
        <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-3'>
          <h1 className='m-0 mr-3'>{t('admin:homepageBanners')}</h1>
          <Can I='create' a='Mailinglist'>
            <Button size='sm' variant='warning' className='my-2' as={Link} to='/admin/announcements/new'>
              <BsPlusLg />{' '}
              {t('addModel', { model: t('models:modelNames.announcement', { count: 1 }) })}
            </Button>
          </Can>
        </div>

        <ListObjectsComponent
          columns={columns}
          objects={announcements}
          removeFunction={removeFunction}
          modelName='announcement'
          baseUrl='/admin/announcements'
        />
        {isLoading && <DefaultSpinner />}
      </Col>
    </Row>
  )
}

export default Announcements
