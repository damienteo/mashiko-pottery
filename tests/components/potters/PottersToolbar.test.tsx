/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import PottersToolbar from '@/components/potters/PottersToolbar'
import { emptyPotterFilters } from '@/lib/catalog/potterListQuery'

jest.mock('next-intl', () => ({
  useTranslations: (ns?: string) => (key: string) =>
    ns ? `${ns}.${key}` : key,
}))

describe('PottersToolbar', () => {
  it('submits name, style, and active filters and clears them', async () => {
    const onSearch = jest.fn()
    render(
      <PottersToolbar
        value={emptyPotterFilters()}
        onSearch={onSearch}
        page={1}
        totalPages={2}
        limit={9}
      />
    )

    fireEvent.change(screen.getByLabelText('potters.toolbar.name.label'), {
      target: { value: 'Koji' },
    })
    fireEvent.change(screen.getByLabelText('potters.toolbar.style.label'), {
      target: { value: 'Namako' },
    })
    fireEvent.change(screen.getByLabelText('potters.toolbar.status.label'), {
      target: { value: 'true' },
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'potters.toolbar.apply' })
    )

    await waitFor(() => {
      expect(onSearch).toHaveBeenCalledWith({
        name: 'Koji',
        style: 'Namako',
        active: true,
      })
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'potters.toolbar.clear' })
    )
    await waitFor(() => {
      expect(onSearch).toHaveBeenLastCalledWith({
        name: null,
        style: null,
        active: null,
      })
    })
  })
})
