import React, { useState, useContext, useEffect } from 'react'
import { Button, Col, Row, Image, Form } from 'react-bootstrap'
import { format } from '../../utils/date-format'
import { useQuery, useQueryCache } from 'react-query'

import {
  approveNewsItem,
  createNewsItemComment,
  getUnapprovedNewsItem,
  getNewsItem,
  getNewsItemComments,
  removeNewsItem,
  removeNewsItemComment
} from './queries'

import DefaultSpinner from '../Generic/Spinner'
import { PageSkeleton } from '../Generic/Skeletons'
import AdminCard from '../Generic/AdminCard'
import { Can } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import { Link, useHistory } from 'react-router-dom'
import Markdown from '../Generic/Markdown'
import { subject } from '@casl/ability'
import { authContext } from '../../utils/AuthContext'
import RemoveButton from '../Generic/RemoveButton'
import { getNewsItems } from '../HomePage/queries'
import { sortNewsItems, newsListLinkFor } from './newsUtils'

/* ---------------- COMMENTS ---------------- */

const NewsItemComments = ({ newsItemId }) => {
  const { isLoading, data: comments } = useQuery(
    ['comments', newsItemId],
    getNewsItemComments
  )

  return (
    <div>
      {comments?.map(comment => (
        <Comment key={comment.id} comment={comment} />
      ))}

      <Can I="create" a="Comment">
        {!isLoading && <NewComment newsItemId={newsItemId} />}
      </Can>
    </div>
  )
}

/* ---------------- NEW COMMENT ---------------- */

const NewComment = ({ newsItemId }) => {
  const { user } = useContext(authContext)
  const [loading, setLoading] = useState(false)
  const [text, setText] = useState('')
  const { t } = useTranslation('generic')
  const queryCache = useQueryCache()

  const createComment = () => {
    setLoading(true)

    const comment = {
      newsitem_id: newsItemId,
      content: text
    }

    createNewsItemComment(newsItemId, comment)
      .then(() => {
        queryCache.invalidateQueries(['comments', newsItemId])
        setText('')
      })
      .finally(() => setLoading(false))
  }

  return (
    <Row style={{ borderTop: '1px solid #eee', paddingTop: 10 }}>
      <Col md={2} className="text-center">
        {user && (
          <>
            <Image src={user.avatar_file?.path} roundedCircle />
            <h5>{user.name}</h5>
          </>
        )}
      </Col>

      <Col md={8}>
        <Form.Control
          as="textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('comment')}
        />
      </Col>

      <Col md={2}>
        <Button variant="success" onClick={createComment} disabled={loading}>
          {loading ? <DefaultSpinner inline /> : t('send')}
        </Button>
      </Col>
    </Row>
  )
}

/* ---------------- COMMENT ---------------- */

const Comment = ({ comment }) => {
  const { t } = useTranslation('generic')
  const queryCache = useQueryCache()

  const onClickRemove = () => {
    removeNewsItemComment(comment.id).then(() => {
      queryCache.invalidateQueries(['comments', comment.newsitem_id])
    })
  }

  return (
    <Row style={{ borderTop: '1px solid #eee', paddingTop: 10 }}>
      <Col md={2} className="text-center">
        {comment.user && (
          <>
            <Image src={comment.user.avatar_file?.path} roundedCircle />
            <h5>{comment.user.name}</h5>
          </>
        )}
      </Col>

      <Col md={8}>
        {comment.content}
      </Col>

      <Col md={2}>
        <Can I="destroy" this={subject('Comment', comment)}>
          <RemoveButton variant="danger" onRemove={onClickRemove}>
            {t('remove')}
          </RemoveButton>
        </Can>
      </Col>
    </Row>
  )
}

/* ---------------- NEWS ITEM  ---------------- */

