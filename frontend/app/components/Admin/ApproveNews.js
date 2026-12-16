import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { getUnapprovedNewsItems } from './queries'
import { approveNewsItem, removeNewsItem } from '../NewsItems/queries'
import { Table, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { format } from '../../utils/date-format'
import RemoveButton from '../Generic/RemoveButton'
import DefaultSpinner from '../Generic/Spinner'
import { bothTitles } from './Pages'

// Admin > Approve news items: title (link to the article), author, created/updated,
// and Approve / Remove (with "are you sure?") straight from the table.
const ApproveNews = () => {
  const { isLoading, isError, data: newsitems = [] } = useQuery('unapproved-newsitems', getUnapprovedNewsItems)
  const { t, i18n } = useTranslation('admin')
  const queryCache = useQueryCache()

  // After approving / removing: refresh this list, the news lists and the "Approve news" card
  const refresh = () => {
    queryCache.invalidateQueries('unapproved-newsitems')
    queryCache.invalidateQueries('newsitems')
  }
  const onApprove = (id) => approveNewsItem(id).then(refresh)
  const onRemove = (id) => removeNewsItem(id).then(refresh)

  return (
    <>
      <h1 className='mt-4 mb-3'>{t('approveNews')}</h1>
      {isLoading && <DefaultSpinner />}
      {isError && <p className='text-danger'>{t('loadError')}</p>}
      {!isLoading && !isError && newsitems.length === 0 && <p className='text-muted'>{t('noUnapproved')}</p>}

      {newsitems.length > 0 && (
        <Table striped responsive className='mb-5'>
          <thead>
            <tr>
              <th>{t('titleBoth')}</th>
              <th>{t('author')}</th>
              <th>{t('lastChanged')}</th>
              <th className='text-right'>{t('actions')}</th>
            </tr>
          </thead>
          <tbody>
            {newsitems.map(newsitem => (
              <tr key={newsitem.id}>
                <td className='align-middle'>
                  <Link to={`/newsitems/unapproved/${newsitem.id}`}>{bothTitles(newsitem.title_nl, newsitem.title_en)}</Link>
                </td>
                <td className='align-middle'>{newsitem.creator?.name || '-'}</td>
                <td className='align-middle text-nowrap'>
                  {newsitem.created_at ? format(newsitem.created_at, 'PPP p', i18n.language) : '-'}
                </td>
                <td className='align-middle text-right text-nowrap'>
                  <Button size='sm' variant='primary' className='mr-2' onClick={() => onApprove(newsitem.id)}>
                    {t('approve')}
                  </Button>
                  <RemoveButton size='sm' onRemove={() => onRemove(newsitem.id)}>{t('generic:remove')}</RemoveButton>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default ApproveNews
