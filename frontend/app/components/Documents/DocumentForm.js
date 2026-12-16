import React from 'react'
import FormField from '../Generic/FormField'
import { Form } from 'react-bootstrap'
import { getFolders } from './queries'

const folderPath = (folder, folders, language) => {
  const names = []
  const visited = new Set()
  let current = folder

  while (current && !visited.has(String(current.id))) {
    visited.add(String(current.id))
    names.unshift(current[`name_${language}`] || current.name || current.name_en || 'Unnamed Option')

    const parentId = current.parent_folder_id ?? current.folder_id
    current = parentId == null
      ? null
      : folders.find(item => Number(item.id) === Number(parentId))
  }

  return names.join('/')
}

const documentFields = [
  {
    name: 'name',
    type: 'text',
    required: true
  },
  {
    name: 'date',
    type: 'date',
    required: true
  },
  {
    name: 'public',
    type: 'boolean',
    required: true
  },
  {
    name: 'folder_id',
    type: 'reference',
    required: true,
    itemQuery: [['folders'], getFolders],
    getOptionLabel: (folder, folders, language) => folderPath(folder, folders, language)
  },
  {
    name: 'file',
    type: 'file',
    required: true
  }
]

// TODO: make required do something (with react-hook-form)
const documentForm = ({ values, setValue, children, invalidFields = [], isEditing = false }) => {
  const fields = isEditing
    ? documentFields.filter(({ name }) => name !== 'file' && name !== 'date')
    : documentFields

  return (
    <Form>
      {fields.map(
        ({ name, type, required, itemQuery, ...otherProps }) => {
          return (
            <FormField
              {...otherProps}
              key={name}
              modelName='document'
              fieldName={name}
              value={values[name]}
              setValue={(v) => setValue(name, v)}
              type={type}
              required={required}
              itemQuery={itemQuery}
              invalid={invalidFields.includes(name)}
            />
          )
        }
      )}
      {children}
    </Form>
  )
}

export default documentForm
