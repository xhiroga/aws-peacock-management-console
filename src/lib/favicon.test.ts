import {
  buildBadgedFaviconDataUri,
  isFaviconLink,
  observeAndBadgeFavicons,
} from './favicon'

const flushMicrotasks = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('favicon', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
  })

  test('isFaviconLink matches icon and shortcut icon but ignores apple-touch-icon', () => {
    const icon = document.createElement('link')
    icon.setAttribute('rel', 'icon')
    const shortcut = document.createElement('link')
    shortcut.setAttribute('rel', 'shortcut icon')
    const apple = document.createElement('link')
    apple.setAttribute('rel', 'apple-touch-icon')

    expect(isFaviconLink(icon)).toBe(true)
    expect(isFaviconLink(shortcut)).toBe(true)
    expect(isFaviconLink(apple)).toBe(false)
  })

  test('observeAndBadgeFavicons badges newly added link and re-badges when AWS overwrites href', async () => {
    const resolver = jest.fn(async (href: string, color: string) =>
      buildBadgedFaviconDataUri(`data:image/svg+xml;base64,${window.btoa(href)}`, color)
    )

    const observer = observeAndBadgeFavicons('#1d63ed', resolver)
    try {
      // 1. AWS dynamically adds <link rel="icon"> after observer starts
      const link = document.createElement('link')
      link.setAttribute('rel', 'icon')
      link.setAttribute('type', 'image/x-icon')
      link.setAttribute('href', 'https://a.b.cdn.console.awsstatic.com/icon-v1.svg')
      document.head.appendChild(link)

      await flushMicrotasks()
      expect(link.href.startsWith('data:image/svg+xml;base64,')).toBe(true)
      expect(link.getAttribute('type')).toBe('image/svg+xml')
      expect(resolver).toHaveBeenCalledTimes(1)

      // 2. AWS microfrontend overwrites link.href back to the raw URL (e.g. CloudWatch)
      link.setAttribute('href', 'https://a.b.cdn.console.awsstatic.com/icon-v1.svg')
      await flushMicrotasks()

      expect(link.href.startsWith('data:image/svg+xml;base64,')).toBe(true)
      // Cached: should not re-fetch the same URL
      expect(resolver).toHaveBeenCalledTimes(1)
    } finally {
      observer.disconnect()
    }
  })
})
