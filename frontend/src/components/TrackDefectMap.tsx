import { useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { TrackDefect, AffectedTrainRisk, LiveIncident, MultiTrackGeometry } from '../lib/api'
import { AlertTriangle, Train, ShieldAlert, MapPin, Radio, Compass, Zap } from 'lucide-react'

interface TrackDefectMapProps {
  defect?: TrackDefect | null
  liveIncident?: LiveIncident | null
  multiTracks?: MultiTrackGeometry | null
  onIncidentClick?: (incident: LiveIncident) => void
  affectedTrains?: AffectedTrainRisk[]
  corridorWaypoints?: Array<{ km: number; lat: number; lon: number; stn: string; name: string; tracks?: string }>
  height?: string
  showSafetyBubble?: boolean
  interactive?: boolean
}

// Recenter subcomponent to animate view when defect or live incident changes
function ChangeMapView({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 })
  }, [center, zoom, map])
  return null
}

export default function TrackDefectMap({
  defect,
  liveIncident,
  multiTracks,
  onIncidentClick,
  affectedTrains = [],
  corridorWaypoints = [],
  height = '440px',
  showSafetyBubble = true,
  interactive = true,
}: TrackDefectMapProps) {
  // Default corridor coordinates if defect & incident are null (centers on Sakleshpur / Western Ghats)
  const defaultCenter: [number, number] = [12.9100, 75.7300]
  const center: [number, number] = useMemo(() => {
    if (liveIncident) return [liveIncident.latitude, liveIncident.longitude]
    if (defect) return [defect.latitude, defect.longitude]
    return defaultCenter
  }, [liveIncident?.latitude, liveIncident?.longitude, defect?.latitude, defect?.longitude])
  const zoom = (liveIncident || defect) ? 13 : 9

  // Create custom DivIcons (prevents broken Leaflet asset paths in Vite bundles)
  const defectIcon = useMemo(() => {
    const isCritical = defect?.severity === 'CRITICAL'
    const colorClass = isCritical ? 'bg-red-500 border-red-300' : 'bg-amber-500 border-amber-300'
    const pulseClass = isCritical ? 'bg-red-500/40 animate-ping' : 'bg-amber-500/40 animate-pulse'
    return L.divIcon({
      className: 'custom-defect-marker',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-10 h-10 rounded-full ${pulseClass}"></div>
          <div class="relative w-6 h-6 rounded-full ${colorClass} border-2 shadow-lg flex items-center justify-center text-[11px] font-black text-white">
            !
          </div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    })
  }, [defect?.severity])

  // Live Blinking Incident Marker Icon with Sensor Fusion badge
  const liveIncidentIcon = useMemo(() => {
    if (!liveIncident) return null
    const isCrit = liveIncident.severity === 'CRITICAL'
    const pingColor = isCrit ? 'bg-red-500/60' : 'bg-amber-500/60'
    const pulseColor = isCrit ? 'bg-red-600/40' : 'bg-amber-600/40'
    const dotColor = isCrit ? 'bg-red-600 border-white text-white' : 'bg-amber-500 border-white text-black'
    const sensorCount = liveIncident.sensor_sources?.length || 1
    const isUncertain = liveIncident.track_number.includes('UNCERTAIN')
    return L.divIcon({
      className: 'custom-live-incident-marker',
      html: `
        <div class="relative flex items-center justify-center cursor-pointer group">
          <div class="absolute w-14 h-14 rounded-full ${pingColor} animate-ping"></div>
          <div class="absolute w-9 h-9 rounded-full ${pulseColor} animate-pulse"></div>
          <div class="relative w-8 h-8 rounded-full ${dotColor} border-2 shadow-[0_0_20px_rgba(239,68,68,0.9)] flex items-center justify-center text-xs font-black transition-transform group-hover:scale-125">
            ⚡
          </div>
          <div class="absolute -top-7 px-2 py-0.5 rounded bg-black/95 border ${isUncertain ? 'border-amber-500 text-amber-300' : 'border-red-500 text-red-300'} text-[9px] font-mono font-bold whitespace-nowrap shadow-lg flex items-center gap-1">
            <span>[FUSED: ${sensorCount} SENSORS]</span>
            <span>${isUncertain ? '⚠️ TRACK UNCERTAIN' : liveIncident.track_number}</span>
          </div>
        </div>
      `,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    })
  }, [liveIncident?.severity, liveIncident?.track_number, liveIncident?.sensor_sources])

  const stationIcon = (stn: string) =>
    L.divIcon({
      className: 'custom-station-marker',
      html: `
        <div class="flex flex-col items-center group">
          <div class="w-3.5 h-3.5 rounded-full bg-[#0d1612] border-2 border-emerald-400 shadow-md"></div>
          <span class="text-[9px] font-mono font-bold text-emerald-400 bg-black/80 px-1 py-0.5 rounded mt-0.5 tracking-tighter whitespace-nowrap">${stn}</span>
        </div>
      `,
      iconSize: [20, 24],
      iconAnchor: [10, 8],
    })

  const trainIcon = (t: AffectedTrainRisk) => {
    const color = t.risk_level === 'CRITICAL' ? 'bg-red-600 text-white' : (t.risk_level === 'HIGH' ? 'bg-amber-500 text-black' : 'bg-sky-500 text-white')
    return L.divIcon({
      className: 'custom-train-marker',
      html: `
        <div class="flex flex-col items-center">
          <div class="px-1.5 py-0.5 rounded-full ${color} text-[9px] font-mono font-bold shadow-md flex items-center gap-0.5">
            🚆 ${t.train_number}
          </div>
          <span class="text-[8px] font-mono text-slate-300 bg-black/70 px-1 rounded mt-0.5 whitespace-nowrap">${t.risk_level}</span>
        </div>
      `,
      iconSize: [30, 26],
      iconAnchor: [15, 13],
    })
  }

  const liveTrainIcon = (name: string, speed: number, risk: string) => {
    const color = risk === 'CRITICAL' ? 'bg-red-600 text-white' : 'bg-amber-500 text-black'
    return L.divIcon({
      className: 'custom-live-train-marker',
      html: `
        <div class="flex flex-col items-center">
          <div class="px-2 py-0.5 rounded-full ${color} text-[9px] font-mono font-bold shadow-lg flex items-center gap-1 border border-white/60">
            🚆 ${name}
          </div>
          <span class="text-[8px] font-mono text-emerald-300 bg-black/85 px-1.5 rounded mt-0.5 whitespace-nowrap border border-slate-700">
            ${speed} km/h • ${risk}
          </span>
        </div>
      `,
      iconSize: [34, 28],
      iconAnchor: [17, 14],
    })
  }

  // Generate railway corridor polyline coordinates
  const corridorPositions: [number, number][] = useMemo(() => {
    if (corridorWaypoints && corridorWaypoints.length > 0) {
      return corridorWaypoints.map((w) => [w.lat, w.lon] as [number, number])
    }
    // Standard SWR alignment fallback
    return [
      [12.9784, 77.5695], // SBC
      [13.0238, 77.5501], // YPR
      [13.0975, 77.3872], // NMGA
      [13.0232, 77.0345], // KIGL
      [12.8550, 76.4880], // SBGA
      [13.0070, 76.1030], // HAS
      [12.9850, 75.9400], // ALUR
      [12.9723, 75.7876], // SKLR
      [12.9298, 75.7483], // DOG
      [12.9015, 75.7142], // KGV
      [12.8732, 75.6675], // YDK
      [12.8398, 75.6201], // SBG
      [12.6792, 75.4851], // SBHR
      [12.7681, 75.2014], // KBPR
      [12.8789, 75.0342], // BNTL
      [12.8685, 74.8719], // MAJN
      [12.8642, 74.8436], // MAQ
    ]
  }, [corridorWaypoints])

  // Extract affected corridor segment surrounding the defect or live incident
  const activeFocus = liveIncident || defect
  const affectedSectionPositions: [number, number][] = useMemo(() => {
    if (!activeFocus) return []
    let closestIdx = 0
    let minD = 999999
    corridorPositions.forEach((pos, idx) => {
      const d = Math.hypot(pos[0] - activeFocus.latitude, pos[1] - activeFocus.longitude)
      if (d < minD) {
        minD = d
        closestIdx = idx
      }
    })
    const startIdx = Math.max(0, closestIdx - 1)
    const endIdx = Math.min(corridorPositions.length - 1, closestIdx + 1)
    return corridorPositions.slice(startIdx, endIdx + 1)
  }, [activeFocus, corridorPositions])

  return (
    <div
      className="relative isolate z-0 w-full max-w-full rounded-xl overflow-hidden border border-rail-line bg-[#080d0a] shadow-2xl"
      style={{
        height,
        width: '100%',
        maxWidth: '100%',
        isolation: 'isolate',
        position: 'relative'
      }}
    >
      {/* Map Header Overlay */}
      <div className="absolute top-2 left-2 z-[400] bg-black/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-rail-line text-xs font-mono flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span className="text-emerald-300 font-bold">RAILWAY GIS DIGITAL TWIN</span>
        <span className="text-slate-500">|</span>
        <span className="text-slate-400">SWR SBC–MAQ 355 KM MULTI-TRACK CORRIDOR</span>
        {liveIncident && (
          <span className="ml-2 px-2 py-0.5 rounded bg-red-950 border border-red-500 text-red-300 text-[10px] font-bold animate-pulse">
            ⚡ LIVE INCIDENT ACTIVE
          </span>
        )}
      </div>

      {/* Map Legend Overlay */}
      <div className="absolute bottom-2 left-2 z-[400] bg-black/85 backdrop-blur-md px-3 py-2 rounded-lg border border-rail-line text-[10px] font-mono space-y-1">
        <div className="text-slate-400 font-bold uppercase tracking-wider mb-1">GIS Multi-Track Legend</div>
        {liveIncident && (
          <div className="flex items-center gap-2 text-red-300 font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block animate-ping" />
            <span>⚡ Live Blinking Incident ({liveIncident.track_number})</span>
          </div>
        )}
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
          <span>🔴 Track Defect Marker</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-3 h-1 bg-[#10b981] inline-block" />
          <span>🟢 Track 1 (UP Main Line)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-3 h-1 bg-[#06b6d4] inline-block" />
          <span>🔵 Track 2 (DN Main Line)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-3 h-1 bg-[#f43f5e] inline-block" />
          <span>🔴 Catch Siding / Emergency Decel</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full border border-yellow-400 bg-yellow-400/20 inline-block" />
          <span>🟡 Safety Attention Bubble (2 km)</span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full border border-emerald-400 bg-[#0d1612] inline-block" />
          <span>🏁 Corridor Station</span>
        </div>
      </div>

      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={interactive}
        dragging={interactive}
        zoomControl={interactive}
        attributionControl={false}
        className="relative w-full h-full max-w-full z-0"
        style={{ width: '100%', height: '100%', maxWidth: '100%' }}
      >
        <ChangeMapView center={center} zoom={zoom} />

        {/* CartoDB Dark Matter base layer tiles for high-contrast railway aesthetic */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          maxZoom={19}
        />

        {/* Multi-Track Parallel Lines */}
        {multiTracks && multiTracks.tracks.length > 0 ? (
          multiTracks.tracks.map((trk) => (
            <Polyline
              key={trk.track_id}
              positions={trk.coordinates}
              pathOptions={{
                color: trk.color,
                weight: trk.weight,
                opacity: 0.85,
                dashArray: trk.track_id.includes('CS-') ? '5, 5' : undefined,
              }}
            >
              <Popup className="custom-leaflet-popup">
                <div className="bg-[#0b120e] text-slate-200 p-2 text-xs font-mono rounded border border-emerald-600/50">
                  <div className="font-bold text-white">{trk.track_name}</div>
                  <div className="text-[10px] text-emerald-400">Direction: {trk.direction}</div>
                  <div className="text-[9px] text-slate-400">Track ID: {trk.track_id}</div>
                </div>
              </Popup>
            </Polyline>
          ))
        ) : (
          /* Fallback Single Corridor Track Path (Emerald Line) */
          <Polyline
            positions={corridorPositions}
            pathOptions={{ color: '#10b981', weight: 3, opacity: 0.55 }}
          />
        )}

        {/* Affected Track Section (Orange Glowing Dashed Line) */}
        {affectedSectionPositions.length > 1 && (
          <Polyline
            positions={affectedSectionPositions}
            pathOptions={{ color: '#f97316', weight: 6, opacity: 0.9, dashArray: '8, 6' }}
          />
        )}

        {/* Safety Zone Buffer (Concentric Yellow / Red Circle for Active Focus) */}
        {activeFocus && showSafetyBubble && (
          <>
            {/* Inner Red Exclusion Zone (500m) */}
            <Circle
              center={[activeFocus.latitude, activeFocus.longitude]}
              radius={500}
              pathOptions={{
                color: '#ef4444',
                fillColor: '#ef4444',
                fillOpacity: 0.22,
                weight: 1.5,
              }}
            />
            {/* Outer Safety Attention Zone (2000m) */}
            <Circle
              center={[activeFocus.latitude, activeFocus.longitude]}
              radius={2000}
              pathOptions={{
                color: '#eab308',
                fillColor: '#eab308',
                fillOpacity: 0.08,
                weight: 1,
                dashArray: '4, 4',
              }}
            />
          </>
        )}

        {/* Key Corridor Stations */}
        {corridorWaypoints.map((wp) => (
          <Marker key={wp.stn} position={[wp.lat, wp.lon]} icon={stationIcon(wp.stn)}>
            <Popup className="custom-leaflet-popup">
              <div className="bg-[#0b120e] text-slate-200 p-2 text-xs font-mono rounded border border-emerald-600/50">
                <div className="font-bold text-emerald-400">{wp.name} ({wp.stn})</div>
                <div className="text-[10px] text-slate-400">KM {wp.km.toFixed(1)} from SBC</div>
                <div className="text-[10px] text-slate-300 mt-1">{wp.tracks}</div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Blinking Incident Marker */}
        {liveIncident && liveIncidentIcon && (
          <Marker
            position={[liveIncident.latitude, liveIncident.longitude]}
            icon={liveIncidentIcon}
            eventHandlers={{
              click: () => {
                if (onIncidentClick) onIncidentClick(liveIncident)
              }
            }}
          >
            <Popup className="custom-leaflet-popup">
              <div className="bg-[#0f1713] text-slate-200 p-3.5 text-xs font-mono rounded-lg border border-red-500 shadow-2xl max-w-xs space-y-2">
                <div className="flex items-center justify-between gap-2 border-b border-red-800 pb-1.5">
                  <span className="font-bold text-red-400 text-sm flex items-center gap-1">
                    ⚡ {liveIncident.incident_type_name}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-300 text-[10px] font-bold border border-red-700 animate-pulse">
                    {liveIncident.severity}
                  </span>
                </div>
                <div className="text-[11px] text-white font-bold">{liveIncident.title}</div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-300 bg-black/40 p-2 rounded">
                  <div>Track: <strong className={liveIncident.track_number.includes('UNCERTAIN') ? 'text-amber-300' : 'text-emerald-400'}>{liveIncident.track_number}</strong></div>
                  <div>Direction: <strong className="text-cyan-300">{liveIncident.track_direction}</strong></div>
                  <div>Chainage: <strong className="text-emerald-400">{liveIncident.chainage_formatted}</strong></div>
                  <div>Nearest Stn: <strong className="text-sky-300">{liveIncident.nearest_station}</strong></div>
                  <div className="col-span-2 text-slate-400">Section: <strong className="text-white">{liveIncident.section}</strong></div>
                </div>

                {/* Sensor Fusion Indicators */}
                {liveIncident.sensor_sources && liveIncident.sensor_sources.length > 0 && (
                  <div className="bg-black/50 p-1.5 rounded border border-slate-800 space-y-1 text-[9px]">
                    <div className="text-slate-400 flex items-center justify-between">
                      <span className="text-emerald-400 font-bold">Fused: {liveIncident.sensor_sources.length} Sensors</span>
                      <span className="text-slate-300">Conf: {((liveIncident.detection_confidence || liveIncident.confidence || 0.95) * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {liveIncident.sensor_sources.slice(0, 4).map((s) => (
                        <span key={s} className="px-1 py-0.5 rounded bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-[8px]">
                          {s.replace('_', ' ')}
                        </span>
                      ))}
                      {liveIncident.sensor_sources.length > 4 && (
                        <span className="text-[8px] text-slate-500">+{liveIncident.sensor_sources.length - 4} more</span>
                      )}
                    </div>
                  </div>
                )}

                <div className="text-[10px] text-amber-300/90">
                  Nearest Asset: {liveIncident.nearest_asset}
                </div>
                {onIncidentClick && (
                  <button
                    onClick={() => onIncidentClick(liveIncident)}
                    className="w-full py-1.5 rounded bg-red-600 hover:bg-red-500 text-white font-bold text-[10px] text-center uppercase tracking-wider shadow"
                  >
                    View Sensor Fusion Telemetry &rarr;
                  </button>
                )}
              </div>
            </Popup>
          </Marker>
        )}

        {/* Live Approaching Train Marker */}
        {liveIncident && liveIncident.approaching_train && (
          <Marker
            position={[
              liveIncident.latitude + 0.025,
              liveIncident.longitude + 0.020,
            ]}
            icon={liveTrainIcon(
              liveIncident.approaching_train.train_name,
              liveIncident.approaching_train.current_speed_kmh,
              liveIncident.approaching_train.risk_level
            )}
          >
            <Popup className="custom-leaflet-popup">
              <div className="bg-[#0b120e] text-slate-200 p-2.5 text-xs font-mono rounded border border-amber-600/70 space-y-1">
                <div className="font-bold text-white flex items-center justify-between">
                  <span>🚆 {liveIncident.approaching_train.train_name}</span>
                  <span className="text-[10px] text-red-400 font-bold">{liveIncident.approaching_train.risk_level}</span>
                </div>
                <div className="text-[10px] text-slate-300">
                  Distance: <strong className="text-white">{liveIncident.approaching_train.distance_km} km</strong> • ETA: <strong className="text-white">{liveIncident.approaching_train.eta_min} min</strong>
                </div>
                <div className="text-[10px] text-amber-300">
                  Speed: {liveIncident.approaching_train.current_speed_kmh} km/h
                </div>
                <div className="text-[9px] text-red-300 border-t border-slate-800 pt-1">
                  Action: {liveIncident.approaching_train.recommended_driver_action}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Static Defect Marker */}
        {defect && !liveIncident && (
          <Marker position={[defect.latitude, defect.longitude]} icon={defectIcon}>
            <Popup className="custom-leaflet-popup">
              <div className="bg-[#0f1713] text-slate-200 p-3 text-xs font-mono rounded-lg border border-red-500 shadow-xl max-w-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2 border-b border-red-800 pb-1">
                  <span className="font-bold text-red-400 text-sm">⚠️ {defect.defect_type}</span>
                  <span className="px-1.5 py-0.5 rounded bg-red-950 text-red-300 text-[10px] font-bold border border-red-700">
                    {defect.severity}
                  </span>
                </div>
                <div className="text-[11px] text-white font-bold">{defect.section}</div>
                <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-300">
                  <div>Track: <span className="text-emerald-400 font-bold">{defect.track_number}</span></div>
                  <div>Chainage: <span className="text-emerald-400 font-bold">KM {defect.chainage_km.toFixed(3)}</span></div>
                  <div>Nearest Stn: <span className="text-sky-300">{defect.nearest_station}</span></div>
                  <div>AI Conf: <span className="text-emerald-400 font-bold">{(defect.confidence * 100).toFixed(1)}%</span></div>
                </div>
                <div className="text-[10px] text-amber-300/90 pt-1 border-t border-slate-800">
                  Nearest Asset: {defect.asset_type} ({defect.distance_to_asset_m.toFixed(0)}m)
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Approaching Trains on Map for Static Defect */}
        {defect && !liveIncident &&
          affectedTrains.map((t, idx) => {
            const offsetLat = defect.latitude + (idx === 0 ? 0.015 : idx === 1 ? -0.045 : 0.08)
            const offsetLon = defect.longitude + (idx === 0 ? 0.02 : idx === 1 ? -0.05 : 0.09)
            return (
              <Marker key={t.train_number} position={[offsetLat, offsetLon]} icon={trainIcon(t)}>
                <Popup className="custom-leaflet-popup">
                  <div className="bg-[#0b120e] text-slate-200 p-2.5 text-xs font-mono rounded border border-slate-700 space-y-1">
                    <div className="font-bold text-white flex items-center justify-between">
                      <span>🚆 {t.train_number}</span>
                      <span className="text-[10px] text-amber-400">{t.risk_level}</span>
                    </div>
                    <div className="text-[11px] text-slate-300">{t.train_name}</div>
                    <div className="text-[10px] text-slate-400">
                      Distance: <strong className="text-white">{t.distance_km} km</strong> • ETA: <strong className="text-white">{t.eta_minutes} min</strong>
                    </div>
                    <div className="text-[9px] text-red-300 border-t border-slate-800 pt-1">{t.action_required}</div>
                  </div>
                </Popup>
              </Marker>
            )
          })}
      </MapContainer>
    </div>
  )
}

