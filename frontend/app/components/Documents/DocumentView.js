import React from 'react'
import { Link, useParams, useHistory } from 'react-router-dom'
import { useQuery, useQueryCache } from 'react-query'
import { Button, Row, Col } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { getDocumentById, removeDocument } from './queries'
import RemoveButton from '../Generic/RemoveButton'
import AdminCard from '../Generic/AdminCard'
import { BsBoxArrowUpRight } from 'react-icons/bs'
import { ability } from '../../utils/auth-helper'

// While loading: back button, title and "open in new tab" as bars, and a glowing block where
// the document comes (full screen height, like the viewer)
const DocumentPageSkeleton = () => (
  <Row aria-hidden='true' className='placeholder-glow'>
    <Col md={2} className='text-center'>
      <span className='placeholder mt-4 mb-3 d-none d-md-inline-block' style={{ width: '5.5rem', height: '31px', borderRadius: '50rem' }} />
    </Col>
    <Col md={8} className='mb-5'>
      <div className='d-flex justify-content-between align-items-center mt-4 mb-3'>
        <span className='placeholder w-50' style={{ height: '2.5rem' }} />
        <span className='placeholder' style={{ width: '9rem', height: '31px', borderRadius: '50rem' }} />
      </div>
      <span className='placeholder d-block w-100 rounded-0' style={{ height: '100vh' }} />
    </Col>
  </Row>
)

const DocumentView = () => {
  const { id } = useParams()
  const { t } = useTranslation('generic')
  const history = useHistory()
  const queryCache = useQueryCache()
  const isAdmin = ability.can('manage', 'all')

  const { data, isLoading } = useQuery(
    ['document', id],
    () => getDocumentById(null, id)
  )

  if (isLoading) return <DocumentPageSkeleton />

  if (!data) return <div>Document not found</div>

  // IMPORTANT: backend must return real file URL
  const fileUrl =
  data.path ||
  data.file_url ||
  data.url ||
  data.download_url ||
  (data.file?.url) ||
  (data.file?.download_url)

  if (!fileUrl) {
    return <div>No file URL provided by API</div>
  }

  const documentTitle = data.name || data.file_name

  const folderLink = data.folder_id ? `/folders/${data.folder_id}` : '/folders'

  // Remove, then back to the folder the document was in
  const onRemove = () => {
    removeDocument(data.id).then(() => {
      queryCache.invalidateQueries('documents')
      history.push(folderLink)
    })
  }

  return (
    <Row>
      {/* Left column: back to the folder */}
      <Col md={2} className='text-center'>
        <Button variant='outline-primary' size='sm' className='mt-4 mb-3 d-none d-md-inline-block' as={Link} to={folderLink}>
          &lt;&lt;&lt; {t('back')}
        </Button>
      </Col>

      <Col md={8} className='mb-5'>
        {/* Title, with "Open in new tab" on the right */}
        <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-3'>
          <h1 className='m-0 mr-3 text-break'>{documentTitle}</h1>
          <Button variant='outline-primary' size='sm' className='my-2' href={fileUrl} target='_blank' rel='noopener noreferrer'>
            <BsBoxArrowUpRight className='mr-2' aria-hidden='true' />{t('openInNewTab')}
          </Button>
        </div>

        <iframe
          src={fileUrl}
          width='100%'
          title={documentTitle}
          className='d-block border-0'
          style={{ height: '100vh' }} // full screen height: scroll down and the document fills the screen
        />
      </Col>

      {/* Settings card on the side (admins): Edit / Remove */}
      <Col md={2}>
        {isAdmin && (
          <AdminCard>
            <Button size='sm' variant='warning' block as={Link} to={`/documents/${data.id}/edit`}>{t('edit')}</Button>
            <RemoveButton size='sm' block onRemove={onRemove}>{t('remove')}</RemoveButton>
          </AdminCard>
        )}
      </Col>
    </Row>
  )
}

export default DocumentView