export const BASE_CLIENT_NAMESPACES = [
  'common',
  'status',
  'cart',
  'product',
  'products',
  'potter',
  'potters',
  'newsletter',
  'footer',
] as const

/**
 * Selects only the namespaces needed by public client components on every page,
 * plus any route-specific namespaces (e.g. `checkout`, `register`, `profile`).
 */
export function buildClientMessages(
  messages: Record<string, unknown>,
  extraNamespaces: readonly string[] = []
): Record<string, unknown> {
  const adminMsg = (messages.admin ?? {}) as Record<string, unknown>
  const sellerMsg = (messages.seller ?? {}) as Record<string, unknown>
  const registerMsg = (messages.register ?? {}) as Record<string, unknown>
  const checkoutMsg = (messages.checkout ?? {}) as Record<string, unknown>
  const checkoutHistoryMsg = (checkoutMsg.history ?? {}) as Record<
    string,
    unknown
  >
  const profileMsg = (messages.profile ?? {}) as Record<string, unknown>

  const result: Record<string, unknown> = {
    admin: { nav: adminMsg.nav },
    seller: { nav: sellerMsg.nav },
    register: { title: registerMsg.title },
    checkout: { history: { link: checkoutHistoryMsg.link } },
    profile: { link: profileMsg.link },
  }

  for (const ns of [...BASE_CLIENT_NAMESPACES, ...extraNamespaces]) {
    if (ns in messages) {
      result[ns] = messages[ns]
    }
  }

  return result
}
