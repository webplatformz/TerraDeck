import { Component, lazy, Suspense, type ComponentProps, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { CapitalMap } from '../map/CapitalMap'

const Map = lazy(() => import('../map/CapitalMap').then(module => ({ default: module.CapitalMap })))

class MapErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('TerraDeck: capital map could not load', error, info)
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function LazyCapitalMap(props: ComponentProps<typeof CapitalMap>) {
  const { t } = useTranslation()
  return <MapErrorBoundary fallback={<p role="alert">{t('capital.mapError')}</p>}>
    <Suspense fallback={<p role="status">{t('capital.loading')}</p>}>
      <Map {...props} />
    </Suspense>
  </MapErrorBoundary>
}
