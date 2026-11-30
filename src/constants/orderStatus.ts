// src/constants/orderStatus.ts

/** All possible order status values */
export type OrderStatus =
  | 'Pending'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Failed'
  | 'Returned'
  | 'Refunded'

/** List of status options for dropdowns */
export const orderStatusOptions: OrderStatus[] = [
  'Pending',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Failed',
  'Returned',
  'Refunded',
]

/**
 * Map each status to its corresponding badge CSS classes.
 * These classes are Tailwind-style and
 * apply background and text colors.
 */
export const statusBadgeClasses: Record<OrderStatus, string> = {
  Pending:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300',
  Processing:
    'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
  Shipped:
    'bg-green-100 text-green-800 dark:bg-green-950/60 dark:text-green-300',
  Delivered:
    'bg-green-200 text-green-900 dark:bg-green-900/60 dark:text-green-200',
  Cancelled: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  Failed: 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300',
  Returned:
    'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  Refunded:
    'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
}
