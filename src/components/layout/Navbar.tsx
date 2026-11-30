'use client'
import { Suspense, useEffect, useState, type ComponentProps } from 'react'
import IntentLink from '@/components/ui/IntentLink'
import { useLocale, useTranslations } from 'next-intl'
import LanguageSelector from './LanguageSelector'

function Link(props: ComponentProps<typeof IntentLink>) {
  return <IntentLink {...props} />
}
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { selectUserProfile } from '@/store/user/userSlice'
import { selectCartCount } from '@/store/cartSlice'
import { logoutUser, selectCurrentUser } from '@/store/user/authSlice'
import Button from '@/components/ui/Button'
import { Role } from '@/generated/prisma/enums'

const adminBadgeClass =
  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-900 text-white hover:bg-gray-700 transition-colors'
const sellerBadgeClass =
  'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 border border-gray-300 hover:bg-gray-200 transition-colors'

export default function Navbar() {
  const t = useTranslations()
  const locale = useLocale()
  const [menuOpen, setMenuOpen] = useState(false)
  const cartCount = useAppSelector(selectCartCount)
  const dispatch = useAppDispatch()
  const userProfile = useAppSelector(selectUserProfile)
  const authUser = useAppSelector(selectCurrentUser)
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  return (
    <header className="sticky top-0 bg-white shadow z-10">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-4">
          {/* Logo / Site Title */}
          <Link
            href={`/${locale}`}
            className="text-xl font-[var(--font-playfair)]"
          >
            {t('common.site.title')}
          </Link>
          {/* Menu toggle for mobile */}
          <button
            type="button"
            className="sm:hidden p-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
            aria-label={menuOpen ? t('common.closeMenu') : t('common.menu')}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? (
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                className="h-6 w-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
          {/* Desktop menu items */}
          <ul className="hidden sm:flex sm:space-x-6 items-center">
            <li>
              <Link href={`/${locale}/products`} className="hover:underline">
                {t('products.title')}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/potters`} className="hover:underline">
                {t('potters.title')}
              </Link>
            </li>
            <li>
              <Link href={`/${locale}/cart`} className="hover:underline">
                {t('cart.title')}
                {hasMounted ? ` (${cartCount})` : ''}
              </Link>
            </li>

            {userProfile?.role === Role.ADMIN && (
              <li>
                <Link
                  href={`/${locale}/admin/products`}
                  className={adminBadgeClass}
                >
                  {t('admin.nav.products.headline')}
                </Link>
              </li>
            )}
            {/* Seller navigation links */}
            {userProfile?.role === Role.SELLER && (
              <>
                <li>
                  <Link
                    href={`/${locale}/seller/profile`}
                    className={sellerBadgeClass}
                  >
                    {t('seller.nav.profile')}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/seller/inventory`}
                    className={sellerBadgeClass}
                  >
                    {t('seller.nav.inventory')}
                  </Link>
                </li>
              </>
            )}
            {authUser ? (
              <>
                <li>
                  <Link href={`/${locale}/profile`} className="hover:underline">
                    {t('profile.link')}
                  </Link>
                </li>
                <li>
                  <Button
                    variant="secondary"
                    onClick={() => void dispatch(logoutUser())}
                    className="hover:underline"
                  >
                    {t('common.logout.title')}
                  </Button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link href={`/${locale}/login`} className="hover:underline">
                    {t('common.login.title')}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/register/entry`}
                    className="hover:underline"
                  >
                    {t('register.title')}
                  </Link>
                </li>
              </>
            )}
            <li>
              <Suspense fallback={null}>
                <LanguageSelector />
              </Suspense>
            </li>
          </ul>
          {/* Mobile slide-in menu (always mounted for transitions) */}
          <div className="fixed inset-0 z-20 sm:hidden pointer-events-none">
            {/* Overlay: click to close */}
            <div
              className={`fixed inset-0 bg-black/30 transition-opacity duration-300 ${
                menuOpen
                  ? 'opacity-100 pointer-events-auto'
                  : 'opacity-0 pointer-events-none'
              }`}
              onClick={() => setMenuOpen(false)}
            />
            {/* Drawer panel */}
            <div
              id="mobile-navigation-drawer"
              aria-hidden={!menuOpen}
              inert={!menuOpen}
              className={`fixed top-0 right-0 h-full w-56 bg-white p-6 shadow transform transition-all duration-300 ease-in-out pointer-events-auto ${
                menuOpen
                  ? 'translate-x-0 visible'
                  : 'translate-x-full invisible pointer-events-none'
              }`}
            >
              <div className="flex justify-end mb-4">
                <button
                  type="button"
                  className="p-2 -mr-2 rounded-md text-gray-700 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
                  aria-label={t('common.closeMenu')}
                  onClick={() => setMenuOpen(false)}
                >
                  <svg
                    className="h-6 w-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                  </svg>
                </button>
              </div>
              <nav>
                <ul className="space-y-4">
                  <li>
                    <Link
                      href={`/${locale}/products`}
                      onClick={() => setMenuOpen(false)}
                      className="block text-lg"
                    >
                      {t('products.title')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={`/${locale}/potters`}
                      onClick={() => setMenuOpen(false)}
                      className="block text-lg"
                    >
                      {t('potters.title')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={`/${locale}/cart`}
                      onClick={() => setMenuOpen(false)}
                      className="block text-lg"
                    >
                      {t('cart.title')}
                      {hasMounted ? ` (${cartCount})` : ''}
                    </Link>
                  </li>
                  {userProfile?.role === Role.ADMIN && (
                    <li>
                      <Link
                        href={`/${locale}/admin/products`}
                        onClick={() => setMenuOpen(false)}
                        className={adminBadgeClass}
                      >
                        {t('admin.nav.products.headline')}
                      </Link>
                    </li>
                  )}
                  {/* Seller navigation links */}
                  {userProfile?.role === Role.SELLER && (
                    <>
                      <li>
                        <Link
                          href={`/${locale}/seller/profile`}
                          onClick={() => setMenuOpen(false)}
                          className={sellerBadgeClass}
                        >
                          {t('seller.nav.profile')}
                        </Link>
                      </li>
                      <li>
                        <Link
                          href={`/${locale}/seller/inventory`}
                          onClick={() => setMenuOpen(false)}
                          className={sellerBadgeClass}
                        >
                          {t('seller.nav.inventory')}
                        </Link>
                      </li>
                    </>
                  )}
                  {authUser ? (
                    <>
                      <li>
                        <Link
                          href={`/${locale}/profile`}
                          onClick={() => setMenuOpen(false)}
                          className="block text-lg"
                        >
                          {t('profile.link')}
                        </Link>
                      </li>
                      <li>
                        <Button
                          variant="secondary"
                          onClick={() => {
                            void dispatch(logoutUser())
                            setMenuOpen(false)
                          }}
                          className="block text-lg w-full text-left"
                        >
                          {t('common.logout.title')}
                        </Button>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <Link
                          href={`/${locale}/login`}
                          onClick={() => setMenuOpen(false)}
                          className="block text-lg"
                        >
                          {t('common.login.title')}
                        </Link>
                      </li>
                      <li>
                        <Link
                          href={`/${locale}/register/entry`}
                          onClick={() => setMenuOpen(false)}
                          className="block text-lg"
                        >
                          {t('register.title')}
                        </Link>
                      </li>
                    </>
                  )}
                  <li>
                    <Suspense fallback={null}>
                      <LanguageSelector />
                    </Suspense>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}
