import React, { useEffect } from 'react'
import { Button, Row, Col, Form, Card } from 'react-bootstrap'
import { BsPlusLg } from 'react-icons/bs'
import PhotoAlbumCover from './PhotoAlbumCover'
import { useQuery } from 'react-query'
import { getPhotoAlbums, albumYear } from './queries'
import { Link, useHistory, useLocation } from 'react-router-dom'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'

// Albums shown at first and added per "Load more" click (3 rows of 4)
const ALBUM_STEP = 12
// Remembers the overview's filter (?year=&show=) for the back button on an album page
export const ALBUM_LIST_KEY = 'photoAlbumsListSearch'

// Photo albums overview: newest first, filter per year, "Load more".
// Year and number shown live in the web address (?year=2025&show=24), like the news page.
// While loading: cards in the shape of the album cards (square cover, name, date)
const AlbumCardSkeleton = () => (
  <Card className='album-card h-100 placeholder-glow' aria-hidden='true'>
    <div className='embed-responsive embed-responsive-1by1'>
      <span className='embed-responsive-item placeholder rounded-0' />
    </div>
    <Card.Body>
      <span className='placeholder d-block w-75 mb-2' style={{ height: '1.1rem' }} />
      <span className='placeholder d-block w-50' />
    </Card.Body>
  </Card>
)

function PhotoAlbums () {
  const { isLoading, data } = useQuery('photoalbums', getPhotoAlbums)
  const { t } = useTranslation('photoAlbumPage')
  const history = useHistory()
  const location = useLocation()

  const params = new URLSearchParams(location.search)
  const year = params.get('year') || ''
  const show = Math.max(ALBUM_STEP, parseInt(params.get('show'), 10) || ALBUM_STEP)

  const setParams = (newYear, newShow) => {
    const p = new URLSearchParams()
    if (newYear) p.set('year', newYear)
    if (newShow > ALBUM_STEP) p.set('show', newShow)
    const query = p.toString()
    history.replace(`/photoalbums${query ? `?${query}` : ''}`)
  }

  // Remember the list state for the album page's back button
  useEffect(() => {
    try { window.sessionStorage.setItem(ALBUM_LIST_KEY, location.search) } catch (e) { /* storage unavailable: ignore */ }
  }, [location.search])

  // Coming back from an album (#album-123): scroll that card into view
  useEffect(() => {
    if (data && location.hash) {
      const element = document.getElementById(location.hash.slice(1))
      if (element) element.scrollIntoView({ block: 'center' })
    }
  }, [data, location.hash])

  const albums = data || []

  // Number of albums per year for the dropdown, newest year first
  const countsPerYear = albums.reduce((counts, album) => {
    const y = albumYear(album)
    if (y) counts[y] = (counts[y] || 0) + 1
    return counts
  }, {})
  const years = Object.keys(countsPerYear).sort((a, b) => b - a)

  const filtered = year ? albums.filter(album => String(albumYear(album)) === year) : albums
  const visible = filtered.slice(0, show)

  return (
    <>
      {/* Title with the yellow "add album" button on the right */}
      <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-2'>
        <h1 className='m-0 mr-3'>{t('header')}</h1>
        <Can I='create' a='Photoalbum'>
          <Button size='sm' variant='warning' className='my-2' as={Link} to='/photoalbums/new'>
            <BsPlusLg /> {t('generic:addModel', { model: t('models:modelNames.photoAlbum') })}
          </Button>
        </Can>
      </div>

      {/* Filter per year, like the news page */}
      <h6>{t('newsItemPage:filterOptions')}</h6>
      <Form.Group controlId='photoAlbumYearFilter'>
        <Form.Control
          as='select'
          className='w-auto'
          value={year}
          onChange={e => setParams(e.target.value, ALBUM_STEP)}
          disabled={isLoading}
        >
          <option value=''>{t('allAlbums')} ({albums.length})</option>
          {years.map(y => (
            <option key={y} value={y}>{y} ({countsPerYear[y]})</option>
          ))}
        </Form.Control>
      </Form.Group>

      {/* Loading: 8 placeholder cards (two rows on desktop) */}
      {isLoading && (
        <Row>
          {[...Array(8)].map((_, i) => (
            <Col key={i} sm={6} md={3} className='mb-4'>
              <AlbumCardSkeleton />
            </Col>
          ))}
        </Row>
      )}

      {/* Album cards, 4 per row (2 on tablets, 1 on phones). The id is used to scroll back to an album. */}
      <Row>
        {visible.map(album => (
          <Col key={album.id} id={`album-${album.id}`} sm={6} md={3} className='mb-4'>
            <PhotoAlbumCover photoAlbum={album} />
          </Col>
        ))}
      </Row>

      {/* Load more + how many are shown */}
      {!isLoading && (
        <div className='text-center mb-5'>
          <p className='text-muted'>{t('albumsShown', { shown: visible.length, total: filtered.length })}</p>
          {visible.length < filtered.length && (
            <Button variant='primary' onClick={() => setParams(year, show + ALBUM_STEP)}>
              {t('loadMore')}
            </Button>
          )}
        </div>
      )}
    </>
  )
}

export default PhotoAlbums
