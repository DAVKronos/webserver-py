import React from 'react'
import FormField from '../Generic/FormField'
import { Form, Row, Col } from 'react-bootstrap'
//import { useForm, Controller } from 'react-hook-form'
import { getUserTypes } from './queries'

// All fields in a sensible order
const newUserFields = [
  // --- SECTION 1: CORE IDENTIFICATION ---
  {
    name: 'name',
    type: 'text',
    required: true,
    adminOnly: true
  },
  {
    name: 'initials',
    type: 'text',
    required: true,
    adminOnly: true
  },
  {
    name: 'email',
    type: 'text',
    required: true,
    adminOnly: true
  },
  {
    name: 'birthdate',
    type: 'date',
    required: true,
    adminOnly: true
  },
  {
    name: 'sex',
    type: 'text',
    required: true,
    options: ['Male', 'Female', 'Other'],
    adminOnly: false
  },

  // --- SECTION 2: CONTACT & ADDRESS ---
  {
    name: 'phonenumber',
    type: 'text',
    required: true,
    adminOnly: false
  },
  {
    name: 'address',
    type: 'text',
    required: true,
    adminOnly: false
  },
  {
    name: 'postalcode',
    type: 'text',
    required: true,
    adminOnly: false
  },
  {
    name: 'city',
    type: 'text',
    required: true,
    adminOnly: false
  },

  // --- SECTION 3: INSTITUTION & MEMBERSHIP ---
  {
    name: 'institution',
    type: 'text',
    required: true,
    adminOnly: false
  },
  {
    name: 'user_type_id',
    type: 'reference',
    itemQuery: [['user_types'], getUserTypes],
    adminOnly: true
  },
  {
    name: 'joined_in',
    type: 'number',
    required: true,
    adminOnly: false
  },

  // --- SECTION 4: FINANCIAL & ADMINISTRATIVE ---
  {
    name: 'unioncard_number',
    type: 'text',
    required: true,
    adminOnly: true
  },
  {
    name: 'bank_account_number',
    type: 'text',
    required: true,
    adminOnly: true
  }
]

const limitedEditUserFields = [
  {
    name: 'name',
    type: 'text',
    required: true
  },
  {
    name: 'initials',
    type: 'text',
    required: true
  },
  {
    name: 'email',
    type: 'text',
    required: true
  },
  {
    name: 'birthdate',
    type: 'date',
    required: true
  },
  {
    name: 'phonenumber',
    type: 'text',
    required: true
  },
  {
    name: 'address',
    type: 'text',
    required: true
  },
  {
    name: 'postalcode',
    type: 'text',
    required: true
  },
  {
    name: 'city',
    type: 'text',
    required: true
  },
  {
    name: 'institution',
    type: 'text',
    required: true
  },
  {
    name: 'sex',
    type: 'text',
    required: true,
    options: ['Male', 'Female', 'Other']
  },
  {
    name: 'unioncard_number',
    type: 'text',
    required: true
  },
  {
    name: 'bank_account_number',
    type: 'text',
    required: true
  },
  {
    name: 'license_number',
    type: 'text'
  },
  {
    name: 'avatar',
    type: 'file'
  }
]

const adminEditUserFields = [
  {
    name: 'name',
    type: 'text',
    required: true
  },
  {
    name: 'initials',
    type: 'text',
    required: true
  },
  {
    name: 'email',
    type: 'text',
    required: true
  },
  {
    name: 'birthdate',
    type: 'date',
    required: true
  },
  {
    name: 'user_type_id',
    type: 'reference',
    itemQuery: [['user_types'], getUserTypes]
  },
  {
    name: 'joined_in',
    type: 'number',
    required: true
  },
  ...limitedEditUserFields
]

// Layout (fields the user may not edit are left out; an empty half of a row stays empty):
// profile image / initials + full name / gender + date of birth / phone + email / IBAN /
// institution + student number / address / city + postal code / membership type /
// AU license number / joined in
const UserForm = ({ values, setValue, children, fields, invalidFields = [], currentAvatar }) => {
  const has = (name) => fields.some(f => f.name === name)

  const field = (name, extraProps = {}) => {
    const definition = fields.find(f => f.name === name)
    if (!definition) return null
    const { type, required, itemQuery, adminOnly, ...otherProps } = definition
    return (
      <FormField
        {...otherProps}
        modelName='user'
        fieldName={name}
        value={values[name]}
        setValue={(v) => setValue(name, v)}
        type={type}
        required={required}
        itemQuery={itemQuery}
        invalid={invalidFields.includes(name)}
        {...extraProps}
      />
    )
  }

  // Two fields next to each other (stacked on phones)
  const pair = (left, right) => (has(left) || has(right)) && (
    <Row>
      <Col md={6}>{field(left)}</Col>
      <Col md={6}>{field(right)}</Col>
    </Row>
  )

  return (
    <Form>
      {/* Profile image: the photo itself is in the header (top right), so the field is 3/4 wide */}
      {has('avatar') && (
        <Row>
          <Col md={9}>{field('avatar', { preview: currentAvatar, showPreview: false })}</Col>
        </Row>
      )}
      {pair('initials', 'name')}
      {pair('sex', 'birthdate')}
      {pair('phonenumber', 'email')}
      {field('bank_account_number')}
      {pair('institution', 'unioncard_number')}
      {field('address')}
      {pair('city', 'postalcode')}
      {field('user_type_id')}
      {field('license_number')}
      {field('joined_in')}
      {children}
    </Form>
  )
}

export default UserForm
export { limitedEditUserFields, adminEditUserFields, newUserFields }
