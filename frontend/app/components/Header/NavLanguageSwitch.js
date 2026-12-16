import React from 'react'
import { Button } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'

// "NL | EN" switch in the nav bar, as link-style buttons. Active language white, the other one dark green.
// className sets the display (e.g. 'd-flex', 'd-none d-lg-flex'), so it can be shown per screen size
const NavLanguageSwitch = ({ className = 'd-flex' }) => {
  const { i18n } = useTranslation()
  const isEnglish = i18n.language?.startsWith('en')

  const linkClass = (active) => `p-0 ${active ? 'text-white' : 'dark-green'}`

  return (
    <div className={`align-items-center ${className}`} aria-label='Language'>
      <Button variant='link' className={linkClass(!isEnglish)} aria-pressed={!isEnglish} onClick={() => i18n.changeLanguage('nl')}>
        NL
      </Button>
      <span className='dark-green mx-1'>|</span>
      <Button variant='link' className={linkClass(isEnglish)} aria-pressed={isEnglish} onClick={() => i18n.changeLanguage('en')}>
        EN
      </Button>
    </div>
  )
}

export default NavLanguageSwitch
