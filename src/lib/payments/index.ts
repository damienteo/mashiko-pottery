import { getPaymentMode } from './config'
import { DemoPaymentGateway } from './gateways/demoGateway'
import { StripeLiveGateway } from './gateways/stripeLiveGateway'
import type { PaymentGateway } from './types'

export * from './types'
export * from './config'

export function getPaymentGateway(): PaymentGateway {
  if (getPaymentMode() === 'live') {
    return new StripeLiveGateway(process.env.STRIPE_SECRET_KEY ?? '')
  }
  return new DemoPaymentGateway()
}
