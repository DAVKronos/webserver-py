import React, { useState, useContext } from 'react'
import { Alert, Button, Form, NavDropdown, Image, Col } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { login as loginRequest, logout as logoutRequest, Can } from '../../utils/auth-helper'
import { authContext } from '../../utils/AuthContext'
import { BsPersonFill, BsPeopleFill, BsFillCloudFill, BsFillGearFill, BsFolderFill } from 'react-icons/bs'
import DefaultSpinner from '../Generic/Spinner'
import { NavLink, Link, useHistory } from 'react-router-dom'
import missingAvatar from '../../images/avatar-missing.png'

const LoginMenu = () => {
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
    <Form className='form-padding login-menu' onSubmit={onFormSubmit}>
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
        <Image src={user.avatar_file?.path} roundedCircle />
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
