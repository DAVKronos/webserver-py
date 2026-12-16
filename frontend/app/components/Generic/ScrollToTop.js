import { useEffect, useRef } from 'react'
import { useHistory, useLocation } from 'react-router-dom'

// Opening another page starts at the top of that page.
// Exceptions (no scrolling here):
// - links with a #hash: the page scrolls to that item itself (the "back" buttons, e.g. #news-123)
// - the browser's own back / forward buttons (POP): the browser keeps its position
// - only the ?query changes on the same page (filters, "Load more", agenda month)
// - previous / next photo on the photo page (history.replace): the photo stays in view
const ScrollToTop = () => {
  const { pathname, hash } = useLocation()
  const history = useHistory()
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (pathname === previousPath.current) return
    previousPath.current = pathname
    if (hash) return
    if (history.action !== 'PUSH') return
    window.scrollTo(0, 0)
  }, [pathname, hash, history])

  return null
}

export default ScrollToTop
