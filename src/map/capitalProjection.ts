import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance } from 'd3-geo'
import type { MultiPolygon, Polygon } from 'geojson'
import type { CountryFeature } from '../data/world'
import portugal from '../data/generated/capital-portugal.json'
import scandinavia from '../data/generated/capital-scandinavia.json'

export function capitalMapFeature(feature: CountryFeature): CountryFeature {
  const iso = feature.properties.iso
  if (iso === 'EC' && feature.geometry.type === 'MultiPolygon') {
    const parts = feature.geometry.coordinates.map(coordinates => {
      const polygon: Polygon = { type: 'Polygon', coordinates }
      return { coordinates, area: geoArea(polygon), centroid: geoCentroid(polygon) }
    })
    const mainland = parts.reduce((largest, part) => part.area > largest.area ? part : largest)
    return { ...feature, geometry: { type: 'MultiPolygon',
      coordinates: parts.filter(part => geoDistance(part.centroid, mainland.centroid) < 5 * Math.PI / 180)
        .map(part => part.coordinates) } }
  }
  const geometry = iso === 'PT' ? portugal : iso === 'DK' ? scandinavia.dk : iso === 'SE' ? scandinavia.se : iso === 'NO' ? scandinavia.no : null
  return geometry ? { ...feature, geometry: geometry as Polygon | MultiPolygon } : feature
}

export function capitalMapProjection(feature: CountryFeature) {
  const [lon, lat] = geoCentroid(feature)
  const bottom = feature.properties.iso === 'MZ' ? 350 : 425
  return geoAzimuthalEqualArea().rotate([-lon, -lat]).clipAngle(90)
    .fitExtent([[65, feature.properties.iso === 'DZ' ? 80 : 55], [535, bottom]], feature)
}
