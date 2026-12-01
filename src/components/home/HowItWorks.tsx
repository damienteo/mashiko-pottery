import Image from 'next/image'
import { getTranslations } from 'next-intl/server'

const STEPS = [
  { icon: '/icons/step1.svg', key: 'step1' },
  { icon: '/icons/step2.svg', key: 'step2' },
  { icon: '/icons/step3.svg', key: 'step3' },
  { icon: '/icons/step4.svg', key: 'step4' },
] as const

export default async function HowItWorks() {
  const t = await getTranslations()

  const steps = STEPS.map((step) => ({
    icon: step.icon,
    title: t(`howItWorks.${step.key}.title`),
    description: t(`howItWorks.${step.key}.description`),
  }))

  return (
    <section className="py-14 bg-white dark:bg-[#1b1815] border-t border-stone-200 dark:border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl md:text-3xl font-serif font-semibold text-center text-stone-900 dark:text-stone-100 mb-10">
          {t('howItWorks.title')}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <div
              key={step.title}
              className="flex flex-col items-center text-center rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#24201c] p-6"
            >
              <span className="text-xs font-semibold tracking-widest text-[#9A4D2A] dark:text-[#d47b52] mb-3 tabular-nums">
                0{index + 1}
              </span>
              <div className="w-14 h-14 mb-4 flex items-center justify-center">
                <Image
                  src={step.icon}
                  alt=""
                  aria-hidden="true"
                  width={56}
                  height={56}
                  className="w-14 h-14 object-contain dark:invert dark:opacity-90"
                />
              </div>
              <h3 className="text-lg md:text-xl font-serif font-semibold text-stone-900 dark:text-stone-100 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
