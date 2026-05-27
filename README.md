# BUNav — Bicol University Navigation System

<p align="center">
  <img src="public/BUNav_logo.svg" width="150" alt="BUNav Logo">
</p>

A full-stack, React-based 3D campus navigation application built with Mapbox GL, Node.js, and MongoDB. BUNav provides students, faculty, and visitors with interactive mapping, turn-by-turn directions, real-time location tracking, and an extensive directory of buildings and points of interest across Bicol University campuses.

---

## Key Features

### Map & Navigation
- **Interactive 3D Map** — Fluid map rendering with switchable 2D/3D perspective powered by Mapbox GL.
- **Turn-by-turn Navigation** — Calculates walking, cycling, or driving routes between your location and any destination using the Mapbox Directions API.
- **Real-time GPS Tracking** — Follows your movement live on the map and automatically advances navigation steps as you move.
- **Campus Auto-zoom** — Clicking a campus name at the overview zoom level flies the map into that campus boundary.

### Search & Discovery
- **Global Search Bar** — Find campuses, buildings, gates, and points of interest by name. Supports partial matching and deduplication.
- **Building Directory** — Every searchable building shows its campus name and, when clicked, opens a popup with building metadata and a navigation option.
- **POI List Panel** — Toggle visibility of individual POI categories (e.g., Main Gates, canteens) from a side panel without removing them from the database.

### Location Sharing
- **Share a Location** — Click anywhere on the map (outside of buildings and POI markers) and a popup appears showing the coordinates as a shareable `@loc:lat,lng` string. Click **Copy Location** to copy it to clipboard.
- **Paste to Navigate** — Paste a `@loc:` string directly into the search bar. The map instantly flies to those coordinates, drops a pin, and opens the navigation popup so you can route to the shared location.
- **Toggle On/Off** — The pin icon in the toolbar enables or disables the location sharing feature. When disabled, map clicks no longer open the share popup.

### Points of Interest
- **Custom POI Pins** — Drop color-coded pins anywhere on the map with a custom label and save them to the database.
- **Persistent Storage** — All custom buildings and POIs survive page refreshes via the Express/MongoDB backend.

### Toolbar Controls
The right-side toolbar is collapsible. The **+** and **−** zoom buttons are always visible. The chevron button below them expands or collapses the rest of the controls:

| Button | Function |
|--------|----------|
| Reset North | Resets the map bearing and pitch to north-up 2D |
| Locate Me | Triggers the GPS geolocate control |
| 3D | Toggles between 3D (pitched) and flat 2D view |
| POI | Opens/closes the POI List Panel |
| Pin icon | Enables/disables location sharing on map click |
| Info | Opens the app information modal |

---

## Technology Stack

**Frontend**
- React 19 — UI framework
- Vite — build tool and dev server
- Mapbox GL JS — 3D map rendering
- @mapbox/mapbox-gl-draw — drawing tools
- @turf/turf — geospatial analysis

**Backend & Database**
- Node.js + Express — REST API server
- MongoDB + Mongoose — database and schema modeling
- dotenv, cors, express-rate-limit — environment config, security, and rate limiting

---

## Project Structure

```text
BUNav/
├── server.js                    # Express backend server
├── check_db.cjs                 # Utility to initialize/verify MongoDB collections
├── public/
│   └── BUNav_logo.svg
├── src/
│   ├── components/
│   │   ├── Three3DMap.jsx       # Main map container — coordinates all hooks and UI
│   │   ├── SearchBar.jsx        # Search input with @loc: paste detection
│   │   ├── MapToolbar.jsx       # Collapsible vertical action toolbar
│   │   ├── LocationSharePopup.jsx # Floating copy-location card
│   │   ├── NavigationPanel.jsx  # Active routing HUD with step instructions
│   │   ├── BuildingPopup.jsx    # Popup card for buildings, POIs, and shared locations
│   │   ├── PoiListPanel.jsx     # Side panel for toggling POI layer visibility
│   │   ├── PoiModal.jsx         # Modal for naming and coloring a new POI pin
│   │   ├── AppInfoModal.jsx     # App information and credits modal
│   │   └── Snackbar.jsx         # Toast notification component
│   ├── hooks/
│   │   ├── useNavigation.js     # Routing, step tracking, and trip management
│   │   ├── usePoi.js            # Dropping and persisting Points of Interest
│   │   ├── useBuildingInfo.js   # Updating building metadata
│   │   ├── useBuildingSelection.js # Managing the active building/POI selection
│   │   └── useSnackbar.js       # Toast notification state
│   ├── utils/
│   │   └── geoUtils.js          # Distance, bounds, and coordinate helpers
│   └── main.jsx
├── .env                         # Environment variables (see setup below)
└── package.json
```

---

## Installation & Setup

### Prerequisites
- Node.js v18 or higher
- MongoDB instance (local or Atlas)
- A Mapbox access token — [get one at mapbox.com](https://mapbox.com)

### 1. Clone the repository
```bash
git clone <repository-url>
cd BUNav
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the project root:
```env
VITE_MAPBOX_API_KEY=your_mapbox_access_token
MONGODB_URI=mongodb://127.0.0.1:27017/BUNavDB
PORT=5000
```

### 4. Initialize the database
Seed the initial campus boundaries and gate data into MongoDB:
```bash
node check_db.cjs
```

### 5. Start the application
Open two terminals and run both servers simultaneously.

**Terminal 1 — Backend API:**
```bash
node server.js
```

**Terminal 2 — Frontend client:**
```bash
npm run dev
```

The app will be available at **http://localhost:5173**.

---

## Using the App

### Navigating the map
- **Pan** — click and drag
- **Zoom** — scroll wheel, or use the **+** / **−** toolbar buttons
- **Rotate / Tilt** — right-click and drag, or use two fingers on touch
- **Reset view** — click the reset button in the toolbar to return to north-up 2D

### Finding a location
1. Type in the search bar at the top of the screen.
2. Select a result — the map flies to that campus, building, or gate.
3. For buildings and POIs, a popup appears with a **Navigate Here** option.

### Navigating to a destination
1. Locate yourself first by clicking the **Locate Me** button (enable GPS when prompted).
2. Search for a destination or click a building/POI on the map.
3. Choose a transport mode (Walking, Cycling, or Driving) in the popup and tap **Navigate Here**.
4. Follow the step-by-step instructions in the navigation panel. Tap the stop button to end navigation.

### Sharing a location
1. Make sure the **pin icon** in the toolbar is active (indigo with a pulsing dot).
2. Click anywhere on the map that is not a building or POI.
3. A **Share Location** popup appears with a `@loc:lat,lng` string.
4. Click **Copy Location** and send the string to someone.
5. The recipient pastes it into the search bar — the map flies to that point and opens a navigation popup.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Bundle the React app for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `node server.js` | Start the Express backend on port 5000 |

---

## References

- [Mapbox GL JS Documentation](https://docs.mapbox.com/mapbox-gl-js/)
- [Mapbox Directions API](https://docs.mapbox.com/api/navigation/directions/)
- [Turf.js](https://turfjs.org/)
- [Mongoose](https://mongoosejs.com/docs/)
