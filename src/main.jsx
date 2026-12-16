import React from 'react'
import ReactDOM from 'react-dom/client'
import ServicesProvider from './app/ServicesProvider'
import App from './App'
import './App.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ServicesProvider>
      <App />
    </ServicesProvider>
  </React.StrictMode>,
)
