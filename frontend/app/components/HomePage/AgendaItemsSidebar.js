import React from 'react'
import AgendaItem from './AgendaItem'
import { Card, ListGroup } from 'react-bootstrap'
import { useQuery } from 'react-query'
import { getAgendaitems } from '../AgendaItems/queries'
import { AgendaListSkeleton } from '../Generic/Skeletons'
import { useTranslation } from 'react-i18next'

function AgendaItemsSideBar () {
  const { isLoading, isError, data, error } = useQuery('agendaitems', agendaItems)
  const { t } = useTranslation('homepage')
  const agendaitems = data && data.filter(agendaitem => !agendaitem.agendaitem_type.name_nl.match('Training'))
  let content
  if (isLoading) {
    content = <AgendaListSkeleton count={4} />
  } else {
    content = agendaitems.map(item => (<ListGroup.Item key={item.id}><AgendaItem item={item} /></ListGroup.Item>))
  }

  return (
    <Card className='side-panel'>
      <Card.Header className='bg-primary text-white'><h6 className='mb-0'>{t('upcomingActivities')}</h6></Card.Header>
      <ListGroup variant='flush'>
        {content}
      </ListGroup>
    </Card>
  )
}

function sortAgendaItems (a, b) {
  return new Date(a.date) - new Date(b.date)
}

function agendaItems (queryKey) {
  const now = new Date()
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1)
  const params = { year: nextMonth.getFullYear(), month: nextMonth.getMonth() }
  return Promise.all([getAgendaitems(queryKey), getAgendaitems(queryKey, params)])
    .then(([agendaItems1, agendaItems2]) => {
      return agendaItems1.concat(agendaItems2).filter(agendaItem => {
        const agendaDate = new Date(agendaItem.date)
        return agendaDate >= now
      }).sort(sortAgendaItems)
    })
}

export default AgendaItemsSideBar
