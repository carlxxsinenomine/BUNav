import React from 'react'
import ReactDOM from 'react-dom/client'
import Map from './components/Three3DMap'
import './App.css'

function App() {
  return <Map />
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

// Parang main() method lang ng Java
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)