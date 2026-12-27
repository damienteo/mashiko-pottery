/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import ProductSpecsPanel from '@/components/products/ProductSpecsPanel'

jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: Record<string, unknown>) =>
    params?.days ? `${key}:${params.days}` : key,
}))

describe('ProductSpecsPanel', () => {
  it('toggles dimensions, weight, and scale reference between metric and imperial', () => {
    render(
      <ProductSpecsPanel
        lengthCm={12}
        widthCm={12}
        heightCm={8}
        weightG={340}
        leadTimeDays={3}
        category="bowl"
        locale="en"
      />
    )

    // Default metric view
    expect(screen.getByText('12 × 12 × 8 unitCm')).toBeInTheDocument()
    expect(screen.getByText('340 unitG')).toBeInTheDocument()
    expect(screen.getByText('Standard Mug (9 cm)')).toBeInTheDocument()
    expect(screen.getByText('This Piece (12 × 8 cm)')).toBeInTheDocument()

    const metricBtn = screen.getByRole('button', { name: 'unitMetric' })
    const imperialBtn = screen.getByRole('button', { name: 'unitImperial' })
    expect(metricBtn).toHaveAttribute('aria-pressed', 'true')
    expect(imperialBtn).toHaveAttribute('aria-pressed', 'false')

    // Switch to imperial
    fireEvent.click(imperialBtn)
    expect(metricBtn).toHaveAttribute('aria-pressed', 'false')
    expect(imperialBtn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('4.7 × 4.7 × 3.1 unitIn')).toBeInTheDocument()
    expect(screen.getByText('12 unitOz')).toBeInTheDocument()
    expect(screen.getByText('Standard Mug (3.5 in)')).toBeInTheDocument()
    expect(screen.getByText('This Piece (4.7 × 3.1 in)')).toBeInTheDocument()
  })

  it('renders category-appropriate appliance compatibility badges', () => {
    const { rerender } = render(
      <ProductSpecsPanel category="donabe" locale="en" />
    )

    // Donabe: microwave yes, dishwasher caution, oven yes, directFlame yes
    expect(screen.getAllByText('compatibility.status.yes')).toHaveLength(3)
    expect(screen.getAllByText('compatibility.status.caution')).toHaveLength(1)
    expect(
      screen.queryByText('compatibility.status.no')
    ).not.toBeInTheDocument()

    // Vase: all 4 are 'no'
    rerender(<ProductSpecsPanel category="vase" locale="en" />)
    expect(screen.getAllByText('compatibility.status.no')).toHaveLength(4)
    expect(
      screen.queryByText('compatibility.status.yes')
    ).not.toBeInTheDocument()

    // Everyday bowl: 1 yes (microwave), 1 caution (dishwasher), 2 no (oven, flame)
    rerender(<ProductSpecsPanel category="bowl" locale="en" />)
    expect(screen.getAllByText('compatibility.status.yes')).toHaveLength(1)
    expect(screen.getAllByText('compatibility.status.caution')).toHaveLength(1)
    expect(screen.getAllByText('compatibility.status.no')).toHaveLength(2)
  })

  it('hides the unit toggle when no dimensions or weight are provided', () => {
    render(<ProductSpecsPanel category="cup" locale="en" />)
    expect(
      screen.queryByRole('group', { name: 'unitToggleLabel' })
    ).not.toBeInTheDocument()
    expect(screen.getByText('compatibility.heading')).toBeInTheDocument()
  })
})
