/**
 * AuraWeather - Modern Weather Dashboard
 * Core JavaScript Logic
 */

// WMO (World Meteorological Organization) Weather Codes mapping
const weatherCodeMap = {
  0: { label: "Clear sky", icon: "sunny", theme: "sunny" },
  1: { label: "Mainly clear", icon: "mostly-sunny", theme: "sunny" },
  2: { label: "Partly cloudy", icon: "cloudy", theme: "cloudy" },
  3: { label: "Overcast", icon: "overcast", theme: "cloudy" },
  45: { label: "Foggy", icon: "foggy", theme: "cloudy" },
  48: { label: "Depositing rime fog", icon: "foggy", theme: "cloudy" },
  51: { label: "Light drizzle", icon: "rainy", theme: "rainy" },
  53: { label: "Moderate drizzle", icon: "rainy", theme: "rainy" },
  55: { label: "Dense drizzle", icon: "rainy", theme: "rainy" },
  56: { label: "Light freezing drizzle", icon: "snowy-rainy", theme: "snowy" },
  57: { label: "Dense freezing drizzle", icon: "snowy-rainy", theme: "snowy" },
  61: { label: "Slight rain", icon: "rainy", theme: "rainy" },
  63: { label: "Moderate rain", icon: "rainy", theme: "rainy" },
  65: { label: "Heavy rain", icon: "heavy-rain", theme: "rainy" },
  66: { label: "Light freezing rain", icon: "snowy-rainy", theme: "snowy" },
  67: { label: "Heavy freezing rain", icon: "snowy-rainy", theme: "snowy" },
  71: { label: "Slight snowfall", icon: "snowy", theme: "snowy" },
  73: { label: "Moderate snowfall", icon: "snowy", theme: "snowy" },
  75: { label: "Heavy snowfall", icon: "snowy", theme: "snowy" },
  77: { label: "Snow grains", icon: "snowy", theme: "snowy" },
  80: { label: "Slight rain showers", icon: "rainy", theme: "rainy" },
  81: { label: "Moderate rain showers", icon: "rainy", theme: "rainy" },
  82: { label: "Violent rain showers", icon: "heavy-rain", theme: "rainy" },
  85: { label: "Slight snow showers", icon: "snowy", theme: "snowy" },
  86: { label: "Heavy snow showers", icon: "snowy", theme: "snowy" },
  95: { label: "Thunderstorm", icon: "thunderstorm", theme: "thunderstorm" },
  96: { label: "Thunderstorm with hail", icon: "thunderstorm", theme: "thunderstorm" },
  99: { label: "Severe thunderstorm", icon: "thunderstorm", theme: "thunderstorm" }
};

// Popular quick-select cities presets
const popularCities = {
  Paris: { name: "Paris", latitude: 48.8566, longitude: 2.3522, country: "France", timezone: "Europe/Paris" },
  "New York": { name: "New York", latitude: 40.7128, longitude: -74.0060, country: "United States", timezone: "America/New_York" },
  Tokyo: { name: "Tokyo", latitude: 35.6762, longitude: 139.6503, country: "Japan", timezone: "Asia/Tokyo" },
  Sydney: { name: "Sydney", latitude: -33.8688, longitude: 151.2093, country: "Australia", timezone: "Australia/Sydney" }
};

// Global App State
const state = {
  tempUnit: "C", // 'C' or 'F'
  currentWeatherData: null,
  activeLocation: null, // { name, country, latitude, longitude, timezone }
  clockInterval: null,
  debounceTimer: null
};

