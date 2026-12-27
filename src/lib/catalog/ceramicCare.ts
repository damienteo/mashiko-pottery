export type MeasurementUnit = 'metric' | 'imperial'

export type CareStatus = 'yes' | 'caution' | 'no'

export interface CeramicCareProfile {
  microwave: CareStatus
  dishwasher: CareStatus
  oven: CareStatus
  directFlame: CareStatus
}

export function cmToInches(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10
}

export function gramsToOunces(grams: number): number {
  return Math.round((grams / 28.3495) * 10) / 10
}

/**
 * Returns general Mashiko stoneware appliance compatibility guidance
 * derived from the vessel category.
 */
export function getCeramicCareProfile(
  category?: string | null
): CeramicCareProfile {
  const normalized = category?.trim().toLowerCase() ?? ''

  if (normalized === 'donabe') {
    return {
      microwave: 'yes',
      dishwasher: 'caution',
      oven: 'yes',
      directFlame: 'yes',
    }
  }

  if (normalized === 'vase' || normalized === 'planter') {
    return {
      microwave: 'no',
      dishwasher: 'no',
      oven: 'no',
      directFlame: 'no',
    }
  }

  // Everyday Mashiko stoneware tableware (cup, bowl, plate, teapot, bottle, lidded)
  return {
    microwave: 'yes',
    dishwasher: 'caution',
    oven: 'no',
    directFlame: 'no',
  }
}
