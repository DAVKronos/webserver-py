import React from 'react'
import { useQuery, useQueryCache } from 'react-query'
import { FormPageSkeleton } from '../Generic/Skeletons'
import { useHistory } from 'react-router-dom'
import EditObjectComponent from '../Generic/EditObjectComponent'
import { getNewsItem, updateNewsItem } from './queries'
import NewsItemForm from './NewsItemForm'

const EditNewsItemWithData = (props) => {
  const id = parseInt(props.match.params.id)
  const { isLoading, isError, data, error } = useQuery(['newsitems', id], getNewsItem)
  if (isLoading) {
    return <FormPageSkeleton />
  }
  return data && <EditNewsItem newsItem={data} />
}

const EditNewsItem = ({ newsItem }) => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { id, title_nl, title_en, content_nl, content_en } = newsItem
  const editableFields = { title_nl, title_en, content_nl, content_en }
  const onSuccess = (savedNewsItem) => {
    queryCache.setQueryData(['newsitems', savedNewsItem.id], savedNewsItem)
    history.push(`/newsitems/${savedNewsItem.id}`)
  }

  return (
    <EditObjectComponent
      id={id}
      existingObject={editableFields}
      objectName='newsItem'
      updateFunction={updateNewsItem}
      onSuccess={onSuccess}
      pageLayout
      FormComponent={NewsItemForm}
      formProps={{ currentImage: newsItem.photo_file?.path }}
      requiredFields={['title_nl', 'title_en', 'content_nl', 'content_en']}
    />
  )
}

export default EditNewsItemWithData
