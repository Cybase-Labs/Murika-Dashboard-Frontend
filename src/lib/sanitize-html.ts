export function sanitizeHtml(raw: string): string {
  if (!raw) return ''
  if (typeof window === 'undefined') return raw

  const parser = new DOMParser()
  const doc = parser.parseFromString(raw, 'text/html')

  doc.querySelectorAll('script, style, iframe, object, embed').forEach((node) => {
    node.remove()
  })

  doc.querySelectorAll('*').forEach((element) => {
    for (const attr of Array.from(element.attributes)) {
      const name = attr.name.toLowerCase()
      const value = attr.value.toLowerCase()

      if (name.startsWith('on')) {
        element.removeAttribute(attr.name)
        continue
      }

      if ((name === 'href' || name === 'src') && value.startsWith('javascript:')) {
        element.removeAttribute(attr.name)
      }
    }
  })

  return doc.body.innerHTML
}
