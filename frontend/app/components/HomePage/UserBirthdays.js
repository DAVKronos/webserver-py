import React from 'react'
import { Card, ListGroup } from 'react-bootstrap'
import { BsGiftFill } from 'react-icons/bs'
import { DateCircle } from './AgendaItem'
import { useQuery } from 'react-query'
import { AgendaListSkeleton } from '../Generic/Skeletons'
import { getUserBirthdays } from './queries'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const UserBirthdays = () => {
  const { t } = useTranslation('homepage')
  const { isLoading, data } = useQuery('user_birthdays', getUserBirthdays)
  let content
  if (isLoading) {
    // Same shape as the rows: date circle + bars
    content = <AgendaListSkeleton count={3} />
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
      <Card.Header className='bg-primary text-white'><h6 className='mb-0'>{t('birthdays')}</h6></Card.Header>
      <ListGroup variant='flush'>
        {content}
      </ListGroup>
    </Card>
  )
}

// Same layout as the upcoming activities: date circle, green gift icon + name
const UserBirthday = ({ user }) => {
  const [, month, day] = user && user.birthdate && user.birthdate.split('-')
  const birthday = new Date(new Date().getFullYear(), month - 1, day)
  return (
    <Link to={`/users/${user.id}`} className='upcoming-activity d-flex align-items-center'>
      <DateCircle date={birthday} />
      <h6 className='upcoming-activity__title mb-0 min-w-0'>
        <BsGiftFill className='green mr-2' aria-hidden='true' />{user.name}
      </h6>
    </Link>
  )
}

export default UserBirthdays
