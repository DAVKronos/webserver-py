// Shared helpers for the news overview (NewsItems.js) and the article page (NewsItem.js)

// Number of news items shown at first, and added per "Load more" click
export const NEWS_STEP = 12

// Newest first. created_at comes from the API as text, so compare it as a date.
export function sortNewsItems (items = []) {
  return [...items].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

export function newsYear (item) {
  return new Date(item.created_at).getFullYear()
}

// The overview remembers its filter/position (e.g. "?year=2025&show=24") for this browser tab,
// so "Back to all news" can return to the same list.
const LIST_KEY = 'newsListSearch'

export function saveListSearch (search) {
  try { window.sessionStorage.setItem(LIST_KEY, search || '') } catch (e) { /* storage unavailable: ignore */ }
}

function readListSearch () {
  try { return window.sessionStorage.getItem(LIST_KEY) || '' } catch (e) { return '' }
}

// Link back to the overview, scrolled to this article:
// keeps the user's year filter (if the article is in that year), and shows enough items to include it.
export function newsListLinkFor (sortedItems, item) {
  const saved = new URLSearchParams(readListSearch())
  let year = saved.get('year')
  if (year && String(newsYear(item)) !== year) {
    year = String(newsYear(item))
  }

  const list = year ? sortedItems.filter(i => String(newsYear(i)) === year) : sortedItems
  const index = list.findIndex(i => i.id === item.id)
  const needed = index >= 0 ? Math.ceil((index + 1) / NEWS_STEP) * NEWS_STEP : NEWS_STEP
  const show = Math.max(parseInt(saved.get('show')) || NEWS_STEP, needed)

  const params = new URLSearchParams()
  if (year) params.set('year', year)
  if (show > NEWS_STEP) params.set('show', show)
  const query = params.toString()
  return `/newsitems${query ? `?${query}` : ''}#news-${item.id}`
}
