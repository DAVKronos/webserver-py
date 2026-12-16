import React, { useState, useContext } from 'react'
import { Alert, Button, Form, NavDropdown, Nav, Image, Col, Card } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { login as loginRequest, logout as logoutRequest, Can } from '../../utils/auth-helper'
import { authContext } from '../../utils/AuthContext'
import { BsPersonFill, BsPeopleFill, BsFillCloudFill, BsFillGearFill, BsFolderFill } from 'react-icons/bs'
import DefaultSpinner from '../Generic/Spinner'
import { NavLink, Link, useHistory } from 'react-router-dom'
import missingAvatar from '../../images/avatar-missing.png'

const LoginMenu = ({ mobile = false }) => {
  const { t } = useTranslation('loginMenu')
  const [email, setEmail] = useState()
  const [password, setPassword] = useState()
  const [rememberMe, setRememberMe] = useState(true)
  const [loading, setLoading] = useState(false)
  const [incorrectCredentials, setIncorrectCredentials] = useState(false)
  const { login, logout } = useContext(authContext)
  const onFormSubmit = e => {
    e.preventDefault()
    setLoading(true)
    loginRequest(email, password, rememberMe).then((token) => {
      setLoading(false)
	    setIncorrectCredentials(false)
      login(token, rememberMe)
    })
      .catch((err) => {
	    setLoading(false)
	    setIncorrectCredentials(true)
      
      })
  }

  if (loading) {
    return <DefaultSpinner />
  }

  return (
    // mobile: inside the white card of the mobile menu (MobileUserMenu)
    <Form className={mobile ? '' : 'form-padding login-menu'} onSubmit={onFormSubmit}>
      {incorrectCredentials &&
        <Alert variant='danger'>{t('incorrectCredentials')}</Alert>}
      <Form.Group controlId='formBasicEmail'>
        <Form.Control
          type='email' placeholder={t('email')} onChange={e => {
            setEmail(e.target.value)
          }}
        />
      </Form.Group>

      <Form.Group controlId='formBasicPassword'>
        <Form.Control
          type='password' placeholder={t('password')} onChange={e => {
            setPassword(e.target.value)
          }}
        />
      </Form.Group>
      {/* Remember me: right aligned */}
      <Form.Group controlId='formBasicCheckbox' className='d-flex justify-content-end'>
        <Form.Check
          type='checkbox' label={t('rememberMe')} checked={rememberMe} onChange={() => {
            setRememberMe(!rememberMe)
          }}
        />
      </Form.Group>

      <Form.Row>
        <Col>
          <Button variant='primary' type='submit' block>
            {t('login')}
          </Button>
        </Col>
      </Form.Row>
      <Form.Row>
        <Col className='text-center mt-2'>
          <Link to='/users/forgot_password'>{t('forgotPassword')}</Link>
        </Col>
      </Form.Row>
    </Form>
  )
}

const LoggedInMenu = ({ user }) => {
  const history = useHistory()
  const firstName = user.name.split(' ')[0]
  const { t } = useTranslation('loginMenu')
  const { logout } = useContext(authContext)
  const onClickLogout = () => {
    logoutRequest().finally(() => {
      logout()
	    history.push('/')
    })
  }
  return (
    <>
      <div className='logged-in-menu'>
        <h4>{firstName}</h4>
      </div>

      <NavDropdown.Item as={NavLink} to={`/users/${user.id}`}><BsPersonFill /> {t('myProfile')}</NavDropdown.Item>
      <Can I='view' a='User'>
        <NavDropdown.Item as={NavLink} to='/users' exact><BsPeopleFill /> {t('navigation:users')}</NavDropdown.Item>
      </Can>
      <NavDropdown.Item active={false} target='_blank' href='https://cloud.kronos.nl'><BsFillCloudFill /> {t('kronosCloud')}</NavDropdown.Item>
      <NavDropdown.Item as={NavLink} to='/documents'><BsFolderFill /> {t('navigation:documents')}</NavDropdown.Item>
      <Can I='manage' this='all'>
        <NavDropdown.Item as={NavLink} to='/admin'><BsFillGearFill /> {t('admin')}</NavDropdown.Item>
      </Can>
      <NavDropdown.Divider />
      {/* Log out button (language switch is now in the nav bar) */}
      <div className='dropdown-actions'>
        <Button variant='danger' onClick={onClickLogout}>{t('logout')}</Button>
      </div>
    </>
  )
}

// Mobile side menu (NavBar.js): the user part as normal menu items, no dropdown.
// Logged in: first name (h2, white), the items with white icons, Log out at the very bottom below a divider.
// Logged out: the login form in a white card, always visible.
export const MobileUserMenu = () => {
  const { user, logout } = useContext(authContext)
  const history = useHistory()
  const { t } = useTranslation('loginMenu')

  if (!user) {
    return (
      <div className='mobile-user-menu'>
        <hr className='mobile-menu-divider' />
        {/* White card with the "Log in" heading and the form */}
        <Card className='mx-4 mb-2 text-body'>
          <Card.Body>
            <h2 className='green'>{t('login')}</h2>
            <LoginMenu mobile />
          </Card.Body>
        </Card>
      </div>
    )
  }

  const firstName = user.name.split(' ')[0]
  const onClickLogout = () => {
    logoutRequest().finally(() => {
      logout()
      history.push('/')
    })
  }
  return (
    <div className='mobile-user-menu'>
      <hr className='mobile-menu-divider' />
      <h2 className='text-white'>{firstName}</h2>
      <Nav className='flex-column'>
        <Nav.Link as={NavLink} to={`/users/${user.id}`}><BsPersonFill /> {t('myProfile')}</Nav.Link>
        <Can I='view' a='User'>
          <Nav.Link as={NavLink} to='/users' exact><BsPeopleFill /> {t('navigation:users')}</Nav.Link>
        </Can>
        <Nav.Link target='_blank' href='https://cloud.kronos.nl'><BsFillCloudFill /> {t('kronosCloud')}</Nav.Link>
        <Nav.Link as={NavLink} to='/documents'><BsFolderFill /> {t('navigation:documents')}</Nav.Link>
        <Can I='manage' this='all'>
          <Nav.Link as={NavLink} to='/admin'><BsFillGearFill /> {t('admin')}</Nav.Link>
        </Can>
      </Nav>
      {/* Log out: at the very bottom of the menu */}
      <div className='mobile-logout'>
        <hr className='mobile-menu-divider' />
        <Button variant='danger' block onClick={onClickLogout}>{t('logout')}</Button>
      </div>
    </div>
  )
}

const UserMenu = () => {
  const { user } = useContext(authContext)

  if (user) {
    const firstName = user.name.split(' ')[0]
    // const dropdownTitle = <><BsPersonFill />{firstName}</>
    const dropdownTitle = (
      <Image
        src={user.avatar_file?.path || missingAvatar}
        alt={firstName}
        roundedCircle
        className='navbar-avatar'
      />
    )
    return (
      <NavDropdown title={dropdownTitle} id='basic-nav-dropdown' alignRight className='user-menu'>
        <LoggedInMenu user={user} />
      </NavDropdown>
    )
  }
  return (
    <NavDropdown title='Login' id='basic-nav-dropdown' alignRight className='user-menu user-menu--login'>
      <LoginMenu />
    </NavDropdown>
  )
}

export default UserMenu
