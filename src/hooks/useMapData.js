import { useState, useCallback } from 'react'
import { useServices } from '../app/useServices'
import {
  selectBuildings,
  selectCampuses,
  selectCollegePoi,
} from '../domain/useCases/loadPlaceData'

/** Map data state + loaders. No fetch calls live in components. */
export function useMapData(setError) {
  const { placeRepository } = useServices()
  const [coloredBuildings, setColoredBuildings] = useState([])
  const [hiddenIds, setHiddenIds] = useState([])
  const [poiList, setPoiList] = useState([])

  const fetchBuildings = useCallback(async () => {
    try {
      const selection = selectBuildings(await placeRepository.getBuildings())
      if (!selection) return false
      setColoredBuildings(selection.features)
      setHiddenIds(selection.hiddenIds)
      return true
    } catch (err) {
      console.error('Error loading buildings:', err)
      setError?.('Failed to connect to database for buildings')
      return false
    }
  }, [placeRepository, setError])

  const fetchCampuses = useCallback(async () => {
    try {
      return selectCampuses(await placeRepository.getCampuses())
    } catch (err) {
      console.error('Error loading campuses:', err)
      return null
    }
  }, [placeRepository])

  const fetchCollegePoi = useCallback(async () => {
    try {
      const selection = selectCollegePoi(await placeRepository.getCollegePoi())
      if (!selection) return null
      setPoiList(selection.features)
      return selection
    } catch (err) {
      console.error('Error loading college_poi:', err)
      return null
    }
  }, [placeRepository])

  return {
    coloredBuildings,
    setColoredBuildings,
    hiddenIds,
    poiList,
    fetchBuildings,
    fetchCampuses,
    fetchCollegePoi,
  }
}
