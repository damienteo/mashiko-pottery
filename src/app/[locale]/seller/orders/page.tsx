import type { Metadata } from 'next'
import SellerOrdersClient from './SellerOrdersClient'

export const metadata: Metadata = {
  title: 'Orders to Ship – Mashiko Pottery',
  description: 'Manage packing and shipping tracking for studio orders.',
}

export default function SellerOrdersPage() {
  return <SellerOrdersClient />
}
