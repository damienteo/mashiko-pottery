export type PayoutStatus =
  | 'Queued'
  | 'Processing'
  | 'Paid'
  | 'Failed'
  | 'OnHold'
  | 'Cancelled'
  | 'Refunded'

export const payoutStatusOptions: PayoutStatus[] = [
  'Queued',
  'Processing',
  'Paid',
  'Failed',
  'OnHold',
  'Cancelled',
  'Refunded',
]

export const payoutStatusBadgeClasses: Record<PayoutStatus, string> = {
  Queued: 'bg-gray-100 text-gray-800 dark:bg-stone-800 dark:text-stone-200',
  Processing:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300',
  Paid: 'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300',
  Failed: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  OnHold:
    'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  Cancelled: 'bg-gray-200 text-gray-700 dark:bg-stone-800 dark:text-stone-300',
  Refunded: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
}
