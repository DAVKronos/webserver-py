import React from 'react'

// News image (cards and article header): always 3:1 and always filling the space
// (cropped from the centre). No image: Old Green block with the title in dark green.
// Recommended upload size: 1500 x 500 px. Styling: App.scss (.news-image)
const NewsImage = ({ src, title }) => (
  <div className='news-image'>
    {src
      ? <img src={src} alt={title} className='news-image__img' />
      : (
        <div className='news-image__placeholder' aria-hidden='true'>
          <span className='news-image__title'>{title}</span>
        </div>
        )}
  </div>
)

export default NewsImage
