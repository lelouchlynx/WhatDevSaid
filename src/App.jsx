import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Landing from './Landing'
import Dashboard from './Dashboard'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/demo" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
