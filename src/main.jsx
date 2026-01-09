import React from 'react'
import ReactDOM from 'react-dom/client'
import Three3DMap from './components/map'
import './App.css'

function App() {
  return <Three3DMap />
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