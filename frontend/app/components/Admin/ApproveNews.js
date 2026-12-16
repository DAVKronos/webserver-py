import React from 'react'
import { useQuery } from 'react-query'
import { getUnapprovedNewsItems } from './queries'
import { Table, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { format } from '../../utils/date-format'

const ApproveNews = () => {
  const { data: newsitems } = useQuery('unapproved-newsitems', getUnapprovedNewsItems)
  const { t, i18n } = useTranslation('admin')
  return (
    <>
      <h1>{t('approveNews')}</h1>
      <Table striped className='mb-5'>
        <thead>
          <tr>
            <th>{t('title')}</th>
            <th>{t('author')}</th>
            <th>{t('lastChanged')}</th>
            <th>{t('actions')}</th>
          </tr>
        </thead>
        <tbody>
          {newsitems && newsitems.map(newsitem => {
            return (
              <tr key={newsitem.id}>
                <td>{newsitem.title_nl}</td>
                <td>{newsitem.creator?.name}</td>
                <td>{newsitem.updated_at ? format(newsitem.updated_at, 'PPP p', i18n.language) : '-'}</td>
                <td>
                  <Button size='sm' variant='secondary' as={Link} to={`/newsitems/unapproved/${newsitem.id}`}>
                    {t('view')}
                  </Button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </Table>
    </>
  )
}

export default ApproveNews
