import { useState } from 'react'
import { useServices } from '../app/useServices'
import { getOriginalId, withBuildingInfo } from '../domain/entities/building'
import { updateBuildingInfo } from '../domain/useCases/updateBuildingInfo'

export function useBuildingInfo(setColoredBuildings, showSnackbar) {
  const { placeRepository } = useServices()
  const [showBuildingInfoModal, setShowBuildingInfoModal] = useState(false)
  const [buildingInfoInput, setBuildingInfoInput] = useState('')
  const [selectedBuildingForInfo, setSelectedBuildingForInfo] = useState(null)
  const [savingInfo, setSavingInfo] = useState(false)

  const handleSaveBuildingInfo = async () => {
    if (!selectedBuildingForInfo) return
    if (!getOriginalId(selectedBuildingForInfo)) {
      showSnackbar('This building has no original_id, cannot save info.', 'error')
      return
    }

    setSavingInfo(true)
    try {
      const { originalId, info } = await updateBuildingInfo({
        placeRepository,
        feature: selectedBuildingForInfo,
        info: buildingInfoInput,
      })

      setColoredBuildings((prev) =>
        prev.map((feature) =>
          getOriginalId(feature) === originalId ? withBuildingInfo(feature, info) : feature
        )
      )
      showSnackbar('Building information saved!', 'success')
      setShowBuildingInfoModal(false)
    } catch (err) {
      console.error('Failed to save building info:', err)
      showSnackbar('Failed to save. Check your connection.', 'error')
    } finally {
      setSavingInfo(false)
    }
  }

  return {
    showBuildingInfoModal,
    setShowBuildingInfoModal,
    buildingInfoInput,
    setBuildingInfoInput,
    selectedBuildingForInfo,
    setSelectedBuildingForInfo,
    savingInfo,
    setSavingInfo,
    handleSaveBuildingInfo,
  }
}
