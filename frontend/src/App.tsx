import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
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

export default function App() {
  return (
    <Layout>
      <Routes>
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
      </Routes>
    </Layout>
  )
}
