import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

const pageFields = [{
  name: 'page_title_nl',
  type: 'text',
  required: true
}, {
  name: 'page_title_en',
  type: 'text',
  required: true
},
{
  name: 'is_highlight',
  type: 'boolean'
},
{
  name: 'is_public',
  type: 'boolean'
}, {
  name: 'menu_item',
  type: 'text'
},
{
  name: 'sort_order',
  type: 'number'
},
{
  name: 'content_nl',
  type: 'markdown',
  required: true
}, {
  name: 'content_en',
  type: 'markdown',
  required: true
}]

// The menus a page can be placed in. The server only knows the Dutch names (value);
// the label is translated for the editor.
const MENU_ITEMS = [
  { value: 'Vereniging', labelKey: 'association' },
  { value: 'Trainingen', labelKey: 'trainings' },
  { value: 'Wedstrijden', labelKey: 'matches' },
  { value: 'Leden', labelKey: 'members' }
]

const PageForm = ({ values, setValue, children, invalidFields = [] }) => {
  const { t } = useTranslation('navigation')
  const menuOptions = MENU_ITEMS.map(item => ({ value: item.value, label: t(item.labelKey) }))

  // One form field, using the definition from pageFields
  const field = (name, extraProps = {}) => {
    const definition = pageFields.find(f => f.name === name)
    return (
      <FormField
        modelName='page'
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
      {/* Titles NL / EN next to each other */}
      <Row>
        <Col md={6}>{field('page_title_nl')}</Col>
        <Col md={6}>{field('page_title_en')}</Col>
      </Row>

      {/* Menu (dropdown) and sort order */}
      <Row>
        <Col md={6}>{field('menu_item', { options: menuOptions })}</Col>
        <Col md={6}>{field('sort_order')}</Col>
      </Row>

      {/* Checkboxes next to each other */}
      <div className='d-flex flex-wrap'>
        <div className='mr-4'>{field('is_highlight')}</div>
        <div>{field('is_public')}</div>
      </div>

      {/* Content: full width (markdown editor later) */}
      {field('content_nl')}
      {field('content_en')}
      {children}
    </Form>
  )
}

export default PageForm
