import React from 'react'
import { Card, ListGroup, Row, Col } from 'react-bootstrap'

// Loading placeholders that look like the real content (see styles/_placeholders.scss).

// News card as on the homepage: image (728 x 252 from the database), green header with the title,
// date/author line, a few lines of text and the "Read more" button.
export const NewsCardSkeleton = ({ count = 1 }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <Card key={i} className='mb-5 placeholder-glow' aria-hidden='true'>
        {/* Image: 3:1, like the real news images (NewsImage.js) */}
        <span className='placeholder d-block w-100 rounded-0' style={{ aspectRatio: '3 / 1' }} />

        {/* Title in the green header (placeholder is white here, because the header text is white) */}
        <Card.Header className='kronos-header'>
          {/* No placeholder bar over the chevrons: an empty header looks calmer */}
        </Card.Header>

        <Card.Body>
          {/* Date | author */}
          <p className='text-primary mb-3'>
            <span className='placeholder w-25' />
          </p>
          {/* Text lines */}
          <p className='mb-4'>
            <span className='placeholder w-100' />
            <span className='placeholder w-100' />
            <span className='placeholder w-75' />
          </p>
          {/* "Read more" button */}
          <div className='text-right text-primary'>
            <span className='placeholder' style={{ width: '7rem', height: '2.25rem', borderRadius: '50rem' }} />
          </div>
        </Card.Body>
      </Card>
    ))}
  </>
)

// Homepage banner: same size and green gradient as the real banner (.home-banner),
// a glowing layer where the photo will be, and bars for the title, subtitle and button.
export const BannerSkeleton = () => (
  <div
    className='home-banner placeholder-glow position-relative d-flex flex-column justify-content-center align-items-center mb-4 py-5 px-4 text-white text-center'
    aria-hidden='true'
  >
    {/* Photo */}
    <span className='placeholder position-absolute w-100 h-100 rounded-0' style={{ top: 0, left: 0 }} />

    {/* Title (Bebas Neue is tall: about one line of display-title), subtitle, button */}
    <span className='placeholder position-relative mb-4' style={{ width: '50%', height: '6rem' }} />
    <span className='placeholder position-relative mb-4' style={{ width: '30%', height: '1.25rem' }} />
    <span className='placeholder position-relative' style={{ width: '8rem', height: '2.25rem', borderRadius: '50rem' }} />
  </div>
)

// Agenda items in a side card ("Upcoming activities"): goes inside the card's <ListGroup>,
// so the card and its header are already visible. Date block on the left, title on the right.
export const AgendaListSkeleton = ({ count = 4 }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <ListGroup.Item key={i} className='placeholder-glow' aria-hidden='true'>
        {/* Same shape as HomePage/AgendaItem: date circle, name, time line */}
        <div className='d-flex align-items-center'>
          <span className='placeholder rounded-circle flex-shrink-0 mr-3' style={{ width: 56, height: 56 }} />
          <div className='flex-grow-1'>
            <span className={`placeholder d-block mb-2 ${i % 2 ? 'w-50' : 'w-75'}`} style={{ height: '1.1rem' }} />
            <span className='placeholder d-block w-25' style={{ height: '0.8rem' }} />
          </div>
        </div>
      </ListGroup.Item>
    ))}
  </>
)

// Committee members: round photo (80px) with a bar for the name and a shorter one for the function.
// Used inside a real committee card while its members load, and inside CommitteeCardSkeleton.
export const CommitteeMembersSkeleton = ({ count = 4 }) => (
  <div className='d-flex flex-wrap placeholder-glow' aria-hidden='true'>
    {[...Array(count)].map((_, i) => (
      <div key={i} className='text-center mr-3 mb-3' style={{ width: 110 }}>
        <span className='placeholder rounded-circle' style={{ width: 80, height: 80 }} />
        <span className='placeholder d-block mx-auto mt-2' style={{ width: '70%', height: '0.75rem' }} />
        <span className='placeholder d-block mx-auto mt-1' style={{ width: '50%', height: '0.6rem' }} />
      </div>
    ))}
  </div>
)

// Committee card as on the committee overview: green header with the name,
// a few lines of description, a divider and the members.
export const CommitteeCardSkeleton = ({ count = 1 }) => (
  <>
    {[...Array(count)].map((_, i) => (
      <Card key={i} className='mb-4 placeholder-glow' aria-hidden='true'>
        <Card.Header className='kronos-header'>
          {/* No placeholder bar over the chevrons: an empty header looks calmer */}
        </Card.Header>
        <Card.Body>
          <p className='mb-0'>
            <span className='placeholder w-100' />
            <span className='placeholder w-100' />
            <span className='placeholder w-50' />
          </p>
          <hr />
          <CommitteeMembersSkeleton count={4} />
        </Card.Body>
      </Card>
    ))}
  </>
)

// Content page in the centre column, as the news article and info pages:
// optional photo (728 x 252), green header with the title, white block with paragraphs.
// - withImage: photo above the header (news article)
// - withMeta: green date/author line above the text (news article)
export const PageSkeleton = ({ withImage = false, withMeta = false, paragraphs = 3 }) => (
  <Row aria-hidden='true'>
    {/* min-vh-100: at least a full screen high, so the footer stays out of view while loading */}
    <Col md={{ span: 8, offset: 2 }} className='bg-white px-0 placeholder-glow min-vh-100'>
      {withImage && (
        <span className='placeholder d-block w-100 rounded-0' style={{ aspectRatio: '3 / 1' }} />
      )}

      <div className='kronos-header'>
        {/* No placeholder bar over the chevrons: an empty header looks calmer */}
      </div>

      <div className='page-content'>
        {withMeta && (
          <>
            {/* Empty space where the previous / next links come (no placeholder), so the
                date line below sits exactly where the real one will be */}
            <div className='mb-3' style={{ height: '1.5rem' }} />
            {/* Date | author: same element as the real line (h6) */}
            <h6 className='green'>
              <span className='placeholder w-25' />
            </h6>
          </>
        )}
        {[...Array(paragraphs)].map((_, i) => (
          // Same spacing as real paragraphs (Bootstrap's p margin)
          <p key={i}>
            <span className='placeholder w-100' />
            <span className='placeholder w-100' />
            <span className='placeholder w-100' />
            <span className={`placeholder ${i % 2 ? 'w-50' : 'w-75'}`} />
          </p>
        ))}
      </div>
    </Col>
  </Row>
)

// Edit page (pageLayout): grey admin header with the title, white block with form fields
// (label on the left, input field on the right, the last one a large text area).
export const FormPageSkeleton = ({ fields = 4 }) => (
  <Row aria-hidden='true'>
    {/* min-vh-100: at least a full screen high, so the footer stays out of view while loading */}
    <Col md={{ span: 8, offset: 2 }} className='bg-white px-0 placeholder-glow min-vh-100'>
      <div className='admin-header'>
        {/* No placeholder bar over the chevrons: an empty header looks calmer */}
      </div>

      <div className='page-content'>
        {[...Array(fields)].map((_, i) => {
          const isLast = i === fields - 1
          return (
            <Row key={i} className='mb-3'>
              <Col sm={2}>
                <span className='placeholder w-75' />
              </Col>
              <Col sm={10}>
                {/* Input field; the last field is a big text area (like the content fields) */}
                <span className='placeholder d-block w-100' style={{ height: isLast ? '400px' : '38px' }} />
              </Col>
            </Row>
          )
        })}
      </div>
    </Col>
  </Row>
)
