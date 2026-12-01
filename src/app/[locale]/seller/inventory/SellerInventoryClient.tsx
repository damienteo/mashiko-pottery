'use client'

import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from '@/store/store'
import { fetchSellerInventory } from '@/store/seller/sellerInventorySlice'
import { useTranslations } from 'next-intl'
import Button from '@/components/ui/Button'
import { productCategoryLabel } from '@/constants/productCategories'
import EditableInventoryRow from './EditableInventoryRow'

export default function SellerInventoryClient({ title }: { title: string }) {
  const dispatch = useDispatch<AppDispatch>()
  const { items, isLoading, error } = useSelector(
    (state: RootState) => state.sellerInventory
  )
  const t = useTranslations('seller.inventory')
  const tCategory = useTranslations('products.categories')
  // Per-item editing state: set of editing item IDs
  const [editIds, setEditIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    dispatch(fetchSellerInventory())
  }, [dispatch])

  // Toggle edit mode for a specific item
  const toggleEdit = (id: string) => {
    setEditIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Cancel editing for a specific item
  const handleCancelEdit = (id: string) => {
    setEditIds((prev) => {
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-serif font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2.5">
        <span>{title}</span>
        <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded-full bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300">
          Seller
        </span>
      </h1>
      {isLoading ? (
        <p>{t('loading')}</p>
      ) : error ? (
        <p className="text-red-500 dark:text-red-400">{error}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-stone-200 dark:border-stone-800">
          <table className="min-w-full divide-y divide-stone-200 dark:divide-stone-800">
            <thead className="bg-stone-50 dark:bg-[#1a1714]">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('product')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('sku')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('stock')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('price')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('potterId')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('weight')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('category')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('status')}
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 dark:text-stone-400 uppercase tracking-wider">
                  {t('actions')}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-[#1f1c19] divide-y divide-gray-200 dark:divide-stone-800 text-sm">
              {items.map((item) => {
                const isEditing = editIds.has(item.id)
                if (isEditing) {
                  return (
                    <EditableInventoryRow
                      key={item.id}
                      item={item}
                      onCancel={() => handleCancelEdit(item.id)}
                    />
                  )
                } else {
                  return (
                    <tr key={item.id} id={`row-${item.id}`}>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.name}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.stock}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">{`¥${item.price}`}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.potterId}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.weight ?? '-'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.category
                          ? productCategoryLabel(tCategory, item.category)
                          : '-'}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {item.active ? (
                          <span className="text-green-600 dark:text-green-400">
                            {t('active')}
                          </span>
                        ) : (
                          <span className="text-red-500 dark:text-red-400">
                            {t('inactive')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap space-x-2 flex items-center">
                        <Button onClick={() => toggleEdit(item.id)}>
                          {t('edit')}
                        </Button>
                      </td>
                    </tr>
                  )
                }
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
