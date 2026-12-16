import React from 'react'
import { BannerSkeleton } from '../Generic/Skeletons'
import { useQuery } from 'react-query'
import { getCurrentAnnouncement } from './queries'
import { Button, Carousel, Container } from 'react-bootstrap'
import { BsChevronLeft, BsChevronRight } from 'react-icons/bs'
import { Link } from 'react-router-dom'
import { ability } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'

const Announcement = ({ announcement }) => {
  const { t } = useTranslation('homepage')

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
      <Button variant='primary' to={announcement.url} as={Link}>{t('more')}</Button>

      {/* Admins: to the banners overview, bottom right of the banner */}
      {ability.can('manage', 'all') && (
        <Button variant='outline-warning' size='sm' className='home-banner__admin' as={Link} to='/admin/announcements'>
          {t('editBanners')}
        </Button>
      )}
    </div>
  )
}

// Call-to-action link: internal links via the router, external ones (http...) in a new tab
const CtaButton = ({ url, children, ...props }) => {
  if (!url) return null
  if (/^https?:\/\//.test(url)) {
    return <Button href={url} target='_blank' rel='noopener noreferrer' {...props}>{children}</Button>
  }
  return <Button as={Link} to={url} {...props}>{children}</Button>
}

// One announcement: 4:1 block with the photo as full cover background, a dark green gradient
// from the left (readable text), and title (h1), subtitle and a white button, left aligned.
// Styling: HomePage.scss (.announcement-slide)
const AnnouncementSlide = ({ announcement }) => {
  const { t } = useTranslation('homepage')
  const photo = announcement.photo_file?.path
  return (
    <div className='announcement-slide' style={photo ? { backgroundImage: `url('${photo}')` } : {}}>
      <div className='announcement-slide__content'>
        <h1 className='text-white mb-2'>{announcement.title}</h1>
        {announcement.content && <p className='text-white mb-3'>{announcement.content}</p>}
        <CtaButton url={announcement.url} variant='light'>{t('more')}</CtaButton>
      </div>
    </div>
  )
}

// The other active banners (announcements), below the big banner, in the page width
// (same as news + agenda). Several: carousel with subtle chevrons and dots, every 10 seconds.
const AnnouncementStrip = ({ announcements }) => (
  <Container fluid='lg' className='mb-2'>
    {announcements.length === 1
      ? <div className='announcement-carousel'><AnnouncementSlide announcement={announcements[0]} /></div>
      : (
        <Carousel
          className='announcement-carousel'
          interval={10000}
          pause='hover'
          prevIcon={<BsChevronLeft aria-hidden='true' />}
          nextIcon={<BsChevronRight aria-hidden='true' />}
        >
          {announcements.map(announcement => (
            <Carousel.Item key={announcement.id}>
              <AnnouncementSlide announcement={announcement} />
            </Carousel.Item>
          ))}
        </Carousel>
        )}
  </Container>
)

// Oldest start date first: that one is the big banner (e.g. "D.A.V. Kronos" with a group photo)
const byStartDate = (a, b) => new Date(a.starts_at || 0) - new Date(b.starts_at || 0)

const AnnouncementWithData = () => {
  const { isLoading, data } = useQuery(['announcements', 'current'], getCurrentAnnouncement)

  // While loading: a placeholder banner of the same size
  if (isLoading) {
    return <BannerSkeleton />
  }

  const announcements = data
  if (!announcements || announcements.length === 0) {
    return null
  }

  // Big banner = the banner that started first; the others are announcements below it
  const [main, ...others] = [...announcements].sort(byStartDate)
  return (
    <>
      <Announcement announcement={main} />
      {others.length > 0 && <AnnouncementStrip announcements={others} />}
    </>
  )
}

export default AnnouncementWithData
