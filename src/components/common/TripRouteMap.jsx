import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import useApiFetch from '../../hooks/useApiFetch'
import { readApiJson } from '../../api'
import { MUNICIPALITY_CENTER, INTERESTS } from '../../config/travel'
import { MapPin, Navigation, RefreshCw, Route } from '../../fontawesome-icons'
import { routeDistance, routeDuration, tripDirectionsUrl } from '../../lib/routeMap'

function textNode(text, tag = 'span') {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

export default function TripRouteMap({ startingLocation, latitude, longitude, stops, interests = [], transportation = 'private', initialRoundTrip = false, focusedStop, onFocusStop, onChooseStart }) {
  const apiFetch = useApiFetch()
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const layersRef = useRef(null)
  const [data, setData] = useState(null)
  const [activeRoute, setActiveRoute] = useState(0)
  const [roundTrip, setRoundTrip] = useState(initialRoundTrip)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [tileError, setTileError] = useState(false)
  const ids = [...new Set(stops.map((stop) => stop.destination_id || stop.id).filter(Boolean))].slice(0, 4)
  const ready = Boolean(startingLocation?.trim() && ids.length)
  const requestKey = JSON.stringify({ starting_location: startingLocation || '', latitude: latitude ?? '', longitude: longitude ?? '', destination_ids: ids, transportation, round_trip: roundTrip })

  useEffect(() => {
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([MUNICIPALITY_CENTER.latitude, MUNICIPALITY_CENTER.longitude], 12)
    const imagery = L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, attribution: 'Imagery &copy; Esri, Vantor, Earthstar Geographics, GIS User Community',
    })
    const labels = L.tileLayer('https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, attribution: 'Labels &copy; Esri, HERE, Garmin, OpenStreetMap contributors',
    })
    const satellite = L.layerGroup([imagery, labels]).addTo(map)
    const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
    for (const tiles of [imagery, streets]) {
      tiles.on('tileerror', () => setTileError(true))
      tiles.on('load', () => { if (containerRef.current?.querySelector('.leaflet-tile-loaded')) setTileError(false) })
    }
    L.control.layers({ Satellite: satellite, Streets: streets }, null, { collapsed: true, position: 'topright' }).addTo(map)
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map)
    mapRef.current = map
    layersRef.current = L.featureGroup().addTo(map)
    const observer = new ResizeObserver(() => map.invalidateSize())
    observer.observe(containerRef.current)
    return () => { observer.disconnect(); map.remove(); mapRef.current = null; layersRef.current = null }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setData(null)
    setError('')
    setActiveRoute(0)
    setLoading(ready)
    if (!ready) return () => controller.abort()
    async function load() {
      try {
        const response = await apiFetch('/itineraries/route/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: requestKey, signal: controller.signal })
        const body = await readApiJson(response)
        if (!response.ok) throw new Error(body.error || 'Could not load road directions.')
        if (!body.routes?.length) throw new Error('No road routes were found.')
        if (!controller.signal.aborted) setData(body)
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure.message || 'Road directions are unavailable. Please retry.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    load()
    return () => controller.abort()
  }, [apiFetch, ready, requestKey, retry])

  useEffect(() => {
    const layer = layersRef.current
    layer.clearLayers()
    if (!data) return
    data.routes.forEach((route, index) => {
      if (index === activeRoute) return
      L.geoJSON(route.geometry, { style: { color: '#b0a3ff', weight: 6, opacity: 0.9 } }).on('click', () => setActiveRoute(index)).addTo(layer)
    })
    const selected = data.routes[activeRoute] || data.routes[0]
    L.geoJSON(selected.geometry, { style: { color: '#e6e3ff', weight: 11, opacity: 0.95 } }).addTo(layer)
    L.geoJSON(selected.geometry, { style: { color: '#4131ef', weight: 6, opacity: 1 } }).addTo(layer)
    data.routes.forEach((route, index) => {
      const coordinates = route.geometry.coordinates
      const point = coordinates[Math.floor((coordinates.length - 1) * (index === activeRoute ? 0.52 : 0.32 + index * 0.16))]
      const label = document.createElement('div')
      label.append(textNode(routeDuration(route.duration_seconds), 'strong'), textNode(routeDistance(route.distance_meters), 'small'))
      L.tooltip({ permanent: true, direction: 'center', className: `road-route-label${index === activeRoute ? ' selected' : ''}`, interactive: true })
        .setLatLng([point[1], point[0]]).setContent(label).on('click', () => setActiveRoute(index)).addTo(layer)
    })
    const originIcon = L.divIcon({ className: 'road-route-origin', html: '<span>A</span>', iconSize: [30, 30], iconAnchor: [15, 15] })
    L.marker(data.origin.coordinates, { icon: originIcon, title: 'Starting location' }).bindTooltip(textNode(data.origin.label)).addTo(layer)
    data.stops.forEach((stop, index) => {
      const icon = L.divIcon({ className: `road-route-stop${focusedStop === stop.id ? ' focused' : ''}`, html: `<span>${index + 1}</span>`, iconSize: [28, 28], iconAnchor: [14, 14] })
      L.marker(stop.coordinates, { icon, title: stop.name }).bindTooltip(textNode(stop.name)).on('click', () => onFocusStop?.(stop.id)).addTo(layer)
    })
  }, [activeRoute, data, focusedStop, onFocusStop])

  useEffect(() => {
    if (!data) return
    const bounds = L.featureGroup(data.routes.map((route) => L.geoJSON(route.geometry))).getBounds()
    bounds.extend(data.origin.coordinates)
    data.stops.forEach((stop) => bounds.extend(stop.coordinates))
    mapRef.current.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: false })
  }, [data])

  const mapUrl = tripDirectionsUrl({ startingLocation, latitude, longitude, stops, transportation, roundTrip })
  const interestLabels = interests.map((interest) => INTERESTS.find(([value]) => value === interest)?.[1] || interest)
  return <section className="trip-route-map" aria-label="Road route from your starting location">
    <header className="trip-route-heading"><div><span className="eyebrow"><Route size={14} /> Your road route</span><h3>From your starting point to your stops</h3><p><MapPin size={14} /><span>{startingLocation || 'Choose a starting location'}</span></p></div>{mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer"><Navigation size={16} /> Open in Google Maps</a>}</header>
    <div className="trip-route-controls"><div className="trip-route-interests">{interestLabels.map((interest) => <span key={interest}>{interest}</span>)}</div><label><input type="checkbox" checked={roundTrip} onChange={(event) => setRoundTrip(event.target.checked)} /> Include return to start</label></div>
    <div className="trip-route-surface">
      <div ref={containerRef} className="trip-route-canvas" role="region" aria-label="Interactive road directions map" />
      {loading && <div className="trip-route-status" role="status"><RefreshCw size={18} className="spin" /> Finding road directions...</div>}
      {!ready && <div className="trip-route-status"><span>Set a starting location and choose destinations to see your route.</span>{onChooseStart && <button type="button" onClick={onChooseStart}>Choose starting location</button>}</div>}
      {error && <div className="trip-route-status route-error" role="alert">
        <span>{error}</span>
        {mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer"><Navigation size={16} /> Get directions in Google Maps</a>}
        <button type="button" onClick={() => setRetry((value) => value + 1)}>Retry directions</button>
      </div>}
      {tileError && <p className="trip-route-tile-error">Map imagery could not load. Try the Streets layer.</p>}
    </div>
    {data && <><div className="trip-route-options" aria-label="Available road routes">{data.routes.map((route, index) => <button key={index} type="button" className={activeRoute === index ? 'selected' : ''} aria-pressed={activeRoute === index} onClick={() => setActiveRoute(index)}><strong>{index === 0 ? 'Suggested route' : `Alternative ${index}`}</strong><span>{routeDuration(route.duration_seconds)} · {routeDistance(route.distance_meters)}</span></button>)}</div><ol className="trip-route-stops"><li><b>A</b><span>{data.origin.label}</span></li>{data.stops.map((stop, index) => <li key={stop.id}><b>{index + 1}</b><span>{stop.name}</span></li>)}{roundTrip && <li><b>A</b><span>Return to starting point</span></li>}</ol><p className="trip-route-note">{data.mode === 'walking' ? 'Walking' : 'Driving'} estimates cover road travel only. Stop durations and live traffic are excluded.{transportation === 'public' ? ' Public transit schedules are not included.' : transportation === 'motorcycle' ? ' Motorcycle restrictions may differ from this driving route.' : ''} {data.access_notice}</p></>}
    <p className="trip-route-attribution">Routing: OSRM / OpenStreetMap · <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Improve the map</a></p>
  </section>
}
