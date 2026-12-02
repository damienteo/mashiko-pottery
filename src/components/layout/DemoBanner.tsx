import { getTranslations } from 'next-intl/server'
import DemoBannerDismissible from './DemoBannerDismissible'

export default async function DemoBanner() {
  const t = await getTranslations('common')

  return <DemoBannerDismissible text={t('demoBanner')} />
}
