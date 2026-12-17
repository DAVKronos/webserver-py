import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Image, Form, Button, Table, Card, Row, Col } from 'react-bootstrap'
import { useQuery } from 'react-query'
import { useTranslation } from 'react-i18next'
import { BsPlusLg, BsCaretUpFill, BsCaretDownFill } from 'react-icons/bs'
import { subject } from '@casl/ability'
import { getUsers, getUserTypes } from './queries'
import { format } from '../../utils/date-format'
import { Can, ability } from '../../utils/auth-helper'
import missingAvatar from '../../images/avatar-missing.png'

// Sortable columns: how to read the value to sort on
const sortValues = {
  name: user => user.name || '',
  birthdate: user => (user.birthdate ? new Date(user.birthdate).getTime() : 0),
  email: user => user.email || ''
}

// Member card (for members without access to the full table): green top with the photo
// half over it, name in green, member type and birthday. Hover: photo zooms and darkens,
// like the news cards. The whole card links to the profile. Styling: Users.scss
const UserCard = ({ user, typeName, lang }) => (
  <Card className='user-card h-100' id={`user-${user.id}`}>
    <div className='user-card__top bg-primary' />
    <Card.Body className='text-center pt-0'>
      <div className='user-card__avatar'>
        <Image src={user.avatar_file?.path || missingAvatar} alt='' roundedCircle />
      </div>
      <h5 className='green mt-2 mb-1 text-break'>
        <Link to={`/users/${user.id}`} className='stretched-link text-reset text-decoration-none'>{user.name}</Link>
      </h5>
      {typeName && <p className='mb-1'><em>{typeName}</em></p>}
      {user.birthdate && (
        <p className='mb-0'>{format(user.birthdate, 'd MMMM yyyy', lang)}</p>
      )}
    </Card.Body>
  </Card>
)

// true on phones (narrower than Bootstrap's md breakpoint, 768px); follows resizing / rotating
const PHONE_QUERY = '(max-width: 767.98px)'
const useIsPhone = () => {
  const [isPhone, setIsPhone] = useState(() => window.matchMedia(PHONE_QUERY).matches)
  useEffect(() => {
    const media = window.matchMedia(PHONE_QUERY)
    const onChange = () => setIsPhone(media.matches)
    // addListener: older Safari versions don't support addEventListener on media queries
    media.addEventListener ? media.addEventListener('change', onChange) : media.addListener(onChange)
    return () => (media.removeEventListener ? media.removeEventListener('change', onChange) : media.removeListener(onChange))
  }, [])
  return isPhone
}

// Placeholders while the members load: cards (green top, round photo, name / type / birthday bars)
// or, for the table, rows with a small photo circle and bars
const UserCardsSkeleton = ({ count = 8 }) => (
  <Row className='mb-5' aria-hidden='true'>
    {[...Array(count)].map((_, i) => (
      <Col key={i} xs={6} md={4} lg={3} className='mb-4'>
        <Card className='user-card h-100 placeholder-glow'>
          <div className='user-card__top bg-primary' />
          <Card.Body className='text-center pt-0'>
            <div className='user-card__avatar'>
              <span className='placeholder d-block w-100 h-100' />
            </div>
            <span className={`placeholder d-block mx-auto mt-2 mb-2 ${i % 2 ? 'w-50' : 'w-75'}`} style={{ height: '1.1rem' }} />
            <span className='placeholder d-block mx-auto w-50 mb-1' />
            <span className='placeholder d-block mx-auto w-50' />
          </Card.Body>
        </Card>
      </Col>
    ))}
  </Row>
)

const UserTableSkeleton = ({ count = 8 }) => (
  <Table striped responsive size='sm' className='mb-5 placeholder-glow' aria-hidden='true'>
    <tbody>
      {[...Array(count)].map((_, i) => (
        <tr key={i}>
          <td className='align-middle text-center' style={{ width: 60 }}>
            <span className='placeholder rounded-circle' style={{ width: 36, height: 36 }} />
          </td>
          <td className='align-middle'><span className={`placeholder ${i % 2 ? 'w-50' : 'w-75'}`} /></td>
          <td className='align-middle'><span className='placeholder w-75' /></td>
          <td className='align-middle'><span className='placeholder w-100' /></td>
        </tr>
      ))}
    </tbody>
  </Table>
)

