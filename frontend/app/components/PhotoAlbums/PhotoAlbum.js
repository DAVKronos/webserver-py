import React, { useState, useEffect } from 'react'
import { Link, useLocation, useHistory } from 'react-router-dom'
import { Alert, Button, Row, Col } from 'react-bootstrap'
import { BsBoxArrowUpRight } from 'react-icons/bs'
import { format } from '../../utils/date-format'
import { useQuery, useQueryCache } from 'react-query'
import { getPhotoAlbum, getPhotoAlbums, getPhotos, removePhotoAlbum } from './queries'
import { ALBUM_LIST_KEY } from './PhotoAlbums'
import { subject } from '@casl/ability'
import { Can } from '../../utils/auth-helper'
import RemoveButton from '../Generic/RemoveButton'
import DefaultSpinner from '../Generic/Spinner'
import { useTranslation } from 'react-i18next'

// Photos shown at first, and added per "Load more" click. Also used by Photo.js (back link).
export const PHOTO_STEP = 24

// One photo in the justified rows. Its width follows its own shape (width / height ratio):
// flex-grow = ratio and flex-basis = ratio x row height, so every photo in a row gets the same
// height and the row fills the full width. The row height depends on the screen width
// (--row-height in PhotoAlbum.scss). Until the photo has loaded we assume 3:2 (landscape).
const JustifiedPhoto = ({ photo, albumId }) => {
  const [ratio, setRatio] = useState(1.5)
  const onLoad = (e) => {
    const { naturalWidth, naturalHeight } = e.target
    if (naturalWidth && naturalHeight) setRatio(naturalWidth / naturalHeight)
  }
  return (
    <Link
      id={`photo-${photo.id}`}
      to={`/photoalbums/${albumId}/${photo.id}`}
      className='justified-photos__item'
      style={{ '--ratio': ratio }}
    >
      {/* padding-bottom keeps the photo's own shape while the row stretches */}
      <span className='justified-photos__frame' style={{ paddingBottom: `${100 / ratio}%` }}>
        <img src={photo.thumbnail_file?.path || photo.file?.path} alt='' loading='lazy' onLoad={onLoad} />
      </span>
    </Link>
  )
}

// While loading: the page's heading (back | name | buttons, then the date) as placeholder bars,
// and glowing blocks in the shape of the photo rows. At least one screen high (no footer flash).
const PhotoAlbumSkeleton = () => (
  <div className='placeholder-glow min-vh-100' aria-hidden='true'>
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
        <span className='placeholder' style={{ width: '8rem' }} />
      </Col>
    </Row>
    <div className='justified-photos'>
      {[1.5, 1.33, 0.75, 1.5, 1.5, 0.75, 1.33, 1.5, 1.33].map((ratio, i) => (
        <span key={i} className='justified-photos__item' style={{ '--ratio': ratio }}>
          <span className='justified-photos__frame placeholder d-block' style={{ paddingBottom: `${100 / ratio}%` }} />
        </span>
      ))}
    </div>
  </div>
)

