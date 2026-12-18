import React from 'react'
import FormField from '../Generic/FormField'
import { Form } from 'react-bootstrap'

const mailingListFields = [
  { name: 'name', type: 'text', required: true },
  { name: 'description', type: 'textarea', required: false },
  { name: 'local_part', type: 'text', required: false }
]

const MailingListForm = ({ values, setValue, children }) => {
  return (
    <Form>
      {mailingListFields.map(({ name, type, required }) => (
        <FormField
          key={name}
          modelName='mailingList'
          fieldName={name}
          value={values[name]}
          setValue={(value) => setValue(name, value)}
          type={type}
          required={required}
        />
      ))}
      {children}
    </Form>
  )
}

export default MailingListForm
