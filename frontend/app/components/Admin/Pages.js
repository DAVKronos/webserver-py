import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { Table, Button } from 'react-bootstrap'
import { getPages, removePage } from '../Pages/queries'
import { Link } from 'react-router-dom'
import { BsCheckLg, BsXLg, BsPlusLg } from 'react-icons/bs'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import RemoveButton from '../Generic/RemoveButton'

// Yes / no as a green check or a red cross
const YesNo = ({ value, t }) => (value
  ? <BsCheckLg className='green' size='1.2em' aria-label={t('admin:yes')} />
  : <BsXLg className='red' size='1.1em' aria-label={t('admin:no')} />)

// Navbar location: the server stores the Dutch menu name; shown in the current language
const MENU_LABELS = { Vereniging: 'association', Trainingen: 'trainings', Wedstrijden: 'matches', Leden: 'members' }

// Both titles in one cell: "NL / EN" (only one when they're the same or one is empty)
export const bothTitles = (nl, en) => (nl && en && nl !== en ? `${nl} / ${en}` : (nl || en || '-'))

const Pages = () => {
  const { isLoading, isError, data: pages, error } = useQuery('pages', getPages)
  const { t } = useTranslation('generic')
  const queryCache = useQueryCache()
  return (
    <>
      {/* Title with the "new page" button on the right, like the other overview pages */}
      <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-3'>
        <h1 className='m-0 mr-3'>{t('admin:infoPages')}</h1>
        <Can I='create' a='Page'>
          <Button size='sm' variant='warning' className='my-2' as={Link} to='/pages/new'>
            <BsPlusLg />{' '}
            {t('addModel', { model: t('models:modelNames.page', { count: 1 }) })}
          </Button>
        </Can>
      </div>
      <Table striped responsive className='mb-5'>
        <thead>
          <tr>
            <th>{t('admin:pageTitle')}</th>
            <th>{t('admin:menu')}</th>
            <th className='text-center'>{t('admin:public')}</th>
            <th className='text-right'>{t('admin:actions')}</th>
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
                {/* Title (NL / EN) links to the page */}
                <td className='align-middle'>
                  <Link to={`/pages/${page.id}`}>{bothTitles(page.page_title_nl, page.page_title_en)}</Link>
                </td>
                <td className='align-middle'>
                  {page.menu_item ? (MENU_LABELS[page.menu_item] ? t(`navigation:${MENU_LABELS[page.menu_item]}`) : page.menu_item) : '-'}
                </td>
                <td className='align-middle text-center'><YesNo value={page.is_public} t={t} /></td>
                {/* Edit (warning), Remove (danger) as small buttons */}
                <td className='align-middle text-right text-nowrap'>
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