// DOM Cache
const elements = {
  body: document.body,
  unitToggle: document.getElementById("unitToggle"),
  searchInput: document.getElementById("citySearchInput"),
  searchBtn: document.getElementById("searchBtn"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  suggestionsDropdown: document.getElementById("suggestionsDropdown"),
  weatherDashboard: document.getElementById("weatherDashboard"),
  loadingState: document.getElementById("loadingState"),
  errorState: document.getElementById("errorState"),
  welcomeState: document.getElementById("welcomeState"),
  
  // Dashboard fields
  cityName: document.getElementById("cityName"),
  countryName: document.getElementById("countryName"),
  currentLocalDate: document.getElementById("currentLocalDate"),
  currentLocalTime: document.getElementById("currentLocalTime"),
  mainWeatherIcon: document.getElementById("mainWeatherIcon"),
  currentTemp: document.getElementById("currentTemp"),
  weatherCondition: document.getElementById("weatherCondition"),
  feelsLikeTemp: document.getElementById("feelsLikeTemp"),
  todayMaxTemp: document.getElementById("todayMaxTemp"),
  todayMinTemp: document.getElementById("todayMinTemp"),
  
  // Details fields
  humidityVal: document.getElementById("humidityVal"),
  windSpeedVal: document.getElementById("windSpeedVal"),
  uvIndexVal: document.getElementById("uvIndexVal"),
  rainChanceVal: document.getElementById("rainChanceVal"),
  pressureVal: document.getElementById("pressureVal"),
  visibilityVal: document.getElementById("visibilityVal"),
  
  // Forecast container
  forecastContainer: document.getElementById("forecastContainer"),
  
  // Error state detail fields
  errorTitle: document.getElementById("errorTitle"),
  errorMessage: document.getElementById("errorMessage")
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
  setupEventListeners();
  loadSavedState();
});

// Event Listeners Setup
function setupEventListeners() {
  // Unit toggle button click
  elements.unitToggle.addEventListener("click", toggleTempUnit);
  
  // Search text input listeners
  elements.searchInput.addEventListener("input", handleSearchInput);
  elements.searchInput.addEventListener("keydown", handleSearchKeyDown);
  
  // Submit buttons
  elements.searchBtn.addEventListener("click", submitSearch);
  elements.clearSearchBtn.addEventListener("click", clearSearch);
  
  // Click outside suggestions dropdown closes it
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-bar-container")) {
      closeSuggestions();
    }
  });

  // Popular/Quick cities clicks
  document.querySelectorAll(".quick-city-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const cityKey = btn.getAttribute("data-city");
      if (popularCities[cityKey]) {
        selectLocation(popularCities[cityKey]);
      }
    });
  });
}

// Load persisted state from localStorage
function loadSavedState() {
  // Load temperature unit
  const savedUnit = localStorage.getItem("aura_temp_unit");
  if (savedUnit === "F") {
    state.tempUnit = "F";
    elements.unitToggle.classList.add("fahrenheit");
    elements.unitToggle.setAttribute("data-unit", "F");
  }
  
  // Load last searched location
  const savedLoc = localStorage.getItem("aura_last_location");
  if (savedLoc) {
    try {
      const parsedLoc = JSON.parse(savedLoc);
      selectLocation(parsedLoc);
    } catch (e) {
      console.error("Failed to parse saved location", e);
      showWelcome();
    }
  } else {
    showWelcome();
  }
}

// Convert temperature values
function convertTemp(celsiusVal) {
  if (state.tempUnit === "F") {
    return Math.round((celsiusVal * 1.8) + 32);
  }
  return Math.round(celsiusVal);
}

// Convert wind speed values
function convertWindSpeed(kmhVal) {
  if (state.tempUnit === "F") {
    // Convert to mph
    return `${Math.round(kmhVal * 0.621371)} mph`;
  }
  return `${Math.round(kmhVal)} km/h`;
}

// Toggle temperature unit °C / °F
function toggleTempUnit() {
  if (state.tempUnit === "C") {
    state.tempUnit = "F";
    elements.unitToggle.classList.add("fahrenheit");
    elements.unitToggle.setAttribute("data-unit", "F");
  } else {
    state.tempUnit = "C";
    elements.unitToggle.classList.remove("fahrenheit");
    elements.unitToggle.setAttribute("data-unit", "C");
  }
  
  // Save preference
  localStorage.setItem("aura_temp_unit", state.tempUnit);
  
  // Re-render weather with new unit settings
  if (state.currentWeatherData) {
    renderWeather(state.currentWeatherData);
  }
}

