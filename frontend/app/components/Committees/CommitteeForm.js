import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col } from 'react-bootstrap'


const committeeFields = [
  {
    name: 'name_nl',
    type: 'text',
    required: true
  },
  {
    name: 'name_en',
    type: 'text',
    required: true
  },
  {
    name: 'description_nl',
    type: 'textarea',
    required: true
  },
  {
    name: 'description_en',
    type: 'textarea',
    required: true
  }
]


// Layout: name NL | EN, then the descriptions full width (150px high, resizable)
const CommitteeForm = ({ values, setValue, children, invalidFields = [] }) => {
  const field = (name, extraProps = {}) => {
    const definition = committeeFields.find(f => f.name === name)
    return (
      <FormField
        modelName='Committee'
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
  const shortTextarea = { className: 'form-field-textarea form-field-textarea--xs' }

  return (
    <Form>
      <Row>
        <Col md={6}>{field('name_nl')}</Col>
        <Col md={6}>{field('name_en')}</Col>
      </Row>
      {field('description_nl', shortTextarea)}
      {field('description_en', shortTextarea)}
      {children}
    </Form>
  )
}

export default CommitteeForm
