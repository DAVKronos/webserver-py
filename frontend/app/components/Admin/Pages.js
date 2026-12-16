import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { Table, Button } from 'react-bootstrap'
import { getPages, removePage } from '../Pages/queries'
import { Link } from 'react-router-dom'
import { BsFillXCircleFill, BsFillCheckCircleFill, BsPlusLg } from 'react-icons/bs'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import RemoveButton from '../Generic/RemoveButton'

const Pages = () => {
  const { isLoading, isError, data: pages, error } = useQuery('pages', getPages)
  const { t } = useTranslation('generic')
  const queryCache = useQueryCache()
  return (
    <>
      {/* Title with the "new page" button on the right, like the other overview pages */}
      <div className='d-flex justify-content-between align-items-center mt-4 mb-3'>
        <h1 className='m-0'>{t('admin:infoPages')}</h1>
        <Can I='create' a='Page'>
          <Button size='sm' variant='warning' as={Link} to='/pages/new'>
            <BsPlusLg />{' '}
            {t('addModel', { model: t('models:modelNames.page', { count: 1 }) })}
          </Button>
        </Can>
      </div>
      <Table striped className='mb-5'>
        <thead>
          <tr>
            <th>{t('admin:pageTitleNl')}</th>
            <th>{t('admin:pageTitleEn')}</th>
            <th>{t('admin:menu')}</th>
            <th>{t('admin:public')}</th>
            <th>{t('admin:highlight')}</th>
            <th>{t('admin:actions')}</th>
          </tr>
        </thead>
        <tbody>
          {pages && pages.map(page => {
            const onClickRemove = () => {
              return removePage(page.id).then(() => {
                queryCache.invalidateQueries(['pages'], { exact: true })
              })
            }

            return (
              <tr key={page.id}>
                <td>{page.page_title_nl}</td>
                <td>{page.page_title_en}</td>
                <td>{page.menu_item}</td>
                <td>{page.is_public ? <BsFillCheckCircleFill /> : <BsFillXCircleFill />}</td>
                <td>{page.is_highlight ? <BsFillCheckCircleFill /> : <BsFillXCircleFill />}</td>
                {/* View (secondary), Edit (warning), Remove (danger) as small buttons */}
                <td className='text-nowrap'>
                  <Button size='sm' variant='secondary' as={Link} to={`/pages/${page.id}`} className='mr-1'>{t('admin:view')}</Button>
                  <Button size='sm' variant='warning' as={Link} to={`/pages/${page.id}/edit`} className='mr-1'>{t('edit')}</Button>
                  <RemoveButton size='sm' onRemove={onClickRemove}>{t('remove')}</RemoveButton>
                </td>
              </tr>
            )
          })}
        </tbody>
      </Table>
    </>
  )
}

export default Pages
