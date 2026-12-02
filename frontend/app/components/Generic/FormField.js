import React, { useState } from 'react'
import { Col, Form, Row } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import DatePicker, { registerLocale } from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { nl, enGB as en } from 'date-fns/locale'
import DefaultSpinner from './Spinner'
import Select from 'react-select'

import { useQuery } from 'react-query'
import { langFromLocale } from '../../utils/date-format'

registerLocale('nl', nl)
registerLocale('en', en)

// invalid: highlight the field in red with "This field is required" below it
const FormField = ({ modelName, fieldName, value, setValue, type, required, invalid = false, ...props }) => {
  const { t } = useTranslation('generic')
  return (
    <Form.Group as={Row} controlId={fieldName}>
      <Form.Label column sm='2'>
        <FieldLabel modelName={modelName} fieldName={fieldName} required={required} />
      </Form.Label>
      <Col sm='10'>
        <FieldControl setValue={setValue} value={value} type={type} required={required} invalid={invalid} {...props} />
        {invalid && <div className='invalid-feedback d-block'>{t('requiredField')}</div>}
      </Col>
    </Form.Group>
  )
}

// Red border for react-select dropdowns (they don't use Bootstrap's is-invalid class)
const invalidSelectStyles = {
  control: (base) => ({ ...base, borderColor: '#dc3545', '&:hover': { borderColor: '#dc3545' } })
}

const FieldLabel = ({ modelName, fieldName, required }) => {
  const { t } = useTranslation('models')
  return (
    <>
      {t(`${modelName}.${fieldName}`)}
      {required && <span className='text-danger' aria-hidden='true'> *</span>}
    </>
  )
}

const ReferenceControl = ({ value, setValue, required, itemQuery, multiple, invalid, ...props }) => {
  const { isLoading, data = [] } = useQuery(...itemQuery)

  const { i18n } = useTranslation()
  const lang = i18n.language
  const options = data.map(item => {
    // If name_nl or name_en exist, select the right language string. 
    // Fall back to a standard generic 'name' string if available.
    const labelText = item[`name_${lang}`] || item.name || item.name_en || 'Unnamed Option'
    
    return { 
      label: labelText, 
      value: item.id 
    }
  })

  let selectValue
  if (multiple) {
    selectValue = value ? value.map(v => options.find(option => option.value == v)) : null
  } else {
    selectValue = value ? options.find(option => option.value == value) : null
  }

  const onChange = newValue => {
    let transformedValue
    if (multiple) {
      transformedValue = newValue.map(v => v.value)
    } else {
      transformedValue = newValue ? newValue.value : null
    }
    setValue(transformedValue)
  }

  return (
    <Select
      options={options}
      value={selectValue}
      onChange={onChange}
      isLoading={isLoading}
      isDisabled={isLoading}
      isMulti={multiple}
      isClearable={!required}
      styles={invalid ? invalidSelectStyles : undefined}
    />
  )
}

const OptionControl = ({ value, setValue, required, options, invalid, ...props }) => {
  const selectOptions = options.map(option => ({ label: option, value: option }))

  const selectValue = value ? selectOptions.find(option => option.value == value) : null

  const onChange = newValue => {
    const transformedValue = newValue ? newValue.value : null
    setValue(transformedValue)
  }

  return (
    <Select
      options={selectOptions}
      value={selectValue}
      onChange={onChange}
      isClearable={!required}
      styles={invalid ? invalidSelectStyles : undefined}
    />
  )
}

const FieldControl = ({ type, value, setValue, required, itemQuery, invalid = false, ...props }) => {
  const { i18n } = useTranslation()
  if (type === 'reference') {
    const allProps = { type, value, setValue, required, itemQuery, invalid, ...props }
    return <ReferenceControl {...allProps} />
  } else if (type === 'date' || type === 'datetime' || type === 'time') {
    const lang = langFromLocale(i18n.language)
    let date = value
    if (!date) {
      date = new Date()
    } else if (!(date instanceof Date)) {
      date = new Date(date)
    }
    const { size } = props
    const className = `${size ? `form-control form-control-${size}` : 'form-control'}${invalid ? ' is-invalid' : ''}`

    if (type === 'datetime') {
      return (
        <DatePicker
          selected={date}
          locale={lang}
          showTimeSelect
          dateFormat='Pp'
          onChange={date => setValue(date)}
          className={className}
          show
        />
      )
    } else if (type === 'time') {
      return (
        <DatePicker
          selected={date}
          locale={lang}
          showTimeSelect
          showTimeSelectOnly
          timeIntervals={5}
          timeCaption='Time'
          dateFormat='p'
          className={className}
          onChange={date => setValue(date)}
          show
          {...props}
        />
      )
    }

    return (
      <DatePicker selected={date} locale={lang} className='form-control form-control-sm' onChange={(date) => setValue(date)} />
    )
  } else if (type === 'boolean') {
    return <Form.Check type='checkbox' checked={value} onChange={() => setValue(!value)} {...props} />
  } else if (type === 'text') {
    if (props.options) {
      return <OptionControl value={value} setValue={setValue} invalid={invalid} {...props} />
    }
    return <Form.Control type='text' value={value || ''} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
  } else if (type === 'textarea') {
    return <Form.Control as='textarea' className='form-field-textarea' value={value || ''} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
  } else if (type === 'number') {
    return <Form.Control type='number' value={value || ''} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
  } else if (type === 'file') {
    const handleFileUpload = (e) => {
      setValue(e.target.files[0])
    }
    return <Form.File onChange={handleFileUpload} isInvalid={invalid} {...props} />
  }
  return <Form.Control type={type || 'text'} value={value} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
}

export default FormField
export { FieldControl }
