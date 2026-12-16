import React, { useContext } from 'react'
import { Button, Card, Col, OverlayTrigger, Row, Tooltip } from 'react-bootstrap'
import { BsBoxArrowUpRight, BsCalendarFill, BsClockFill, BsGeoAltFill } from 'react-icons/bs'
import { useQuery } from 'react-query'
import { Link, useHistory } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { subject } from '@casl/ability'
import Markdown from '../Generic/Markdown'
import MultiLanguageText from '../Generic/MultiLanguageText'
import AdminCard from '../Generic/AdminCard'
import RemoveButton from '../Generic/RemoveButton'
import { PageSkeleton } from '../Generic/Skeletons'
import { format } from '../../utils/date-format'
import { getAgendaitem, removeAgendaitem } from './queries'
import { Can, ability } from '../../utils/auth-helper'
import { authContext } from '../../utils/AuthContext'
import { SignUpForm, Participants, SubscriptionList } from './Components/AgendaSubscriptions'

// One line in the info list: green filled icon + text
const InfoLine = ({ icon, children }) => (
  <li className='d-flex align-items-start mb-2'>
    <span className='text-primary mr-2' aria-hidden='true'>{icon}</span>
    <span>{children}</span>
  </li>
)

// Pick the text in the current language, with the other language as fallback
const inLanguage = (lang, nl, en) => (lang.startsWith('nl') ? (nl || en) : (en || nl)) || ''

