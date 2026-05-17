import React from 'react'
import ReactDOM from 'react-dom/client'
import Map from './components/Three3DMap'
import DisclaimerModal from './components/DisclaimerModal'
import './App.css'

function App() {
  return (
    <>
      <DisclaimerModal />
      <Map />
    </>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)