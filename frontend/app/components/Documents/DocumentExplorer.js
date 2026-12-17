import React, { useState, useEffect } from 'react'
import { Row, Col, Card, Button, Breadcrumb, Image, Dropdown, Modal } from 'react-bootstrap'
import { Link, useHistory } from 'react-router-dom'
import { useQuery, useQueryCache } from 'react-query'
import { useTranslation } from 'react-i18next'
import { BsFolderFill, BsFileEarmarkText, BsPlusLg, BsThreeDotsVertical } from 'react-icons/bs'
import RemoveButton from '../Generic/RemoveButton'
import { ability } from '../../utils/auth-helper'
import { getFolders, getDocuments, removeFolder, removeDocument } from './queries'

// Kronos Storage: folders and documents of one folder (folderId = null: the root, "Storage").
// Styling: Documents/Documents.scss

// The parent of a folder (the API has used both names)
const parentOf = (folder) => folder.parent_folder_id ?? folder.folder_id ?? null
const folderName = (folder) => folder.name || folder.title || ''

// Where the file of a document can be found, and what kind of file it is
const fileUrlOf = (doc) => doc.path || doc.file_url || doc.url || doc.download_url || doc.file?.path || doc.file?.url || null
const fileTypeOf = (doc) => {
  const type = doc.content_type || doc.file?.content_type || ''
  const url = (fileUrlOf(doc) || '').toLowerCase()
  if (type.startsWith('image/') || /\.(jpe?g|png|gif|webp|svg)$/.test(url)) return 'image'
  if (type === 'application/pdf' || url.endsWith('.pdf')) return 'pdf'
  return 'other'
}

// Admin menu behind three dots: Edit (link) and Remove (red, asks for confirmation).
// Sits above the card's stretched link, so it can be clicked.
const DotsToggle = React.forwardRef(({ onClick, label }, ref) => (
  <button
    ref={ref}
    type='button'
    className='storage-card__dots'
    aria-label={label}
    onClick={(e) => { e.preventDefault(); onClick(e) }}
  >
    <BsThreeDotsVertical aria-hidden='true' />
  </button>
))
DotsToggle.displayName = 'DotsToggle'

