import { buildClientMessages } from '@/lib/i18n/clientMessages'

describe('buildClientMessages', () => {
  const sampleMessages = {
    common: { ok: 'OK' },
    status: { active: 'Active' },
    cart: { title: 'Cart' },
    checkout: { title: 'Checkout', history: { link: 'Orders', empty: 'None' } },
    product: { title: 'Product' },
    products: { title: 'Products' },
    potter: { title: 'Potter' },
    potters: { title: 'Potters' },
    profile: { title: 'Profile', link: 'Profile' },
    register: { title: 'Register', entry: { heading: 'Join' } },
    newsletter: { title: 'Newsletter' },
    footer: { title: 'Footer' },
    home: { hero: 'Hero' },
    pages: { about: 'About' },
    admin: { nav: { home: 'Home' }, secret: 'AdminOnly' },
    seller: { nav: { home: 'Home' }, secret: 'SellerOnly' },
  }

  it('excludes route-only and server-only namespaces by default', () => {
    const out = buildClientMessages(sampleMessages)
    expect(Object.keys(out).sort()).toEqual(
      [
        'admin',
        'cart',
        'checkout',
        'common',
        'footer',
        'newsletter',
        'potter',
        'potters',
        'product',
        'products',
        'profile',
        'register',
        'seller',
        'status',
      ].sort()
    )
    expect(out.checkout).toEqual({ history: { link: 'Orders' } })
    expect(out.register).toEqual({ title: 'Register' })
    expect(out.profile).toEqual({ link: 'Profile' })
    expect(out.home).toBeUndefined()
    expect(out.pages).toBeUndefined()
    expect(out.admin).toEqual({ nav: { home: 'Home' } })
    expect(out.seller).toEqual({ nav: { home: 'Home' } })
  })

  it('includes requested extra route namespaces when specified', () => {
    const out = buildClientMessages(sampleMessages, ['checkout', 'profile'])
    expect(out.checkout).toEqual({
      title: 'Checkout',
      history: { link: 'Orders', empty: 'None' },
    })
    expect(out.profile).toEqual({ title: 'Profile', link: 'Profile' })
    expect(out.register).toEqual({ title: 'Register' })
  })
})
