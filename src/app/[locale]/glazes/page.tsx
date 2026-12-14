import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { routing } from '@/i18n/routing'
import { buildLocaleAlternates } from '@/lib/seo/alternates'
import Breadcrumb from '@/components/ui/Breadcrumb'
import IntentLink from '@/components/ui/IntentLink'
import type { Locale } from '@/types/i18n'

export const revalidate = 3600

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

interface GlazeEntry {
  key: string
  swatch: string
  query: string
  name: Record<Locale, string>
  mineral: Record<Locale, string>
  description: Record<Locale, string>
}

const MASHIKO_GLAZES: GlazeEntry[] = [
  {
    key: 'kakiyu',
    swatch: 'from-[#8c3b1e] to-[#5a2210]',
    query: 'Kaki-yu',
    name: {
      en: 'Kaki-yu (Persimmon Glaze)',
      ja: '柿釉（かきゆう）',
      zh: '柿釉（Kaki-yu）',
    },
    mineral: {
      en: 'Iron-rich local ash & Mashiko stone',
      ja: '鉄分豊富な地元灰・益子石',
      zh: '富铁本地草木灰与益子石',
    },
    description: {
      en: 'Iconic to Mashiko, Kaki-yu fires to a deep russet-persimmon amber with subtle metallic pooling along rims and carved flutes.',
      ja: '益子焼を象徴する赤褐色の釉薬。縁や鎬（しのぎ）に鉄分が溜まり、深い柿色の表情を見せます。',
      zh: '益子烧最具代表性的釉色之一，烧成后呈温润深沉的柿红琥珀色，器缘常带金属光泽。',
    },
  },
  {
    key: 'nukayu',
    swatch: 'from-[#e6e1d6] to-[#c4bba8]',
    query: 'Nuka-yu',
    name: {
      en: 'Nuka-yu (Rice-Husk Ash)',
      ja: '糠白釉（ぬかじろゆう）',
      zh: '糠白釉（Nuka-yu）',
    },
    mineral: {
      en: 'Calcined rice-husk silica & wood ash',
      ja: '籾殻灰の珪酸・木灰',
      zh: '稻壳灰硅质与木灰',
    },
    description: {
      en: 'Milky, softly opaque white with fine pinholes and warm toasted clay speckles peeking through beneath.',
      ja: '籾殻灰によるやわらかな乳白色。下地の益子土の鉄点がほのかに透け、温かみのある質感を生みます。',
      zh: '由稻壳灰调制的柔和乳白色釉，微透出底下益子粗陶土的铁点与窑火温润感。',
    },
  },
  {
    key: 'enyu',
    swatch: 'from-[#91a0a8] to-[#56646d]',
    query: 'En-yu',
    name: {
      en: 'En-yu (Salt Glaze)',
      ja: '塩釉（えんゆう）',
      zh: '盐釉（En-yu）',
    },
    mineral: {
      en: 'Kiln-vaporized sea salt on stoneware',
      ja: '焼成中の食塩と土の珪酸反応',
      zh: '高温窑内挥发海盐反应',
    },
    description: {
      en: 'Salt tossed at peak temperature forms an orange-peel vitreous skin in cool slate-blue, ash-grey, and warm flame-blush.',
      ja: '高温焼成時に塩を投入することで生まれる柑橘肌のような釉面。青灰と炎の赤みが混ざり合います。',
      zh: '在最高温时投盐气化形成橘皮般细微肌理，呈现冷灰蓝与火痕暖褐的自然过渡。',
    },
  },
  {
    key: 'kuroyu',
    swatch: 'from-[#2a2724] to-[#12100e]',
    query: 'Kuro-yu',
    name: {
      en: 'Kuro-yu (Iron Black)',
      ja: '黒釉（くろゆう）',
      zh: '黑釉（Kuro-yu）',
    },
    mineral: {
      en: 'High-iron slip & ash glaze',
      ja: '高鉄分の泥漿・灰釉',
      zh: '高铁泥浆与草木灰',
    },
    description: {
      en: 'Deep obsidian black that breaks warm chestnut-brown at edges, framing tea, matcha, and plated dishes with quiet contrast.',
      ja: '縁に茶褐色の抜けを見せる深い黒。抹茶や料理の色鮮やかさを静かに引き立てます。',
      zh: '深邃如墨的黑釉，在器口与棱线处泛出暖褐色，衬托茶汤与料理的色泽。',
    },
  },
  {
    key: 'haiyu',
    swatch: 'from-[#8fa085] to-[#5a6b52]',
    query: 'Hai-yu',
    name: {
      en: 'Hai-yu (Natural Wood Ash)',
      ja: '灰釉（はいゆう）',
      zh: '灰釉（Hai-yu）',
    },
    mineral: {
      en: 'Red pine & oak hearth ash',
      ja: '赤松・楢の木灰',
      zh: '赤松与栎木天然草木灰',
    },
    description: {
      en: 'Translucent celadon-olive tones formed from washed hearth ash, pooling into glassy emerald droplets.',
      ja: '木灰が溶けて生まれる澄んだ青磁・草色。釉溜まりにはガラス質の美しい翠色が現れます。',
      zh: '天然木灰熔融而成的半透明青灰草绿色，积釉处凝结出如玉般的翠绿光泽。',
    },
  },
]

