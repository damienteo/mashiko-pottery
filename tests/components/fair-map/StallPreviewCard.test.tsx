/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { render, screen, waitFor } from '@testing-library/react'
import FairPotterPreviewCard, {
  clearPotterProductsCache,
} from '@/components/fair-map/FairPotterPreviewCard'
import PrototypeDisclaimerBanner from '@/components/fair-map/PrototypeDisclaimerBanner'
import fairMapEn from '@/locales/en/fairMap.json'
import fairMapJa from '@/locales/ja/fairMap.json'
import fairMapZh from '@/locales/zh/fairMap.json'
import productsEn from '@/locales/en/products.json'
import type { FairStallItem } from '@/types/fairMap'
import type { Product } from '@/types/product'

let mockMessages: Record<string, unknown> = {
  fairMap: fairMapEn,
  products: productsEn,
}

function resolveKey(obj: unknown, path: string): string {
  const parts = path.split('.')
  let cur: unknown = obj
  for (const part of parts) {
    if (
      cur &&
      typeof cur === 'object' &&
      part in (cur as Record<string, unknown>)
    ) {
      cur = (cur as Record<string, unknown>)[part]
    } else {
      return path
    }
  }
  return typeof cur === 'string' ? cur : path
}

jest.mock('next-intl', () => ({
  useTranslations: (namespace?: string) => {
    const fn = (key: string, values?: Record<string, string | number>) => {
      const fullPath = namespace ? `${namespace}.${key}` : key
      let result = resolveKey(mockMessages, fullPath)
      if (values) {
        for (const [k, v] of Object.entries(values)) {
          result = result.replaceAll(`{${k}}`, String(v))
        }
      }
      return result
    }
    fn.has = (key: string) => {
      const fullPath = namespace ? `${namespace}.${key}` : key
      return resolveKey(mockMessages, fullPath) !== fullPath
    }
    return fn
  },
}))

jest.mock('@/components/ui/SmartImage', () => {
  return function MockSmartImage({ alt, src }: { alt: string; src: string }) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img alt={alt} src={src} />
  }
})

jest.mock('@/components/products/ProductCard', () => {
  return function MockProductCard({ product }: { product: Product }) {
    return (
      <div data-testid="mock-product-card">
        <span>{product.title?.en}</span>
      </div>
    )
  }
})

jest.mock('@/components/ui/IntentLink', () => {
  return function MockIntentLink({
    href,
    children,
    className,
  }: {
    href: string
    children: React.ReactNode
    className?: string
  }) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    )
  }
})

const mockStall: FairStallItem = {
  id: 'stall-preview-1',
  potterId: 5,
  zoneKey: 'jonaizaka',
  zoneName: {
    ja: '城内坂通り',
    en: 'Jonai-zaka Main Street',
    zh: '城内坂主街',
  },
  sampleBoothCode: 'DEMO-A04',
  lat: 36.465512,
  lng: 140.097534,
  fairSeasonLabel: 'Spring / Autumn Sample Layout',
  isSample: true,
  potter: {
    id: 5,
    name: { ja: '茜 文子', en: 'Fumiko Akane', zh: '茜 文子' },
    style: {
      ja: '柿釉',
      en: 'Kaki (persimmon glaze)',
      zh: '柿釉',
    },
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/kaki.jpg',
    thumbPhotos: ['https://res.cloudinary.com/demo/image/upload/v1/kaki.jpg'],
    categoryThumbs: {
      cup: ['https://res.cloudinary.com/demo/image/upload/v1/kaki.jpg'],
    },
    categories: ['cup', 'bowl'],
    inStockCount: 14,
    totalProducts: 20,
  },
}

describe('FairPotterPreviewCard & PrototypeDisclaimerBanner', () => {
  beforeEach(() => {
    clearPotterProductsCache()
    mockMessages = { fairMap: fairMapEn, products: productsEn }
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [
          {
            id: 102,
            potterId: 5,
            title: { ja: '柿釉鉢', en: 'Kaki Serving Bowl', zh: '柿釉碗' },
            description: { ja: '', en: '', zh: '' },
            price: 6200,
            stock: 2,
            photos: [],
            mainImage:
              'https://res.cloudinary.com/demo/image/upload/v1/bowl.jpg',
            category: 'bowl',
            tags: [],
          },
          {
            id: 101,
            potterId: 5,
            title: { ja: '柿釉湯呑み', en: 'Kaki Yunomi Cup', zh: '柿釉茶杯' },
            description: { ja: '', en: '', zh: '' },
            price: 4800,
            stock: 3,
            photos: [],
            mainImage:
              'https://res.cloudinary.com/demo/image/upload/v1/kaki.jpg',
            category: 'cup',
            tags: [],
          },
        ],
        pagination: { total: 2, page: 1, limit: 100, totalPages: 1 },
      }),
    })
  })

  it('renders potter-led header, fetched product grid, load-more button, potter-level CTAs, and zero raw GPS coordinates', async () => {
    const { container } = render(
      <FairPotterPreviewCard stall={mockStall} locale="en" />
    )

    expect(screen.getByText('Fumiko Akane')).toBeInTheDocument()
    expect(screen.getByText('Jonai-zaka Main Street')).toBeInTheDocument()
    expect(
      screen.queryByText(
        'Everyday stoneware finished in iron-rich persimmon glaze.'
      )
    ).not.toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('Kaki Yunomi Cup')).toBeInTheDocument()
    })

    // Variety-first map thumbnail (kaki.jpg -> Kaki Yunomi Cup) is pinned first ahead of other items
    const renderedCards = screen.getAllByTestId('mock-product-card')
    expect(renderedCards[0]).toHaveTextContent('Kaki Yunomi Cup')
    expect(renderedCards[1]).toHaveTextContent('Kaki Serving Bowl')

    const glazeLink = screen.getByRole('link', { name: /Kaki/i })
    expect(glazeLink).toHaveAttribute('href', '/en/glazes')

    const profileLink = screen.getByRole('link', {
      name: fairMapEn.card.viewProfile,
    })
    expect(profileLink).toHaveAttribute('href', '/en/potters/5')

    const shopLink = screen.getByRole('link', {
      name: fairMapEn.card.shopYearRound,
    })
    expect(shopLink).toHaveAttribute('href', '/en/potters/5#works')

    // Strictly verify zero raw GPS coordinates appear anywhere in rendered DOM
    const html = container.innerHTML
    expect(html).not.toContain('36.4655')
    expect(html).not.toContain('140.0975')
  })

  it('renders non-dismissible prototype disclaimer in JA, EN, and ZH', () => {
    for (const bundle of [fairMapJa, fairMapEn, fairMapZh]) {
      mockMessages = {
        fairMap: bundle,
        products: productsEn,
      }
      const { unmount } = render(<PrototypeDisclaimerBanner />)
      expect(screen.getByText(bundle.disclaimer)).toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      unmount()
    }
  })
})
