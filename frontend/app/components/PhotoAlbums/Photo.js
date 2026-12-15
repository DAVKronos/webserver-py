import React, { useEffect, useState } from 'react'
import { Button, Row, Col } from 'react-bootstrap'
import { Link, useHistory } from 'react-router-dom'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import { subject } from '@casl/ability'
import { BsChevronLeft, BsChevronRight, BsXLg } from 'react-icons/bs'
import { PHOTO_STEP } from './PhotoAlbum'
import { getPhotoAlbum, getPhotos, getPhoto, deletePhoto } from './queries'
import { Can } from '../../utils/auth-helper'
import RemoveButton from '../Generic/RemoveButton'

// One photo, large. Top: back to the album | "3 / 48" | Delete (admins).
// Previous / next: round chevron buttons on the sides of the photo, or the arrow keys.
// Styling: PhotoAlbum.scss (.photo-viewer)
// While the album and its photo list load (e.g. after a refresh): the same layout as the page,
// with placeholder bars for the back button, album name and number, and a glowing photo area
const PhotoPageSkeleton = () => (
  <div className='mb-5 placeholder-glow min-vh-100' aria-hidden='true'>
    <Row className='align-items-center mt-4'>
      <Col md={3} className='d-none d-md-block'>
        <span className='placeholder' style={{ width: '5.5rem', height: '31px', borderRadius: '50rem' }} />
      </Col>
      <Col xs={12} md={6} className='text-center'>
        <span className='placeholder w-50' style={{ height: '2.2rem' }} />
      </Col>
      <Col md={3} className='d-none d-md-block' />
    </Row>
    <Row className='mt-2 mb-4'>
      <Col className='text-center'>
        <span className='placeholder' style={{ width: '3.5rem' }} />
      </Col>
    </Row>
    <div className='photo-viewer is-loading' />
  </div>
)

