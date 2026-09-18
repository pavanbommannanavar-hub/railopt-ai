import { useState } from 'react'
import {
  Train, Mountain, Compass, Activity, ArrowDown, ExternalLink,
  ShieldCheck, Layers, Zap, Clock, AlertTriangle, Sparkles, CheckCircle2
} from 'lucide-react'
import { ROUTE_NETWORK, StationData } from '../lib/routeNetwork'
import StationIntelligence from '../components/StationIntelligence'

export default function KsrToMangalore() {
  const [selectedStationCode, setSelectedStationCode] = useState<string | null>(null)

  // Corridor stations: SBC, HAS, SKLR, then Western Ghats, then SBHR, KBPR, BNTL, MAJN, MAQ
  const preGhatStations = ROUTE_NETWORK.stations.slice(0, 3) // SBC, HAS, SKLR
  const postGhatStations = ROUTE_NETWORK.stations.slice(3) // SBHR, KBPR, BNTL, MAJN, MAQ
  const westernGhats = ROUTE_NETWORK.westernGhats

  return (
    <div className="space-y-6 pb-12">
      {/* Route Header Banner */}
      <div className="rail-panel p-5 border-l-4 border-l-rail-green bg-gradient-to-r from-emerald-950/30 via-[#101714] to-[#101714]">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wide">
              <Compass className="w-4 h-4" />
              DIRECT SWR / SR MAINLINE CORRIDOR
            </div>
            <h2 className="text-xl md:text-2xl font-display font-700 text-white mt-1">
              KSR Bengaluru City Jn. (SBC) ➔ Hassan ➔ Sakleshpur ➔ Mangaluru Central (MAQ)
            </h2>
            <p className="text-xs text-rail-muted mt-1">
              Direct chord line via Hassan Junction • 1 in 50 ruling mountain gradient pass • 25 kV AC 50 Hz electrified corridor.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono px-3 py-1 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/80">
              356 KM CORRIDOR
            </span>
            <span className="text-xs font-mono px-3 py-1 rounded bg-sky-950/80 text-sky-300 border border-sky-700/80">
              8 ACTIVE STATIONS
            </span>
            <span className="text-xs font-mono px-3 py-1 rounded bg-amber-950/80 text-amber-300 border border-amber-700/80">
              WESTERN GHATS (1:50)
            </span>
          </div>
        </div>

        {/* Quick Corridor Legend */}
        <div className="mt-4 pt-3 border-t border-rail-line flex items-center justify-between flex-wrap gap-3 text-xs font-mono text-rail-muted">
          <div className="flex items-center gap-3">
            <span className="text-slate-300 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" /> Operational Station
            </span>
            <span className="text-amber-300 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" /> 1:50 Mountain Pass
            </span>
          </div>
          <div>
            Click any station node to open <strong className="text-white">Station Intelligence</strong>
          </div>
        </div>
      </div>

      {/* Main Vertical Railway Corridor Display */}
      <div className="rail-panel p-5 md:p-6">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-rail-line">
          <div>
            <h3 className="font-display font-700 text-white text-base flex items-center gap-2">
              <Train className="w-4 h-4 text-rail-green" />
              Vertical Route Schematic &amp; Station Intelligence Nodes
            </h3>
            <p className="text-xs text-rail-muted mt-0.5">
              Click any station to open live asset health, defects, maintenance backlog, and AI block optimization.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded border border-emerald-800">
            INTERACTIVE ROUTE
          </span>
        </div>

        {/* Vertical Connected Track Sequence */}
        <div className="relative pl-6 md:pl-8 border-l-4 border-emerald-900/60 ml-3 md:ml-4 space-y-6">
          {/* Section 1: Pre-Ghat Stations (SBC, HAS, SKLR) */}
          {preGhatStations.map((station, index) => (
            <div key={station.stationCode} className="relative group">
              {/* Station Node Indicator Dot */}
              <div className="absolute -left-[35px] md:-left-[43px] top-4 w-5 h-5 rounded-full bg-[#0a120e] border-2 border-rail-green group-hover:bg-rail-green group-hover:scale-110 transition flex items-center justify-center shadow-md">
                <span className="w-2 h-2 rounded-full bg-rail-green group-hover:bg-black transition" />
              </div>

              {/* Clickable Station Card */}
              <div
                onClick={() => setSelectedStationCode(station.stationCode)}
                className="cursor-pointer p-4 rounded-xl bg-[#0e1612] border border-rail-line/90 hover:border-emerald-500/70 hover:bg-[#121c17] transition shadow-md group-hover:shadow-emerald-950/40 space-y-2.5"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-display font-700 text-base md:text-lg text-white group-hover:text-emerald-300 transition">
                      {station.name}
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-700">
                      {station.stationCode}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 text-slate-300 border border-slate-700">
                      KM {station.kmFromSbc}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800 font-semibold">
                      ● {station.operationalStatus}
                    </span>
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded bg-slate-800 group-hover:bg-rail-green group-hover:text-black text-slate-200 text-xs font-mono transition flex items-center gap-1 font-semibold"
                    >
                      <span>Station Intelligence</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-rail-muted font-mono flex items-center gap-2 flex-wrap">
                  <span className="text-slate-300">{station.division}</span>
                  <span>•</span>
                  <span className="text-emerald-400">{station.railwayZone}</span>
                  <span>•</span>
                  <span>Elevation: {station.elevationMeters}m</span>
                  <span>•</span>
                  <span>{station.platforms} Platforms / {station.tracks} Tracks</span>
                </div>

                <p className="text-xs text-slate-300 leading-snug">
                  {station.trackStatus}
                </p>

                {/* Compact Metrics Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs font-mono">
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Asset Health</span>
                    <span className="text-rail-green font-bold">{station.assetHealthPct}% Availability</span>
                  </div>
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Risk Level</span>
                    <span className={station.riskLevel === 'HIGH' ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {station.riskLevel}
                    </span>
                  </div>
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Open Tasks</span>
                    <span className="text-sky-300 font-bold">{station.openTasks} TMS Tasks</span>
                  </div>
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Active Blocks</span>
                    <span className="text-amber-300 font-bold">{station.activeBlocks} Possessions</span>
                  </div>
                </div>
              </div>

              {/* Vertical Direction Arrow */}
              <div className="flex items-center gap-2 my-2 text-emerald-600 pl-2">
                <ArrowDown className="w-4 h-4" />
                <span className="text-[10px] font-mono text-emerald-700">DOWN LINE TO MANGALURU</span>
              </div>
            </div>
          ))}

          {/* ============================================================
              CRITICAL: 🏔 WESTERN GHATS SEGMENT
              Positioned STRICTLY between Sakleshpur (SKLR) and Subrahmanya Road (SBHR)
              ============================================================ */}
          <div className="relative my-4">
            {/* Mountain Node Indicator */}
            <div className="absolute -left-[37px] md:-left-[45px] top-6 w-6 h-6 rounded-full bg-[#18150a] border-2 border-amber-500 animate-pulse flex items-center justify-center shadow-lg">
              <Mountain className="w-3.5 h-3.5 text-amber-400" />
            </div>

            <div
              onClick={() => setSelectedStationCode('SKLR')}
              className="cursor-pointer p-5 rounded-xl bg-gradient-to-r from-amber-950/40 via-[#181f1a] to-[#121915] border-2 border-amber-600/70 hover:border-amber-400 transition shadow-xl space-y-3"
            >
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-950/70 border border-amber-600/50 flex items-center justify-center shrink-0">
                    <Mountain className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="font-display font-700 text-lg text-amber-300 tracking-tight flex items-center gap-2">
                      <span>🏔 WESTERN GHATS</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-950 text-amber-200 border border-amber-700">
                        CRITICAL GHAT SECTION
                      </span>
                    </h4>
                    <p className="text-xs text-slate-300 font-mono">
                      Sakleshpur (SKLR) ➔ Subrahmanya Road (SBHR) • 55 KM Mountain Pass
                    </p>
                  </div>
                </div>

                <div className="text-right font-mono text-xs text-amber-400">
                  <div className="font-bold text-sm">1 in 50 Ruling Gradient</div>
                  <div className="text-[10px] text-slate-400">Continuous Descent</div>
                </div>
              </div>

              {/* 3 Prominent Spec Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-black/40 border border-amber-700/40">
                  <div className="text-[10px] uppercase text-amber-300 font-bold">Mountain Gradient</div>
                  <div className="text-sm font-bold text-white mt-0.5">1 in 50 Steep Incline</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Compulsory Banker Locos</div>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-amber-700/40">
                  <div className="text-[10px] uppercase text-amber-300 font-bold">Civil Structures</div>
                  <div className="text-sm font-bold text-white mt-0.5">57 Tunnels • 109 Bridges</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Deep Ravine Viaducts</div>
                </div>
                <div className="p-2.5 rounded-lg bg-black/40 border border-amber-700/40">
                  <div className="text-[10px] uppercase text-amber-300 font-bold">Traction System</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">25 kV AC OHE</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Continuous Overhead Power</div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-black/30 border border-rail-line text-xs text-slate-300 space-y-1.5">
                <div className="font-semibold text-white flex items-center gap-1.5 text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-rail-green" /> Mandatory Ghat Working Safety Rules
                </div>
                <ul className="grid sm:grid-cols-2 gap-1 text-[11px] font-mono text-slate-300 list-disc list-inside">
                  <li>Mandatory Brake Feel &amp; Continuity Test at Sakleshpur</li>
                  <li>Triple Banker Locomotives (WDG-4 / WAG-9) for uphill trains</li>
                  <li>Emergency Catch Sidings at Kadagaravalli &amp; Yedakumari</li>
                  <li>Subrahmanya Road 220/25 kV Traction Sub-Station (TSS)</li>
                </ul>
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-slate-400 pt-1">
                <span>Click to inspect Sakleshpur Ghat Gateway Station Intelligence</span>
                <span className="text-amber-400 font-semibold flex items-center gap-1">
                  Inspect Ghat Station ➔
                </span>
              </div>
            </div>

            {/* Vertical Direction Arrow */}
            <div className="flex items-center gap-2 my-2 text-emerald-600 pl-2">
              <ArrowDown className="w-4 h-4" />
              <span className="text-[10px] font-mono text-emerald-700">DESCENT TO COASTAL PLAINS</span>
            </div>
          </div>

          {/* Section 2: Post-Ghat Stations (SBHR, KBPR, BNTL, MAJN, MAQ) */}
          {postGhatStations.map((station, index) => (
            <div key={station.stationCode} className="relative group">
              {/* Station Node Indicator Dot */}
              <div className="absolute -left-[35px] md:-left-[43px] top-4 w-5 h-5 rounded-full bg-[#0a120e] border-2 border-rail-green group-hover:bg-rail-green group-hover:scale-110 transition flex items-center justify-center shadow-md">
                <span className="w-2 h-2 rounded-full bg-rail-green group-hover:bg-black transition" />
              </div>

              {/* Clickable Station Card */}
              <div
                onClick={() => setSelectedStationCode(station.stationCode)}
                className="cursor-pointer p-4 rounded-xl bg-[#0e1612] border border-rail-line/90 hover:border-emerald-500/70 hover:bg-[#121c17] transition shadow-md group-hover:shadow-emerald-950/40 space-y-2.5"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-display font-700 text-base md:text-lg text-white group-hover:text-emerald-300 transition">
                      {station.name}
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/90 text-emerald-300 border border-emerald-700">
                      {station.stationCode}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 text-slate-300 border border-slate-700">
                      KM {station.kmFromSbc}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800 font-semibold">
                      ● {station.operationalStatus}
                    </span>
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded bg-slate-800 group-hover:bg-rail-green group-hover:text-black text-slate-200 text-xs font-mono transition flex items-center gap-1 font-semibold"
                    >
                      <span>Station Intelligence</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-rail-muted font-mono flex items-center gap-2 flex-wrap">
                  <span className="text-slate-300">{station.division}</span>
                  <span>•</span>
                  <span className="text-emerald-400">{station.railwayZone}</span>
                  <span>•</span>
                  <span>Elevation: {station.elevationMeters}m</span>
                  <span>•</span>
                  <span>{station.platforms} Platforms / {station.tracks} Tracks</span>
                </div>

                <p className="text-xs text-slate-300 leading-snug">
                  {station.trackStatus}
                </p>

                {/* Compact Metrics Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs font-mono">
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Asset Health</span>
                    <span className="text-rail-green font-bold">{station.assetHealthPct}% Availability</span>
                  </div>
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Risk Level</span>
                    <span className={station.riskLevel === 'HIGH' ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                      {station.riskLevel}
                    </span>
                  </div>
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Open Tasks</span>
                    <span className="text-sky-300 font-bold">{station.openTasks} TMS Tasks</span>
                  </div>
                  <div className="p-1.5 rounded bg-black/30 border border-rail-line/50">
                    <span className="text-[9px] text-rail-muted uppercase block">Active Blocks</span>
                    <span className="text-amber-300 font-bold">{station.activeBlocks} Possessions</span>
                  </div>
                </div>
              </div>

              {/* Vertical Direction Arrow (except last station) */}
              {index < postGhatStations.length - 1 && (
                <div className="flex items-center gap-2 my-2 text-emerald-600 pl-2">
                  <ArrowDown className="w-4 h-4" />
                  <span className="text-[10px] font-mono text-emerald-700">CONTINUE TO NEXT STATION</span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Reusable Station Intelligence Modal */}
      <StationIntelligence
        stationCode={selectedStationCode}
        isOpen={!!selectedStationCode}
        onClose={() => setSelectedStationCode(null)}
      />
    </div>
  )
}