// Handle key presses on Search Input
function handleSearchKeyDown(e) {
  const items = elements.suggestionsDropdown.querySelectorAll(".suggestion-item");
  let activeIndex = Array.from(items).findIndex(item => item.classList.contains("active"));

  if (e.key === "Enter") {
    e.preventDefault();
    if (activeIndex >= 0) {
      items[activeIndex].click();
    } else {
      submitSearch();
    }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (items.length === 0) return;
    if (activeIndex >= 0) items[activeIndex].classList.remove("active");
    activeIndex = (activeIndex + 1) % items.length;
    items[activeIndex].classList.add("active");
    items[activeIndex].scrollIntoView({ block: "nearest" });
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (items.length === 0) return;
    if (activeIndex >= 0) items[activeIndex].classList.remove("active");
    activeIndex = (activeIndex - 1 + items.length) % items.length;
    items[activeIndex].classList.add("active");
    items[activeIndex].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Escape") {
    closeSuggestions();
  }
}

// Handle changes in Search Input
function handleSearchInput() {
  const query = elements.searchInput.value.trim();
  
  if (query.length === 0) {
    elements.clearSearchBtn.classList.remove("visible");
    closeSuggestions();
    return;
  }
  
  elements.clearSearchBtn.classList.add("visible");
  
  if (query.length < 2) {
    closeSuggestions();
    return;
  }
  
  // Debounce API calls
  clearTimeout(state.debounceTimer);
  state.debounceTimer = setTimeout(() => {
    fetchCitySuggestions(query);
  }, 300);
}

// Clear search input
function clearSearch() {
  elements.searchInput.value = "";
  elements.clearSearchBtn.classList.remove("visible");
  closeSuggestions();
  elements.searchInput.focus();
}

function closeSuggestions() {
  elements.suggestionsDropdown.innerHTML = "";
  elements.suggestionsDropdown.classList.add("hidden");
}

// Fetch city recommendations from Open-Meteo Geocoding API
async function fetchCitySuggestions(query) {
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`
    );
    
    if (!response.ok) throw new Error("Network response error during geocoding");
    
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      elements.suggestionsDropdown.innerHTML = `<div class="suggestion-item"><span class="suggestion-region">No results found for "${query}"</span></div>`;
      elements.suggestionsDropdown.classList.remove("hidden");
      return;
    }
    
    renderSuggestions(data.results);
  } catch (error) {
    console.error("Geocoding fetch failed", error);
  }
}

// Render autocomplete dropdown suggestions list
function renderSuggestions(results) {
  elements.suggestionsDropdown.innerHTML = "";
  
  results.forEach(loc => {
    const item = document.createElement("div");
    item.className = "suggestion-item";
    
    // Construct regional string (admin area, state or country)
    const regionString = [loc.admin1, loc.country].filter(Boolean).join(", ");
    
    item.innerHTML = `
      <div class="suggestion-info">
        <span class="suggestion-city">${loc.name}</span>
        <span class="suggestion-region">${regionString}</span>
      </div>
      <span class="suggestion-country">${loc.country_code || ""}</span>
    `;
    
    item.addEventListener("click", () => {
      selectLocation({
        name: loc.name,
        country: loc.country,
        latitude: loc.latitude,
        longitude: loc.longitude,
        timezone: loc.timezone || "auto"
      });
      closeSuggestions();
    });
    
    elements.suggestionsDropdown.appendChild(item);
  });
  
  elements.suggestionsDropdown.classList.remove("hidden");
}

// Submit search query directly (if user hits enter without selecting dropdown item)
async function submitSearch() {
  const query = elements.searchInput.value.trim();
  if (!query) return;
  
  closeSuggestions();
  showLoading();
  
  try {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`
    );
    const data = await response.json();
    
    if (!data.results || data.results.length === 0) {
      showError("Location Not Found", `We couldn't find any results for "${query}". Check spelling and try again.`);
      return;
    }
    
    const loc = data.results[0];
    selectLocation({
      name: loc.name,
      country: loc.country,
      latitude: loc.latitude,
      longitude: loc.longitude,
      timezone: loc.timezone || "auto"
    });
  } catch (error) {
    showError("Network Error", "Unable to reach the geocoding service. Please check your internet connection.");
  }
}

