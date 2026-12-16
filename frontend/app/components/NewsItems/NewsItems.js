import React, { useEffect } from 'react'
import { getNewsItems } from '../HomePage/queries'
import { useQuery } from 'react-query'
import { useTranslation } from 'react-i18next'
import { Button, Col, Row, Form, Card, ListGroup } from 'react-bootstrap'
import { Link, useHistory, useLocation } from 'react-router-dom'
import { BsPlusLg } from 'react-icons/bs'
import { NewsCardSkeleton } from '../Generic/Skeletons'
import { Can, ability } from '../../utils/auth-helper'
import { getUnapprovedNewsItems } from '../Admin/queries'
import NewsCard from '../HomePage/ShortNewsItem' // same card as on the homepage
import { NEWS_STEP, sortNewsItems, newsYear, saveListSearch } from './newsUtils'

// Admins: card at the side with the news items waiting for approval (links to the articles).
// Hidden when there is nothing to approve.
const ApproveNewsCard = () => {
  const { t } = useTranslation('admin')
  const { data: unapproved = [] } = useQuery('unapproved-newsitems', getUnapprovedNewsItems)
  if (unapproved.length === 0) return null
  return (
    // Same style as the Settings card (AdminCard)
    <Card className='mt-3 mb-5'>
      <Card.Header><h6 className='mb-0'>{t('approveNewsShort')}</h6></Card.Header>
      <ListGroup variant='flush'>
        {unapproved.map(item => (
          <ListGroup.Item key={item.id} action as={Link} to={`/newsitems/unapproved/${item.id}`}>
            {item.title_nl || item.title_en}
          </ListGroup.Item>
        ))}
      </ListGroup>
    </Card>
  )
}

const NewsItems = () => {
  const { isLoading, data } = useQuery('newsitems', getNewsItems)
  const { t } = useTranslation('newsItemPage')
  const history = useHistory()
  const location = useLocation()

  // Filter and number of shown items live in the URL (?year=2025&show=24),
  // so the back button, refreshing and sharing a link keep the same list.
  const params = new URLSearchParams(location.search)
  const year = params.get('year') || ''
  const show = parseInt(params.get('show')) || NEWS_STEP

  const setParams = (newYear, newShow) => {
    const p = new URLSearchParams()
    if (newYear) p.set('year', newYear)
    if (newShow > NEWS_STEP) p.set('show', newShow)
    const query = p.toString()
    history.replace(`/newsitems${query ? `?${query}` : ''}`)
  }

  // Remember the list state for "Back to all news" on the article page
  useEffect(() => {
    saveListSearch(location.search)
  }, [location.search])

  // Coming back from an article (#news-123): scroll that card into view
  useEffect(() => {
    if (data && location.hash) {
      const el = document.getElementById(location.hash.slice(1))
      if (el) el.scrollIntoView({ block: 'center' })
    }
  }, [data, location.hash])

  const allItems = sortNewsItems(data || [])

  // Stats for the dropdown: number of items per year, newest year first
  const countsPerYear = allItems.reduce((counts, item) => {
    const y = newsYear(item)
    counts[y] = (counts[y] || 0) + 1
    return counts
  }, {})
  const years = Object.keys(countsPerYear).sort((a, b) => b - a)

  const filtered = year ? allItems.filter(item => String(newsYear(item)) === year) : allItems
  const visible = filtered.slice(0, show)

  // When a year is selected: the next older year that has news (years are sorted newest first)
  const olderYear = year ? years.find(y => Number(y) < Number(year)) : null

  // Switch the filter to the older year and start at the top of the page
  const continueToOlderYear = () => {
    setParams(olderYear, NEWS_STEP)
    window.scrollTo(0, 0)
  }

  return (
    <Row>
      <Col md={2} />
      <Col md={8}>
        {/* Title with the "add new article" button on the right */}
        <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-2'>
          <h1 className='m-0 mr-3'>{t('news')}</h1>
          <Can I='create' a='Newsitem'>
            <Button size='sm' variant='warning' className='my-2' as={Link} to='/newsitems/new'>
              <BsPlusLg />{' '}{t('homepage:addNewsItem')}
            </Button>
          </Can>
        </div>

        {/* Filters (more can be added here later) */}
        <h6>{t('filterOptions')}</h6>
        <Form.Group controlId='newsYearFilter'>
          <Form.Control
            as='select'
            value={year}
            onChange={e => setParams(e.target.value, NEWS_STEP)}
            disabled={isLoading}
          >
            <option value=''>{t('allYears')} ({allItems.length})</option>
            {years.map(y => (
              <option key={y} value={y}>{y} ({countsPerYear[y]})</option>
            ))}
          </Form.Control>
        </Form.Group>

        {/* While loading: placeholder cards in the shape of the news cards */}
        {isLoading && <NewsCardSkeleton count={4} />}

        {/* News cards, same as on the homepage. The id is used to scroll back to an article. */}
        {visible.map(item => (
          <div key={item.id} id={`news-${item.id}`}>
            <NewsCard item={item} />
          </div>
        ))}

        {/* Load more + how many are shown */}
        {!isLoading && (
          <div className='text-center mb-5'>
            <p className='text-muted'>
              {t('showingCount', { shown: visible.length, total: filtered.length })}
            </p>
            {visible.length < filtered.length
              ? (
                <Button variant='primary' onClick={() => setParams(year, show + NEWS_STEP)}>
                  {t('loadMore')}
                </Button>
                )
              : olderYear && (
                // Year finished: continue with the next older year
                <Button variant='primary' onClick={continueToOlderYear}>
                  {t('continueToYear', { year: olderYear, count: countsPerYear[olderYear] })} &gt;&gt;&gt;
                </Button>
              )}
          </div>
        )}
      </Col>

      {/* Admins: news waiting for approval */}
      <Col md={2}>
        {ability.can('manage', 'all') && <ApproveNewsCard />}
      </Col>
    </Row>
  )
}

export default NewsItems
