import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { geoPath } from 'd3-geo'
import { pointer, select } from 'd3-selection'
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomTransform } from 'd3-zoom'
import { useTranslation } from 'react-i18next'
import type { Country } from '../data/countries'
import { loadWorld, type WorldData } from '../data/world'
import { CAPITAL_WATER } from '../data/capitalWater'
import { capitalDirection, isCapitalPin, type CapitalPin } from '../domain/capitalDiscovery'
import { capitalMapFeature, capitalMapProjection } from './capitalProjection'
import { DirectionArrow } from '../components/DirectionArrow'

const WIDTH = 600
const HEIGHT = 480
const DIRECTION_KEYS = ['capital.directions.0', 'capital.directions.1', 'capital.directions.2', 'capital.directions.3',
  'capital.directions.4', 'capital.directions.5', 'capital.directions.6', 'capital.directions.7'] as const

export function CapitalMap({ country, pin, miss, target, onSelect, disabled = false, locator = false, pinTone = 'neutral', revealTarget = false }:
  { country: Country; pin?: CapitalPin; miss?: CapitalPin; target?: readonly [number, number];
    onSelect?: (pin: CapitalPin) => void; disabled?: boolean; locator?: boolean;
    pinTone?: 'neutral' | 'correct' | 'wrong'; revealTarget?: boolean }) {
  const { t } = useTranslation()
  const [world, setWorld] = useState<WorldData | null>(null)
  const [failed, setFailed] = useState(false)
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity)
  const svg = useRef<SVGSVGElement>(null)
  const clip = useId().replace(/:/g, '')
  useEffect(() => {
    let alive = true
    void loadWorld().then(w => { if (alive) setWorld(w) }).catch((error: unknown) => {
      console.error('TerraDeck: capital map could not load', error)
      if (alive) setFailed(true)
    })
    return () => { alive = false }
  }, [])
  const worldFeature = world?.mainland.get(country.mapName)
  const feature = useMemo(() => worldFeature && capitalMapFeature(worldFeature), [worldFeature])
  const projection = useMemo(() => {
    if (!feature) return null
    return capitalMapProjection(feature)
  }, [feature])
  const path = useMemo(() => projection && geoPath(projection), [projection])
  const geometry = useMemo(() => {
    if (!path || !feature || !world) return null
    return {
      land: path(feature) ?? '',
      context: world.features.filter(f => !f.properties.excluded)
        .map(f => ({ name: f.properties.name, path: path(f) ?? '' })),
      water: CAPITAL_WATER.features.map(f => ({
        path: path(f) ?? '',
        className: f.geometry.type.includes('Polygon') ? 'capital-lake' : 'capital-river',
      })),
    }
  }, [path, feature, world])
  const behavior = useMemo(() => zoom<SVGSVGElement, unknown>()
    .extent([[0, 0], [WIDTH, HEIGHT]]).translateExtent([[0, 0], [WIDTH, HEIGHT]])
    .scaleExtent([1, 8]).on('zoom', (event: D3ZoomEvent<SVGSVGElement, unknown>) => setTransform(event.transform)), [])
  useEffect(() => {
    const element = svg.current
    if (!element || !projection || locator) return
    const selection = select(element)
    selection.call(behavior).on('dblclick.zoom', null)
    return () => { selection.on('.zoom', null) }
  }, [behavior, projection, locator])

  if (failed) return <p role="alert">{t('capital.mapError')}</p>
  if (!geometry || !projection) return <p role="status">{t('capital.loading')}</p>
  const point = pin && projection(pin)
  const targetPoint = revealTarget && target && projection([...target])
  const direction = miss && target && capitalDirection(projection(miss) ?? [0, 0], projection([...target]) ?? [0, 0])
  const directionKey = direction === undefined ? undefined : DIRECTION_KEYS[direction]
  const choose = (point: [number, number]) => {
    const coordinate = projection.invert?.(transform.invert(point))
    if (!disabled && coordinate && isCapitalPin(coordinate)) onSelect?.(coordinate)
  }
  return (
    <div className={`capital-map${locator ? ' capital-map--locator' : ''}`}>
      <svg ref={svg} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="capital-map-svg"
        role={locator ? 'img' : 'application'} aria-label={t(locator ? 'capital.locator' : revealTarget ? 'capital.resultMapLabel' : 'capital.mapLabel')}
        tabIndex={locator ? undefined : 0}
        onClick={event => { if (!locator) choose(pointer(event.nativeEvent, event.currentTarget)) }}
        onKeyDown={event => {
          if (locator || disabled) return
          const offsets: Record<string, [number, number]> = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }
          const offset = offsets[event.key]
          if (offset) {
            event.preventDefault()
            const base = point ? transform.apply(point) : [WIDTH / 2, HEIGHT / 2]
            choose([(base[0] ?? 0) + offset[0], (base[1] ?? 0) + offset[1]])
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            choose([WIDTH / 2, HEIGHT / 2])
          }
        }}>
        <defs><clipPath id={clip}><path d={geometry.land} /></clipPath></defs>
        <g transform={locator ? undefined : transform.toString()}>
          {geometry.context.map(f => <path key={f.name} d={f.path} className="capital-context" />)}
          <path d={geometry.land} className="capital-land" />
          <g clipPath={`url(#${clip})`}>
            {geometry.water.map((f, index) => <path key={index} d={f.path} className={f.className} />)}
          </g>
          {targetPoint && <g transform={`translate(${targetPoint[0]},${targetPoint[1]}) scale(${1 / transform.k})`} className="capital-target" aria-hidden="true">
            <circle className="capital-target-pulse" r="13" />
            <circle className="capital-target-center" r="4" />
          </g>}
          {point && pinTone === 'wrong' && <g transform={`translate(${point[0]},${point[1]}) scale(${locator ? 1 : 1 / transform.k})`} className="capital-miss" aria-hidden="true">
            <circle className="capital-target-pulse" r="13" />
            <circle className="capital-target-center" r="4" />
          </g>}
          {point && <g transform={`translate(${point[0]},${point[1]}) scale(${locator ? 1.25 : 1.25 / transform.k})`} className={`capital-pin capital-pin--${pinTone}`}>
            <path className="capital-pin-needle-rim" d="M0 0 L-3 -8 L-3 -48 L3 -48 L3 -8 Z" />
            <path className="capital-pin-needle" d="M0 -2 L-1.6 -8 L-1.6 -48 L1.6 -48 L1.6 -8 Z" />
            <path className="capital-pin-head" d="M1 -47 C10 -51 18 -43 28 -46 L21 -38 L28 -30 C17 -27 10 -35 1 -31 Z" />
          </g>}
        </g>
      </svg>
      <a className="capital-map-attribution" href="https://www.openstreetmap.org/copyright"
        target="_blank" rel="noopener noreferrer" aria-label={t('capital.waterAttribution')}>
        © OpenStreetMap contributors
      </a>
      {!locator && <>
        <div className="map-controls">
          <button type="button" aria-label={t('map.zoomIn')} onClick={() => { if (svg.current) select(svg.current).call(behavior.scaleBy, 1.5) }}>+</button>
          <button type="button" aria-label={t('map.zoomOut')} onClick={() => { if (svg.current) select(svg.current).call(behavior.scaleBy, 1 / 1.5) }}>−</button>
          <button type="button" aria-label={t('capital.resetMap')} onClick={() => { if (svg.current) select(svg.current).call(behavior.transform, zoomIdentity) }}>↺</button>
        </div>
        {directionKey && direction !== undefined && <div className="capital-direction direction-indicator" role="status" aria-label={`${t('capital.miss')} ${t(directionKey)}`}>
          <span className="capital-direction-pulse"><DirectionArrow direction={direction} /></span>
        </div>}
      </>}
    </div>
  )
}
