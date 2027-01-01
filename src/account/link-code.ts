export interface LinkCode {
  type: 'invite' | 'recovery'
  code: string
}

/** Reads the one-time code of an invitation or password link and removes it from the address. */
export function takeLinkCode(): LinkCode | null {
  const match = location.hash.match(/^#(invite|recovery)=([^&]+)$/)
  if (!match) return null
  history.replaceState(null, '', location.pathname + location.search)
  return { type: match[1] as LinkCode['type'], code: decodeURIComponent(match[2]) }
}
