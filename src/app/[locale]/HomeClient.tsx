import Hero from '@/components/home/Hero'
import TrustBar from '@/components/home/TrustBar'
import FeaturedCollections from '@/components/home/FeaturedCollections'
import CategoryStrip from '@/components/home/CategoryStrip'
import HowItWorks from '@/components/home/HowItWorks'
import PotterSpotlights from '@/components/home/PotterSpotlights'
import HeritageBanner from '@/components/home/HeritageBanner'
import ShippingGuarantee from '@/components/home/ShippingGuarantee'
import Testimonials from '@/components/home/Testimonials'
import NewsletterSignup from '@/components/home/NewsletterSignup'
import type { Potter } from '@/types/potter'
import type { Product } from '@/types/product'

export default function HomeClient({
  initialPotters,
  featuredProducts,
}: {
  initialPotters: Potter[]
  featuredProducts: Product[]
}) {
  return (
    <>
      <Hero />
      <TrustBar />
      <FeaturedCollections products={featuredProducts} />
      <CategoryStrip />
      <HowItWorks />
      <PotterSpotlights potters={initialPotters} />
      <HeritageBanner />
      <ShippingGuarantee />
      <Testimonials />
      <NewsletterSignup />
    </>
  )
}
