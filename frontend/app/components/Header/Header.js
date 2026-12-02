import React from 'react'
import Logo from './Logo'
import NavBar from './NavBar'

const Header = () => {
  return (
    // sticky-top (Bootstrap): the nav bar stays at the top of the screen while scrolling.
    // On <header> rather than the Navbar, because sticky only works within its parent element.
    <header className='sticky-top'>
      <NavBar/>
    </header>
  )
}

export default Header
