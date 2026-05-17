import { useState } from 'react';

export function useBuildingSelection() {
  const [isSavedBuilding, setIsSavedBuilding] = useState(false);
  const [showBuildingModal, setShowBuildingModal] = useState(false);
  const [buildingInput, setBuildingInput] = useState({ name: '', color: '#ff0000' });
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [popupPos, setPopupPos] = useState(null);

  return {
    isSavedBuilding, setIsSavedBuilding,
    showBuildingModal, setShowBuildingModal,
    buildingInput, setBuildingInput,
    selectedBuilding, setSelectedBuilding,
    popupPos, setPopupPos
  };
}
