import React from 'react'
import { createNewsItem } from './queries'
import { useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import NewObjectComponent from '../Generic/NewObjectComponent'
import NewsItemForm from './NewsItemForm'
import { useTranslation } from 'react-i18next'

const NewNewsItem = () => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { t } = useTranslation('newsItemPage')
  const onSuccess = (newsItem) => {
    queryCache.setQueryData(['newsitems', newsItem.id], newsItem)
    history.push(`/newsitems/${newsItem.id}`)
  }

  return (
    <NewObjectComponent
      objectName='newsItem'
      FormComponent={NewsItemForm}
      createFunction={createNewsItem}
      onSuccess={onSuccess}
      pageLayout
      title={t('addNewsItemTitle')}
      requiredFields={['title_nl', 'title_en', 'content_nl', 'content_en']}
    />
  )
}

export default NewNewsItem
