import React from 'react'
import { useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import NewObjectComponent from '../Generic/NewObjectComponent'
import { createPage } from './queries'
import PageForm from './PageForm'

const NewPage = () => {
  const queryCache = useQueryCache()
  const history = useHistory()

  const onSuccess = (savedPage) => {
    queryCache.setQueryData(['pages', savedPage.id], savedPage)
    queryCache.invalidateQueries('pages')
    history.push(`/pages/${savedPage.id}`)
  }

  return (
    <NewObjectComponent
      objectName='page'
      createFunction={createPage}
      onSuccess={onSuccess}
      pageLayout
      FormComponent={PageForm}
      requiredFields={['page_title_nl', 'page_title_en', 'content_nl', 'content_en']}
    />
  )
}

export default NewPage
