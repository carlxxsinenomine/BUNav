/**
 * Port (contract) for place data. Implementations live in infrastructure/http.
 * The domain never imports a concrete client, fetch, or Mongoose.
 *
 * @typedef {object} PlaceRepository
 * @property {() => Promise<object>} getBuildings - Raw buildings FeatureCollection.
 * @property {() => Promise<object>} getCampuses - Raw campuses FeatureCollection.
 * @property {() => Promise<object>} getCollegePoi - Raw POI FeatureCollection.
 * @property {(feature: object) => Promise<object>} addPoi - Persist one POI feature.
 * @property {(originalId: string|number, info: string) => Promise<object>} updateBuildingInfo
 */

export {}
