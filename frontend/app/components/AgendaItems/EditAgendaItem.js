import React from 'react'
import { updateAgendaitem, getAgendaitem } from './queries'
import { useQuery, useQueryCache } from 'react-query'
import { useHistory } from 'react-router-dom'
import { FormPageSkeleton } from '../Generic/Skeletons'
import AgendaItemForm, { prepareAgendaItem } from './AgendaItemForm'
import EditObjectComponent from '../Generic/EditObjectComponent'

const EditAgendaItemWithData = (props) => {
  const id = parseInt(props.match.params.id)
  const { isLoading, isError, data, error } = useQuery(['agendaitems', id], getAgendaitem)
  if (isLoading) {
    return <FormPageSkeleton fields={6} />
  }
  return data && <EditAgendaItem agendaItem={data} />
}

const EditAgendaItem = ({ agendaItem }) => {
  const queryCache = useQueryCache()
  const history = useHistory()
  const { id, created_at, updated_at, category, user_id, ...visibleFields } = agendaItem

  const onSuccess = (savedAgendaItem) => {
    queryCache.setQueryData(['agendaitems', savedAgendaItem.id], savedAgendaItem)
    history.push(`/agendaitems/${savedAgendaItem.id}`)
  }

  return (
    <EditObjectComponent
      id={id}
      existingObject={visibleFields}
      objectName='agendaItem'
      updateFunction={(id, data) => updateAgendaitem(id, prepareAgendaItem(data))}
      onSuccess={onSuccess}
      FormComponent={AgendaItemForm}
      pageLayout
      requiredFields={['name_nl', 'name_en', 'agendaitem_type_id', 'date', 'committee_id']}
    />
  )
}

export default EditAgendaItemWithData
