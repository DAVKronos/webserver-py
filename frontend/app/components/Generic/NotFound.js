import React from 'react'
import { Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

// "404: Page not found" with "Are you lost?" and a button back to the homepage.
// Shown for addresses that don't exist (e.g. a removed info page).
const NotFound = () => {
  const { t } = useTranslation('generic')
  return (
    <div className='text-center mt-5 mb-5'>
      <h1>{t('notFoundTitle')}</h1>
      <h6 className='mt-3 mb-4'>{t('notFoundText')}</h6>
      <Button variant='primary' as={Link} to='/'>{t('returnHome')}</Button>
    </div>
  )
}

export default NotFound
