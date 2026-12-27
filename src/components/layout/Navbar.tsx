'use client'
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { usePathname } from 'next/navigation'
import IntentLink from '@/components/ui/IntentLink'
import { useLocale, useTranslations } from 'next-intl'
import LanguageSelector from './LanguageSelector'
import ThemeToggle from './ThemeToggle'
import CurrencySelector from '@/components/currency/CurrencySelector'
import CartDrawer from '@/components/cart/CartDrawer'

function Link(props: ComponentProps<typeof IntentLink>) {
  return <IntentLink {...props} />
}
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import { selectUserProfile } from '@/store/user/userSlice'
import { selectCartCount } from '@/store/cartSlice'
import { openCartDrawer } from '@/store/uiSlice'
import { logoutUser, selectCurrentUser } from '@/store/user/authSlice'
import { Role } from '@/generated/prisma/enums'

const adminBadgeClass =
  'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-stone-900 text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300 transition-colors'
const sellerBadgeClass =
  'inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-stone-100 text-stone-800 border border-stone-300 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-100 dark:border-stone-700 dark:hover:bg-stone-700 transition-colors'

export default function Navbar() {
  const t = useTranslations()
  const locale = useLocale()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountMenuRef = useRef<HTMLLIElement>(null)
  const cartCount = useAppSelector(selectCartCount)
  const dispatch = useAppDispatch()
  const userProfile = useAppSelector(selectUserProfile)
  const authUser = useAppSelector(selectCurrentUser)
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  useEffect(() => {
    if (!accountOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target as Node)
      ) {
        setAccountOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    const handleCartTriggerClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return
      }
      if (pathname?.endsWith('/cart')) return
      e.preventDefault()
      setMenuOpen(false)
      dispatch(openCartDrawer())
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [accountOpen])

  const handleCartTriggerClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return
    }
    if (pathname?.endsWith('/cart')) return
    e.preventDefault()
    setMenuOpen(false)
    dispatch(openCartDrawer())
  }

  return (
    <>
      <header className="sticky top-0 bg-[#faf7f2]/95 dark:bg-[#161412]/95 backdrop-blur border-b border-stone-200 dark:border-stone-800 z-10">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            {/* Logo / Site Title */}
            <Link
              href={`/${locale}`}
              className="text-xl sm:text-2xl font-serif font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0"
            >
              {t('common.site.title')}
            </Link>
            {/* Mobile utility actions: persistent Cart + Menu toggle */}
            <div className="flex items-center gap-1 sm:hidden">
              <Link
                href={`/${locale}/cart`}
                onClick={handleCartTriggerClick}
                aria-label={
                  hasMounted
                    ? `${t('cart.title')} (${cartCount})`
                    : t('cart.title')
                }
                className="relative inline-flex items-center justify-center min-w-11 min-h-11 rounded-md text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-[#161412] focus:ring-stone-900 dark:focus:ring-stone-300 transition-colors"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                {hasMounted && cartCount > 0 && (
                  <span className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#9A4D2A] dark:bg-[#d47b52] text-white text-[11px] font-semibold leading-none inline-flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </Link>
              <button
                type="button"
                className="inline-flex items-center justify-center min-w-11 min-h-11 -mr-2 rounded-md text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-[#161412] focus:ring-stone-900 dark:focus:ring-stone-300 transition-colors cursor-pointer"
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
            </div>
            {/* Desktop menu items */}
            <ul className="hidden sm:flex sm:space-x-3.5 md:space-x-4 lg:space-x-6 items-center text-sm font-medium text-stone-700 dark:text-stone-300 whitespace-nowrap">
              <li>
                <Link
                  href={`/${locale}/products`}
                  className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('products.title')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/potters`}
                  className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('potters.title')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/fair-map`}
                  className="hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4"
                >
                  {t('footer.nav.fairMap')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/cart`}
                  onClick={handleCartTriggerClick}
                  className="inline-flex items-center gap-1.5 hover:text-stone-900 dark:hover:text-stone-100 hover:underline underline-offset-4 tabular-nums"
                >
                  <svg
                    className="h-4 w-4 text-stone-600 dark:text-stone-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                    <path d="M3 6h18" />
                    <path d="M16 10a4 4 0 0 1-8 0" />
                  </svg>
                  <span>
                    {t('cart.title')}
                    {hasMounted ? ` (${cartCount})` : ''}
                  </span>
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
                <li ref={accountMenuRef} className="relative">
                  <button
                    type="button"
                    aria-expanded={accountOpen}
                    aria-haspopup="menu"
                    onClick={() => setAccountOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 dark:border-stone-700 px-2.5 py-1 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                  >
                    <span>{t('profile.link')}</span>
                    <svg
                      className={`h-3.5 w-3.5 transition-transform ${accountOpen ? 'rotate-180' : ''}`}
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                  {accountOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 mt-2 w-44 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#201d1a] shadow-lg py-1.5 z-20"
                    >
                      <Link
                        href={`/${locale}/orders`}
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="block px-3.5 py-2 text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                      >
                        {t('checkout.history.link')}
                      </Link>
                      <Link
                        href={`/${locale}/profile`}
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="block px-3.5 py-2 text-sm text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                      >
                        {t('profile.link')}
                      </Link>
                      <div className="my-1 border-t border-stone-200 dark:border-stone-800" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountOpen(false)
                          void dispatch(logoutUser())
                        }}
                        className="block w-full text-left px-3.5 py-2 text-sm text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                      >
                        {t('common.logout.title')}
                      </button>
                    </div>
                  )}
                </li>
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
              <li className="flex items-center gap-2">
                <ThemeToggle />
                <CurrencySelector />
                <Suspense fallback={null}>
                  <LanguageSelector />
                </Suspense>
              </li>
            </ul>
          </div>
        </nav>
      </header>
      {/* Mobile slide-in menu (outside backdrop-blur header so fixed spans full viewport) */}
      <div className="fixed inset-0 z-30 sm:hidden pointer-events-none">
        {/* Overlay: click to close */}
        <div
          className={`fixed inset-0 bg-black/30 dark:bg-black/60 transition-opacity duration-300 ${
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
          className={`fixed top-0 right-0 h-full w-72 bg-[#faf7f2] dark:bg-[#1f1c19] text-stone-900 dark:text-stone-100 border-l border-stone-200 dark:border-stone-800 p-6 shadow-xl flex flex-col transform transition-all duration-300 ease-in-out pointer-events-auto ${
            menuOpen
              ? 'translate-x-0 visible'
              : 'translate-x-full invisible pointer-events-none'
          }`}
        >
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-200 dark:border-stone-800">
            <span className="text-base font-serif font-semibold text-stone-900 dark:text-stone-100">
              {t('common.site.title')}
            </span>
            <button
              type="button"
              className="inline-flex items-center justify-center min-w-11 min-h-11 -mr-2 rounded-md text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/60 dark:hover:bg-stone-800 focus:outline-none focus:ring-2 focus:ring-offset-2 dark:focus:ring-offset-[#1f1c19] focus:ring-stone-900 dark:focus:ring-stone-300 cursor-pointer"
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
          <nav className="flex-1 flex flex-col justify-between overflow-y-auto overflow-x-hidden">
            <ul className="space-y-1">
              <li>
                <Link
                  href={`/${locale}/products`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                >
                  {t('products.title')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/potters`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                >
                  {t('potters.title')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/fair-map`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                >
                  {t('footer.nav.fairMap')}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${locale}/cart`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors tabular-nums"
                >
                  {t('cart.title')}
                  {hasMounted ? ` (${cartCount})` : ''}
                </Link>
              </li>
              {userProfile?.role === Role.ADMIN && (
                <li className="pt-2">
                  <Link
                    href={`/${locale}/admin/products`}
                    onClick={() => setMenuOpen(false)}
                    className={`${adminBadgeClass} min-h-10 px-4 text-sm`}
                  >
                    {t('admin.nav.products.headline')}
                  </Link>
                </li>
              )}
              {/* Seller navigation links */}
              {userProfile?.role === Role.SELLER && (
                <li className="pt-2 flex flex-wrap gap-2">
                  <Link
                    href={`/${locale}/seller/profile`}
                    onClick={() => setMenuOpen(false)}
                    className={`${sellerBadgeClass} min-h-10 px-4 text-sm`}
                  >
                    {t('seller.nav.profile')}
                  </Link>
                  <Link
                    href={`/${locale}/seller/inventory`}
                    onClick={() => setMenuOpen(false)}
                    className={`${sellerBadgeClass} min-h-10 px-4 text-sm`}
                  >
                    {t('seller.nav.inventory')}
                  </Link>
                </li>
              )}
              {authUser ? (
                <>
                  <li>
                    <Link
                      href={`/${locale}/orders`}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                    >
                      {t('checkout.history.link')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={`/${locale}/profile`}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                    >
                      {t('profile.link')}
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link
                      href={`/${locale}/login`}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                    >
                      {t('common.login.title')}
                    </Link>
                  </li>
                  <li>
                    <Link
                      href={`/${locale}/register/entry`}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center min-h-11 px-3 rounded-md text-base font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors"
                    >
                      {t('register.title')}
                    </Link>
                  </li>
                </>
              )}
            </ul>
            <div className="pt-4 mt-4 border-t border-stone-200 dark:border-stone-800 space-y-3 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <ThemeToggle className="min-h-11 min-w-11 shrink-0" />
                <CurrencySelector className="min-h-11 text-sm shrink-0" />
                <Suspense fallback={null}>
                  <LanguageSelector className="w-full max-w-full min-h-11 text-sm" />
                </Suspense>
              </div>
              {authUser && (
                <button
                  type="button"
                  onClick={() => {
                    void dispatch(logoutUser())
                    setMenuOpen(false)
                  }}
                  className="flex items-center w-full min-h-11 px-3 -mx-0 rounded-md text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/60 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                >
                  {t('common.logout.title')}
                </button>
              )}
            </div>
          </nav>
        </div>
      </div>
      <CartDrawer />
    </>
  )
}
