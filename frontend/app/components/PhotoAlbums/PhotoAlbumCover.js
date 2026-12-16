import React, { useState } from 'react'
import { Button, Card } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { format } from '../../utils/date-format'
import { useQuery, useQueryCache } from 'react-query'
import { getPhotos, removePhotoAlbum } from './queries'
import { subject } from '@casl/ability'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import { BsBoxArrowUpRight } from 'react-icons/bs'
import placeholder from '../../images/image-thumb-placeholder.png'
import RemoveButton from '../Generic/RemoveButton'
import DefaultSpinner from '../Generic/Spinner'

// Album card: square cover photo (1:1, zooms and darkens on hover like the news cards),
// name in dark green (h6), date, and Edit / Remove for admins. The whole card links to the album.
const PhotoAlbumCover = ({ photoAlbum }) => {
  const id = photoAlbum.id
  const queryCache = useQueryCache()
  const { t, i18n } = useTranslation('generic')
  const lang = i18n.language
  const { data: photos } = useQuery(['photos', id], getPhotos)
  const [isImageLoaded, setIsImageLoaded] = useState(false)

  const cover = photos && photos[0] && (photos[0].thumbnail_file?.path || photos[0].file?.path)
  const name = lang.startsWith('nl') ? (photoAlbum.name_nl || photoAlbum.name_en) : (photoAlbum.name_en || photoAlbum.name_nl)
  const albumDate = photoAlbum.event_date || photoAlbum.created_at

  // Removing: spinner in the Remove button and the card greyed out until the list reloads
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)
  const onClickRemove = () => {
    setDeleting(true)
    setDeleteError(false)
    removePhotoAlbum(id)
      .then(() => queryCache.invalidateQueries('photoalbums')) // the card disappears
      .catch(() => {
        setDeleting(false)
        setDeleteError(true)
      })
  }

  return (
    <Card className={`album-card h-100${deleting ? ' album-card--deleting' : ''}`} aria-busy={deleting}>
      {/* Square cover; light green glow until the photo has loaded */}
      <Link to={`/photoalbums/${id}`} className='card-link' tabIndex={-1} aria-hidden='true'>
        <div className={`embed-responsive embed-responsive-1by1 album-card__cover${cover && !isImageLoaded ? ' is-loading' : ''}`}>
          <img
            src={cover || placeholder}
            alt=''
            className='embed-responsive-item'
            onLoad={() => setIsImageLoaded(true)}
            onError={() => setIsImageLoaded(true)}
          />
        </div>
      </Link>

      <Card.Body className='d-flex flex-column'>
        <h6 className='dark-green mb-1'>
          <Link to={`/photoalbums/${id}`} className='stretched-link text-reset text-decoration-none'>{name}</Link>
          {photoAlbum.url && <BsBoxArrowUpRight className='ml-2' size='0.8em' title={t('photoAlbumPage:openAlbum')} />}
        </h6>
        {albumDate && <p className='mb-0'>{format(albumDate, 'PPP', lang)}</p>}

        {/* Admins: above the card's stretched link, so the buttons can be clicked */}
        <div className='album-card__actions mt-auto pt-2'>
          <Can I='edit' this={subject('Photoalbum', photoAlbum)}>
            <Button size='sm' variant='warning' className='mr-2' as={Link} to={`/photoalbums/${id}/edit`}>
              {t('edit')}
            </Button>
          </Can>
          <Can I='delete' this={subject('Photoalbum', photoAlbum)}>
            <RemoveButton size='sm' onRemove={onClickRemove} disabled={deleting}>
              {deleting ? <DefaultSpinner inline size='sm' /> : t('remove')}
            </RemoveButton>
          </Can>
        </div>
        {deleteError && <p className='text-danger small mb-0 mt-2'>{t('photoAlbumPage:deleteFailed')}</p>}
      </Card.Body>
    </Card>
  )
}

export default PhotoAlbumCover
