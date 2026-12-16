import React, { useMemo } from 'react'
import { createServices } from './services'
import { ServicesContext } from './useServices'

/** Inject concrete adapters once, at the edge of the app. */
export default function ServicesProvider({ children, services }) {
  const value = useMemo(() => services || createServices(), [services])
  return <ServicesContext.Provider value={value}>{children}</ServicesContext.Provider>
}
