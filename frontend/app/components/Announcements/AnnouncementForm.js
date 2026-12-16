import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col } from 'react-bootstrap'
import { useQuery } from 'react-query'
import { useTranslation } from 'react-i18next'
import { getPages } from '../Pages/queries'
import { getNewsItems } from '../NewsItems/queries'
import { sortNewsItems } from '../NewsItems/newsUtils'

const pageFields = [{
  name: 'title',
  type: 'text',
  required: true
}, {
  name: 'content',
  type: 'text',
  required: true
},
{
  name: 'photo_file_id',
  type: 'file'
},
{
  name: 'url',
  type: 'text'
}, {
  name: 'starts_at',
  type: 'date'
},
{
  name: 'ends_at',
  type: 'date'
}]

// Suggestions for the link field: fixed sections, info pages and the latest news items.
// Shown by the browser while typing (HTML datalist); any other link can still be typed.
const InternalLinkSuggestions = ({ id }) => {
  const { t } = useTranslation('navigation')
  const { data: pages } = useQuery('pages', getPages)
  const { data: newsItems } = useQuery('newsitems', getNewsItems)

  const links = [
    { url: '/agendaitems', label: t('agenda') },
    { url: '/newsitems', label: t('news') },
    { url: '/committees', label: t('committees') },
    { url: '/photoalbums', label: t('photos') },
    ...(pages || []).map(page => ({ url: `/${page.page_title_nl}`, label: page.page_title_nl })),
    ...sortNewsItems(newsItems || []).slice(0, 10).map(item => ({ url: `/newsitems/${item.id}`, label: item.title_nl }))
  ]

  return (
    <datalist id={id}>
      {links.map(link => <option key={link.url} value={link.url}>{link.label}</option>)}
    </datalist>
  )
}

const AnnouncementForm = ({ values, setValue, children, invalidFields = [], currentImage }) => {
  // One form field, using the definition from pageFields
  const field = (name, extraProps = {}) => {
    const definition = pageFields.find(f => f.name === name)
    return (
      <FormField
        modelName='announcement'
        fieldName={name}
        value={values[name]}
        setValue={(v) => setValue(name, v)}
        type={definition.type}
        required={definition.required}
        invalid={invalidFields.includes(name)}
        {...extraProps}
      />
    )
  }

  return (
    <Form>
      {/* Title and subtitle below each other */}
      {field('title')}
      {field('content')}

      {/* Background image, with the current one as preview */}
      {field('photo_file_id', { preview: currentImage })}

      {/* Link, with suggestions for pages on this website */}
      {field('url', { list: 'internal-links', autoComplete: 'off' })}
      <InternalLinkSuggestions id='internal-links' />

      {/* Start and end date next to each other */}
      <Row className='mt-4'>
        <Col md={6}>{field('starts_at')}</Col>
        <Col md={6}>{field('ends_at')}</Col>
      </Row>
      {children}
    </Form>
  )
}

export default AnnouncementForm
