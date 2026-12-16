import React, { useState, useContext, useEffect, useRef } from 'react'
import { Nav, Navbar, NavDropdown, Container, Button, Image } from 'react-bootstrap'
import { NavLink, useLocation } from 'react-router-dom'
import UserMenu, { MobileUserMenu } from './LoginMenu'
import { useQuery } from 'react-query'
import { getPages } from './queries'
import { useTranslation } from 'react-i18next'
import { BsBoxArrowUpRight } from 'react-icons/bs'
import missingAvatar from '../../images/avatar-missing.png'
import { authContext } from '../../utils/AuthContext'
// import LanguageSwitch from './LanguageSwitch' // replaced by NavLanguageSwitch
import NavLanguageSwitch from './NavLanguageSwitch'
import logo from '../../images/kronos-logo-icon.svg'
import MultiLanguageText from "../Generic/MultiLanguageText";

function getPagesForMenu (pages, title) {
  return pages.filter((page) => {
    return page.menu_item === title
  })
}

function getPageLinksForMenu (pages, title) {
  return getPagesForMenu(pages, title).map(page => {
    return <NavDropdown.Item key={page.page_title_nl} as={NavLink} to={`/${page.page_title_nl}`} /* href={`/${page.page_title_nl}`} */>{page.page_title_nl}</NavDropdown.Item>
  })
}

function getHighlightPages (pages) {
  return pages.filter((page) => { 
    return page.is_highlight
  }).map(page => {
    // Highlighted pages as light buttons, on the right next to the user menu
    return (
      <Button key={page.page_title_nl} as={NavLink} to={`/${page.page_title_nl}`} variant='light' className='nav-highlight-btn'>
        <MultiLanguageText nl={page.page_title_nl} en={page.page_title_en} />
      </Button>
    )
  })
}

