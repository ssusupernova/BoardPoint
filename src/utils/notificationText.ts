/** Display-only repair for legacy UTF-8 punctuation decoded as Windows-1252. */
export function notificationText(text: string) {
  return text.replace(/\u00c2([·\u00a0])/g, '$1')
    .replace(/\u00e2\u20ac\u201d/g, '—')
    .replace(/\u00e2\u20ac\u201c/g, '–')
    .replace(/\u00e2\u20ac\u2122/g, '’')
    .replace(/\u00e2\u20ac\u00a2/g, '•')
    .replace(/\u00e2\u201a\u00b1/g, '₱');
}
