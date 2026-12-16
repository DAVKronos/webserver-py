import React from 'react'
import Markdown from '../Generic/Markdown'
import { Button, Card, Col, Row } from 'react-bootstrap'
import { AgendaItemTypeName } from './AgendaItemType'
import { BsGeoAlt, BsClock, BsList, BsLink } from 'react-icons/bs'

import { format } from '../../utils/date-format'
import EventsResults from './EventsResults'
import { useQuery } from 'react-query'
import { getAgendaitem, removeAgendaitem } from './queries'
import DefaultSpinner from '../Generic/Spinner'
import MultiLanguageText from '../Generic/MultiLanguageText'
import { Can } from '../../utils/auth-helper'

import { Link, useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { subject } from '@casl/ability'
import SubscriptionsCard from './Components/SubscriptionsCard'
import AgendaItemEventsCard from './Components/AgendaItemEventsCard'
import RemoveButton from '../Generic/RemoveButton'

function AgendaItem (props) {
  const { t, i18n } = useTranslation('generic')
  const lang = i18n.language
  const history = useHistory()
  const id = parseInt(props.match.params.id)
  const { isLoading, isError, data: agendaItem, error } = useQuery(['agendaitems', id], getAgendaitem)
  if (isLoading) {
    return <DefaultSpinner />
  }
  if (!agendaItem) {
    return null
  }

  const onClickRemove = () => {
    removeAgendaitem(id).then(() => {
      history.push('/agendaitems')
    })
  }

  const date = new Date(agendaItem.date)

  const renderDescription = (text) => {
    return <Markdown>{text}</Markdown>
  }
  return (
    <>
      <Row>
        <Col md={8}>
          <h1><MultiLanguageText nl={agendaItem.name_nl} en={agendaItem.name_en} /> </h1>
        </Col>

        <Col md={4} className='d-flex'>
          <Can I='edit' this={subject('Agendaitem', agendaItem)}>
            <Button size='sm'
              variant='warning' className='align-self-center' as={Link}
              to={`/agendaitems/${id}/edit`}
            >{t('edit')}
            </Button>
          </Can>
          <Can I='delete' this={subject('Agendaitem', agendaItem)}>
            <RemoveButton variant='danger' className='align-self-center' onRemove={onClickRemove}>
              {t('remove')}
            </RemoveButton>
          </Can>

        </Col>
      </Row>
      <Row>
        <Col md={8}>
          <Row>
            <Col xs={1}><BsClock /></Col>
            <Col xs={11}>{format(date, 'PPP p', lang)}</Col>
          </Row>
          {agendaItem.location && <Row>
            <Col xs={1}><BsGeoAlt /></Col>
            <Col xs={11}>{agendaItem.location}</Col>
          </Row>}
          {agendaItem.url && <Row>
            <Col xs={1}><BsLink /></Col>
            <Col xs={11}><a href={`http://${agendaItem.url}`}>{agendaItem.url}</a></Col>
          </Row>}
          {agendaItem.committee && <Row>
            <Col xs={1}><BsGeoAlt /></Col>
            <Col xs={11}>{agendaItem.committee.name_nl}</Col>
          </Row>}
          <Row>
            <Col xs={1}><BsList /></Col>
            <Col xs={11}><MultiLanguageText nl={agendaItem.description_nl} en={agendaItem.description_en} renderFunction={renderDescription} /></Col>
          </Row>
        </Col>

        <Col md={4}>
          <Can I='view' a='User' passThrough>
            {allowed => <SubscriptionsCard agendaItem={agendaItem} allowed={allowed} />}
          </Can>
        </Col>
      </Row>
    </>
  )
}

export default AgendaItem
