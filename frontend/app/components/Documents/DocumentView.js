import React from 'react'
import { useParams } from 'react-router-dom'
import { useQuery } from 'react-query'
import { Container, Spinner } from 'react-bootstrap'
import { getDocumentById } from './queries'

const DocumentView = () => {
  const { id } = useParams()

  const { data, isLoading } = useQuery(
    ['document', id],
    () => getDocumentById(null, id)
  )

  if (isLoading) return <Spinner animation="border" />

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

  return (
    <Container className="py-3">
      <h4>{documentTitle}</h4>

      <iframe
        src={fileUrl}
        width="100%"
        height="800px"
        title={documentTitle}
      />
    </Container>
  )
}

export default DocumentView