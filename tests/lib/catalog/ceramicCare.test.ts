import {
  cmToInches,
  getCeramicCareProfile,
  gramsToOunces,
} from '@/lib/catalog/ceramicCare'

describe('ceramicCare utilities', () => {
  it('converts centimeters to inches rounded to 1 decimal place', () => {
    expect(cmToInches(2.54)).toBe(1)
    expect(cmToInches(12)).toBe(4.7)
    expect(cmToInches(9)).toBe(3.5)
  })

  it('converts grams to ounces rounded to 1 decimal place', () => {
    expect(gramsToOunces(28.3495)).toBe(1)
    expect(gramsToOunces(340)).toBe(12)
    expect(gramsToOunces(500)).toBe(17.6)
  })

  it('returns flame-safe profile for donabe', () => {
    expect(getCeramicCareProfile('donabe')).toEqual({
      microwave: 'yes',
      dishwasher: 'caution',
      oven: 'yes',
      directFlame: 'yes',
    })
    expect(getCeramicCareProfile(' Donabe ')).toEqual({
      microwave: 'yes',
      dishwasher: 'caution',
      oven: 'yes',
      directFlame: 'yes',
    })
  })

  it('returns decorative non-appliance profile for vase and planter', () => {
    expect(getCeramicCareProfile('vase')).toEqual({
      microwave: 'no',
      dishwasher: 'no',
      oven: 'no',
      directFlame: 'no',
    })
    expect(getCeramicCareProfile('planter')).toEqual({
      microwave: 'no',
      dishwasher: 'no',
      oven: 'no',
      directFlame: 'no',
    })
  })

  it('returns everyday tableware profile by default and for null/undefined', () => {
    const expected = {
      microwave: 'yes',
      dishwasher: 'caution',
      oven: 'no',
      directFlame: 'no',
    }
    expect(getCeramicCareProfile('bowl')).toEqual(expected)
    expect(getCeramicCareProfile('cup')).toEqual(expected)
    expect(getCeramicCareProfile(null)).toEqual(expected)
    expect(getCeramicCareProfile(undefined)).toEqual(expected)
  })
})