function NewsItem(props) {
  const { t, i18n } = useTranslation('generic')
  const history = useHistory()
  const queryCache = useQueryCache()

  const id = parseInt(props.match.params.id)
  const isUnapproved = props.match.url.includes('unapproved')

  const fetcher = isUnapproved ? getUnapprovedNewsItem : getNewsItem

  const { isLoading, isError, data, error } = useQuery(
    ['newsitems', id],
    fetcher
  )

  // Full news list (same query/cache as the overview), for previous/next and "Back to all news"
  const { data: allNews } = useQuery('newsitems', getNewsItems)

  // Start at the top when going to another article via previous/next
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  if (isLoading) return <PageSkeleton withImage withMeta />
  if (isError) return <div>Error: {error.message}</div>
  if (!data) return null

  const item = data

  const isDutch = i18n.language.startsWith('nl')
  const getLocalized = (nl, en) => (isDutch ? nl : (en || nl))

  const title = getLocalized(item.title_nl, item.title_en)
  const news = getLocalized(item.content_nl, item.content_en)

  // Position of this article in the overview (newest first).
  // "Previous" = the newer item above it in the list, "Next" = the older item below it.
  const sortedNews = sortNewsItems(allNews || [])
  const index = sortedNews.findIndex(n => n.id === item.id)
  const previousItem = index > 0 ? sortedNews[index - 1] : null
  const nextItem = index >= 0 && index < sortedNews.length - 1 ? sortedNews[index + 1] : null
  const backToListLink = newsListLinkFor(sortedNews, item)

  const onClickRemove = () => {
    removeNewsItem(id).then(() => {
      history.goBack()
    })
  }

  const onClickApprove = () => {
    approveNewsItem(id).then(() => {
      queryCache.invalidateQueries(['newsitems'])
      history.push('/admin/approve-news')
    })
  }

  return (
    <>
      <Row>
        {/* Left column: back to the overview, at the position of this article */}
        <Col md={2} className='text-center'>
          <Button variant='outline-primary' size='sm' className='mt-4 mb-3' as={Link} to={backToListLink} aria-label={t('newsItemPage:backToNews')}>
            &lt;&lt;&lt; {t('generic:back')}
          </Button>
        </Col>

        <Col md={8} className='bg-white px-0'>
          <img src={item.photo_file?.path} alt={title} className='d-block' style={{ maxWidth: '100%' }} />
          <div className='kronos-header'>
            <h1>{title}</h1>
          </div>
          <div className='page-content'>
            {/* Previous / next article */}
            {(previousItem || nextItem) && (
              <div className='d-flex justify-content-between mb-3'>
                {previousItem
                  ? <Link to={`/newsitems/${previousItem.id}`}>&lt;&lt;&lt; {t('newsItemPage:previousItem')}</Link>
                  : <span />}
                {nextItem
                  ? <Link to={`/newsitems/${nextItem.id}`}>{t('newsItemPage:nextItem')} &gt;&gt;&gt;</Link>
                  : <span />}
              </div>
            )}

            <h6 className='green'>
              {format(item.created_at, 'PPP p', i18n.language)} |{' '}
              {item.creator?.name || 'Unknown'}
            </h6>
            <Markdown>{news}</Markdown>

            <Can I="read" a="Comment">
              <NewsItemComments newsItemId={item.id} />
            </Can>
          </div>
        </Col>

        <Col md={2}>
          {/* Only shown to people who may edit news items */}
          <Can I="update" a="Newsitem">
            <AdminCard>
              {!item.approved && (
                <Can I="manage" subject="all">
                  <Button size='sm' variant="success" block onClick={onClickApprove}>
                    {t('approve')}
                  </Button>
                </Can>
              )}
              <Button size='sm' variant="warning" block as={Link} to={`/newsitems/${id}/edit`}>
                {t('edit')}
              </Button>
              <Can I="destroy" a="Newsitem">
                <RemoveButton size='sm' variant="danger" block onRemove={onClickRemove}>
                  {t('remove')}
                </RemoveButton>
              </Can>
            </AdminCard>
          </Can>
        </Col>
      </Row>

      <Row>
        <Col md={8}>
          
          
        </Col>
      </Row>
    </>
  )
}

export default NewsItem