// Header cell that can be clicked to sort
const SortHeader = ({ column, sort, onSort, children }) => (
  <th
    onClick={() => onSort(column)}
    className='text-nowrap'
    style={{ cursor: 'pointer', userSelect: 'none' }}
    aria-sort={sort.column === column ? (sort.ascending ? 'ascending' : 'descending') : 'none'}
  >
    {children}{' '}
    {sort.column === column && (sort.ascending ? <BsCaretUpFill /> : <BsCaretDownFill />)}
  </th>
)

const Users = () => {
  const { t, i18n } = useTranslation('userpage')
  const lang = i18n.language?.startsWith('nl') ? 'nl' : 'en'

  const { isLoading, data: users = [] } = useQuery('users', getUsers)
  const location = useLocation()

  // Coming back from a profile (#user-123): scroll that member's row into view
  useEffect(() => {
    if (!isLoading && location.hash) {
      const row = document.getElementById(location.hash.slice(1))
      if (row) row.scrollIntoView({ block: 'center' })
    }
  }, [isLoading, location.hash])
  const { data: userTypes = [] } = useQuery('usertypes', getUserTypes)

  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState({ column: 'name', ascending: true }) // default: name A-Z

  // The table only for those who may see contact details, and not on phones (too wide):
  // everyone else, and admins on a phone, get the cards
  const isPhone = useIsPhone()
  const showTable = ability.can('view.extended', 'User') && !isPhone

  const userTypeName = (userType) => (lang === 'nl' ? (userType.name_nl || userType.name) : (userType.name_en || userType.name))

  // Number of members per user type, for the dropdown
  const countPerType = users.reduce((counts, user) => {
    counts[user.user_type_id] = (counts[user.user_type_id] || 0) + 1
    return counts
  }, {})

  // Filter (type + search on name/email), then sort
  const query = search.trim().toLowerCase()
  const shownUsers = users
    .filter(user => !typeFilter || String(user.user_type_id) === typeFilter)
    .filter(user => !query ||
      (user.name || '').toLowerCase().includes(query) ||
      (user.email || '').toLowerCase().includes(query))
    .sort((a, b) => {
      const getValue = sortValues[sort.column]
      const x = getValue(a)
      const y = getValue(b)
      const result = typeof x === 'number' ? x - y : String(x).localeCompare(String(y), lang)
      return sort.ascending ? result : -result
    })

  // Click on a column header: sort on it, click again to reverse
  const onClickSort = (column) => {
    setSort(current => ({
      column,
      ascending: current.column === column ? !current.ascending : true
    }))
  }

  return (
    <>
      {/* Title with the "new member" button on the right */}
      <div className='d-flex flex-wrap justify-content-between align-items-center mt-4 mb-3'>
        <h1 className='m-0 mr-3'>{t('kronauts')}</h1>
        <Can I='create' a='User'>
          <Button size='sm' variant='warning' className='my-2' as={Link} to='/users/new'>
            <BsPlusLg />{' '}
            {t('generic:addModel', { model: t('models:modelNames.user', { count: 1 }) })}
          </Button>
        </Can>
      </div>

      {/* Filter options + search, on one line */}
      <div className='d-flex flex-wrap align-items-center mb-3'>
        <h6 className='mb-0 mr-2'>{t('filterOptions')}</h6>
        <Form.Control
          as='select'
          className='w-auto mr-4 mb-2 mb-md-0'
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value)}
        >
          <option value=''>{t('allMembers')} ({users.length})</option>
          {userTypes.filter(userType => countPerType[userType.id]).map(userType => (
            <option key={userType.id} value={userType.id}>
              {userTypeName(userType)} ({countPerType[userType.id]})
            </option>
          ))}
        </Form.Control>

        <h6 className='mb-0 mr-2'>{t('search')}</h6>
        <Form.Control
          type='search'
          className='w-auto flex-grow-1'
          placeholder={showTable ? t('searchPlaceholder') : t('searchNamePlaceholder')} // members only see names
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {isLoading && (showTable ? <UserTableSkeleton /> : <UserCardsSkeleton />)}

      {/* Members without access to contact details: cards, 4 per row */}
      {!isLoading && !showTable && (
        shownUsers.length === 0
          ? <p className='text-muted'>{t('noResults')}</p>
          : (
            <Row className='mb-5'>
              {shownUsers.map(user => {
                const userType = userTypes.find(type => type.id === user.user_type_id)
                return (
                  <Col key={user.id} xs={6} md={4} lg={3} className='mb-4'>
                    <UserCard user={user} typeName={userType ? userTypeName(userType) : ''} lang={lang} />
                  </Col>
                )
              })}
            </Row>
            )
      )}

      {/* Board / admins (contact details): the table */}
      {!isLoading && showTable && (
        <Table striped responsive size='sm' className='mb-5'>
          <thead>
            <tr>
              <th />
              {/* Sortable: name, birthday, email */}
              <SortHeader column='name' sort={sort} onSort={onClickSort}>{t('name')}</SortHeader>
              <SortHeader column='birthdate' sort={sort} onSort={onClickSort}>{t('birthday')}</SortHeader>
              <Can I='view.extended' this='User'>
                <SortHeader column='email' sort={sort} onSort={onClickSort}>{t('email')}</SortHeader>
                <th className='text-nowrap'>{t('phone')}</th>
                <th className='text-nowrap'>{t('address')}</th>
                <th className='text-nowrap'>{t('studentNo')}</th>
                <th className='text-nowrap'>{t('auNo')}</th>
              </Can>
              <Can I='edit' a='User'>
                <th className='text-nowrap'>{t('actions')}</th>
              </Can>
            </tr>
          </thead>
          <tbody>
            {shownUsers.map(user => (
              <tr key={user.id} id={`user-${user.id}`}>
                <td className='align-middle text-center'>
                  {/* Photo and name both link to the profile (green on hover: .link-subtle in App.scss) */}
                  <Link to={`/users/${user.id}`} className='link-subtle'>
                    <Image
                      src={user.avatar_file?.path || missingAvatar}
                      alt=''
                      roundedCircle
                      style={{ width: 36, height: 36, objectFit: 'cover' }}
                    />
                  </Link>
                </td>
                <td className='align-middle'>
                  <Link to={`/users/${user.id}`} className='link-subtle'>{user.name}</Link>
                </td>
                <td className='align-middle'>{user.birthdate ? format(user.birthdate, 'P', lang) : '-'}</td>
                {/* Email may only wrap right after the @ (<wbr />), and only when needed */}
                <Can I='view.extended' this='User'>
                <td className='align-middle'>
                  {user.email
                    ? (
                      <a href={`mailto:${user.email}`}>
                        {user.email.includes('@')
                          ? <>{user.email.split('@')[0]}@<wbr />{user.email.split('@').slice(1).join('@')}</>
                          : user.email}
                      </a>
                      )
                    : '-'}
                </td>
                {/* Phone number may wrap, so this column can be narrow */}
                <td className='align-middle text-break'>{user.phonenumber || '-'}</td>
                
                  <td className='align-middle text-break'>
                    {user.address || user.city
                      ? `${user.address || ''}, ${user.postalcode || ''} ${user.city || ''}`
                      : '-'}
                  </td>
                  <td className='align-middle'>{user.unioncard_number || '-'}</td>
                  <td className='align-middle'>{user.license_number || '-'}</td>
                </Can>
                <Can I='edit' a='User'>
                  <td className='align-middle text-nowrap'>
                    <Can I='edit' this={subject('User', user)}>
                      <Button size='sm' variant='warning' as={Link} to={`/users/${user.id}/edit`}>
                        {t('generic:edit')}
                      </Button>
                    </Can>
                  </td>
                </Can>
              </tr>
            ))}
            {shownUsers.length === 0 && (
              <tr>
                <td colSpan={10} className='text-center text-muted'>{t('noResults')}</td>
              </tr>
            )}
          </tbody>
        </Table>
      )}
    </>
  )
}

export default Users
