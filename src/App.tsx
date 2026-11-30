import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { TradesProvider } from './contexts/TradesContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Journal from './pages/Journal'
import Calculator from './pages/Calculator'
import NewTrade from './pages/NewTrade'
import TradeDetail from './pages/TradeDetail'

export default function App() {
  return (
    <TradesProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/journal" element={<Journal />} />
            <Route path="/calculator" element={<Calculator />} />
            <Route path="/new" element={<NewTrade />} />
            <Route path="/trade/:id" element={<TradeDetail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </TradesProvider>
  )
}