const PhotoAlbum = (props) => {
  const id = parseInt(props.match.params.id)

  const { t, i18n } = useTranslation('photoAlbumPage')

  const { isLoading: albumLoading, isError, data: photoAlbum, error } = useQuery(['photoalbums', id], getPhotoAlbum)
  const { isLoading: photosLoading, data: photos } = useQuery(['photos', id], getPhotos)
  // All albums, in the same order as the overview, for the previous / next album links
  const { data: allAlbums = [] } = useQuery('photoalbums', getPhotoAlbums)

  // Number of photos shown lives in the web address (?show=48), so going back from a photo
  // (or refreshing) shows the same photos again
  const location = useLocation()
  const history = useHistory()
  const queryCache = useQueryCache()

  // Removing the album: spinner in the Remove button, other buttons disabled, error if it fails
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  const params = new URLSearchParams(location.search)
  const show = Math.max(PHOTO_STEP, parseInt(params.get('show'), 10) || PHOTO_STEP)
  const onLoadMore = () => {
    params.set('show', show + PHOTO_STEP)
    history.replace({ pathname: location.pathname, search: `?${params.toString()}` })
  }

  // Coming back from a photo (#photo-123): scroll that photo into view
  useEffect(() => {
    if (!photosLoading && location.hash) {
      const element = document.getElementById(location.hash.slice(1))
      if (element) element.scrollIntoView({ block: 'center' })
    }
  }, [photosLoading, location.hash])

  if (albumLoading || photosLoading) {
    return <PhotoAlbumSkeleton />
  }

  if (!photoAlbum) {
    return null
  }
  const lang = i18n.language
  const name = lang.startsWith('nl') ? (photoAlbum.name_nl || photoAlbum.name_en) : (photoAlbum.name_en || photoAlbum.name_nl)
  const albumDate = photoAlbum.event_date || photoAlbum.created_at
  const externalUrl = photoAlbum.url && (/^https?:\/\//.test(photoAlbum.url) ? photoAlbum.url : `http://${photoAlbum.url}`)

  const albumIndex = allAlbums.findIndex(album => album.id === id)
  const previousAlbum = albumIndex > 0 ? allAlbums[albumIndex - 1] : null
  const nextAlbum = albumIndex >= 0 && albumIndex < allAlbums.length - 1 ? allAlbums[albumIndex + 1] : null

  // Back to the overview with the same filter / number shown, at this album's card
  let listSearch = ''
  try { listSearch = window.sessionStorage.getItem(ALBUM_LIST_KEY) || '' } catch (e) { /* storage unavailable: ignore */ }
  const backLink = `/photoalbums${listSearch}#album-${id}`

  // One request: the server removes the photos, their files and the album.
  // When done: back to the album overview (with the same filter as before).
  const onRemoveAlbum = () => {
    setDeleting(true)
    setDeleteError(false)
    removePhotoAlbum(id)
      .then(() => {
        queryCache.invalidateQueries('photoalbums')
        history.push(`/photoalbums${listSearch}`)
      })
      .catch(() => {
        setDeleting(false)
        setDeleteError(true)
      })
  }

  // Remove button text, or a spinner while removing
  const removeLabel = deleting ? <DefaultSpinner inline size='sm' /> : t('generic:remove')

  return (
    <div className={deleting ? 'album-deleting' : undefined}>
      {deleteError && <Alert variant='danger' className='mt-3'>{t('deleteFailed')}</Alert>}
      <Can I='edit' this={subject('Photoalbum', photoAlbum)}>
        <div className='d-md-none text-right mt-3'>
          <Button size='sm' variant='warning' className='ml-2' as={Link} to={`/photoalbums/${id}/edit`}>{t('generic:edit')}</Button>
          <Can I='delete' this={subject('Photoalbum', photoAlbum)}>
            <RemoveButton size='sm' className='ml-2' onRemove={onRemoveAlbum} disabled={deleting}>{removeLabel}</RemoveButton>
          </Can>
        </div>
      </Can>
      <Row className='align-items-center mt-4'>
        <Col md={3} className='d-none d-md-block'>
          <Button variant='outline-primary' className='d-none d-md-inline-block' size='sm' as={Link} to={backLink}>
            &lt;&lt;&lt; {t('generic:back')}
          </Button>
        </Col>
        <Col xs={12} md={6} className='text-center'>
          <h2 className='mb-0 text-break'>{name}</h2>
        </Col>
        <Col md={3} className='d-none d-md-block text-right'>
          <Can I='edit' this={subject('Photoalbum', photoAlbum)}>
            <Button size='sm' variant='warning' className='ml-2 my-1' as={Link} to={`/photoalbums/${id}/edit`}>{t('generic:edit')}</Button>
          </Can>
          <Can I='delete' this={subject('Photoalbum', photoAlbum)}>
            <RemoveButton size='sm' className='ml-2 my-1' onRemove={onRemoveAlbum} disabled={deleting}>{removeLabel}</RemoveButton>
          </Can>
        </Col>
      </Row>

      <Row className='align-items-center mt-2 mb-4'>
        <Col md={3} className='d-none d-md-block'>
          {previousAlbum && <Link to={`/photoalbums/${previousAlbum.id}`}>&lt;&lt;&lt; {t('previousAlbum')}</Link>}
        </Col>
        <Col xs={12} md={6} className='text-center'>
          {albumDate && format(albumDate, 'PPP', lang)}
        </Col>
        <Col md={3} className='d-none d-md-block text-right'>
          {nextAlbum && <Link to={`/photoalbums/${nextAlbum.id}`}>{t('nextAlbum')} &gt;&gt;&gt;</Link>}
        </Col>
      </Row>

      {/* Photos (also) on another website */}
      {externalUrl && (
        <div className='text-center mb-4'>
          <Button variant='outline-primary' size='sm' href={externalUrl} target='_blank' rel='noopener noreferrer'>
            <BsBoxArrowUpRight className='mr-2' aria-hidden='true' />{t('openAlbum')}
          </Button>
        </div>
      )}

      {(!photos || photos.length === 0) && <p className='text-muted'>{t('noPhotos')}</p>}

      {/* Justified rows: equal height per row, no gaps, photos not cropped (styling: PhotoAlbum.scss) */}
      {photos && photos.length > 0 && (
        <div className='justified-photos'>
          {photos.slice(0, show).map(photo => (
            <JustifiedPhoto key={photo.id} photo={photo} albumId={id} />
          ))}
        </div>
      )}

      {/* Load more, with how many are shown */}
      {photos && photos.length > 0 && (
        <div className='text-center mt-4 mb-5'>
          <p className='small text-muted mb-2'>{t('photosShown', { shown: Math.min(show, photos.length), total: photos.length })}</p>
          {show < photos.length && (
            <Button variant='outline-primary' onClick={onLoadMore}>{t('loadMore')}</Button>
          )}
        </div>
      )}
    </div>
  )
}

export default PhotoAlbum
