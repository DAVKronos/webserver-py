import React, { useEffect } from 'react'
import { Prompt } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

// While photos are uploading: ask for confirmation before leaving the page,
// both for links inside the site (Prompt) and for closing / reloading the tab (beforeunload).
const UploadGuard = ({ active }) => {
  const { t } = useTranslation('photoAlbumPage')
  useEffect(() => {
    if (!active) return
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = '' // the browser shows its own "leave site?" message
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [active])
  return <Prompt when={active} message={t('uploadLeaveConfirm')} />
}

export default UploadGuard
