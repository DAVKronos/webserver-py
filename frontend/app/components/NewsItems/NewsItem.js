import React, { useState, useContext, useEffect } from 'react'
import { Button, Col, Row, Image, Form } from 'react-bootstrap'
import missingAvatar from '../../images/avatar-missing.png'
import NewsImage from './NewsImage'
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
import { Can, ability } from '../../utils/auth-helper'
import { useTranslation } from 'react-i18next'
import { Link, useHistory } from 'react-router-dom'
import Markdown from '../Generic/Markdown'
import { subject } from '@casl/ability'
import { authContext } from '../../utils/AuthContext'
import RemoveButton from '../Generic/RemoveButton'
import { getNewsItems } from '../HomePage/queries'
import { sortNewsItems, newsListLinkFor } from './newsUtils'

/* ---------------- COMMENTS ---------------- */
// Permission names: the rest of the site uses 'view' / 'delete' (from /auth/permissions),
// this page used 'read' / 'destroy'. Accept both, so regular members (who don't have
// 'manage all' like admins) also see the comments.
const canViewComments = () => ability.can('view', 'Comment') || ability.can('read', 'Comment')
const canDeleteComment = (comment) =>
  ability.can('delete', subject('Comment', comment)) || ability.can('destroy', subject('Comment', comment))
// Chat style: profile photo with name on the left, comment in an Old Green bubble
// with a small tail towards the photo. Newest first; the form for a new comment on top.
// Styling: NewsItems/Comments.scss

// Profile photo (circle) with the name underneath
const CommentAuthor = ({ user }) => (
  <div className='comment-author'>
    <Image src={user?.avatar_file?.path || missingAvatar} alt='' roundedCircle className='comment-avatar' />
    <h6 className='small mt-1 mb-0 text-break'>{user?.name}</h6>
  </div>
)

const NewsItemComments = ({ newsItemId }) => {
  const { t } = useTranslation('generic')
  const { isLoading, data: comments } = useQuery(
    ['comments', newsItemId],
    getNewsItemComments
  )
  // Newest comment on top
  const sorted = [...(comments || [])].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  return (
    <section className='comments'>
      <hr className='my-4' />
      <h6>{t('commentSection')}{!isLoading && ` (${sorted.length})`}</h6>

      <Can I="create" a="Comment">
        {!isLoading && <NewComment newsItemId={newsItemId} />}
      </Can>

      {isLoading && <DefaultSpinner inline />}
      {sorted.map(comment => (
        <Comment key={comment.id} comment={comment} />
      ))}
    </section>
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
    if (!text.trim()) return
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
    <div className='comment d-flex align-items-start'>
      <CommentAuthor user={user} />
      {/* Text field with the send button underneath, right aligned */}
      <div className='comment-body d-flex flex-column'>
        <Form.Control
          as='textarea'
          rows={2}
          className='comment-input'
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('comment')}
          aria-label={t('comment')}
        />
        <Button variant='primary' className='align-self-end mt-2' onClick={createComment} disabled={loading || !text.trim()}>
          {loading ? <DefaultSpinner inline size='sm' /> : t('send')}
        </Button>
      </div>
    </div>
  )
}

/* ---------------- COMMENT ---------------- */

const Comment = ({ comment }) => {
  const { t, i18n } = useTranslation('generic')
  const queryCache = useQueryCache()

  const onClickRemove = () => {
    removeNewsItemComment(comment.id).then(() => {
      queryCache.invalidateQueries(['comments', comment.newsitem_id])
    })
  }

  return (
    <div className='comment d-flex align-items-start'>
      <CommentAuthor user={comment.user} />
      {/* Bubble with the remove button underneath, right aligned */}
      <div className='comment-body d-flex flex-column align-items-start'>
        <div className='comment-bubble'>
          <div className='comment-text'>{comment.content}</div>
          {comment.created_at && (
            <div className='comment-time'>{format(comment.created_at, 'PPP p', i18n.language)}</div>
          )}
        </div>
        {/* Admins: remove the comment */}
        {canDeleteComment(comment) && (
          <RemoveButton size='sm' className='align-self-end mt-2' onRemove={onClickRemove}>
            {t('remove')}
          </RemoveButton>
        )}
      </div>
    </div>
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
  // Unapproved article (opened from Admin > Approve news items): back to that list
  const backToListLink = isUnapproved ? '/admin/approve-news' : newsListLinkFor(sortedNews, item)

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
          <Button variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' as={Link} to={backToListLink} aria-label={t('newsItemPage:backToNews')}>
            &lt;&lt;&lt; {t('generic:back')}
          </Button>
        </Col>

        <Col md={8} className='bg-white px-0'>
          <NewsImage src={item.photo_file?.path} title={title} />
          <div className='kronos-header news-item-header'>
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

            {canViewComments() && <NewsItemComments newsItemId={item.id} />}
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