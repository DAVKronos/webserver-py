import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm' // GitHub Flavored Markdown: pipe tables, ~~strikethrough~~, task lists, auto-links
import rehypeRaw from 'rehype-raw' // HTML inside the markdown (<br>, <img>, ...), like on the old website
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize' // ...but without anything unsafe (<script>, onclick, javascript: links)
import { Table } from 'react-bootstrap'

// One place that decides how markdown content looks on the whole site.
// Plain elements (h1-h6, p, lists, links) are styled by Bootstrap + styles/_typography.scss.
// Elements that need a Bootstrap class are mapped to Bootstrap components here.
// Extra styling: styles/_markdown.scss (.markdown-content).

// Embeds (<iframe>) are only shown from these websites (https only):
// Google Forms / Docs / Sheets / Slides / Drive, YouTube and Canva.
const EMBED_HOSTS = [
  'docs.google.com',
  'drive.google.com',
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'www.canva.com',
  'canva.com'
]

const isAllowedEmbed = (src) => {
  try {
    const url = new URL(src)
    return url.protocol === 'https:' && EMBED_HOSTS.includes(url.hostname)
  } catch (e) {
    return false
  }
}

// What HTML is allowed: the safe default (GitHub's rules), plus
// - <iframe> with the usual embed attributes (the src is checked by isAllowedEmbed below)
// - style="..." on <div> and <iframe>, needed for the size of embeds (e.g. Canva's snippet)
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [...defaultSchema.tagNames, 'iframe'],
  attributes: {
    ...defaultSchema.attributes,
    div: [...(defaultSchema.attributes.div || []), 'style'],
    iframe: ['src', 'width', 'height', 'title', 'loading', 'allow', 'allowFullScreen', 'frameBorder', 'style']
  }
}

const components = {
  table: ({ node, ...props }) => <Table striped responsive {...props} />,
  img: ({ node, ...props }) => <img className='img-fluid' {...props} />,
  blockquote: ({ node, ...props }) => <blockquote className='blockquote' {...props} />,
  // Embeds from other websites are left out
  iframe: ({ node, src, title, ...props }) => (
    isAllowedEmbed(src) ? <iframe src={src} title={title || 'Embedded content'} {...props} /> : null
  )
}

const Markdown = ({ children, className = '' }) => (
  <div className={`markdown-content ${className}`.trim()}>
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw, [rehypeSanitize, sanitizeSchema]]} components={components}>{children || ''}</ReactMarkdown>
  </div>
)

export default Markdown
