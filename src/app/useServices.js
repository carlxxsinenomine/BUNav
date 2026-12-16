import { createContext, useContext } from 'react'

export const ServicesContext = createContext(null)

export function useServices() {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('useServices must be used inside <ServicesProvider>')
  return services
}
