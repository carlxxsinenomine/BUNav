/** HTTP implementation of the PlaceRepository port. */

export const createHttpPlaceRepository = (apiClient) => ({
  getBuildings: () =>
    apiClient.get('/buildings', { errorMessage: 'Failed to load buildings from database' }),
  getCampuses: () =>
    apiClient.get('/campuses', { errorMessage: 'Failed to load campuses from database' }),
  getCollegePoi: () =>
    apiClient.get('/college-poi', { errorMessage: 'Failed to load college_poi from database' }),
  addPoi: (feature) =>
    apiClient.post('/college-poi', { feature }, { errorMessage: 'Failed to save POI to database' }),
  updateBuildingInfo: (originalId, info) =>
    apiClient.patch(
      `/buildings/${originalId}/info`,
      { info },
      { errorMessage: 'Failed to update building info' }
    ),
})