// Select city location, store it, and load weather details
function selectLocation(loc) {
  state.activeLocation = loc;
  elements.searchInput.value = loc.name;
  elements.clearSearchBtn.classList.add("visible");
  
  // Persist last search location
  localStorage.setItem("aura_last_location", JSON.stringify(loc));
  
  // Trigger weather fetch
  getWeatherDetails(loc.latitude, loc.longitude, loc.timezone);
}

// Fetch weather details from Open-Meteo API
async function getWeatherDetails(lat, lon, timezone) {
  showLoading();
  
  try {
    // Construct forecast url with required variables
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,visibility,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max&timezone=${encodeURIComponent(timezone)}`;
    
    const response = await fetch(weatherUrl);
    if (!response.ok) throw new Error("Forecast API error");
    
    const data = await response.json();
    state.currentWeatherData = data;
    
    renderWeather(data);
    startTickingClock(data.timezone || timezone);
    showDashboard();
  } catch (error) {
    console.error("Forecast fetch failed", error);
    showError("Weather Data Unavailable", "We had trouble retrieving the latest weather details for this city. Please try again.");
  }
}

// Start local time clock
function startTickingClock(timezoneStr) {
  if (state.clockInterval) clearInterval(state.clockInterval);
  
  const updateClock = () => {
    try {
      const now = new Date();
      
      // IANA clock formatting options
      const timeOpts = {
        timeZone: timezoneStr,
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      };
      
      const dateOpts = {
        timeZone: timezoneStr,
        weekday: "long",
        month: "short",
        day: "numeric"
      };
      
      const formattedTime = new Intl.DateTimeFormat("en-US", timeOpts).format(now);
      const formattedDate = new Intl.DateTimeFormat("en-US", dateOpts).format(now);
      
      elements.currentLocalTime.textContent = formattedTime;
      elements.currentLocalDate.textContent = formattedDate;
    } catch (err) {
      console.warn("Timezone clock display error:", err);
      // Fallback
      elements.currentLocalTime.textContent = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
      elements.currentLocalDate.textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
    }
  };
  
  updateClock();
  // Update every minute (60 seconds) is clean, but every second feels live. 
  // Let's update every 10 seconds to keep performance optimal yet responsive.
  state.clockInterval = setInterval(updateClock, 10000);
}

// Render all weather parameters inside the dashboard
function renderWeather(data) {
  const current = data.current;
  const daily = data.daily;
  const location = state.activeLocation;
  
  // 1. Set City and Country
  elements.cityName.textContent = location.name;
  elements.countryName.textContent = location.country || "";
  
  // 2. Weather Code parsing
  const code = current.weather_code;
  const config = weatherCodeMap[code] || { label: "Unspecified", icon: "cloudy", theme: "default" };
  
  // Handle Day/Night variation for Clear sky / Partly cloudy
  let iconName = config.icon;
  if (!current.is_day) {
    if (iconName === "sunny") iconName = "clear-night";
    if (iconName === "mostly-sunny") iconName = "mostly-cloudy-night";
  }
  
  // Update theme class on body
  elements.body.className = `theme-${config.theme}`;
  
  // Set Main weather details
  elements.weatherCondition.textContent = config.label;
  elements.currentTemp.textContent = convertTemp(current.temperature_2m);
  elements.feelsLikeTemp.textContent = `${convertTemp(current.apparent_temperature)}°`;
  elements.todayMaxTemp.textContent = `${convertTemp(daily.temperature_2m_max[0])}°`;
  elements.todayMinTemp.textContent = `${convertTemp(daily.temperature_2m_min[0])}°`;
  
  // Injected custom weather SVG
  elements.mainWeatherIcon.innerHTML = getWeatherIconSVG(iconName);
  
  // 3. Grid details
  elements.humidityVal.textContent = `${current.relative_humidity_2m}%`;
  elements.windSpeedVal.textContent = convertWindSpeed(current.wind_speed_10m);
  
  // UV Index processing
  const uvMax = daily.uv_index_max[0];
  let uvLabel = "Low";
  if (uvMax >= 3 && uvMax < 6) uvLabel = "Moderate";
  else if (uvMax >= 6 && uvMax < 8) uvLabel = "High";
  else if (uvMax >= 8 && uvMax < 11) uvLabel = "Very High";
  else if (uvMax >= 11) uvLabel = "Extreme";
  elements.uvIndexVal.textContent = `${Math.round(uvMax)} (${uvLabel})`;
  
  // Rain Probability
  elements.rainChanceVal.textContent = `${daily.precipitation_probability_max[0]}%`;
  
  // Pressure
  elements.pressureVal.textContent = `${Math.round(current.surface_pressure)} hPa`;
  
  // Visibility (API returns meters, convert to km)
  const visKm = current.visibility / 1000;
  elements.visibilityVal.textContent = `${visKm.toFixed(1)} km`;
  
  // 4. Render 5-Day Forecast
  renderForecast(daily);
}

// Generate the 5-day forecast cards
function renderForecast(daily) {
  elements.forecastContainer.innerHTML = "";
  
  // Loop for the next 5 days (indexes 0 to 4 or 1 to 5)
  // Open-Meteo index 0 is today, so we'll show index 1 to 5 for the next 5 days
  for (let i = 1; i <= 5; i++) {
    if (!daily.time[i]) break;
    
    const timeStr = daily.time[i];
    const date = new Date(timeStr);
    
    // Get day name (e.g. Mon, Tue)
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
    const formattedDate = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    
    const code = daily.weather_code[i];
    const config = weatherCodeMap[code] || { label: "Cloudy", icon: "cloudy" };
    
    // We assume daytime icons for the 5-day forecast cards
    const card = document.createElement("div");
    card.className = "card forecast-card";
    card.innerHTML = `
      <span class="forecast-day">${dayName}</span>
      <span class="forecast-date">${formattedDate}</span>
      <div class="forecast-icon">
        ${getWeatherIconSVG(config.icon)}
      </div>
      <div class="forecast-temp">
        <span class="forecast-temp-max">${convertTemp(daily.temperature_2m_max[i])}°</span>
        <span class="forecast-temp-min">${convertTemp(daily.temperature_2m_min[i])}°</span>
      </div>
    `;
    
    elements.forecastContainer.appendChild(card);
  }
}

// Helper returning multi-layer SVG strings for modern aesthetic designs
function getWeatherIconSVG(iconName) {
  switch (iconName) {
    case "sunny":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.4" />
              <stop offset="100%" stop-color="#fbbf24" stop-opacity="0" />
            </radialGradient>
            <linearGradient id="sunGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fbbf24" />
              <stop offset="100%" stop-color="#f59e0b" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="30" fill="url(#sunGlow)" class="sun-glow" />
          <circle cx="50" cy="50" r="18" fill="url(#sunGrad)" />
          <g class="sun-rays" stroke="#fbbf24" stroke-width="4" stroke-linecap="round">
            <line x1="50" y1="12" x2="50" y2="22" />
            <line x1="50" y1="78" x2="50" y2="88" />
            <line x1="12" y1="50" x2="22" y2="50" />
            <line x1="78" y1="50" x2="88" y2="50" />
            <line x1="23.14" y1="23.14" x2="30.21" y2="30.21" />
            <line x1="69.79" y1="69.79" x2="76.86" y2="76.86" />
            <line x1="23.14" y1="76.86" x2="30.21" y2="69.79" />
            <line x1="69.79" y1="30.21" x2="76.86" y2="23.14" />
          </g>
        </svg>
      `;
      
    case "clear-night":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="moonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#e2e8f0" />
              <stop offset="100%" stop-color="#94a3b8" />
            </linearGradient>
          </defs>
          <path d="M62 55A22 22 0 1 1 45 28a24 24 0 0 0 17 27z" fill="url(#moonGrad)" class="moon-body" />
          <circle cx="25" cy="30" r="1" fill="#fff" class="star star-1" />
          <circle cx="35" cy="70" r="1.5" fill="#fff" class="star star-2" />
          <circle cx="75" cy="25" r="1" fill="#fff" class="star star-3" />
        </svg>
      `;
      
    case "mostly-sunny":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="sunGradSmall" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fbbf24" />
              <stop offset="100%" stop-color="#f59e0b" />
            </linearGradient>
            <linearGradient id="cloudGradPartly" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="100%" stop-color="#cbd5e1" />
            </linearGradient>
          </defs>
          <g class="sun-partly">
            <circle cx="62" cy="38" r="12" fill="url(#sunGradSmall)" />
            <g stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" class="sun-rays">
              <line x1="62" y1="18" x2="62" y2="22" />
              <line x1="62" y1="54" x2="62" y2="58" />
              <line x1="42" y1="38" x2="46" y2="38" />
              <line x1="78" y1="38" x2="82" y2="38" />
            </g>
          </g>
          <path d="M62 50h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 58c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#cloudGradPartly)" class="cloud-front" />
        </svg>
      `;
      
    case "mostly-cloudy-night":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="moonGradSmall" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#e2e8f0" />
              <stop offset="100%" stop-color="#cbd5e1" />
            </linearGradient>
            <linearGradient id="cloudGradNight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#94a3b8" />
              <stop offset="100%" stop-color="#475569" />
            </linearGradient>
          </defs>
          <path d="M72 40a13 13 0 0 1-12-8 14 14 0 0 0 15 15z" fill="url(#moonGradSmall)" class="moon-partly" />
          <path d="M62 50h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 58c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#cloudGradNight)" class="cloud-front" />
        </svg>
      `;
      
    case "cloudy":
    case "overcast":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="cloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#f8fafc" />
              <stop offset="100%" stop-color="#cbd5e1" />
            </linearGradient>
            <linearGradient id="cloudBackGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.7" />
              <stop offset="100%" stop-color="#475569" stop-opacity="0.7" />
            </linearGradient>
          </defs>
          <path d="M60 42h-3a9 9 0 0 0-16.7-4.5A12 12 0 0 0 22 49c0 6.6 5.4 12 12 12h26a9 9 0 0 0 0-18z" fill="url(#cloudBackGrad)" class="cloud-back" />
          <path d="M72 52h-3.5a11.5 11.5 0 0 0-21.4-5.8A15 15 0 0 0 24 61c0 8.3 6.7 15 15 15h33a11.5 11.5 0 0 0 0-23z" fill="url(#cloudGrad)" class="cloud-front" />
        </svg>
      `;
      
    case "foggy":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="fogCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#e2e8f0" />
              <stop offset="100%" stop-color="#94a3b8" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#fogCloudGrad)" class="cloud-front" />
          <g stroke="#cbd5e1" stroke-width="3" stroke-linecap="round" opacity="0.8">
            <line x1="28" y1="72" x2="68" y2="72" class="fog-line-1" />
            <line x1="34" y1="78" x2="62" y2="78" class="fog-line-2" />
          </g>
        </svg>
      `;
      
    case "rainy":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="rainCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#cbd5e1" />
              <stop offset="100%" stop-color="#94a3b8" />
            </linearGradient>
            <linearGradient id="dropGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#38bdf8" />
              <stop offset="100%" stop-color="#0284c7" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#rainCloudGrad)" class="cloud-front" />
          <g class="raindrops" stroke="url(#dropGrad)" stroke-width="3" stroke-linecap="round">
            <line x1="33" y1="70" x2="29" y2="78" class="drop drop-1" />
            <line x1="45" y1="72" x2="41" y2="80" class="drop drop-2" />
            <line x1="57" y1="70" x2="53" y2="78" class="drop drop-3" />
            <line x1="69" y1="72" x2="65" y2="80" class="drop drop-4" />
          </g>
        </svg>
      `;
      
    case "heavy-rain":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="heavyRainCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#94a3b8" />
              <stop offset="100%" stop-color="#475569" />
            </linearGradient>
            <linearGradient id="heavyDropGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#0ea5e9" />
              <stop offset="100%" stop-color="#1d4ed8" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#heavyRainCloudGrad)" class="cloud-front" />
          <g class="raindrops" stroke="url(#heavyDropGrad)" stroke-width="3" stroke-linecap="round">
            <line x1="30" y1="70" x2="26" y2="78" class="drop drop-1" />
            <line x1="40" y1="71" x2="36" y2="79" class="drop drop-2" />
            <line x1="50" y1="70" x2="46" y2="78" class="drop drop-3" />
            <line x1="60" y1="71" x2="56" y2="79" class="drop drop-4" />
            <line x1="70" y1="70" x2="66" y2="78" class="drop drop-1" />
          </g>
        </svg>
      `;
      
    case "snowy":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="snowCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#cbd5e1" />
              <stop offset="100%" stop-color="#94a3b8" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#snowCloudGrad)" class="cloud-front" />
          <g fill="#f8fafc" class="snowflakes">
            <circle cx="33" cy="73" r="2.5" class="snow snow-1" />
            <circle cx="45" cy="77" r="2" class="snow snow-2" />
            <circle cx="57" cy="74" r="2.5" class="snow snow-3" />
            <circle cx="69" cy="76" r="1.5" class="snow snow-4" />
          </g>
        </svg>
      `;
      
    case "snowy-rainy":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="slushCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#cbd5e1" />
              <stop offset="100%" stop-color="#94a3b8" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#slushCloudGrad)" class="cloud-front" />
          <g stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round">
            <line x1="33" y1="70" x2="29" y2="78" class="drop drop-1" />
            <line x1="57" y1="70" x2="53" y2="78" class="drop drop-3" />
          </g>
          <g fill="#f8fafc">
            <circle cx="45" cy="76" r="2" class="snow snow-2" />
            <circle cx="69" cy="75" r="1.8" class="snow snow-4" />
          </g>
        </svg>
      `;
      
    case "thunderstorm":
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="stormCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#475569" />
              <stop offset="100%" stop-color="#1e293b" />
            </linearGradient>
            <linearGradient id="lightningGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#fbbf24" />
              <stop offset="100%" stop-color="#d97706" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#stormCloudGrad)" class="cloud-front" />
          <polygon points="48,64 36,76 46,76 40,88 56,74 46,74" fill="url(#lightningGrad)" class="lightning" />
        </svg>
      `;
      
    default:
      return `
        <svg viewBox="0 0 100 100" class="svg-weather">
          <defs>
            <linearGradient id="defaultCloudGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#ffffff" />
              <stop offset="100%" stop-color="#cbd5e1" />
            </linearGradient>
          </defs>
          <path d="M62 45h-3a10 10 0 0 0-18.7-5A13 13 0 0 0 22 53c0 7.2 5.8 13 13 13h27a10 10 0 0 0 0-20z" fill="url(#defaultCloudGrad)" class="cloud-front" />
        </svg>
      `;
  }
}

// UI State Modifiers
function showLoading() {
  elements.weatherDashboard.classList.add("hidden");
  elements.welcomeState.classList.add("hidden");
  elements.errorState.classList.add("hidden");
  elements.loadingState.classList.remove("hidden");
}

function showDashboard() {
  elements.loadingState.classList.add("hidden");
  elements.welcomeState.classList.add("hidden");
  elements.errorState.classList.add("hidden");
  elements.weatherDashboard.classList.remove("hidden");
}

function showWelcome() {
  if (state.clockInterval) clearInterval(state.clockInterval);
  elements.loadingState.classList.add("hidden");
  elements.weatherDashboard.classList.add("hidden");
  elements.errorState.classList.add("hidden");
  elements.welcomeState.classList.remove("hidden");
  elements.body.className = "theme-default";
}

function showError(title, msg) {
  if (state.clockInterval) clearInterval(state.clockInterval);
  elements.loadingState.classList.add("hidden");
  elements.weatherDashboard.classList.add("hidden");
  elements.welcomeState.classList.add("hidden");
  
  elements.errorTitle.textContent = title;
  elements.errorMessage.textContent = msg;
  elements.errorState.classList.remove("hidden");
  elements.body.className = "theme-default";
}