const ItemMenu = ({ editTo, onRemove, t }) => {
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <Dropdown alignRight className='storage-card__menu'>
        <Dropdown.Toggle as={DotsToggle} label={t('actions')} />
        <Dropdown.Menu>
          <Dropdown.Item as={Link} to={editTo}>{t('generic:edit')}</Dropdown.Item>
          <Dropdown.Item as='button' className='text-danger' onClick={() => setConfirm(true)}>{t('generic:remove')}</Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>

      <Modal show={confirm} onHide={() => setConfirm(false)}>
        <Modal.Body>{t('generic:confirmRemove')}</Modal.Body>
        <Modal.Footer>
          <Button variant='secondary' onClick={() => setConfirm(false)}>{t('generic:cancel')}</Button>
          <Button variant='danger' onClick={() => { setConfirm(false); onRemove() }}>{t('generic:remove')}</Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

const FolderCard = ({ folder, isAdmin, onRemove, t }) => (
  <Col xs={6} md={4} lg={3} className='mb-4'>
    <Card className='storage-card h-100 bg-light'>
      <Card.Body className='d-flex align-items-start'>
        <BsFolderFill className='green mr-2 flex-shrink-0' size='1.5em' aria-hidden='true' />
        <Link to={`/folders/${folder.id}`} className='stretched-link storage-card__name'>
          {folderName(folder)}
        </Link>
        {isAdmin && <ItemMenu editTo={`/folders/${folder.id}/edit`} onRemove={() => onRemove(folder)} t={t} />}
      </Card.Body>
    </Card>
  </Col>
)

// Square preview: the image itself, the first page of a PDF, or a large file icon
// While loading: a light green glowing block on top, the preview itself hidden
// (otherwise the PDF viewer shows as a black block first)
const DocumentPreview = ({ doc, title }) => {
  const url = fileUrlOf(doc)
  const type = fileTypeOf(doc)
  const [loaded, setLoaded] = useState(false)
  const showsFile = url && (type === 'image' || type === 'pdf')

  // PDF: download the file first, then give the viewer the downloaded copy. The viewer's own
  // "loaded" comes before the page is drawn (dark background), so wait a moment extra.
  const [pdfSrc, setPdfSrc] = useState(null)
  useEffect(() => {
    if (!url || type !== 'pdf') return
    let blobUrl = null
    let cancelled = false
    fetch(url)
      .then(res => (res.ok ? res.blob() : Promise.reject(res)))
      .then(blob => {
        if (cancelled) return
        blobUrl = URL.createObjectURL(blob)
        setPdfSrc(blobUrl)
      })
      .catch(() => { if (!cancelled) setPdfSrc(url) }) // fallback: let the viewer load it
    return () => {
      cancelled = true
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [url, type])
  const onPdfLoad = () => window.setTimeout(() => setLoaded(true), 400)
  return (
    <div className={`embed-responsive embed-responsive-1by1 storage-preview${showsFile && !loaded ? ' is-loading' : ''}`}>
      {showsFile && !loaded && <div className='embed-responsive-item storage-preview__loading' aria-hidden='true' />}
      {url && type === 'image' && (
        <Image src={url} alt='' className='embed-responsive-item' onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} />
      )}
      {url && type === 'pdf' && (
        // The browser's PDF viewer, made a bit larger than the square and clipped,
        // so only the first page shows (no scrollbar, no toolbar)
        <div className='embed-responsive-item storage-preview__pdf'>
          {pdfSrc && (
            <iframe src={`${pdfSrc}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`} title={title} tabIndex={-1} scrolling='no' onLoad={onPdfLoad} />
          )}
        </div>
      )}
      {(!url || type === 'other') && (
        <div className='embed-responsive-item d-flex align-items-center justify-content-center'>
          <BsFileEarmarkText size='4em' className='text-muted' aria-hidden='true' />
        </div>
      )}
    </div>
  )
}

const DocumentCard = ({ doc, isAdmin, onRemove, t }) => {
  const title = doc.name || doc.title || doc.file_name || t('untitled')
  return (
    <Col xs={6} md={4} lg={3} className='mb-4'>
      <Card className='storage-card h-100'>
        <Card.Header className='d-flex align-items-center'>
          <BsFileEarmarkText className='mr-2 flex-shrink-0' aria-hidden='true' />
          <Link to={`/documents/${doc.id}`} className='storage-card__name storage-card__name--fade' title={title}>
            {title}
          </Link>
          {isAdmin && <ItemMenu editTo={`/documents/${doc.id}/edit`} onRemove={() => onRemove(doc)} t={t} />}
        </Card.Header>
        <Card.Body className='p-2'>
          <DocumentPreview doc={doc} title={title} />
        </Card.Body>
        {/* Makes the whole card clickable. (The title can't do it: its fade-out clips the
            invisible click area to the title itself.) Screen readers use the title link. */}
        <Link to={`/documents/${doc.id}`} className='stretched-link' tabIndex={-1} aria-hidden='true' />
      </Card>
    </Col>
  )
}

// Placeholders while loading: folder cards (icon + name bar) and document cards (header + square)
const FolderCardsSkeleton = ({ count = 4 }) => (
  <Row aria-hidden='true'>
    {[...Array(count)].map((_, i) => (
      <Col key={i} xs={6} md={4} lg={3} className='mb-4'>
        <Card className='storage-card h-100 bg-light placeholder-glow'>
          <Card.Body className='d-flex align-items-start'>
            <span className='placeholder mr-2 flex-shrink-0' style={{ width: '1.5em', height: '1.25em' }} />
            <span className={`placeholder ${i % 2 ? 'w-50' : 'w-75'}`} />
          </Card.Body>
        </Card>
      </Col>
    ))}
  </Row>
)

const DocumentCardsSkeleton = ({ count = 4 }) => (
  <Row aria-hidden='true'>
    {[...Array(count)].map((_, i) => (
      <Col key={i} xs={6} md={4} lg={3} className='mb-4'>
        <Card className='storage-card h-100 placeholder-glow'>
          <Card.Header className='d-flex align-items-center'>
            <span className={`placeholder ${i % 2 ? 'w-50' : 'w-75'}`} />
          </Card.Header>
          <Card.Body className='p-2'>
            <div className='embed-responsive embed-responsive-1by1 storage-preview'>
              <div className='embed-responsive-item storage-preview__loading' />
            </div>
          </Card.Body>
        </Card>
      </Col>
    ))}
  </Row>
)

// h4 with the add button on the same line
const SectionHeader = ({ title, addTo, addLabel, isAdmin }) => (
  <div className='d-flex flex-wrap justify-content-between align-items-center mb-3'>
    <h4 className='mb-0 mr-3'>{title}</h4>
    {isAdmin && (
      <Button size='sm' variant='warning' className='my-2' as={Link} to={addTo}>
        <BsPlusLg /> {addLabel}
      </Button>
    )}
  </div>
)

const DocumentExplorer = ({ folderId = null }) => {
  const { t } = useTranslation('storage')
  const history = useHistory()
  const queryCache = useQueryCache()
  const isAdmin = ability.can('manage', 'all')

  const { data: allFolders = [], isLoading: foldersLoading } = useQuery(['folders'], () => getFolders())
  const { data: documents = [], isLoading: docsLoading } = useQuery(
    ['documents', folderId],
    () => getDocuments(folderId),
    { enabled: !!folderId } // documents only live inside a folder
  )

  const currentFolder = folderId ? allFolders.find(f => f.id === folderId) : null
  const subfolders = allFolders.filter(f => {
    const parent = parentOf(f)
    return folderId ? Number(parent) === folderId : !parent
  })

  // Breadcrumb: Storage > parent > ... > current folder
  const path = []
  let step = currentFolder
  while (step && path.length < 20) {
    path.unshift(step)
    const parentId = parentOf(step)
    step = parentId ? allFolders.find(f => f.id === Number(parentId)) : null
  }

  const onRemoveFolder = (folder) => {
    removeFolder(folder.id).then(() => queryCache.invalidateQueries('folders'))
  }
  const onRemoveCurrentFolder = () => {
    const parentId = parentOf(currentFolder)
    removeFolder(folderId).then(() => {
      queryCache.invalidateQueries('folders')
      history.push(parentId ? `/folders/${parentId}` : '/folders')
    })
  }
  const onRemoveDocument = (doc) => {
    removeDocument(doc.id).then(() => queryCache.invalidateQueries(['documents', folderId]))
  }

  return (
    <>
      {/* Title, with Edit / Remove for the open folder */}
      <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-3'>
        <h1 className='m-0 mr-3'>{t('title')}</h1>
        {isAdmin && currentFolder && (
          <div className='my-2'>
            <Button size='sm' variant='warning' className='mr-2' as={Link} to={`/folders/${folderId}/edit`}>{t('editFolder')}</Button>
            <RemoveButton size='sm' onRemove={onRemoveCurrentFolder}>{t('removeFolder')}</RemoveButton>
          </div>
        )}
      </div>

      {/* Where am I: Storage > folder > subfolder */}
      <Breadcrumb>
        {path.length === 0
          ? <Breadcrumb.Item active>{t('root')}</Breadcrumb.Item>
          : <Breadcrumb.Item linkAs={Link} linkProps={{ to: '/folders' }}>{t('root')}</Breadcrumb.Item>}
        {path.map((folder, i) => (
          i === path.length - 1
            ? <Breadcrumb.Item key={folder.id} active>{folderName(folder)}</Breadcrumb.Item>
            : <Breadcrumb.Item key={folder.id} linkAs={Link} linkProps={{ to: `/folders/${folder.id}` }}>{folderName(folder)}</Breadcrumb.Item>
        ))}
      </Breadcrumb>

      {/* Folders */}
      <SectionHeader
        title={t('folders')} isAdmin={isAdmin} addLabel={t('addFolder')}
        addTo={folderId ? `/folders/new?parent=${folderId}` : '/folders/new'}
      />
      {foldersLoading && <FolderCardsSkeleton />}
      {!foldersLoading && subfolders.length === 0 && <p className='text-muted'>{t('noFolders')}</p>}
      <Row>
        {subfolders.map(folder => (
          <FolderCard key={folder.id} folder={folder} isAdmin={isAdmin} onRemove={onRemoveFolder} t={t} />
        ))}
      </Row>

      {/* Documents (only inside a folder) */}
      {folderId && (
        <section className='mt-4 mb-5'>
          <SectionHeader
            title={t('documents')} isAdmin={isAdmin} addLabel={t('addDocument')}
            addTo={`/documents/new?folder=${folderId}`}
          />
          {docsLoading && <DocumentCardsSkeleton />}
          {!docsLoading && documents.length === 0 && <p className='text-muted'>{t('noDocuments')}</p>}
          <Row>
            {documents.map(doc => (
              <DocumentCard key={doc.id} doc={doc} isAdmin={isAdmin} onRemove={onRemoveDocument} t={t} />
            ))}
          </Row>
        </section>
      )}
    </>
  )
}

export default DocumentExplorer
