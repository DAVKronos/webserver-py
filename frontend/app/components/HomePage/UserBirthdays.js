import React from 'react'
import { Card, Col, ListGroup, Row, Image } from 'react-bootstrap'
import { format } from '../../utils/date-format'
import { useQuery } from 'react-query'
import DefaultSpinner from '../Generic/Spinner'
import { getUserBirthdays } from './queries'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const UserBirthdays = () => {
  const { t } = useTranslation('homepage')
  const { isLoading, data } = useQuery('user_birthdays', getUserBirthdays)
  let content
  if (isLoading) {
    content = <DefaultSpinner />
  } else if (data) {
    content = data.map((user) => {
      return (
        <ListGroup.Item key={user.id}>
          <UserBirthday user={user} />
        </ListGroup.Item>
      )
    })
  }

  return (
    <Card className='side-panel'>
      <Card.Header><h6 className='mb-0'>{t('birthdays')}</h6></Card.Header>
      <ListGroup variant='flush'>
        {content}
      </ListGroup>
    </Card>
  )
}

const UserBirthday = ({ user }) => {
  const [year, month, day] = user && user.birthdate && user.birthdate.split('-')
  const birthdate = new Date(year, month - 1, day)
  return (
    <Row as={Link} to={`/users/${user.id}`} className='align-items-center'>
      <Col xs={2}><p><b>
        {birthdate.getDate()}<br /></b>
        <small>{format(birthdate, 'MMM')}</small>
      </p>
      </Col>
      <Col xs={2}><Image roundedCircle src={user.avatar_file?.path} /> </Col>
      <Col xs={7}><p>{user.name}</p></Col>
    </Row>
  )
}

export default UserBirthdays
