import { useQuery } from 'react-query'
import { getAgendaitemTypes, getCommittees } from './queries'
import React, { useContext, useState } from 'react'
import FormField from '../Generic/FormField'
import { authContext } from '../../utils/AuthContext'
import { Form, Row, Col } from 'react-bootstrap'

const agendaItemFields = [{
  name: 'name_nl',
  type: 'text',
  required: true
}, {
  name: 'name_en',
  type: 'text',
  required: true
}, {
  name: 'agendaitem_type_id',
  type: 'reference',
  required: true,
  itemQuery: [['agendaitemtypes'], getAgendaitemTypes]
}, {
  name: 'date',
  type: 'datetime',
  required: true
}, {
  name: 'is_internal',
  type: 'boolean'
}, {
  name: 'description_nl',
  type: 'textarea'
}, {
  name: 'description_en',
  type: 'textarea'
}, {
  name: 'location',
  type: 'text'
}, {
  name: 'url',
  type: 'text'
}, {
  name: 'committee_id',
  type: 'reference',
  required: true,
  itemQuery: userId => [['committees'], getCommittees, { enabled: userId }]
}, {
  name: 'can_subscribe',
  type: 'boolean'
}, {
  name: 'subscription_deadline',
  type: 'datetime',
  conditionField: 'can_subscribe'
}, {
  name: 'max_subscriptions',
  type: 'number',
  conditionField: 'can_subscribe'
}]

const toDate = (value) => (value ? new Date(value) : null)

// Date/time for the backend: local time without timezone, "2026-12-06T09:00:00".
// The database column is TIMESTAMP WITHOUT TIME ZONE and the site reads these values as
// Dutch local time. A value with timezone ("...Z", what JSON makes of a Date) makes the
// server crash (500: can't subtract offset-naive and offset-aware datetimes).
const pad = (n) => String(n).padStart(2, '0')
const toLocalDateTime = (value) => {
  const d = toDate(value)
  if (!d || isNaN(d)) return null
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// Clean the form data before it goes to the backend:
// - no sign-up: max_subscriptions and subscription_deadline are null
// - an empty "max subscriptions" field becomes null (not ''), otherwise a whole number
// - the deadline is never after the activity, and defaults to the activity date
// - checkboxes that were never touched become false instead of undefined
// - date and deadline are sent as local time without timezone (see toLocalDateTime)
// - only the form's own fields are sent, not the nested objects the server returns
export const prepareAgendaItem = (values) => {
  const canSubscribe = Boolean(values.can_subscribe)
  const max = values.max_subscriptions
  const maxNumber = (max === '' || max === null || max === undefined) ? null : parseInt(max, 10)

  let deadline = canSubscribe ? (values.subscription_deadline || values.date || null) : null
  if (deadline && values.date && toDate(deadline) > toDate(values.date)) {
    deadline = values.date
  }

  // Only the fields of this form
  const formValues = {}
  agendaItemFields.forEach(({ name }) => {
    if (values[name] !== undefined) formValues[name] = values[name]
  })

  return {
    ...formValues,
    is_internal: Boolean(values.is_internal),
    can_subscribe: canSubscribe,
    max_subscriptions: canSubscribe && Number.isInteger(maxNumber) ? maxNumber : null,
    date: toLocalDateTime(values.date),
    subscription_deadline: toLocalDateTime(deadline)
  }
}

const AgendaItemForm = ({ values, setValue, children, invalidFields = [] }) => {
  const { user } = useContext(authContext)

  // The sign-up deadline follows the activity date, until the user changes the deadline themselves.
  // An existing deadline that differs from the date counts as "changed by the user".
  const [deadlineChanged, setDeadlineChanged] = useState(
    Boolean(values.subscription_deadline) && String(values.subscription_deadline) !== String(values.date)
  )

  const setField = (name, value) => {
    if (name === 'date') {
      setValue('date', value)
      const deadline = toDate(values.subscription_deadline)
      // Follow the date, or pull the deadline back if it would now be after the activity
      if (values.can_subscribe && (!deadlineChanged || (deadline && value && deadline > value))) {
        setValue('subscription_deadline', value)
      }
      return
    }

    if (name === 'subscription_deadline') {
      setDeadlineChanged(true)
      const date = toDate(values.date)
      setValue(name, date && value && value > date ? date : value) // never after the activity
      return
    }

    if (name === 'can_subscribe') {
      setValue(name, value)
      if (value) {
        // Turned on: start with the activity date as deadline
        if (!values.subscription_deadline) setValue('subscription_deadline', toDate(values.date))
      } else {
        // Turned off: clear the sign-up fields
        setValue('subscription_deadline', null)
        setValue('max_subscriptions', null)
        setDeadlineChanged(false)
      }
      return
    }

    if (name === 'max_subscriptions') {
      // Only whole numbers from 1; 0, negative or empty becomes an empty field (no limit)
      const number = parseInt(value, 10)
      setValue(name, Number.isInteger(number) && number >= 1 ? number : null)
      return
    }

    setValue(name, value)
  }
  const userId = user && user.id
  const canSubscribe = Boolean(values.can_subscribe)

  // One form field, using the definition from agendaItemFields
  const field = (fieldName, extraProps = {}) => {
    const { name, type, required, itemQuery, conditionField, ...otherProps } = agendaItemFields.find(f => f.name === fieldName)
    return (
      <FormField
        {...otherProps}
        modelName='agendaitem'
        fieldName={name}
        value={values[name]}
        setValue={(v) => setField(name, v)}
        type={type}
        required={required}
        invalid={invalidFields.includes(name)}
        itemQuery={name === 'committee_id' ? itemQuery(userId) : itemQuery}
        {...extraProps}
      />
    )
  }

  return (
    <Form>
      {/* Names NL / EN */}
      <Row>
        <Col md={6}>{field('name_nl')}</Col>
        <Col md={6}>{field('name_en')}</Col>
      </Row>

      {/* Type and committee */}
      <Row>
        <Col md={6}>{field('agendaitem_type_id')}</Col>
        <Col md={6}>{field('committee_id')}</Col>
      </Row>

      {field('is_internal')}

      {/* Location and link: full width */}
      {field('location')}
      {field('url')}

      {/* Date: half width */}
      <Row>
        <Col md={6}>{field('date')}</Col>
      </Row>

      {/* Sign-up: checkbox, then the fields (greyed out until sign-up is on) */}
      {field('can_subscribe')}
      <Row className={canSubscribe ? '' : 'text-muted'}>
        <Col md={6}>
          {field('subscription_deadline', { disabled: !canSubscribe, maxDate: toDate(values.date) || undefined })}
        </Col>
        <Col md={6}>
          {field('max_subscriptions', { disabled: !canSubscribe, min: 1, step: 1 })}
        </Col>
      </Row>

      {/* Descriptions: full width, 200px high */}
      {field('description_nl', { className: 'form-field-textarea form-field-textarea--small' })}
      {field('description_en', { className: 'form-field-textarea form-field-textarea--small' })}
      {children}
    </Form>
  )
}

export default AgendaItemForm
