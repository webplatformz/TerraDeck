import type { FeatureCollection, LineString, MultiLineString, MultiPolygon, Polygon } from 'geojson'
import type { CountryId } from '../domain/types'
import water from './generated/capital-water.json'

export interface CapitalWaterProperties {
  kind: 'river' | 'lake'
  name: string | null
  sourceName: string | null
  scaleRank: number
  countryIds: CountryId[]
}

export type CapitalWaterGeometry = LineString | MultiLineString | Polygon | MultiPolygon

/**
 * Simplified Natural Earth water and selected OpenStreetMap capital rivers,
 * clipped to the supported mainland countries. Polygon winding follows
 * d3-geo. Coverage, licences and regeneration: scripts/capitals/README.md.
 */
export const CAPITAL_WATER = water as FeatureCollection<CapitalWaterGeometry, CapitalWaterProperties>
