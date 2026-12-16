/** Mapbox Directions API implementation of the DirectionsService port. */

export const createMapboxDirectionsService = (getAccessToken) => ({
  getDirections: async ({ profile, origin, destination }) => {
    const apiKey = getAccessToken()
    const url =
      `https://api.mapbox.com/directions/v5/mapbox/${profile}/` +
      `${origin.longitude},${origin.latitude};${destination[0]},${destination[1]}` +
      `?steps=true&geometries=geojson&overview=full&access_token=${apiKey}`

    const response = await fetch(url)
    return response.json()
  },
})