const NavBar = () => {
  // Mobile menu open/closed. It closes when you go to another page (also via dropdown items,
  // the user menu or the logo), and when you pick an item that opens elsewhere (external links).
  const [expanded, setExpanded] = useState(false)
  const location = useLocation()
  useEffect(() => { setExpanded(false) }, [location.pathname, location.search])

  // Mobile: the opened menu fills exactly the visible screen below the bar and scrolls by itself.
  // Measured with window.innerHeight (the part of the screen you can actually see): CSS 100vh on
  // phones also counts the space behind the browser's address/tool bars, so the last items would
  // end up out of reach. Re-measured when the screen size changes (bars hiding, rotating).
  // Measured from the bottom of the bar (logo / menu button row): the menu itself is still hidden
  // (display: none) at the moment it opens, so measuring the menu gave 0 and it became too tall.
  const collapseRef = useRef(null)
  const navbarRef = useRef(null)
  const setMenuHeight = () => {
    const menu = collapseRef.current
    const bar = navbarRef.current
    if (!menu || !bar || window.innerWidth >= 992) return
    const rowBottoms = ['.navbar-brand', '.navbar-toggler']
      .map(selector => bar.querySelector(selector))
      .filter(Boolean)
      .map(element => element.getBoundingClientRect().bottom)
    const top = Math.max(0, ...rowBottoms)
    menu.style.setProperty('--menu-height', `${window.innerHeight - top}px`)
  }
  useEffect(() => {
    if (!expanded) return
    setMenuHeight()
    window.addEventListener('resize', setMenuHeight)
    return () => window.removeEventListener('resize', setMenuHeight)
  }, [expanded])

  const { isLoading, isError, data } = useQuery('pages', getPages)
  const { t } = useTranslation('navigation')
  const pages = data || []
  const { user } = useContext(authContext)
  const memberPages = getPageLinksForMenu(pages, 'Leden')
  return (
    <Navbar ref={navbarRef} id='navbar-kronos' expand='lg' variant='dark' expanded={expanded} onToggle={setExpanded} onSelect={() => setExpanded(false)}>
      {/* When brand + menu don't fit on one line, the menu wraps to a second line by itself
          (flexbox wrap). justify-content-center then centres the brand alone on the first line.
          On one line nothing changes: the menu grows to fill the space, so the brand stays on the left.
          flex-wrap is needed because Bootstrap sets `flex-wrap: nowrap` on the container from the lg breakpoint. */}
      <Container className='flex-wrap justify-content-center'>
      <Navbar.Brand as={NavLink} to='/' href='/' exact>
        {/* Very narrow screens: first the logo disappears, then "D.A.V.", so the bar stays on
            one line with the menu button top right (Header.scss) */}
        <img src={logo} alt='' className='navbar-brand-logo' />
        <span className='navbar-brand-prefix'>D.A.V.&nbsp;</span>Kronos
      </Navbar.Brand>
      {/* NL | EN on mobile: outside the collapsible menu, next to the menu button (hidden from lg) */}
      <NavLanguageSwitch className='d-flex d-lg-none ml-auto mr-3' />
      {/* Menu button (mobile): profile photo when logged in, otherwise the hamburger */}
      {user
        ? (
          <Navbar.Toggle aria-controls='basic-navbar-nav' className='navbar-toggler--avatar'>
            <Image src={user.avatar_file?.path || missingAvatar} alt={t('menu')} roundedCircle className='navbar-avatar' />
          </Navbar.Toggle>
          )
        : <Navbar.Toggle aria-controls='basic-navbar-nav' />}
      <Navbar.Collapse id='basic-navbar-nav' className='flex-wrap' ref={collapseRef} onEntering={setMenuHeight} onEntered={setMenuHeight}>
        <Nav>
          {/* Association: agenda, committees, association pages, photos */}
          <NavDropdown title={t('association')} id='basic-nav-dropdown'>
            <NavDropdown.Item as={NavLink} to='/agendaitems'>{t('agenda')}</NavDropdown.Item>
            <NavDropdown.Item as={NavLink} to='/newsitems'>{t('news')}</NavDropdown.Item>
            <NavDropdown.Item as={NavLink} to='/Committees' /* href='/Committees' */>{t('committees')}</NavDropdown.Item>
            {getPageLinksForMenu(pages, 'Vereniging')}
            <NavDropdown.Item as={NavLink} to='/photoalbums'>{t('photos')}</NavDropdown.Item>
            {/* Documents moved to the user dropdown (LoginMenu.js) */}
          </NavDropdown>
          <NavDropdown title={t('trainings')} id='basic-nav-dropdown'>
            {getPageLinksForMenu(pages, 'Trainingen')}
          </NavDropdown>
          <NavDropdown title={t('matches')} id='basic-nav-dropdown'>
            {/* External sites: icon in front, open in a new tab */}
            <NavDropdown.Item target='_blank' rel='noopener noreferrer' href='http://www.campusloop.nl'><BsBoxArrowUpRight /> Campusloop</NavDropdown.Item>
            <NavDropdown.Item target='_blank' rel='noopener noreferrer' href='http://jkg.kronos.nl'><BsBoxArrowUpRight /> Johan Knaap Games</NavDropdown.Item>
            <NavDropdown.Item target='_blank' rel='noopener noreferrer' href='http://nsk.kronos.nl'><BsBoxArrowUpRight /> NSK Kronos</NavDropdown.Item>
            <NavDropdown.Item target='_blank' rel='noopener noreferrer' href='http://beermile.kronos.nl'><BsBoxArrowUpRight /> Beermile</NavDropdown.Item>
            {getPageLinksForMenu(pages, 'Wedstrijden')}
          </NavDropdown>
          {/* Agenda and Photos moved into the Association dropdown */}
          {/* Members: only for logged-in members, with the pages whose menu item is "Leden" */}
          {user && memberPages.length > 0 && (
            <NavDropdown title={t('members')} id='members-nav-dropdown'>
              {memberPages}
            </NavDropdown>
          )}

        </Nav>
        <Nav className='ml-auto'>
          {/* Group around the highlighted page buttons: spacing between them via gap (Header.scss) */}
          <div className='nav-highlight-group'>
            {getHighlightPages(pages)}
          </div>
          {/* "Users" link moved to the user dropdown (LoginMenu.js) */}
          {/* Desktop: dropdown (avatar / Login). Mobile: the same items as normal menu items. */}
          <div className='d-none d-lg-flex'><UserMenu /></div>
          <div className='d-block d-lg-none'><MobileUserMenu /></div>
          {/* NL | EN on larger screens: right of the user menu (hidden on mobile) */}
          <NavLanguageSwitch className='d-none d-lg-flex ml-2' />
          {/* <LanguageSwitch /> */}
        </Nav>
      </Navbar.Collapse>
      </Container>
    </Navbar>
  )
}

export default NavBar
