import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { WildlifeDetection, WildlifeHotspot } from '../lib/api'

interface WildlifeSafetyMapProps {
  detection?: WildlifeDetection | null
  hotspots?: WildlifeHotspot[]
  corridorWaypoints?: Array<{ km: number; lat: number; lon: number; stn: string; name: string; tracks?: string }>
  height?: string
  showEarlyWarningZones?: boolean
  interactive?: boolean
}

// Recenter subcomponent to animate map view when detection changes
function ChangeMapView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 })
  }, [center, zoom, map])
  return null
}

export default function WildlifeSafetyMap({
  detection,
  hotspots = [],
  corridorWaypoints = [],
  height = '460px',
  showEarlyWarningZones = true,
  interactive = true,
}: WildlifeSafetyMapProps) {
  // Default to Bisle Ghat / Sakleshpur corridor
  const defaultCenter: [number, number] = [12.8732, 75.6675]
  const center: [number, number] = detection ? [detection.latitude, detection.longitude] : defaultCenter
  const zoom = detection ? 13 : 10

  // Animal Emoji Helper
  const getAnimalEmoji = (type?: string) => {
    if (!type) return '🐘'
    const lower = type.toLowerCase()
    if (lower.includes('elephant') || lower.includes('tusker')) return '🐘'
    if (lower.includes('deer') || lower.includes('chital') || lower.includes('muntjac')) return '🦌'
    if (lower.includes('boar')) return '🐗'
    if (lower.includes('leopard') || lower.includes('tiger')) return '🐆'
    return '🐾'
  }

  // Custom DivIcon for Wildlife Intrusion
  const wildlifeIcon = useMemo(() => {
    const isCritical = detection?.risk_level === 'CRITICAL'
    const emoji = getAnimalEmoji(detection?.animal_type)
    const ringClass = isCritical ? 'border-red-500 bg-red-950/80' : 'border-amber-400 bg-amber-950/80'
    const pingClass = isCritical ? 'bg-red-500/40 animate-ping' : 'bg-amber-400/40 animate-pulse'

    return L.divIcon({
      className: 'custom-wildlife-marker',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-12 h-12 rounded-full ${pingClass}"></div>
          <div class="relative w-8 h-8 rounded-full border-2 ${ringClass} shadow-xl flex items-center justify-center text-lg select-none">
            ${emoji}
          </div>
          <div class="absolute -bottom-5 bg-black/90 text-white font-mono text-[9px] font-bold px-1.5 py-0.5 rounded border border-red-500 whitespace-nowrap shadow-md">
            ${detection?.animal_type?.split(' ')[0] || 'WILDLIFE'}
          </div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    })
  }, [detection?.risk_level, detection?.animal_type])

  // Custom DivIcon for Approaching Train
  const trainIcon = useMemo(() => {
    return L.divIcon({
      className: 'custom-approaching-train-marker',
      html: `
        <div class="flex flex-col items-center">
          <div class="px-2 py-0.5 rounded-full bg-sky-600 text-white border border-sky-300 text-[10px] font-mono font-bold shadow-lg flex items-center gap-1">
            <span>🚆</span>
            <span>${detection?.approaching_train?.split(' ')[1] || 'TRAIN'}</span>
          </div>
          <div class="bg-black/90 text-amber-300 font-mono text-[8px] font-bold px-1 rounded mt-0.5 whitespace-nowrap border border-sky-500/50">
            ${detection?.train_speed_kmh ? `${Math.round(detection.train_speed_kmh)} km/h` : ''} • ${detection?.time_to_reach_min ? `${detection.time_to_reach_min}m ETA` : ''}
          </div>
        </div>
      `,
      iconSize: [40, 30],
      iconAnchor: [20, 15],
    })
  }, [detection?.approaching_train, detection?.train_speed_kmh, detection?.time_to_reach_min])

  // Station waypoint icons
  const stationIcon = (stn: string) =>
    L.divIcon({
      className: 'custom-stn-marker',
      html: `
        <div class="flex flex-col items-center group">
          <div class="w-3 h-3 rounded-full bg-[#06100b] border-2 border-emerald-400 shadow-md"></div>
          <span class="text-[8.5px] font-mono font-bold text-emerald-300 bg-black/85 px-1 py-0.2 rounded mt-0.5 tracking-tighter whitespace-nowrap">${stn}</span>
        </div>
      `,
      iconSize: [20, 20],
      iconAnchor: [10, 6],
    })

  // SWR Corridor Waypoints
  const corridorPositions: [number, number][] = useMemo(() => {
    if (corridorWaypoints && corridorWaypoints.length > 0) {
      return corridorWaypoints.map((w) => [w.lat, w.lon] as [number, number])
    }
    return [
      [12.9784, 77.5695], // SBC (Bengaluru)
      [13.0238, 77.5501], // YPR
      [13.0975, 77.3872], // NMGA
      [13.0232, 77.0345], // KIGL
      [12.8550, 76.4880], // SBGA
      [13.0070, 76.1030], // HAS (Hassan)
      [12.9850, 75.9400], // ALUR
      [12.9723, 75.7876], // SKLR (Sakleshpur)
      [12.9298, 75.7483], // DOG (Donigal)
      [12.9015, 75.7142], // KGV (Kadagaravalli)
      [12.8732, 75.6675], // YDK (Yedakumari)
      [12.8398, 75.6201], // SBG (Siribagilu)
      [12.6792, 75.4851], // SBHR (Subrahmanya Road)
      [12.7681, 75.2014], // KBPR (Kabaka Puttur)
      [12.8789, 75.0342], // BNTL (Bantawala)
      [12.8685, 74.8719], // MAJN (Mangaluru Junction)
      [12.8642, 74.8436], // MAQ (Mangaluru Central)
    ]
  }, [corridorWaypoints])

  // Calculate approaching train position offset along corridor
  const trainPosition: [number, number] | null = useMemo(() => {
    if (!detection) return null
    // Offset along track direction by train_distance_km (~0.009 deg lat per km in Western Ghats)
    const dist = detection.train_distance_km || 4.2
    const latOffset = (dist * 0.008)
    const lonOffset = (dist * 0.007)
    return [detection.latitude + latOffset, detection.longitude + lonOffset]
  }, [detection])

  return (
    <div className="relative rounded-xl overflow-hidden border border-rail-line bg-[#060b08] shadow-2xl" style={{ height }}>
      {/* Top Header Overlay */}
      <div className="absolute top-2 left-2 z-[400] bg-black/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-rail-line text-xs font-mono flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-emerald-300 font-bold">WILDLIFE TRACK SAFETY RADAR</span>
        <span className="text-slate-600">|</span>
        <span className="text-slate-300 text-[11px]">SWR BISLE GHAT & MIGRATORY CORRIDOR</span>
      </div>

      {/* Top Right Early Warning Status Badge */}
      {detection && (
        <div className="absolute top-2 right-2 z-[400] bg-black/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-red-500/50 font-mono text-[11px] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          <span className="text-red-400 font-bold uppercase">{detection.warning_zone} ZONE ACTIVE</span>
          <span className="text-slate-400 text-[10px]">KM {detection.chainage_km.toFixed(1)}</span>
        </div>
      )}

      {/* Map Legend Overlay */}
      <div className="absolute bottom-2 left-2 z-[400] bg-black/85 backdrop-blur-md px-3 py-2 rounded-lg border border-rail-line text-[10px] font-mono space-y-1">
        <div className="text-slate-400 font-bold uppercase tracking-wider mb-1">Radar Overlay Legend</div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-sm">🐘</span>
          <span>Detected Wildlife Intrusion</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-sm">🚆</span>
          <span>Approaching Locomotive</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/50 border border-red-500 inline-block" />
          <span>🔴 Critical Zone (500m)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/30 border border-amber-400 inline-block" />
          <span>🟠 High-Risk Caution (2,000m)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/10 border border-yellow-400/50 inline-block" />
          <span>🟡 Monitoring Radar (5,000m)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-3 h-1 bg-emerald-500 inline-block" />
          <span>🟢 SWR Railway Alignment</span>
        </div>
      </div>

      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={interactive}
        dragging={interactive}
        zoomControl={interactive}
        attributionControl={false}
        className="w-full h-full"
      >
        <ChangeMapView center={center} zoom={zoom} />

        {/* CartoDB Dark Matter base layer tiles */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        {/* Full Railway Corridor Track Path */}
        <Polyline
          positions={corridorPositions}
          pathOptions={{ color: '#10b981', weight: 3.5, opacity: 0.6 }}
        />

        {/* Concentric Early Warning Zones */}
        {detection && showEarlyWarningZones && (
          <>
            {/* 🟡 5,000m Monitoring Perimeter */}
            <Circle
              center={[detection.latitude, detection.longitude]}
              radius={5000}
              pathOptions={{
                color: '#eab308',
                fillColor: '#eab308',
                fillOpacity: 0.05,
                weight: 1,
                dashArray: '5, 5',
              }}
            />

            {/* 🟠 2,000m High-Risk Caution Perimeter */}
            <Circle
              center={[detection.latitude, detection.longitude]}
              radius={2000}
              pathOptions={{
                color: '#f97316',
                fillColor: '#f97316',
                fillOpacity: 0.12,
                weight: 1.5,
              }}
            />

            {/* 🔴 500m Critical Braking & Danger Perimeter */}
            <Circle
              center={[detection.latitude, detection.longitude]}
              radius={500}
              pathOptions={{
                color: '#ef4444',
                fillColor: '#ef4444',
                fillOpacity: 0.28,
                weight: 2,
              }}
            />
          </>
        )}

        {/* SWR Stations Waypoints */}
        {corridorWaypoints.map((stn, idx) => (
          <Marker
            key={`stn-${idx}`}
            position={[stn.lat, stn.lon]}
            icon={stationIcon(stn.stn)}
          >
            <Popup className="custom-rail-popup">
              <div className="p-2 font-mono text-xs text-slate-200">
                <div className="font-bold text-emerald-400">{stn.name} ({stn.stn})</div>
                <div className="text-[11px] text-slate-400">KM {stn.km.toFixed(1)} • {stn.tracks || 'Mainline Track'}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Wildlife Intrusion Marker */}
        {detection && (
          <Marker
            position={[detection.latitude, detection.longitude]}
            icon={wildlifeIcon}
          >
            <Popup className="custom-rail-popup">
              <div className="p-2 font-mono text-xs text-slate-100 space-y-1 min-w-[220px]">
                <div className="font-bold text-amber-400 text-sm flex items-center gap-1.5">
                  <span>{getAnimalEmoji(detection.animal_type)}</span>
                  <span>{detection.animal_type}</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  <span className="text-slate-400">Risk: </span>
                  <span className={detection.risk_level === 'CRITICAL' ? 'text-red-400 font-bold' : 'text-amber-400 font-bold'}>
                    {detection.risk_level}
                  </span>
                  <span className="text-slate-500"> ({Math.round(detection.confidence * 100)}% AI confidence)</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  <span className="text-slate-400">Location: </span>
                  {detection.section} (KM {detection.chainage_km.toFixed(3)})
                </div>
                <div className="text-[11px] text-slate-300">
                  <span className="text-slate-400">Track: </span>
                  {detection.track_number}
                </div>
                <div className="text-[11px] text-slate-300">
                  <span className="text-slate-400">Direction: </span>
                  {detection.direction_of_movement}
                </div>
                <div className="mt-2 pt-1 border-t border-slate-700 text-[10px] text-emerald-300">
                  Speed Advisory: {detection.speed_advisory}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Approaching Locomotive Marker */}
        {detection && trainPosition && (
          <Marker
            position={trainPosition}
            icon={trainIcon}
          >
            <Popup className="custom-rail-popup">
              <div className="p-2 font-mono text-xs text-slate-100 space-y-1">
                <div className="font-bold text-sky-400">🚆 {detection.approaching_train}</div>
                <div className="text-[11px] text-slate-300">
                  Distance: <span className="font-bold text-amber-300">{(detection.train_distance_km ?? 0).toFixed(1)} km</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  Speed: <span className="font-bold text-emerald-400">{Math.round(detection.train_speed_kmh ?? 0)} km/h</span>
                </div>
                <div className="text-[11px] text-slate-300">
                  Estimated Arrival: <span className="font-bold text-red-400">{(detection.time_to_reach_min ?? 0).toFixed(1)} mins</span>
                </div>
                <div className="text-[10px] text-emerald-400 font-bold mt-1">
                  Cab Status: {detection.driver_alert_status}
                </div>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
