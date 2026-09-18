import { useEffect, useState } from 'react'
import {
  MapPin, Train, ShieldCheck, HelpCircle, Layers, CheckCircle2,
  AlertTriangle, ArrowRight, Eye, RefreshCw, Compass, Gauge, Zap
} from 'lucide-react'
import {
  api, DigitalTwinResponse, InfrastructureStation, InfrastructureTrack,
  InfrastructureTunnel, InfrastructureBridge, InfrastructureOHE
} from '../lib/api'

export default function NetworkDigitalTwin() {
  const [twin, setTwin] = useState<DigitalTwinResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedStation, setSelectedStation] = useState<InfrastructureStation | null>(null)
  const [selectedTrack, setSelectedTrack] = useState<InfrastructureTrack | null>(null)
  const [selectedTunnel, setSelectedTunnel] = useState<InfrastructureTunnel | null>(null)
  const [selectedBridge, setSelectedBridge] = useState<InfrastructureBridge | null>(null)
  const [selectedOhe, setSelectedOhe] = useState<InfrastructureOHE | null>(null)
  const [filterSection, setFilterSection] = useState<'ALL' | 'GHAT' | 'PLAINS'>('GHAT')

  useEffect(() => {
    setLoading(true)
    api.infrastructureRoute()
      .then((data) => {
        setTwin(data)
        if (data.stations.length > 0) {
          const sklr = data.stations.find((s) => s.stationCode === 'SKLR') || data.stations[0]
          setSelectedStation(sklr)
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading || !twin) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-rail-green animate-spin mx-auto" />
          <p className="text-xs font-mono text-rail-muted">Loading Infrastructure Digital Twin…</p>
        </div>
      </div>
    )
  }

  const stations = twin.stations.filter((s) => {
    if (filterSection === 'GHAT') {
      return ['SKLR', 'DOG', 'KGV', 'YDK', 'SBG', 'SBHR'].includes(s.stationCode)
    }
    if (filterSection === 'PLAINS') {
      return ['SBC', 'YPR', 'NMGA', 'KIGL', 'SBGA', 'HAS', 'KBPR', 'BNTL', 'MAJN', 'MAQ'].includes(s.stationCode)
    }
    return true
  })

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="rail-panel p-5 border-l-4 border-l-sky-500 bg-gradient-to-r from-sky-950/20 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-sky-400 uppercase tracking-wide">
              <Compass className="w-4 h-4" />
              ROUTE DIGITAL TWIN &amp; INFRASTRUCTURE DATA REGISTRY
            </div>
            <h2 className="text-2xl font-display font-700 text-white mt-1">
              Bengaluru ➔ Hassan ➔ Sakleshpur ➔ Subrahmanya Road ➔ Mangaluru
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              Exact track layouts, ruling 1 in 50 ghat gradient, catch sidings, 57 tunnels, viaducts, and 25 kV AC OHE switching stations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-3 py-1 rounded bg-rail-green/10 text-rail-green border border-rail-green/30">
              STATUS: DATA VERIFIED (SWR/SR WTT)
            </span>
          </div>
        </div>

        {/* Section Filter */}
        <div className="mt-4 pt-3 border-t border-rail-line flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-rail-muted">CORRIDOR FOCUS:</span>
            <button
              onClick={() => setFilterSection('GHAT')}
              className={`px-3 py-1 rounded font-600 transition ${
                filterSection === 'GHAT' ? 'bg-sky-500 text-black font-700' : 'bg-black/40 text-rail-muted hover:text-white'
              }`}
            >
              🏔️ Sakleshpur–Subrahmanya Ghat (55 km)
            </button>
            <button
              onClick={() => setFilterSection('PLAINS')}
              className={`px-3 py-1 rounded font-600 transition ${
                filterSection === 'PLAINS' ? 'bg-sky-500 text-black font-700' : 'bg-black/40 text-rail-muted hover:text-white'
              }`}
            >
              Bengaluru &amp; Mangaluru Plains
            </button>
            <button
              onClick={() => setFilterSection('ALL')}
              className={`px-3 py-1 rounded font-600 transition ${
                filterSection === 'ALL' ? 'bg-sky-500 text-black font-700' : 'bg-black/40 text-rail-muted hover:text-white'
              }`}
            >
              Full Corridor (355 km)
            </button>
          </div>

          <div className="text-xs font-mono text-rail-muted">
            Ruling Gradient: <strong className="text-white">1 in 50</strong> · Electrification: <strong className="text-rail-green">25 kV AC</strong>
          </div>
        </div>
      </div>

      {/* Corridor Elevation & Topology Schematic */}
      <div className="rail-panel p-5">
        <h3 className="font-display font-600 text-white text-sm mb-1 flex items-center gap-2">
          <Layers className="w-4 h-4 text-rail-green" />
          Corridor Elevation Profile &amp; Sequence of Stations
        </h3>
        <p className="text-xs text-rail-muted mb-4">
          Click any station node to inspect exact platform, track layout, catch siding rules, and source verification metadata.
        </p>

        {/* Horizontal Station Sequence */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 pt-2">
          {stations.map((st, i) => (
            <div key={st.stationCode} className="flex items-center shrink-0">
              <button
                onClick={() => {
                  setSelectedStation(st)
                  setSelectedTrack(null)
                  setSelectedTunnel(null)
                  setSelectedBridge(null)
                }}
                className={`p-3 rounded-lg border text-left transition min-w-[150px] ${
                  selectedStation?.stationCode === st.stationCode
                    ? 'border-sky-400 bg-sky-950/40 shadow-lg'
                    : 'border-rail-line bg-black/40 hover:border-rail-muted'
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-mono text-rail-muted">
                  <span>KM {st.kmFrom}</span>
                  <span className="text-rail-green font-700">{st.elevationMeters}m</span>
                </div>
                <div className="font-display font-700 text-xs text-white mt-1 truncate">{st.name}</div>
                <div className="text-[10px] font-mono text-sky-400">{st.stationCode} · {st.type.replace('_', ' ')}</div>
              </button>

              {i < stations.length - 1 && (
                <div className="px-2 text-rail-muted flex flex-col items-center">
                  <span className="text-[9px] font-mono text-rail-muted">1:50</span>
                  <ArrowRight className="w-3.5 h-3.5 text-rail-line" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 2-Column: Track Visualizer & Infrastructure Record Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: EXACT TRACK IDENTIFICATION & MULTI-TRACK SCHEMATIC */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rail-panel p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-600 text-white flex items-center gap-2">
                  <Train className="w-4 h-4 text-sky-400" />
                  Exact Track Identification &amp; Configuration
                </h3>
                <p className="text-xs text-rail-muted">
                  Dynamic track status rendering. Supports Single Line, Double Line, Loop Line, and Catch Sidings.
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rail-green/20 text-rail-green">
                CLICK TRACK TO INSPECT ASSETS
              </span>
            </div>

            {/* Visual Track Lines as requested */}
            <div className="space-y-3 font-mono text-xs">
              {twin.tracks.map((tr) => {
                const isSelected = selectedTrack?.id === tr.id
                const isCatch = tr.type === 'CATCH_SIDING'
                const isSingleGhat = tr.type === 'SINGLE_LINE_GHAT'

                return (
                  <div
                    key={tr.id}
                    onClick={() => {
                      setSelectedTrack(tr)
                      setSelectedStation(null)
                      setSelectedTunnel(null)
                      setSelectedBridge(null)
                    }}
                    className={`p-3 rounded-lg border cursor-pointer transition ${
                      isSelected
                        ? 'border-sky-400 bg-sky-950/40 shadow-lg'
                        : 'border-rail-line bg-black/40 hover:border-rail-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-700 text-white w-24 truncate">{tr.trackId}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-rail-line">───────────────</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-700 flex items-center gap-1 ${
                            isCatch ? 'bg-yellow-950/50 text-yellow-400 border border-yellow-800/40' :
                            isSingleGhat ? 'bg-red-950/50 text-red-400 border border-red-800/40' :
                            'bg-green-950/50 text-green-400 border border-green-800/40'
                          }`}>
                            {isCatch && '🟡 CATCH SIDING (ARMED)'}
                            {isSingleGhat && '🔴 1:50 GHAT SINGLE (MONITORED)'}
                            {!isCatch && !isSingleGhat && '🟢 NORMAL'}
                          </span>
                          <span className="text-rail-line">───────────────</span>
                        </div>
                      </div>

                      <div className="text-[10px] text-rail-muted font-mono">
                        {tr.speedLimitKmh} km/h max · {tr.gradient}
                      </div>
                    </div>

                    <div className="mt-2 text-[11px] text-rail-muted font-body flex justify-between">
                      <span>{tr.name}</span>
                      <span className="font-mono text-sky-400 text-[10px]">KM {tr.kmFrom} – {tr.kmTo}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Tunnels & Bridges Tabs */}
          <div className="rail-panel p-5">
            <h3 className="font-display font-600 text-white text-sm mb-3">
              Civil Structures &amp; Vulnerable Ghat Assets (57 Tunnels &amp; 110 Bridges)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {twin.tunnels.map((tun) => (
                <div
                  key={tun.id}
                  onClick={() => {
                    setSelectedTunnel(tun)
                    setSelectedStation(null)
                    setSelectedTrack(null)
                    setSelectedBridge(null)
                  }}
                  className={`p-3 rounded border cursor-pointer transition ${
                    selectedTunnel?.id === tun.id
                      ? 'border-sky-400 bg-sky-950/40'
                      : 'border-rail-line bg-black/40 hover:border-rail-muted'
                  }`}
                >
                  <div className="flex justify-between text-xs font-mono">
                    <span className="font-700 text-white">Tunnel #{tun.tunnelNumber}</span>
                    <span className="text-sky-400">{tun.lengthMeters}m</span>
                  </div>
                  <p className="text-xs text-rail-muted mt-1 font-body">{tun.name}</p>
                  <div className="mt-2 text-[10px] font-mono text-rail-green">
                    Water Ingress: {tun.waterIngressSensors}
                  </div>
                </div>
              ))}

              {twin.bridges.map((brg) => (
                <div
                  key={brg.id}
                  onClick={() => {
                    setSelectedBridge(brg)
                    setSelectedStation(null)
                    setSelectedTrack(null)
                    setSelectedTunnel(null)
                  }}
                  className={`p-3 rounded border cursor-pointer transition ${
                    selectedBridge?.id === brg.id
                      ? 'border-sky-400 bg-sky-950/40'
                      : 'border-rail-line bg-black/40 hover:border-rail-muted'
                  }`}
                >
                  <div className="flex justify-between text-xs font-mono">
                    <span className="font-700 text-white">Bridge #{brg.bridgeNumber}</span>
                    <span className="text-rail-green font-700">KM {brg.kmLocation}</span>
                  </div>
                  <p className="text-xs text-rail-muted mt-1 font-body">{brg.name}</p>
                  <div className="mt-2 text-[10px] font-mono text-sky-400">
                    Type: {brg.type}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: INFRASTRUCTURE DATA REGISTRY INSPECTOR */}
        <div className="rail-panel p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-rail-line pb-3">
            <h3 className="font-display font-600 text-white text-sm flex items-center gap-2">
              <Eye className="w-4 h-4 text-sky-400" />
              Infrastructure Data Registry Record
            </h3>
          </div>

          {selectedStation && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Entity Name</span>
                <span className="text-base font-700 text-white font-display">{selectedStation.name} ({selectedStation.stationCode})</span>
                <span className="text-xs text-sky-400 block mt-0.5">{selectedStation.type}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Railway Division</span>
                  <span className="text-white font-700">{selectedStation.railwayDivision}</span>
                </div>
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Railway Zone</span>
                  <span className="text-white font-700">{selectedStation.railwayZone}</span>
                </div>
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Elevation</span>
                  <span className="text-rail-green font-700">{selectedStation.elevationMeters} m MSL</span>
                </div>
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Platforms / Tracks</span>
                  <span className="text-white font-700">{selectedStation.platforms} PFs / {selectedStation.tracks} Tracks</span>
                </div>
              </div>

              {selectedStation.specialRules && (
                <div className="p-3 bg-yellow-950/20 border border-yellow-800/30 rounded text-[11px] text-yellow-300">
                  <strong className="block text-yellow-400 mb-1">⚠️ Ghat Operating Rules:</strong>
                  <ul className="list-disc pl-4 space-y-1">
                    {selectedStation.specialRules.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Data Verification Box as requested */}
              <div className="p-3 bg-black/60 rounded border border-rail-line space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-rail-muted">Source:</span>
                  <span className="text-white text-right max-w-xs">{selectedStation.source}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-rail-muted">Last verified:</span>
                  <span className="text-rail-green">{selectedStation.verifiedAt}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-rail-line">
                  <span className="text-rail-muted">Data confidence:</span>
                  <span className="px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-700">
                    {selectedStation.verificationStatus}
                  </span>
                </div>
              </div>
            </div>
          )}

          {selectedTrack && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Track ID</span>
                <span className="text-sm font-700 text-white">{selectedTrack.trackId}</span>
                <span className="text-xs text-sky-400 block mt-0.5">{selectedTrack.name}</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Gradient</span>
                  <span className="text-rail-red font-700">{selectedTrack.gradient}</span>
                </div>
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Speed Limit</span>
                  <span className="text-white font-700">{selectedTrack.speedLimitKmh} km/h</span>
                </div>
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Direction</span>
                  <span className="text-white font-700">{selectedTrack.direction}</span>
                </div>
                <div className="p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted text-[10px] block">Location</span>
                  <span className="text-rail-green font-700">KM {selectedTrack.kmFrom} – {selectedTrack.kmTo}</span>
                </div>
              </div>

              {selectedTrack.purpose && (
                <p className="text-[11px] text-rail-muted p-2 bg-black/40 rounded border border-rail-line font-body">
                  <strong>Safety Function:</strong> {selectedTrack.purpose}
                </p>
              )}

              <div className="p-3 bg-black/60 rounded border border-rail-line space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-rail-muted">Source:</span>
                  <span className="text-white">{selectedTrack.source}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-rail-muted">Last verified:</span>
                  <span className="text-rail-green">{selectedTrack.verifiedAt}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-rail-line">
                  <span className="text-rail-muted">Data confidence:</span>
                  <span className="px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-700">
                    {selectedTrack.verificationStatus}
                  </span>
                </div>
              </div>
            </div>
          )}

          {selectedTunnel && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Tunnel Number</span>
                <span className="text-lg font-700 text-white font-display">Tunnel #{selectedTunnel.tunnelNumber}</span>
                <span className="text-xs text-sky-400 block mt-0.5">{selectedTunnel.name}</span>
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Length:</span>
                  <span className="text-white font-700">{selectedTunnel.lengthMeters} meters</span>
                </div>
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Location:</span>
                  <span className="text-rail-green font-700">KM {selectedTunnel.kmFrom} – {selectedTunnel.kmTo}</span>
                </div>
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Rock Strata:</span>
                  <span className="text-white text-right max-w-xs">{selectedTunnel.rockType}</span>
                </div>
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Water Ingress:</span>
                  <span className="text-rail-amber font-700">{selectedTunnel.waterIngressSensors}</span>
                </div>
              </div>

              <div className="p-3 bg-black/60 rounded border border-rail-line space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-rail-muted">Source:</span>
                  <span className="text-white">{selectedTunnel.source}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-rail-muted">Last verified:</span>
                  <span className="text-rail-green">{selectedTunnel.verifiedAt}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-rail-line">
                  <span className="text-rail-muted">Confidence:</span>
                  <span className="px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-700">
                    {selectedTunnel.verificationStatus}
                  </span>
                </div>
              </div>
            </div>
          )}

          {selectedBridge && (
            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-black/50 rounded border border-rail-line">
                <span className="text-[10px] text-rail-muted block">Bridge Number</span>
                <span className="text-lg font-700 text-white font-display">Bridge #{selectedBridge.bridgeNumber}</span>
                <span className="text-xs text-sky-400 block mt-0.5">{selectedBridge.name}</span>
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Bridge Type:</span>
                  <span className="text-white font-700">{selectedBridge.type}</span>
                </div>
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Location:</span>
                  <span className="text-rail-green font-700">KM {selectedBridge.kmLocation}</span>
                </div>
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Span Configuration:</span>
                  <span className="text-white">{selectedBridge.spanMeters}</span>
                </div>
                <div className="flex justify-between p-2 bg-black/40 rounded border border-rail-line">
                  <span className="text-rail-muted">Health:</span>
                  <span className="text-rail-green font-700">{selectedBridge.structuralHealth}</span>
                </div>
              </div>

              <div className="p-3 bg-black/60 rounded border border-rail-line space-y-1 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-rail-muted">Source:</span>
                  <span className="text-white">{selectedBridge.source}</span>
                </div>
                <div className="flex justify-between items-center pt-1 border-t border-rail-line">
                  <span className="text-rail-muted">Confidence:</span>
                  <span className="px-2 py-0.5 rounded bg-rail-green/20 text-rail-green font-700">
                    {selectedBridge.verificationStatus}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
