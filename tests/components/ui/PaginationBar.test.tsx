/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import PaginationBar, { getPageItems } from '@/components/ui/PaginationBar'

describe('getPageItems', () => {
  it('returns all pages when totalPages <= 7', () => {
    expect(getPageItems(1, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('inserts ellipsis around the current page for larger totals', () => {
    expect(getPageItems(1, 12)).toEqual([1, 2, 'ellipsis', 12])
    expect(getPageItems(6, 12)).toEqual([
      1,
      'ellipsis',
      5,
      6,
      7,
      'ellipsis',
      12,
    ])
    expect(getPageItems(12, 12)).toEqual([1, 'ellipsis', 11, 12])
  })
})

describe('PaginationBar', () => {
  it('renders nothing when totalPages <= 1', () => {
    const { container } = render(
      <PaginationBar
        page={1}
        totalPages={1}
        total={9}
        limit={9}
        onChangePage={jest.fn()}
        prevLabel="Prev"
        nextLabel="Next"
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders page buttons, showing label, and fires callbacks', () => {
    const onChangePage = jest.fn()
    render(
      <PaginationBar
        page={2}
        totalPages={5}
        total={45}
        limit={9}
        onChangePage={onChangePage}
        prevLabel="Prev"
        nextLabel="Next"
        showingLabel="Showing 10–18 of 45"
      />
    )

    expect(screen.getByText('Showing 10–18 of 45')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute(
      'aria-current',
      'page'
    )

    fireEvent.click(screen.getByRole('button', { name: 'Prev' }))
    expect(onChangePage).toHaveBeenCalledWith(1)

    fireEvent.click(screen.getByRole('button', { name: '4' }))
    expect(onChangePage).toHaveBeenCalledWith(4)

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onChangePage).toHaveBeenCalledWith(3)
  })
})
