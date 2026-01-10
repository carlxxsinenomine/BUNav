# BUNav - Bicol University Navigation System

A React-based 3D campus navigation application built with Mapbox GL, featuring interactive mapping, turn-by-turn directions, and building/gate navigation.

## Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- Mapbox API token (get one at [mapbox.com](https://mapbox.com))

## Required Libraries

### Core Dependencies

| Library | Version | Purpose |
|---------|---------|---------|
| **React** | ^19.0.0-rc.1 | UI framework |
| **React-DOM** | ^19.0.0-rc.1 | DOM rendering for React |
| **Mapbox GL** | ^3.17.0 | Interactive maps and 3D visualization |
| **@mapbox/mapbox-gl-draw** | ^1.4.0 | Drawing tools for map features |
| **Leaflet** | ^1.9.4 | Additional mapping utilities |
| **react-leaflet** | ^5.0.0-rc.2 | React bindings for Leaflet |
| **Three.js** | ^0.182.0 | 3D graphics library |
| **OSM Buildings** | ^0.2.0-b | OpenStreetMap building visualization |

### Development Dependencies

- **Vite** ^7.2.4 - Build tool and dev server
- **ESLint** ^9.39.1 - Code linting
- **React plugin for Vite** - Fast React build optimization

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd BUNav
```

### 2. Install Dependencies

```bash
npm install
```

Or with yarn:

```bash
yarn install
```

### 3. Set Up Environment Variables

Create a `.env` file in the root directory and add your Mapbox API key:

```
VITE_MAPBOX_API_KEY=your_mapbox_api_key_here
```

Get your API token from [Mapbox Dashboard](https://account.mapbox.com/tokens/)

### 4. Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:5173` (or the port shown in terminal)

## Available Scripts

```bash
# Development server with hot reload
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run ESLint to check code quality
npm run lint
```

## Project Structure

```
BUNav/
├── src/
│   ├── components/
│   │   ├── Three3DMap.jsx      # Main map component
│   │   └── SearchBar.jsx        # Search functionality
│   ├── main.jsx                 # Application entry point
│   └── App.css                  # Styling
├── public/
│   ├── main_gates.json          # Main gates GeoJSON data
│   └── campuses.json            # Campus areas GeoJSON data
├── buildings.json               # User-colored buildings
├── package.json                 # Project dependencies
├── vite.config.js               # Vite configuration
└── README.md                    # This file
```

## Features

- 🗺️ Interactive 3D map with Mapbox GL
- 🚩 Mark and color buildings
- 🚪 Navigate to campus gates and buildings
- 🛣️ Turn-by-turn directions with multiple routing modes:
  - Walking (optimized for campus)
  - Cycling
  - Driving
- 🔍 Search gates and campuses
- 📍 Real-time user location tracking
- 🎨 Custom drawing tools for campus features

## Useful Resources

- [Mapbox GL Documentation](https://docs.mapbox.com/mapbox-gl-js/overview/)
- [React-Leaflet Documentation](https://react-leaflet.js.org/docs/start-installation/)
- [OpenStreetMap Buildings](https://osmbuildings.org/documentation/viewer/)
- [Three.js Documentation](https://threejs.org/docs/)