// External links need http(s); "www.site.nl" becomes "http://www.site.nl"
const fullUrl = (url) => (/^https?:\/\//.test(url) ? url : `http://${url}`)

// A shared Google Form link (docs.google.com/forms/.../viewform) becomes its embed link
// (?embedded=true), to show the form on the page. Anything else (other sites, the owner's
// /edit link, short forms.gle links, which can't be followed from the browser) returns null.
const googleFormEmbedUrl = (url) => {
  try {
    const parsed = new URL(fullUrl(url))
    const isForm = parsed.hostname === 'docs.google.com' && /^\/forms\/(u\/\d+\/)?d\/(e\/)?[\w-]+\/viewform\/?$/.test(parsed.pathname)
    if (!isForm) return null
    parsed.protocol = 'https:'
    parsed.searchParams.set('embedded', 'true') // keeps other parameters, e.g. pre-filled answers
    return parsed.toString()
  } catch (e) {
    return null
  }
}

function AgendaItem (props) {
  const { t, i18n } = useTranslation('agendaItemPage')
  const lang = i18n.language
  const history = useHistory()
  const { user } = useContext(authContext)
  const id = parseInt(props.match.params.id)
  const { isLoading, data: agendaItem } = useQuery(['agendaitems', id], getAgendaitem)

  if (isLoading) return <PageSkeleton />
  if (!agendaItem) return null

  const date = new Date(agendaItem.date)
  const type = agendaItem.agendaitem_type
  const typeName = type ? inLanguage(lang, type.name_nl, type.name_en) : ''
  const committee = agendaItem.committee
  const committeeName = committee ? inLanguage(lang, committee.name_nl, committee.name_en) : ''
  const formEmbedUrl = agendaItem.url ? googleFormEmbedUrl(agendaItem.url) : null
  // Sign-up and participants are only for logged-in members
  const canSeeSubscriptions = Boolean(user) && ability.can('view', 'User')

  const onClickRemove = () => {
    removeAgendaitem(id).then(() => history.push('/agendaitems'))
  }

  return (
    <Row>
      {/* Left column: back to the calendar, at the month of this activity */}
      <Col md={2} className='text-center'>
        <Button
          variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' as={Link}
          to={`/agendaitems?year=${date.getFullYear()}&month=${date.getMonth() + 1}`}
          aria-label={t('backToAgenda')}
        >
          &lt;&lt;&lt; {t('generic:back')}
        </Button>
      </Col>

      <Col md={8} className='bg-white px-0'>
        <div className='kronos-header'>
          <h1><MultiLanguageText nl={agendaItem.name_nl} en={agendaItem.name_en} /></h1>
        </div>

        <div className='page-content'>
          <Row>
            {/* Left: "<type> by the <committee>" and the description */}
            <Col md={8}>
              {typeName && (
                <h2 className='dark-green'>
                  {committeeName
                    ? t('typeByCommittee', { type: typeName, committee: committeeName, interpolation: { escapeValue: false } })
                    : typeName}
                </h2>
              )}
              <MultiLanguageText
                nl={agendaItem.description_nl} en={agendaItem.description_en}
                renderFunction={text => <Markdown>{text}</Markdown>}
              />
            </Col>

            {/* Right: card with date, time, location and the link */}
            <Col md={4}>
              <Card className='mb-4'>
                <Card.Header className='bg-primary' />
                <Card.Body>
                  <ul className='list-unstyled mb-0'>
                    <InfoLine icon={<BsCalendarFill />}><em>{format(date, 'EEEE', lang)}</em><br />{format(date, 'd MMMM yyyy', lang)}</InfoLine>
                    <InfoLine icon={<BsClockFill />}>{format(date, 'HH:mm', lang)}</InfoLine>
                    {agendaItem.location && <InfoLine icon={<BsGeoAltFill />}>{agendaItem.location}</InfoLine>}
                  </ul>
                  {agendaItem.url && !formEmbedUrl && (
                    <OverlayTrigger placement='bottom' overlay={<Tooltip id='agenda-item-url'>{fullUrl(agendaItem.url)}</Tooltip>}>
                      <Button variant='primary' block className='mt-3' href={fullUrl(agendaItem.url)} target='_blank' rel='noopener noreferrer'>
                        {t('moreInformation')}
                      </Button>
                    </OverlayTrigger>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Google Form from the URL field, above the website's own sign-up */}
          {formEmbedUrl && (
            <section className='mt-4'>
              {/* Heading with an "Open in new tab" button next to it */}
              <div className='d-flex flex-wrap align-items-center justify-content-between mb-2'>
                <h4 className='green mb-0 mr-3'>{t('formTitle')}</h4>
                <Button variant='outline-primary' size='sm' className='my-1' href={fullUrl(agendaItem.url)} target='_blank' rel='noopener noreferrer'>
                  <BsBoxArrowUpRight className='mr-2' aria-hidden='true' />{t('openForm')}
                </Button>
              </div>
              <iframe
                src={formEmbedUrl}
                title={t('formTitle')}
                loading='lazy'
                className='d-block w-100 border-0'
                style={{ height: 800 }}
              />
            </section>
          )}

          {/* Sign up: deadline, places left and the form */}
          {agendaItem.can_subscribe && (
            canSeeSubscriptions
              ? <SignUpForm agendaItem={agendaItem} />
              : (
                <section className='mt-4'>
                  <h4 className='green'>{t('signUpTitle')}</h4>
                  <p className='text-muted'>{t('subscriptions.loginNotice')}</p>
                </section>
                )
          )}

          {/* Everyone who signed up */}
          {agendaItem.can_subscribe && canSeeSubscriptions && <Participants agendaItem={agendaItem} />}

          {/* Organisers / admins: full sign-up list with contact details */}
          {agendaItem.can_subscribe && canSeeSubscriptions && (
            <Can I='edit' this={subject('Agendaitem', agendaItem)}>
              <SubscriptionList agendaItem={agendaItem} />
            </Can>
          )}
        </div>
      </Col>

      {/* Settings card on the side */}
      <Col md={2}>
        <Can I='edit' this={subject('Agendaitem', agendaItem)}>
          <AdminCard>
            <Button size='sm' variant='warning' block as={Link} to={`/agendaitems/${id}/edit`}>
              {t('generic:edit')}
            </Button>
            <Can I='delete' this={subject('Agendaitem', agendaItem)}>
              <RemoveButton size='sm' block onRemove={onClickRemove}>{t('generic:remove')}</RemoveButton>
            </Can>
          </AdminCard>
        </Can>
      </Col>
    </Row>
  )
}

export default AgendaItem
