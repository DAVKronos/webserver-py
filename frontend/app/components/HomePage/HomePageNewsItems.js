import React from 'react'
import ShortNewsItem from './ShortNewsItem'
import NewsItemCarousel from './NewsItemCarousel'
import { getLatestNewsItems } from './queries'
import { NewsCardSkeleton } from '../Generic/Skeletons'
import { sortNewsItems } from '../NewsItems/newsUtils'
import { useQuery } from 'react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

const NewsItems = (props) => {
  const { isLoading, isError, data, error } = useQuery('newsitems', getLatestNewsItems)
  const { t } = useTranslation('generic')
  // While loading: 4 placeholder cards in the shape of the real news cards
  if (isLoading) {
    return <NewsCardSkeleton count={4} />
  }
  return (
    <div>
      {/* <NewsItemCarousel items={data.slice(0, 2)} /> */}
      {sortNewsItems(data).slice(0, 4).map(item => {
        return <ShortNewsItem key={item.id} item={item} />
      })}
      {/* Link to the news overview, right aligned, with space below */}
      <div className='text-right pb-4'>
        <Link to='/newsitems'>&gt;&gt;&gt; {t('homepage:viewAllNews')}</Link>
      </div>
    </div>
  )
}

export default NewsItems
