import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import EmergencyResponse from './pages/EmergencyResponse'
import Maintenance from './pages/Maintenance'
import Blocks from './pages/Blocks'
import AIRecommendations from './pages/AIRecommendations'
import Simulation from './pages/Simulation'
import Assets from './pages/Assets'
import DataIntegration from './pages/DataIntegration'
import Weekly from './pages/Weekly'
import Monthly from './pages/Monthly'
import ZoneMap from './pages/ZoneMap'
import Presentation from './pages/Presentation'
import KsrToMangalore from './pages/KsrToMangalore'

// New Safety & Emergency OS Pages
import NetworkDigitalTwin from './pages/NetworkDigitalTwin'
import TractionOHE from './pages/TractionOHE'
import GhatSafety from './pages/GhatSafety'
import AlertCenter from './pages/AlertCenter'
import EmergencyResources from './pages/EmergencyResources'
import WhatIfSimulator from './pages/WhatIfSimulator'
import IncidentHistory from './pages/IncidentHistory'
import IncidentCommandCenter from './pages/IncidentCommandCenter'
import TrackInspection from './pages/TrackInspection'
import WildlifeSafety from './pages/WildlifeSafety'

export default function App() {
  return (
    <Layout>
      <Routes>
        {/* Core Operations & Maintenance Routes */}
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/maintenance" element={<Maintenance />} />
        <Route path="/blocks" element={<Blocks />} />
        <Route path="/weekly" element={<Weekly />} />
        <Route path="/monthly" element={<Monthly />} />
        <Route path="/ai" element={<AIRecommendations />} />
        <Route path="/simulation" element={<Simulation />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/data" element={<DataIntegration />} />
        <Route path="/map" element={<ZoneMap />} />
        <Route path="/presentation" element={<Presentation />} />
        <Route path="/ksr-to-mangalore" element={<KsrToMangalore />} />

        {/* Safety & Emergency Response OS Routes */}
        <Route path="/command-center" element={<IncidentCommandCenter />} />
        <Route path="/emergency" element={<EmergencyResponse />} />
        <Route path="/digital-twin" element={<NetworkDigitalTwin />} />
        <Route path="/traction-ohe" element={<TractionOHE />} />
        <Route path="/ghat-safety" element={<GhatSafety />} />
        <Route path="/alert-center" element={<AlertCenter />} />
        <Route path="/emergency-resources" element={<EmergencyResources />} />
        <Route path="/simulator" element={<WhatIfSimulator />} />
        <Route path="/incident-history" element={<IncidentHistory />} />
        <Route path="/track-inspection" element={<TrackInspection />} />
        <Route path="/wildlife-safety" element={<WildlifeSafety />} />

        {/* SIH26027 Clean User-Facing URLs & Deep Links */}
        <Route path="/control-center" element={<Dashboard />} />
        <Route path="/block-planner" element={<Blocks />} />
        <Route path="/block-planner/scenario/:scenarioId" element={<Blocks />} />
        <Route path="/asset-intelligence" element={<Assets />} />
        <Route path="/asset-intelligence/:assetId" element={<Assets />} />
        <Route path="/network-twin" element={<NetworkDigitalTwin />} />
        <Route path="/what-if" element={<WhatIfSimulator />} />
        <Route path="/what-if/scenario/:scenarioId" element={<WhatIfSimulator />} />
        <Route path="/replanning" element={<Simulation />} />
        <Route path="/replanning/event/:eventId" element={<Simulation />} />
        <Route path="/incident-response" element={<IncidentCommandCenter />} />
        <Route path="/audit-learning" element={<DataIntegration />} />
        <Route path="/benchmarks" element={<Simulation />} />
        <Route path="/about-railopt" element={<Presentation />} />
      </Routes>
    </Layout>
  )
}