function Photo (props) {
  const { album_id: albumId } = props.match.params
  const photoId = parseInt(props.match.params.photo_id, 10)
  const { t, i18n } = useTranslation('photoAlbumPage')
  const history = useHistory()
  const queryCache = useQueryCache()

  const { isLoading: albumLoading, data: photoAlbum } = useQuery(['photoalbums', parseInt(albumId, 10)], getPhotoAlbum)
  const { isLoading: photosLoading, data: photos } = useQuery(['photos', parseInt(albumId, 10)], getPhotos)
  // The full-size photo comes from its own request; while it loads, the page already shows the
  // photo's thumbnail from the album list. Kept for 5 minutes, so going back and forth is instant.
  const PHOTO_STALE_TIME = 5 * 60 * 1000
  const albumIdNumber = parseInt(albumId, 10)
  const { data: fetchedPhoto } = useQuery(['photo', albumIdNumber, photoId], getPhoto, { staleTime: PHOTO_STALE_TIME })

  const photoIndex = photos ? photos.findIndex(item => item.id === photoId) : -1
  const prevPhoto = photoIndex > 0 ? photos[photoIndex - 1] : null
  const nextPhoto = photos && photoIndex >= 0 && photoIndex < photos.length - 1 ? photos[photoIndex + 1] : null
  const photoLink = (p) => `/photoalbums/${albumId}/${p.id}`

  // Image sources: thumbnail (small, from the list, usually already cached) and the full-size file
  const listPhoto = photoIndex >= 0 ? photos[photoIndex] : null
  const thumbSrc = listPhoto?.thumbnail_file?.path || fetchedPhoto?.thumbnail_file?.path || null
  const fullSrc = fetchedPhoto?.file?.path || listPhoto?.file?.path || null

  // Full-size photo loaded? Until then: the thumbnail as preview, with a light green glow
  const [loadedSrc, setLoadedSrc] = useState(null)
  const isLoaded = Boolean(fullSrc) && loadedSrc === fullSrc

  // Like the agenda: load the previous and next photo in the background (data + image file),
  // so browsing through the album is instant
  const prevId = prevPhoto?.id
  const nextId = nextPhoto?.id
  useEffect(() => {
    [prevId, nextId].filter(Boolean).forEach(id => {
      queryCache.prefetchQuery(['photo', albumIdNumber, id], getPhoto, { staleTime: PHOTO_STALE_TIME })
        .then(() => {
          const data = queryCache.getQueryData(['photo', albumIdNumber, id])
          if (data?.file?.path) {
            const image = new window.Image()
            image.src = data.file.path // the browser keeps it in its cache
          }
        })
        .catch(() => {})
    })
  }, [prevId, nextId, albumIdNumber])

  // Full-size view (click on the photo): black background, close with the cross or Esc
  const [fullSize, setFullSize] = useState(false)
  // Full-size view: a chevron only shows while the mouse is within ~100px of its side of the screen
  const EDGE_ZONE = 120 // px from the screen edge (chevron at 1rem + its own width, plus room around it)
  const [nearEdge, setNearEdge] = useState(null) // 'prev' | 'next' | null
  const onLightboxMouseMove = (e) => {
    if (e.clientX <= EDGE_ZONE) setNearEdge('prev')
    else if (e.clientX >= window.innerWidth - EDGE_ZONE) setNearEdge('next')
    else setNearEdge(null)
  }
  useEffect(() => {
    if (!fullSize) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden' // no page scrolling behind the full-size view
    return () => { document.body.style.overflow = previousOverflow }
  }, [fullSize])

  // Keys: arrows = previous / next photo (also in the full-size view), Esc = close the full-size view
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest && e.target.closest('input, textarea')) return
      if (e.key === 'Escape' && fullSize) setFullSize(false)
      if (e.key === 'ArrowLeft' && prevPhoto) history.replace(photoLink(prevPhoto))
      if (e.key === 'ArrowRight' && nextPhoto) history.replace(photoLink(nextPhoto))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (albumLoading || photosLoading) return <PhotoPageSkeleton />
  if (!photoAlbum || !photos) return null
  if (photoIndex < 0) return <p className='mt-4 text-muted'>{t('photoNotFound')}</p>

  const photo = fetchedPhoto || listPhoto

  const lang = i18n.language
  const albumName = lang.startsWith('nl') ? (photoAlbum.name_nl || photoAlbum.name_en) : (photoAlbum.name_en || photoAlbum.name_nl)
  // Back to the album with this photo loaded (?show=) and scrolled into view (#photo-)
  const backLink = `/photoalbums/${albumId}?show=${Math.ceil((photoIndex + 1) / PHOTO_STEP) * PHOTO_STEP}#photo-${photo.id}`

  // Delete, then go to the next photo (or the previous one, or back to the album)
  const onDelete = () => {
    const goTo = nextPhoto || prevPhoto
    deletePhoto(albumId, photo.id).then(() => {
      queryCache.invalidateQueries(['photos', parseInt(albumId, 10)])
      history.replace(goTo ? photoLink(goTo) : `/photoalbums/${albumId}`)
    })
  }

  // min-vh-100: the page is always at least one screen high, so the footer never flashes into view
  // while the next photo loads
  return (
    <div className='mb-5 min-vh-100'>
      {/* Same heading structure as the album page (PhotoAlbum.js), so the back button stays in place:
          Row 1: back | album name h2 | Delete photo   Row 2: photo number, centred
          Phones: title full width, Delete photo at the bottom of the page */}
      <Row className='align-items-center mt-4'>
        <Col md={3} className='d-none d-md-block'>
          <Button variant='outline-primary' className='d-none d-md-inline-block' size='sm' as={Link} to={backLink}>
            &lt;&lt;&lt; {t('generic:back')}
          </Button>
        </Col>
        <Col xs={12} md={6} className='text-center'>
          <h2 className='mb-0 text-break'>{albumName}</h2>
        </Col>
        <Col md={3} className='d-none d-md-block text-right'>
          <Can I='edit' this={subject('Photoalbum', photoAlbum)}>
            <RemoveButton size='sm' className='my-1' onRemove={onDelete}>{t('deletePhoto')}</RemoveButton>
          </Can>
        </Col>
      </Row>
      <Row className='mt-2 mb-4'>
        <Col className='text-center'>{photoIndex + 1} / {photos.length}</Col>
      </Row>

      {/* The photo, full width, with chevrons on the sides */}
      {/* Loading: the thumbnail (soft) as preview, or a light green glowing block when there is none */}
      <div className={`photo-viewer${!isLoaded && !thumbSrc ? ' is-loading' : ''}`}>
        <button type='button' className='photo-viewer__open' onClick={() => setFullSize(true)} aria-label={t('openFullSize')}>
          {/* Thumbnail as preview until the full-size photo has loaded (same shape, so nothing jumps) */}
          {!isLoaded && thumbSrc && <img src={thumbSrc} alt='' className='photo-viewer__img photo-viewer__img--preview' />}
          {fullSrc && (
            <img
              key={fullSrc}
              src={fullSrc}
              alt=''
              className={`photo-viewer__img${isLoaded ? '' : ' d-none'}`}
              onLoad={() => setLoadedSrc(fullSrc)}
              onError={() => setLoadedSrc(fullSrc)}
            />
          )}
        </button>
        {prevPhoto && (
          <Link to={photoLink(prevPhoto)} replace onClick={(e) => e.currentTarget.blur()} className='photo-viewer__nav photo-viewer__nav--prev' aria-label={t('generic:previous')}>
            <BsChevronLeft aria-hidden='true' />
          </Link>
        )}
        {nextPhoto && (
          <Link to={photoLink(nextPhoto)} replace onClick={(e) => e.currentTarget.blur()} className='photo-viewer__nav photo-viewer__nav--next' aria-label={t('generic:next')}>
            <BsChevronRight aria-hidden='true' />
          </Link>
        )}
      </div>

      {/* Full-size view: the photo as large as fits the screen, on black. Click the background,
          the cross or press Esc to close. */}
      {fullSize && (
        <div
          className='photo-lightbox' role='dialog' aria-modal='true' aria-label={albumName}
          onClick={() => setFullSize(false)}
          onMouseMove={onLightboxMouseMove}
          onMouseLeave={() => setNearEdge(null)}
        >
          <img
            src={fullSrc || thumbSrc} alt='' className='photo-lightbox__img'
            onClick={(e) => e.stopPropagation()}
          />
          {/* Previous / next: white outline chevrons at the screen edges, only shown when the mouse is near that edge */}
          {prevPhoto && (
            <Link
              to={photoLink(prevPhoto)} replace
              onClick={(e) => { e.stopPropagation(); e.currentTarget.blur() }}
              className={`photo-lightbox__nav photo-lightbox__nav--prev${nearEdge === 'prev' ? ' is-visible' : ''}`} aria-label={t('generic:previous')}
            >
              <BsChevronLeft aria-hidden='true' />
            </Link>
          )}
          {nextPhoto && (
            <Link
              to={photoLink(nextPhoto)} replace
              onClick={(e) => { e.stopPropagation(); e.currentTarget.blur() }}
              className={`photo-lightbox__nav photo-lightbox__nav--next${nearEdge === 'next' ? ' is-visible' : ''}`} aria-label={t('generic:next')}
            >
              <BsChevronRight aria-hidden='true' />
            </Link>
          )}
          <button type='button' className='photo-lightbox__close' onClick={() => setFullSize(false)} aria-label={t('closeFullSize')} autoFocus>
            <BsXLg aria-hidden='true' />
          </button>
        </div>
      )}

      {/* Phones: Delete photo at the bottom */}
      <Can I='edit' this={subject('Photoalbum', photoAlbum)}>
        <div className='d-md-none text-center mt-4'>
          <RemoveButton size='sm' onRemove={onDelete}>{t('deletePhoto')}</RemoveButton>
        </div>
      </Can>
    </div>
  )
}

export default Photo
