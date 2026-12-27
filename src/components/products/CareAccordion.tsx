'use client'

import { useState } from 'react'

interface CareAccordionProps {
  title: string
  items: string[]
}

export default function CareAccordion({ title, items }: CareAccordionProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <details
      className="group border-y border-stone-200 dark:border-stone-800 text-sm"
      open={isOpen}
      onToggle={(e) => setIsOpen(e.currentTarget.open)}
    >
      <summary
        aria-expanded={isOpen}
        className="flex cursor-pointer list-none items-center justify-between min-h-11 py-3 font-medium text-stone-900 dark:text-stone-100"
      >
        <span>{title}</span>
        <span
          aria-hidden="true"
          className="text-stone-500 dark:text-stone-400 transition-transform duration-200 group-open:rotate-45 text-lg leading-none"
        >
          +
        </span>
      </summary>
      <ul className="pb-3.5 space-y-1.5 text-xs sm:text-sm text-stone-600 dark:text-stone-400 list-disc pl-4 leading-relaxed">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </details>
  )
}
