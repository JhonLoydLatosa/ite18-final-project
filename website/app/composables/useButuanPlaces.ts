export interface ButuanPlace {
  name: string
  address: string
  label: string
  latitude: number
  longitude: number
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number]
  }
  properties: {
    name?: string
    housenumber?: string
    street?: string
    district?: string
    suburb?: string
    locality?: string
    city?: string
    county?: string
    state?: string
    country?: string
    countrycode?: string
  }
}

export const BUTUAN_CITY_BOUNDS = {
  south: 8.7438542,
  north: 9.0559447,
  west: 125.4423327,
  east: 125.7356281
} as const

// Simplified OpenStreetMap administrative boundary for Butuan (relation 14141553).
const BUTUAN_CITY_BOUNDARY: readonly (readonly [number, number])[] = [
  [9.055945, 125.442333],
  [8.994790, 125.473408],
  [8.966866, 125.470034],
  [8.952584, 125.463821],
  [8.952464, 125.461321],
  [8.849321, 125.466876],
  [8.815722, 125.466824],
  [8.804471, 125.482861],
  [8.796100, 125.490446],
  [8.790858, 125.493159],
  [8.785163, 125.494552],
  [8.776048, 125.494887],
  [8.743854, 125.488334],
  [8.751777, 125.533158],
  [8.761489, 125.555929],
  [8.761496, 125.564697],
  [8.748979, 125.580511],
  [8.749254, 125.617428],
  [8.752135, 125.626332],
  [8.753988, 125.629005],
  [8.758843, 125.632563],
  [8.758963, 125.642178],
  [8.770074, 125.640940],
  [8.771389, 125.638639],
  [8.772811, 125.637816],
  [8.774077, 125.638429],
  [8.774884, 125.637523],
  [8.773922, 125.658699],
  [8.821052, 125.648292],
  [8.831916, 125.648158],
  [8.838335, 125.649572],
  [8.847356, 125.648792],
  [8.847536, 125.638761],
  [8.889469, 125.634263],
  [8.897597, 125.635957],
  [8.911295, 125.649213],
  [8.916023, 125.656943],
  [8.918757, 125.657372],
  [8.919457, 125.655205],
  [8.920771, 125.654819],
  [8.921916, 125.660419],
  [8.924163, 125.660226],
  [8.922817, 125.661331],
  [8.923050, 125.661954],
  [8.924682, 125.661964],
  [8.927491, 125.658746],
  [8.929526, 125.662447],
  [8.933373, 125.661814],
  [8.934942, 125.663112],
  [8.935101, 125.664593],
  [8.937517, 125.663359],
  [8.937507, 125.665805],
  [8.938842, 125.666385],
  [8.939308, 125.668713],
  [8.938174, 125.671803],
  [8.940845, 125.672768],
  [8.942096, 125.675290],
  [8.940252, 125.676116],
  [8.938185, 125.675826],
  [8.937528, 125.678101],
  [8.939658, 125.678369],
  [8.938641, 125.679141],
  [8.939022, 125.680000],
  [8.941386, 125.680836],
  [8.939372, 125.681963],
  [8.942732, 125.683701],
  [8.941333, 125.685857],
  [8.941258, 125.687596],
  [8.944152, 125.686276],
  [8.944989, 125.686759],
  [8.944851, 125.688282],
  [8.942615, 125.689398],
  [8.944056, 125.690782],
  [8.945826, 125.689044],
  [8.946833, 125.692767],
  [8.945275, 125.691705],
  [8.944724, 125.692434],
  [8.946282, 125.694108],
  [8.948020, 125.694462],
  [8.946473, 125.695996],
  [8.948285, 125.696189],
  [8.949620, 125.695396],
  [8.949080, 125.691823],
  [8.953054, 125.694870],
  [8.952662, 125.695621],
  [8.951751, 125.694805],
  [8.950860, 125.695535],
  [8.951253, 125.696297],
  [8.953542, 125.696801],
  [8.951698, 125.698067],
  [8.953637, 125.699183],
  [8.951804, 125.700931],
  [8.954729, 125.701747],
  [8.954199, 125.700513],
  [8.955884, 125.699429],
  [8.955640, 125.697402],
  [8.957643, 125.697734],
  [8.960399, 125.700695],
  [8.962084, 125.698582],
  [8.964691, 125.698678],
  [8.965019, 125.697053],
  [8.966349, 125.697879],
  [8.967764, 125.697091],
  [8.970000, 125.698169],
  [8.969831, 125.695342],
  [8.970952, 125.694347],
  [8.978935, 125.693981],
  [8.985055, 125.695864],
  [8.991373, 125.701403],
  [9.048325, 125.735628],
  [9.046370, 125.676116],
  [9.046553, 125.604841],
  [9.048358, 125.604610],
  [9.047709, 125.599514],
  [9.049049, 125.596150],
  [9.043513, 125.584256],
  [9.043146, 125.579309],
  [9.035327, 125.578965],
  [9.034267, 125.571198],
  [8.996502, 125.571026],
  [8.996412, 125.528435],
  [9.007693, 125.524097],
  [9.012991, 125.518709],
  [9.019802, 125.505513],
  [9.026456, 125.487608],
  [9.036310, 125.466236]
]

