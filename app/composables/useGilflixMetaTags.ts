import { useMetaTags } from './useMetaTags'

// Meta for the combined GilFlix landing page (no movie or series selected).
// Takes `t` because callers also run it from watchers, outside setup.
export const useGilflixMetaTags = (t: (key: string) => string, url: string) => {
  useMetaTags({
    title: `${t('gilflix.title')} - GilTube`,
    description: t('gilflix.metaDescription'),
    url,
    type: 'website',
    twitterCard: 'summary_large_image',
  })
}
