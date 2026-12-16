import React, { useState, useEffect, useMemo } from 'react'
import { Form } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import DatePicker, { registerLocale } from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { nl, enGB as en } from 'date-fns/locale'
import DefaultSpinner from './Spinner'
import Select from 'react-select'
import MarkdownEditor from './MarkdownEditor'

import { useQuery } from 'react-query'
import { langFromLocale } from '../../utils/date-format'

registerLocale('nl', nl)
registerLocale('en', en)

// invalid: highlight the field in red with "This field is required" below it
// Label above the field (all forms). Checkboxes: Bootstrap custom checkbox (green, via $primary)
// with the label after the box.
const FormField = ({ modelName, fieldName, value, setValue, type, required, invalid = false, ...props }) => {
  const { t } = useTranslation('generic')
  const label = <FieldLabel modelName={modelName} fieldName={fieldName} required={required} />

  if (type === 'boolean') {
    return (
      <Form.Group controlId={fieldName}>
        <Form.Check
          custom
          type='checkbox'
          label={label}
          checked={Boolean(value)}
          onChange={() => setValue(!value)}
          isInvalid={invalid}
        />
      </Form.Group>
    )
  }

  // The markdown editor renders the label itself (same line as its Write / Preview buttons)
  if (type === 'markdown') {
    return (
      <Form.Group controlId={fieldName}>
        <MarkdownEditor value={value} setValue={setValue} invalid={invalid} label={label} {...props} />
        {invalid && <div className='invalid-feedback d-block'>{t('requiredField')}</div>}
      </Form.Group>
    )
  }

  return (
    <Form.Group controlId={fieldName}>
      <Form.Label>{label}</Form.Label>
      <FieldControl setValue={setValue} value={value} type={type} required={required} invalid={invalid} {...props} />
      {invalid && <div className='invalid-feedback d-block'>{t('requiredField')}</div>}
    </Form.Group>
  )
}

// Styles for react-select dropdowns:
// - menu above other form elements (custom checkboxes otherwise show through it)
// - red border when invalid (react-select doesn't use Bootstrap's is-invalid class)
const selectStyles = (invalid) => ({
  menu: (base) => ({ ...base, zIndex: 10 }),
  ...(invalid && {
    control: (base) => ({ ...base, borderColor: '#dc3545', '&:hover': { borderColor: '#dc3545' } })
  })
})

const FieldLabel = ({ modelName, fieldName, required }) => {
  const { t } = useTranslation('models')
  return (
    <>
      {t(`${modelName}.${fieldName}`)}
      {required && <span className='text-danger' aria-hidden='true'> *</span>}
    </>
  )
}

const ReferenceControl = ({ value, setValue, required, itemQuery, multiple, invalid, getOptionLabel, ...props }) => {
  const { isLoading, data = [] } = useQuery(...itemQuery)

  const { i18n } = useTranslation()
  const lang = i18n.language
  const options = data.map(item => {
    // If name_nl or name_en exist, select the right language string. 
    // Fall back to a standard generic 'name' string if available.
    const labelText = getOptionLabel
      ? getOptionLabel(item, data, lang)
      : item[`name_${lang}`] || item.name || item.name_en || 'Unnamed Option'
    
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
      styles={selectStyles(invalid)}
    />
  )
}

const OptionControl = ({ value, setValue, required, options, invalid, ...props }) => {
  // Options can be plain strings, or { value, label } when the shown text differs from the stored value
  const selectOptions = options.map(option => (typeof option === 'object' ? option : { label: option, value: option }))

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
      styles={selectStyles(invalid)}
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
          locale={lang}
          showTimeSelect
          // European style: day-month-year and 24-hour time (no AM/PM), also in the time list
          dateFormat='dd-MM-yyyy HH:mm'
          timeFormat='HH:mm'
          minDate={props.minDate}
          maxDate={props.maxDate}
          onChange={date => setValue(date)}
          className={className}
          // Disabled and empty: show an empty field instead of today's date
          selected={props.disabled && !value ? null : date}
          disabled={props.disabled}
          // Popup positioned relative to the window, so it is not cut off or squeezed by the form
          popperProps={{ strategy: 'fixed' }}
          popperPlacement='bottom-start'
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
          dateFormat='HH:mm'
          timeFormat='HH:mm'
          className={className}
          onChange={date => setValue(date)}
          show
          {...props}
        />
      )
    }

    return (
      <DatePicker selected={date} locale={lang} dateFormat='dd-MM-yyyy' className='form-control' onChange={(date) => setValue(date)} />
    )
  } else if (type === 'boolean') {
    return <Form.Check type='checkbox' checked={value} onChange={() => setValue(!value)} {...props} />
  } else if (type === 'text') {
    if (props.options) {
      return <OptionControl value={value} setValue={setValue} invalid={invalid} {...props} />
    }
    return <Form.Control type='text' value={value || ''} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
  } else if (type === 'markdown') {
    return <MarkdownEditor value={value} setValue={setValue} invalid={invalid} {...props} />
  } else if (type === 'textarea') {
    return <Form.Control as='textarea' className='form-field-textarea' value={value || ''} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
  } else if (type === 'number') {
    return <Form.Control type='number' value={value || ''} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
  } else if (type === 'file') {
    return <FileControl value={value} setValue={setValue} invalid={invalid} {...props} />
  }
  return <Form.Control type={type || 'text'} value={value} onChange={(e) => setValue(e.target.value)} isInvalid={invalid} {...props} />
}

// File upload. A browser can never pre-fill a file input, so we show the current image
// (preview prop) and a label saying it is kept, until a new file is chosen.
// showPreview={false}: no image above the field (the page shows it elsewhere, e.g. the edit member header)
// renderPreview(url): own preview instead of the plain image, e.g. in the shape the image gets on the site
const FileControl = ({ value, setValue, invalid, preview, showPreview = true, renderPreview, ...props }) => {
  const { t } = useTranslation('generic')
  const newFile = value instanceof File ? value : null

  // Preview of a newly chosen image (cleaned up when it changes)
  const newFileUrl = useMemo(() => (newFile && newFile.type.startsWith('image/') ? URL.createObjectURL(newFile) : null), [newFile])
  useEffect(() => () => newFileUrl && URL.revokeObjectURL(newFileUrl), [newFileUrl])

  const imageUrl = showPreview && (newFileUrl || (!newFile && preview))
  let label = t('noFileChosen')
  if (newFile) label = newFile.name
  else if (preview) label = t('currentFileKept')

  return (
    <>
      {imageUrl && (renderPreview
        ? renderPreview(imageUrl)
        : <img src={imageUrl} alt='' className='img-thumbnail d-block w-100 mb-2' />)}
      <Form.File
        custom
        label={label}
        data-browse={t('browse')}
        onChange={(e) => setValue(e.target.files[0])}
        isInvalid={invalid}
        {...props}
      />
    </>
  )
}

export default FormField
export { FieldControl }
