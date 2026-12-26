import React from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import Landing from './Landing'
import Dashboard from './Dashboard'

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/demo" element={<Dashboard />} />
      </Routes>
    </HashRouter>
  )
}

export default App
