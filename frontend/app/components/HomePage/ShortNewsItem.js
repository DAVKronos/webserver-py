import React from 'react'
import { Link } from 'react-router-dom'
import { Row, Col, Image, Card } from 'react-bootstrap'
import { format } from '../../utils/date-format.js'
import { useTranslation } from 'react-i18next'
import ReactMarkdown from 'react-markdown'
import { BsFillChatTextFill } from 'react-icons/bs'
import MultiLanguageText from '../Generic/MultiLanguageText'
import NewsImage from '../NewsItems/NewsImage'

// Plain text for the preview: no tables, images, embeds or HTML; links and headings keep only their text.
// (Bold and italic stay: the preview is still rendered as markdown.)
const toPreviewText = (markdown) => (markdown || '')
  .replace(/<[^>]*>/g, ' ') // HTML tags and embeds (<br>, <img>, <iframe>, ...)
  .split('\n')
  .filter(line => !/^\s*\|.*\|\s*$/.test(line)) // table rows and the |---|---| line
  .join('\n')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // images ![alt](url)
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links [text](url) -> text
  .replace(/^\s{0,3}#{1,6}\s+/gm, '') // heading marks
  .replace(/^\s{0,3}>\s?/gm, '') // quote marks

const ShortNewsItem = ({ item }) => {
  const { t, i18n } = useTranslation('homepage')
  // Preview: max. PREVIEW_LENGTH characters, cut at a whole word, with ... behind it
  const PREVIEW_LENGTH = 500
  const renderNews = (news) => {
    const text = toPreviewText(news).replace(/\s+/g, ' ').trim()
    let preview = text
    if (text.length > PREVIEW_LENGTH) {
      const lastSpace = text.lastIndexOf(' ', PREVIEW_LENGTH)
      preview = text.slice(0, lastSpace > 0 ? lastSpace : PREVIEW_LENGTH) + '...'
    }
    return <ReactMarkdown>{preview}</ReactMarkdown>
  }
  // " | (speech bubble) 3": counted from the comments the server sends along with the news item
  // (or comment_count, if the server ever sends just the number)
  const numberOfComments = Number.isInteger(item.comment_count)
    ? item.comment_count
    : (Array.isArray(item.comments) ? item.comments.length : null)
  let commentCount = null
  if (numberOfComments !== null) {
    commentCount = <> | <BsFillChatTextFill className='ml-1' style={{ verticalAlign: '-0.1em' }} aria-label={t('comments')} /> {numberOfComments}</>
  }

  return (
    <Card className='mb-5'>
      {/* Image + header together form one link to the article */}
      <Link to={`/newsitems/${item.id}`} className='card-link d-block text-decoration-none'>
        <NewsImage src={item.photo_file?.path} title={i18n.language.startsWith('nl') ? (item.title_nl || item.title_en) : (item.title_en || item.title_nl)} />
        <Card.Header className='kronos-header'>
          <h1><MultiLanguageText nl={item.title_nl} en={item.title_en} /></h1>
        </Card.Header>
      </Link>
      <Card.Body>
        <h6 className='green'>{format(item.created_at, 'PPP p', i18n.language)} | {item.creator?.name || 'Unknown'}{commentCount}</h6>
        <MultiLanguageText nl={item.content_nl} en={item.content_en} renderFunction={renderNews} />
        <div className='text-right'>
          <Link to={`/newsitems/${item.id}`} className='btn btn-primary stretched-link'>{t('readMore')}</Link>
        </div>
      </Card.Body>
    </Card>
  )
}

export default ShortNewsItem