const PAGE_COPY: Record<
  Locale,
  {
    title: string
    eyebrow: string
    subtitle: string
    explore: string
    breadcrumb: string
  }
> = {
  en: {
    title: 'Mashiko Glaze Guide [Demo] – Mashiko Concept Demo',
    eyebrow: 'Materials & Firing',
    subtitle:
      'Mashiko ware is defined by local iron-bearing clay and natural mineral glazes derived from wood ash, rice husks, and stone.',
    explore: 'Explore pieces',
    breadcrumb: 'Glaze Guide',
  },
  ja: {
    title: '益子焼 釉薬ガイド【デモ】 – Mashiko Concept Demo',
    eyebrow: '素材と焼成',
    subtitle:
      '益子焼の魅力は、地元で採れる鉄分の多い陶土と、木灰や籾殻、地元石から生まれる伝統的な天然釉薬にあります。',
    explore: '作品を見る',
    breadcrumb: '釉薬ガイド',
  },
  zh: {
    title: '益子烧釉药指南【演示】 – Mashiko Concept Demo',
    eyebrow: '原料与烧成',
    subtitle:
      '益子烧的独特韵味源自当地富含铁质的粗陶土，以及由草木灰、稻壳和天然矿石调制的传统釉药。',
    explore: '浏览作品',
    breadcrumb: '釉药指南',
  },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params
  const typedLocale = (
    routing.locales.includes(locale as Locale) ? locale : 'en'
  ) as Locale
  const copy = PAGE_COPY[typedLocale]
  return {
    title: copy.title,
    description: copy.subtitle,
    alternates: buildLocaleAlternates(typedLocale, '/glazes'),
  }
}

export default async function GlazesPage({
  params,
}: {
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const typedLocale = (
    routing.locales.includes(locale as Locale) ? locale : 'en'
  ) as Locale
  const tProduct = await getTranslations('product')
  const copy = PAGE_COPY[typedLocale]

  return (
    <div className="px-4 py-10 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      <Breadcrumb
        items={[
          { label: tProduct('home'), href: `/${typedLocale}` },
          { label: copy.breadcrumb },
        ]}
        className="mb-6"
      />
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9A4D2A] dark:text-[#e39169] mb-2">
        {copy.eyebrow}
      </p>
      <h1 className="text-3xl sm:text-4xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-3">
        {copy.breadcrumb}
      </h1>
      <p className="text-stone-600 dark:text-stone-400 text-base sm:text-lg leading-relaxed max-w-3xl mb-10">
        {copy.subtitle}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {MASHIKO_GLAZES.map((glaze) => (
          <article
            key={glaze.key}
            className="flex flex-col justify-between rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#201d1a] p-6"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span
                  aria-hidden="true"
                  className={`h-9 w-9 rounded-full bg-gradient-to-br ${glaze.swatch} border border-stone-300/60 dark:border-stone-700 shrink-0`}
                />
                <div>
                  <h2 className="text-lg font-serif font-semibold text-stone-900 dark:text-stone-100">
                    {glaze.name[typedLocale]}
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {glaze.mineral[typedLocale]}
                  </p>
                </div>
              </div>
              <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed mb-4">
                {glaze.description[typedLocale]}
              </p>
            </div>
            <IntentLink
              href={`/${typedLocale}/products?style=${encodeURIComponent(glaze.query)}`}
              className="self-start text-xs font-semibold text-[#9A4D2A] dark:text-[#e39169] hover:underline"
            >
              {copy.explore} →
            </IntentLink>
          </article>
        ))}
      </div>
    </div>
  )
}
