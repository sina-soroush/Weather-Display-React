# 🌤️ Weather Display React

A responsive, neumorphic weather app built with React and Vite. It finds your location automatically, lets you search any city with keyboard-friendly autocomplete, and shows current conditions, the next 24 hours and a 5-day forecast. **No API key needed.**

![React](https://img.shields.io/badge/React-19-blue)
![Vite](https://img.shields.io/badge/Vite-7%20(rolldown)-purple)
[![CI](https://github.com/sina-soroush/Weather-Display-React/actions/workflows/ci.yml/badge.svg)](https://github.com/sina-soroush/Weather-Display-React/actions/workflows/ci.yml)
![License](https://img.shields.io/badge/license-MIT-green)

## 🔗 Preview

Live version, deployed on Vercel: 👉 [weather-display-react.vercel.app](https://weather-display-react.vercel.app/)

<img width="1920" height="1330" alt="Weather Display screenshot" src="https://github.com/user-attachments/assets/6b57139d-c598-4ddf-9471-f7847fdd556e" />

## ✨ Features

- 🌍 **Automatic location**: uses browser geolocation, falls back to an IP-based estimate, and tells you which one it used
- 🔍 **City search with autocomplete**: suggestions as you type, arrow keys and Enter to pick, Escape to close
- 📍 **Back to my location**: one button returns to where you are after browsing other cities
- 🌡️ **°C / °F switch**: remembered between visits; wind and visibility switch to mph and miles
- 🌗 **Dark mode**: follows your browser or OS setting automatically, with a button to override it (remembered between visits). The new theme spreads out from the button in a circular reveal, and the saved theme applies before the first paint, so it never flashes
- ✨ **Smooth motion**: cards and tiles rise in one after another, temperatures count up when you switch units, the 5-day bars grow into place, and a skeleton shows while data loads. All of it respects reduced-motion settings
- 🕒 **Location-local times**: sunrise, sunset, hours and weekdays use the city's own time zone
- 🌙 **Day and night icons**: clear nights show a moon, not a sun
- 📊 **5-day range chart**: each day's low-to-high temperatures on a shared scale (works below 0°)
- ♿ **Accessible**: WCAG AA text contrast, visible focus, screen-reader labels and live status updates, reduced-motion support
- 📱 **Responsive** from small phones (320px) to desktop: on phones the next 24 hours and the 5-day forecast become rows you swipe sideways, and the place and current temperature stay side by side

### What you see

- Current temperature, "feels like", conditions, and today's high and low
- Humidity, wind speed and direction, pressure, visibility and UV index
- Sunrise and sunset
- The next 24 hours in 3-hour steps
- A 5-day forecast with daily highs and lows

## 🚀 Getting Started

### Prerequisites

- Node.js 20.19 or newer
- npm

### Install and run

```bash
git clone https://github.com/sina-soroush/Weather-Display-React.git
cd Weather-Display-React
npm install
npm run dev
```

Open http://localhost:5173. Allow location access when the browser asks, or search for a city.

There is nothing to configure: every data source used is free and keyless.

### Build for production

```bash
npm run build     # outputs to dist/
npm run preview   # serves the production build locally
```

## 📝 Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint (including the React Hooks rules) |
| `npm test` | Run the test suite once |
| `npm run test:watch` | Run tests in watch mode |

Lint, tests and build run in GitHub Actions on every push to `main` and on every pull request (see `.github/workflows/ci.yml`).

## 📁 Project Structure

```
Weather-Display-React/
├── public/icons/              # Weather and app icons (PNG, plus moon.svg)
├── src/
│   ├── components/
│   │   ├── WeatherDisplay/    # Page container: header, search, state, layout
│   │   ├── CurrentWeather/    # Current conditions card
│   │   ├── HourlyForecast/    # Next 24 hours
│   │   ├── Forecast/          # 5-day range chart (+ rangeBars.js maths)
│   │   ├── SearchBar/         # Accessible combobox with suggestions
│   │   ├── WeatherSkeleton/   # Loading placeholder in the shape of the cards
│   │   ├── StatusCard/        # Error states with retry
│   │   ├── ThemeToggle/       # Light/dark switch
│   │   ├── AnimatedNumber/    # Number that counts to each new value
│   │   ├── Button/  Toggle/   # Neumorphic controls
│   │   └── Icons/             # Inline SVG icon set
│   ├── hooks/
│   │   ├── useGeolocation.js      # Detect the visitor's location
│   │   ├── useWeather.js          # Fetch weather for a place, abort stale requests
│   │   ├── useCitySuggestions.js  # Debounced autocomplete
│   │   ├── useTheme.js            # Light/dark theme: system preference + saved override
│   │   └── useStoredState.js      # useState persisted to localStorage
│   ├── services/
│   │   ├── weatherService.js  # Open-Meteo forecast, WMO codes, formatting
│   │   ├── locationService.js # Geocoding, reverse geocoding, IP fallback
│   │   └── http.js            # fetch wrapper with readable errors
│   ├── styles/                # Theme colours (theme.scss), tokens, mixins, global styles
│   ├── utils/                 # Theme transition and reduced-motion helpers
│   └── test/                  # Test setup and API fixtures
├── index.html
└── vite.config.js             # Vite and Vitest configuration
```

Tests sit next to the code they cover (`*.test.js` / `*.test.jsx`).

## 🌐 Data Sources

| Service | Used for | Key needed |
| --- | --- | --- |
| [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | Current weather, hourly and daily forecast (one request per place) | No |
| [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) | City search and autocomplete | No |
| [OpenStreetMap Nominatim](https://nominatim.org/) | Turning GPS coordinates into a city name (one request per detection) | No |
| [ipwho.is](https://ipwho.is/), [ipinfo.io](https://ipinfo.io/), [GeoJS](https://www.geojs.io/) | Approximate location when geolocation is unavailable or denied, tried in that order | No |

Open-Meteo's free tier is for non-commercial use. Autocomplete uses Open-Meteo rather than Nominatim because the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) doesn't allow client-side autocomplete.

## 🔧 Technologies

- **React 19** with hooks
- **Vite 7** ([rolldown-vite](https://vite.dev/guide/rolldown)) for the dev server and build
- **SCSS** with `@use` modules, design tokens and mixins
- **Vitest** and **Testing Library** for tests
- **ESLint 9** with the React Hooks plugin

## 🤝 Contributing

Contributions are welcome. Before opening a pull request, please make sure `npm run lint`, `npm test` and `npm run build` all pass.

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

**Sina Soroush**: [@sina-soroush](https://github.com/sina-soroush)

## 🙏 Acknowledgments

- Weather data by [Open-Meteo.com](https://open-meteo.com/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- Place names © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)

---

⭐ Star this repo if you find it helpful!
