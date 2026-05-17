import { useState } from 'react';

export function useBuildingInfo(API_URL, setColoredBuildings, showSnackbar) {
  const [showBuildingInfoModal, setShowBuildingInfoModal] = useState(false);
  const [buildingInfoInput, setBuildingInfoInput] = useState('');
  const [selectedBuildingForInfo, setSelectedBuildingForInfo] = useState(null);
  const [savingInfo, setSavingInfo] = useState(false);

  const handleSaveBuildingInfo = async () => {
    if (!selectedBuildingForInfo) return;
    const originalId = selectedBuildingForInfo.properties?.original_id;
    if (!originalId) {
      showSnackbar('This building has no original_id, cannot save info.', 'error');
      return;
    }

    setSavingInfo(true);
    try {
      const res = await fetch(`${API_URL}/buildings/${originalId}/info`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ info: buildingInfoInput })
      });
      if (!res.ok) throw new Error('Server error');

      setColoredBuildings(prev =>
        prev.map(f =>
          f.properties?.original_id === originalId
            ? { ...f, properties: { ...f.properties, info: buildingInfoInput } }
            : f
        )
      );
      showSnackbar('Building information saved!', 'success');
      setShowBuildingInfoModal(false);
    } catch (err) {
      console.error('Failed to save building info:', err);
      showSnackbar('Failed to save. Check your connection.', 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  return {
    showBuildingInfoModal, setShowBuildingInfoModal,
    buildingInfoInput, setBuildingInfoInput,
    selectedBuildingForInfo, setSelectedBuildingForInfo,
    savingInfo, setSavingInfo,
    handleSaveBuildingInfo
  };
}
