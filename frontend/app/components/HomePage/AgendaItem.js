import React from 'react'
import { Row, Col } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { format } from '../../utils/date-format'
import { useTranslation } from 'react-i18next'
import { BsPersonFill } from 'react-icons/bs'
import MultiLanguageText from '../Generic/MultiLanguageText'

const AgendaItem = ({ item }) => {
  const date = new Date(item.date)
  const { i18n } = useTranslation('homepage')
  return (
    // Paragraphs instead of headings, like the birthdays: day italic, number bold, month small
    <Row as={Link} to={`/agendaitems/${item.id}`} className='align-items-center'>
      <Col xs={2}>
        <p className='mb-0'>
          <em>{format(date, 'ccc', i18n.language)}</em><br />
          <b>{date.getDate()}</b><br />
          <small>{format(date, 'MMM', i18n.language)}</small>
        </p>
      </Col>
      <Col xs={8}><p className='mb-0'><MultiLanguageText nl={item.name_nl} en={item.name_en} /></p></Col>
      {item.subscriptions?.length
        ? <Col xs={2}><p className='mb-0'><BsPersonFill /> {item.subscriptions.length}</p></Col>
        : null}
    </Row>
  )
  
} 

export default AgendaItem
