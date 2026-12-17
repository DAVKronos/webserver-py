import React, { useRef, useState } from 'react'
import { Form, Button, ButtonGroup } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { BsTypeBold, BsTypeItalic, BsBlockquoteLeft, BsListUl, BsListOl, BsLink45Deg, BsImage, BsTable } from 'react-icons/bs'
import Markdown from './Markdown'

// Toolbar button; onMouseDown preventDefault keeps the selection in the textarea
const ToolButton = ({ title, onClick, disabled, children }) => (
  <Button
    variant='primary'
    size='sm'
    className='markdown-editor__button'
    title={title}
    aria-label={title}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
  >
    {children}
  </Button>
)

// Markdown editor: a textarea with a green toolbar (headings, bold, italic, quote, lists, link, image, table)
// and a Write / Preview switch. Shortcuts: Ctrl/Cmd + B (bold), I (italic), K (link).
// Used for FormField type 'markdown' (see FormField.js). Styling: MarkdownEditor.scss.
const MarkdownEditor = ({ value, setValue, invalid, label, ...props }) => {
  const { t } = useTranslation('generic')
  const textareaRef = useRef(null)
  const [preview, setPreview] = useState(false)
  const text = value || ''

  // Replace the text between start and end with `insert`, then select [selectFrom, selectTo] of the new text.
  // execCommand keeps the browser's undo history (Ctrl+Z); setValue is the fallback.
  const replaceRange = (start, end, insert, selectFrom, selectTo) => {
    const textarea = textareaRef.current
    textarea.focus()
    textarea.setSelectionRange(start, end)
    let inserted = false
    try {
      inserted = document.execCommand('insertText', false, insert)
    } catch (e) {
      inserted = false
    }
    const select = () => textarea.setSelectionRange(start + selectFrom, start + selectTo)
    if (inserted) {
      select()
    } else {
      setValue(text.slice(0, start) + insert + text.slice(end))
      window.requestAnimationFrame(select)
    }
  }

  const selection = () => {
    const { selectionStart, selectionEnd } = textareaRef.current
    return { start: selectionStart, end: selectionEnd, selected: text.slice(selectionStart, selectionEnd) }
  }

  // Bold / italic: wrap the selection, or insert a placeholder and select it
  const wrap = (marker, placeholder) => {
    const { start, end, selected } = selection()
    const inner = selected || placeholder
    replaceRange(start, end, marker + inner + marker, marker.length, marker.length + inner.length)
  }

  // Start and end of the line(s) the selection is on
  const lineRange = () => {
    const { start, end } = selection()
    const lineStart = text.lastIndexOf('\n', start - 1) + 1
    let lineEnd = text.indexOf('\n', end)
    if (lineEnd === -1) lineEnd = text.length
    return { lineStart, lineEnd }
  }

  // Heading: replace an existing heading on the line; same level again removes it
  const heading = (level) => {
    const { lineStart, lineEnd } = lineRange()
    const line = text.slice(lineStart, lineEnd)
    const current = line.match(/^(#{1,6})\s+/)
    const content = current ? line.slice(current[0].length) : line
    const prefix = current && current[1].length === level ? '' : '#'.repeat(level) + ' '
    const inner = content || t('markdown.headingText')
    replaceRange(lineStart, lineEnd, prefix + inner, prefix.length, prefix.length + inner.length)
  }

  // Blockquote: '> ' before every selected line
  const blockquote = () => {
    const { lineStart, lineEnd } = lineRange()
    const lines = text.slice(lineStart, lineEnd) || t('markdown.quoteText')
    const quoted = lines.split('\n').map(line => '> ' + line).join('\n')
    replaceRange(lineStart, lineEnd, quoted, 2, quoted.length)
  }

  // Bullet list ('- ') or numbered list ('1. ', '2. ', ...) for every selected line.
  // If all lines already are that kind of list, the markers are removed again.
  const list = (numbered) => {
    const { lineStart, lineEnd } = lineRange()
    const lines = text.slice(lineStart, lineEnd).split('\n')
    const marker = numbered ? /^\d+\.\s+/ : /^[-*+]\s+/
    const anyMarker = /^(\d+\.|[-*+])\s+/
    const isList = lines.every(line => marker.test(line))
    let result
    if (isList) {
      result = lines.map(line => line.replace(marker, '')).join('\n')
    } else {
      result = lines
        .map((line, i) => (numbered ? `${i + 1}. ` : '- ') + (line.replace(anyMarker, '') || t('markdown.listText')))
        .join('\n')
    }
    replaceRange(lineStart, lineEnd, result, result.length, result.length)
  }

  // Link: [selected text](url), with the url part selected so it can be typed over
  const link = () => {
    const { start, end, selected } = selection()
    const label = selected || t('markdown.linkText')
    const url = 'https://'
    const insert = `[${label}](${url})`
    const urlStart = label.length + 3
    replaceRange(start, end, insert, urlStart, urlStart + url.length)
  }

  // Blocks (image, table) go on their own line, with an empty line around them
  const insertBlock = (block, selectFrom, selectTo) => {
    const { start, end } = selection()
    const before = text.slice(0, start)
    const after = text.slice(end)
    const lead = before === '' ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n'
    const trail = after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n'
    replaceRange(start, end, lead + block + trail, lead.length + selectFrom, lead.length + selectTo)
  }

  const image = () => {
    const alt = t('markdown.imageText')
    const url = 'https://www.example.com/image.jpg'
    insertBlock(`![${alt}](${url})`, alt.length + 4, alt.length + 4 + url.length)
  }

  const table = () => {
    const column = t('markdown.column')
    const cell = t('markdown.cell')
    const header = `| ${column} 1 | ${column} 2 |`
    const block = [
      header,
      '| --- | --- |',
      `| ${cell} | ${cell} |`,
      `| ${cell} | ${cell} |`
    ].join('\n')
    insertBlock(block, 2, 2 + column.length + 2) // "Column 1" selected
  }

  const onKeyDown = (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return
    const key = e.key.toLowerCase()
    if (key === 'b') { e.preventDefault(); wrap('**', t('markdown.boldText')) }
    if (key === 'i') { e.preventDefault(); wrap('*', t('markdown.italicText')) }
    if (key === 'k') { e.preventDefault(); link() }
  }

  return (
    <div className={`markdown-editor ${invalid ? 'is-invalid' : ''}`}>
      {/* Label on the left, Write / Preview switch on the right (active one filled, other one outline) */}
      <div className='d-flex align-items-end justify-content-between mb-2'>
        {label ? <Form.Label className='mb-0'>{label}</Form.Label> : <span />}
        <div className='d-flex'>
          <Button variant={preview ? 'outline-primary' : 'primary'} size='sm' className='mr-2' onClick={() => setPreview(false)}>{t('markdown.write')}</Button>
          <Button variant={preview ? 'primary' : 'outline-primary'} size='sm' onClick={() => setPreview(true)}>{t('markdown.preview')}</Button>
        </div>
      </div>

      <div className='markdown-editor__toolbar bg-primary'>
        <div className='d-flex flex-wrap align-items-center'>
          <ButtonGroup className='mr-2'>
            {[1, 2, 3, 4, 5, 6].map(level => (
              <ToolButton key={level} title={t('markdown.heading', { level })} disabled={preview} onClick={() => heading(level)}>
                {/* h1, h3, h5 are italic on the website, so the buttons are too */}
                <span className={level % 2 === 1 ? 'font-italic' : ''}>H{level}</span>
              </ToolButton>
            ))}
          </ButtonGroup>
          <ButtonGroup className='mr-2'>
            <ToolButton title={t('markdown.bold') + ' (Ctrl+B)'} disabled={preview} onClick={() => wrap('**', t('markdown.boldText'))}><BsTypeBold /></ToolButton>
            <ToolButton title={t('markdown.italic') + ' (Ctrl+I)'} disabled={preview} onClick={() => wrap('*', t('markdown.italicText'))}><BsTypeItalic /></ToolButton>
            <ToolButton title={t('markdown.blockquote')} disabled={preview} onClick={blockquote}><BsBlockquoteLeft /></ToolButton>
          </ButtonGroup>
          <ButtonGroup className='mr-2'>
            <ToolButton title={t('markdown.bulletList')} disabled={preview} onClick={() => list(false)}><BsListUl /></ToolButton>
            <ToolButton title={t('markdown.numberedList')} disabled={preview} onClick={() => list(true)}><BsListOl /></ToolButton>
          </ButtonGroup>
          <ButtonGroup className='mr-2'>
            <ToolButton title={t('markdown.link') + ' (Ctrl+K)'} disabled={preview} onClick={link}><BsLink45Deg /></ToolButton>
            <ToolButton title={t('markdown.image')} disabled={preview} onClick={image}><BsImage /></ToolButton>
            <ToolButton title={t('markdown.table')} disabled={preview} onClick={table}><BsTable /></ToolButton>
          </ButtonGroup>
        </div>
      </div>

      {preview
        ? (
          <div className='markdown-editor__preview'>
            {text.trim() ? <Markdown>{text}</Markdown> : <p className='text-muted'>{t('markdown.nothingToPreview')}</p>}
          </div>
          )
        : (
          <Form.Control
            as='textarea'
            ref={textareaRef}
            className='form-field-textarea markdown-editor__textarea'
            value={text}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            isInvalid={invalid}
            {...props}
          />
          )}
    </div>
  )
}

export default MarkdownEditor