export function isWithinButuanCity(latitude: number, longitude: number): boolean {
  if (
    !Number.isFinite(latitude)
    || !Number.isFinite(longitude)
    || latitude < BUTUAN_CITY_BOUNDS.south
    || latitude > BUTUAN_CITY_BOUNDS.north
    || longitude < BUTUAN_CITY_BOUNDS.west
    || longitude > BUTUAN_CITY_BOUNDS.east
  ) return false

  let isInside = false
  for (
    let currentIndex = 0, previousIndex = BUTUAN_CITY_BOUNDARY.length - 1;
    currentIndex < BUTUAN_CITY_BOUNDARY.length;
    previousIndex = currentIndex++
  ) {
    const currentPoint = BUTUAN_CITY_BOUNDARY[currentIndex]
    const previousPoint = BUTUAN_CITY_BOUNDARY[previousIndex]
    if (!currentPoint || !previousPoint) continue

    const [currentLatitude, currentLongitude] = currentPoint
    const [previousLatitude, previousLongitude] = previousPoint
    const crossesLatitude = (currentLatitude > latitude) !== (previousLatitude > latitude)
    const boundaryLongitude = ((previousLongitude - currentLongitude)
      * (latitude - currentLatitude))
      / (previousLatitude - currentLatitude)
      + currentLongitude

    if (crossesLatitude && longitude < boundaryLongitude) isInside = !isInside
  }
  return isInside
}

function isWithinButuan(feature: PhotonFeature): boolean {
  const [longitude, latitude] = feature.geometry.coordinates
  const countryCode = feature.properties.countrycode?.toLowerCase()

  return isWithinButuanCity(latitude, longitude)
    && (!countryCode || countryCode === 'ph')
}

function toButuanPlace(feature: PhotonFeature): ButuanPlace {
  const properties = feature.properties
  const street = [properties.housenumber, properties.street]
    .filter(Boolean)
    .join(' ')
  const addressParts = [
    street,
    properties.suburb || properties.district || properties.locality,
    properties.city || properties.county,
    properties.state,
    properties.country
  ].filter((part): part is string => !!part)
  const address = [...new Set(addressParts)].join(', ')
  const name = properties.name || addressParts[0] || 'Unnamed place'

  return {
    name,
    address,
    label: [name, address].filter(Boolean).join(', '),
    latitude: feature.geometry.coordinates[1],
    longitude: feature.geometry.coordinates[0]
  }
}

export async function searchButuanPlaces(
  query: string,
  signal?: AbortSignal
): Promise<ButuanPlace[]> {
  const params = new URLSearchParams({
    q: query.trim(),
    lat: '8.9475',
    lon: '125.5406',
    limit: '10',
    lang: 'en',
    bbox: `${BUTUAN_CITY_BOUNDS.west},${BUTUAN_CITY_BOUNDS.south},${BUTUAN_CITY_BOUNDS.east},${BUTUAN_CITY_BOUNDS.north}`
  })
  const response = await fetch(`/api/places?${params}`, {
      signal,
    headers: { Accept: 'application/json' }
  })
  if (!response.ok) throw new Error(`Location search failed (${response.status}).`)

  const result = await response.json() as { features?: PhotonFeature[] }
  const seenPlaces = new Set<string>()

  return (result.features ?? [])
    .filter(isWithinButuan)
    .map(toButuanPlace)
    .filter((place) => {
      const key = place.label.toLowerCase()
      if (seenPlaces.has(key)) return false
      seenPlaces.add(key)
      return true
    })
}
