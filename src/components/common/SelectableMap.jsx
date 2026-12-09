import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { MUNICIPALITY_CENTER } from '../../config/travel'

function validPosition(latitude, longitude) {
  return latitude !== '' && longitude !== '' && latitude != null && longitude != null
    && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
    && Math.abs(Number(latitude)) <= 90 && Math.abs(Number(longitude)) <= 180
}

export default function SelectableMap({ latitude, longitude, target, onSelect }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const pinRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const [tileError, setTileError] = useState(false)
  const initialTarget = useRef(target)
  onSelectRef.current = onSelect

  useEffect(() => {
    const initial = validPosition(initialTarget.current?.latitude, initialTarget.current?.longitude) ? initialTarget.current : MUNICIPALITY_CENTER
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([initial.latitude, initial.longitude], 13)
    mapRef.current = map
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    tiles.on('tileerror', () => setTileError(true))
    tiles.on('load', () => {
      if (containerRef.current?.querySelector('.leaflet-tile-loaded')) setTileError(false)
    })
    map.on('click', ({ latlng }) => onSelectRef.current?.({ latitude: latlng.lat, longitude: latlng.lng }))
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(containerRef.current)
    return () => {
      observer.disconnect()
      map.remove()
      mapRef.current = null
      pinRef.current = null
    }
  }, [])

  useEffect(() => {
    if (validPosition(target?.latitude, target?.longitude)) {
      mapRef.current.setView([Number(target.latitude), Number(target.longitude)], mapRef.current.getZoom())
    }
  }, [target])

  useEffect(() => {
    const map = mapRef.current
    if (pinRef.current) map.removeLayer(pinRef.current)
    pinRef.current = validPosition(latitude, longitude)
      ? L.circleMarker([Number(latitude), Number(longitude)], { radius: 9, color: '#fff', weight: 3, fillColor: '#dc352b', fillOpacity: 1 }).addTo(map)
      : null
  }, [latitude, longitude])

  return <div className="selectable-map-shell">
    <div ref={containerRef} className="selectable-map" role="region" aria-label={onSelect ? 'Location map. Click to choose a pin. Use arrow keys to pan and plus or minus to zoom.' : 'Map of Sergio Osmeña Sr. Use arrow keys to pan and plus or minus to zoom.'} />
    {onSelect && <span className="selectable-map-hint">Click the map to place your pin</span>}
    {tileError && <div className="selectable-map-error" role="alert">Map tiles could not load. Check your connection. You can still enter coordinates manually.</div>}
  </div>
}
