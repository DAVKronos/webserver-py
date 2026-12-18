import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { Alert, Button } from 'react-bootstrap'
import { getMailingLists, removeMailingList } from './queries'
import { Link } from 'react-router-dom'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import DefaultSpinner from '../Generic/Spinner'
import ListObjectsComponent from '../Generic/ListObjectsComponent'

const MailingLists = () => {
  const {
    isLoading,
    isError,
    data: mailingLists,
    error
  } = useQuery('mailinglists', getMailingLists)
  const columns = ['name', 'description', 'local_part']
  const removeFunction = (id) => {
    return removeMailingList(id).then(() => {
      queryCache.invalidateQueries(['mailinglists'], { exact: true })
    })
  }
  const { t } = useTranslation('generic')
  const mailingListCount = mailingLists ? mailingLists.length : 0
  const queryCache = useQueryCache()
  const displayMailingLists = mailingLists?.map((mailingList) => ({
    ...mailingList,
    name: (
      <Link to={`/admin/mailinglists/${mailingList.id}/edit`}>
        {mailingList.name}
      </Link>
    )
  }))

  return (
    <>
      <h1>{t('models:modelNames.mailingList', { count: mailingListCount })}</h1>
      {isError && <Alert variant='danger'>{error.message}</Alert>}
      <ListObjectsComponent
        columns={columns}
        objects={displayMailingLists}
        removeFunction={removeFunction}
        modelName='mailingList'
        baseUrl='/admin/mailinglists'
      />
      {isLoading && <DefaultSpinner />}
      <Can I='create' a='MailingList'>
        <Button as={Link} to='/admin/mailinglists/new'>
          {t('addModel', {
            model: t('models:modelNames.mailingList', { count: 0 })
          })}
        </Button>
      </Can>
    </>
  )
}

export default MailingLists
