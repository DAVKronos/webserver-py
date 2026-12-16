import React from 'react'
import Spinner from '../Generic/Spinner'
import { useQuery } from 'react-query'
import { getCurrentAnnouncement } from './queries'
import { Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const Announcement = ({ announcement, isLoading }) => {
  const { t } = useTranslation('homepage')

  if (isLoading) {
    return <Spinner />
  }

  // Photo as background of the banner (with a dark layer on top so the white text stays readable).
  // No photo: the green gradient from .home-banner in App.scss.
  const photo = announcement.photo_file?.path
  const backgroundStyle = photo
    ? { backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url('${photo}')` } // size/position/fixed: .home-banner
    : {}

  return (
    <div
      className='home-banner d-flex flex-column justify-content-center align-items-center mb-4 py-5 px-4 text-white text-center'
      style={backgroundStyle}
    >
      {/* display-title = Bebas Neue (styles/_typography.scss) */}
      <h1 className='display-title text-white'>{announcement.title}</h1>
      <h6 className='mb-4'>{announcement.content}</h6>
      <Button variant='primary' to={announcement.url} as={Link}>{t('readMore')}</Button>
    </div>
  )
}

const AnnouncementWithData = () => {
  const { isLoading, data } = useQuery(['announcements', 'current'], getCurrentAnnouncement)

  const announcements = data
  if (!announcements || announcements.length === 0) {
    return null
  }

  return <Announcement announcement={announcements[0]} isLoading={isLoading} />
}

export default AnnouncementWithData
