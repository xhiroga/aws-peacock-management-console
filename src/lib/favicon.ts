const readFileAsDataURL = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (reader.error) {
        reject(reader.error)
      } else {
        resolve(reader.result as string)
      }
    }
    reader.readAsDataURL(blob)
  })
}

export const isFaviconLink = (node: Node): node is HTMLLinkElement => {
  if (!(node instanceof HTMLLinkElement)) {
    return false
  }
  const rel = node.getAttribute('rel') ?? ''
  return rel
    .toLowerCase()
    .split(/\s+/)
    .includes('icon')
}

export const buildBadgedFaviconDataUri = (
  base64EncodedOriginalFavicon: string,
  badgeColor: string
): string => {
  const updatedFavicon = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><image href="${base64EncodedOriginalFavicon}" width="24" height="24"/><polygon points="0,12 0,24 12,24" fill="${badgeColor}"/></svg>`
  return `data:image/svg+xml;base64,${window.btoa(updatedFavicon)}`
}

export const createFaviconDataUri = async (
  href: string,
  badgeColor: string
): Promise<string | null> => {
  try {
    const response = await fetch(href)
    if (!response.ok) {
      throw new Error(
        `Failed to fetch favicon: ${response.status} ${response.statusText}`
      )
    }
    const blob = await response.blob()
    const base64EncodedOriginalFavicon = await readFileAsDataURL(blob)
    return buildBadgedFaviconDataUri(base64EncodedOriginalFavicon, badgeColor)
  } catch (error) {
    console.error(error)
    return null
  }
}

export const observeAndBadgeFavicons = (
  badgeColor: string,
  resolveFaviconDataUri: (
    href: string,
    color: string
  ) => Promise<string | null> = createFaviconDataUri
): MutationObserver => {
  const cache = new Map<string, Promise<string | null>>()
  const generatedUris = new Set<string>()

  const applyBadgeToLink = async (link: HTMLLinkElement) => {
    if (!isFaviconLink(link)) return
    const originalHref = link.href
    if (!originalHref || generatedUris.has(originalHref)) return

    let pending = cache.get(originalHref)
    if (!pending) {
      pending = resolveFaviconDataUri(originalHref, badgeColor)
      cache.set(originalHref, pending)
    }

    const dataUri = await pending
    if (!dataUri) {
      cache.delete(originalHref)
      return
    }

    // Skip if AWS already mutated link.href to a newer URL while fetch was in flight.
    if (link.href !== originalHref) return

    generatedUris.add(dataUri)
    if (link.getAttribute('type') !== 'image/svg+xml') {
      link.setAttribute('type', 'image/svg+xml')
    }
    link.setAttribute('href', dataUri)
  }

  const scanHeadFavicons = () => {
    const head = document.head || document.getElementsByTagName('head')[0]
    if (!head) return
    head.querySelectorAll('link').forEach((link) => {
      if (isFaviconLink(link)) {
        void applyBadgeToLink(link)
      }
    })
  }

  scanHeadFavicons()

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (
        mutation.type === 'attributes' &&
        isFaviconLink(mutation.target)
      ) {
        void applyBadgeToLink(mutation.target)
      } else if (mutation.type === 'childList') {
        mutation.addedNodes.forEach((node) => {
          if (isFaviconLink(node)) {
            void applyBadgeToLink(node)
          }
        })
      }
    }
  })

  const head = document.head || document.getElementsByTagName('head')[0]
  if (head) {
    observer.observe(head, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'rel'],
    })
  }

  return observer
}
