import React from 'react'
import {
  BrowserRouter as Router,
  Switch,
  Route
} from 'react-router-dom'

import Header from './components/Header/Header'
import HomePage from './components/HomePage/HomePage'
import NewsItemsRouter from './components/NewsItems'
import AgendaItemsRouter from './components/AgendaItems'
import PhotoAlbumsRouter from './components/PhotoAlbums'
import CommitteesRouter from './components/Committees'
import PagesRouter from './components/Pages'
import UsersRouter from './components/Users'
import AgendaItemTypesRouter from './components/AgendaItemTypes'
import DocumentRouter from './components/Documents'
import FolderRouter from './components/Documents/Folders'
import UserTypesRouter from './components/UserTypes'
import AdminRouter from './components/Admin'
import { Container } from 'react-bootstrap'
import PrivateRoute from './components/Generic/PrivateRoute'
import Footer from './components/Footer/Footer'
import Announcement from './components/HomePage/Announcement'
import ScrollToTop from './components/Generic/ScrollToTop'

const AppRouter = () => {
  return (
    <Router>
      {/* New page: start at the top (except "back" links with a #hash and the browser's back button) */}
      <ScrollToTop />
      <div className='app-layout'>
        <Header/>
        <div className='main'>
          {/* Homepage banner: outside the Container, so it is full width and touches the nav bar */}
          <Route exact path={['/', '/home']}>
            <Announcement />
          </Route>
          <Container fluid='lg'>
          <Switch>
            <Route exact path='/'>
              <HomePage key='home' />
            </Route>
            <Route exact path='/home'>
              <HomePage key='home'/>
            </Route>
            <Route path='/newsitems'>
              <NewsItemsRouter />
            </Route>
            <Route path='/agendaitems'>
              <AgendaItemsRouter />
            </Route>
            <Route path='/photoalbums'>
              <PhotoAlbumsRouter />
            </Route>
            <Route path='/committees'>
              <CommitteesRouter />
            </Route>
            <Route path='/pages'>
              <PagesRouter />
            </Route>
            <Route path='/users'>
              <UsersRouter />
            </Route>
            <Route path='/usertypes'>
              <UserTypesRouter />
            </Route>
            <Route path='/agendaitemtypes'>
              <AgendaItemTypesRouter />
            </Route>
            <Route path='/documents'>
              <DocumentRouter />
            </Route>
            <Route path='/folders'>
              <FolderRouter />
            </Route>
            <PrivateRoute path='/admin' component={AdminRouter} action='manage' subject='all' />
            <Route path='/:page_title_nl'>
              <PagesRouter />
            </Route>

          </Switch>
          </Container>
        </div>
        <Footer />
      </div>
    </Router>
  )
}

export default AppRouter
