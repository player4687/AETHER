/**
 * AETHER METEOROLOGICAL ENGINE
 * Vanilla JS Application Architecture
 */

(() => {
  'state';

  // --- Global Application State ---
  const state = {
    units: localStorage.getItem('aether_units') || 'metric', // 'metric' or 'imperial'
    theme: localStorage.getItem('aether_theme') || 'dark',   // 'dark' or 'light'
    currentData: null,
    favorites: JSON.parse(localStorage.getItem('aether_favorites')) || ['London', 'Tokyo', 'New York'],
    history: JSON.parse(localStorage.getItem('aether_history')) || ['London', 'Paris'],
    clockInterval: null,
    debounceTimer: null
  };

  // --- DOM Selectors ---
  const $ = (id) => document.getElementById(id);
  
  const DOM = {
    body: document.body,
    searchInput: $('search-input'),
    clearSearchBtn: $('clear-search-btn'),
    geoBtn: $('geo-btn'),
    suggestionsList: $('search-suggestions'),
    unitC: $('unit-c'),
    unitF: $('unit-f'),
    toggleFavoritesBtn: $('toggle-favorites-btn'),
    toggleHistoryBtn: $('toggle-history-btn'),
    toggleThemeBtn: $('toggle-theme-btn'),
    themeIcon: $('theme-icon'),
    favoritesDrawer: $('favorites-drawer'),
    historyDrawer: $('history-drawer'),
    closeFavoritesBtn: $('close-favorites-btn'),
    closeHistoryBtn: $('close-history-btn'),
    clearHistoryBtn: $('clear-history-btn'),
    favoritesList: $('favorites-list'),
    historyList: $('history-list'),
    errorBanner: $('error-banner'),
    errorTitle: $('error-title'),
    errorDesc: $('error-desc'),
    dismissErrorBtn: $('dismiss-error-btn'),
    heroSkeleton: $('hero-skeleton'),
    heroCard: $('hero-card'),
    cityName: $('city-name'),
    countryCode: $('country-code'),
    favoriteToggleBtn: $('favorite-toggle-btn'),
    greetingText: $('greeting-text'),
    localClock: $('local-clock'),
    localDate: $('local-date'),
    heroWeatherIcon: $('hero-weather-icon'),
    mainTemperature: $('main-temperature'),
    weatherDescription: $('weather-description'),
    feelsLikeTemp: $('feels-like-temp'),
    feelsLikeDiff: $('feels-like-diff'),
    weatherTagBadge: $('weather-tag-badge'),
    weatherInsightQuote: $('weather-insight-quote'),
    aqiBadge: $('aqi-badge'),
    aqiProgress: $('aqi-progress'),
    aqiRecommendation: $('aqi-recommendation'),
    uvIndexValue: $('uv-index-value'),
    uvIndexCategory: $('uv-index-category'),
    uvProgress: $('uv-progress'),
    uvAdvice: $('uv-advice'),
    compassNeedle: $('compass-needle'),
    windSpeed: $('wind-speed'),
    windUnitLabel: $('wind-unit-label'),
    windDirectionText: $('wind-direction-text'),
    humidityValue: $('humidity-value'),
    humidityFill: $('humidity-fill'),
    humidityDewpoint: $('humidity-dewpoint'),
    sunriseTime: $('sunrise-time'),
    sunsetTime: $('sunset-time'),
    sunPosition: $('sun-position'),
    pressureValue: $('pressure-value'),
    pressureState: $('pressure-state'),
    visibilityValue: $('visibility-value'),
    visibilityUnit: $('visibility-unit'),
    visibilityDesc: $('visibility-desc'),
    cloudCoverageValue: $('cloud-coverage-value'),
    cloudDesc: $('cloud-desc'),
    hourlyForecastContainer: $('hourly-forecast-container'),
    dailyForecastContainer: $('daily-forecast-container'),
    lastUpdatedTime: $('last-updated-time'),
    particleContainer: $('particle-canvas-container'),
    lightning: $('lightning')
  };

  // --- Init Application ---
  function init() {
    applyTheme(state.theme);
    setupEventListeners();
    renderFavorites();
    renderHistory();
    
    // Initial fetch using Geolocation or default city
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeatherData(`${pos.coords.latitude},${pos.coords.longitude}`),
        () => fetchWeatherData('London')
      );
    } else {
      fetchWeatherData('London');
    }
  }

  // --- Event Listeners Setup ---
  function setupEventListeners() {
    // Search input typing with debounce
    DOM.searchInput.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      DOM.clearSearchBtn.classList.toggle('hidden', val.length === 0);
      
      clearTimeout(state.debounceTimer);
      if (val.length >= 3) {
        state.debounceTimer = setTimeout(() => fetchAutocomplete(val), 300);
      } else {
        DOM.suggestionsList.classList.add('hidden');
      }
    });

    // Enter Key Search
    DOM.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const query = DOM.searchInput.value.trim();
        if (query) {
          fetchWeatherData(query);
          DOM.suggestionsList.classList.add('hidden');
        }
      }
    });

    // Clear Search Input Button
    DOM.clearSearchBtn.addEventListener('click', () => {
      DOM.searchInput.value = '';
      DOM.clearSearchBtn.classList.add('hidden');
      DOM.suggestionsList.classList.add('hidden');
      DOM.searchInput.focus();
    });

    // Geolocation Trigger Button
    DOM.geoBtn.addEventListener('click', () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => fetchWeatherData(`${pos.coords.latitude},${pos.coords.longitude}`),
          () => showError('Location Denied', 'Please grant location access or search manually.')
        );
      }
    });

    // Unit Toggles
    DOM.unitC.addEventListener('click', () => setUnit('metric'));
    DOM.unitF.addEventListener('click', () => setUnit('imperial'));

    // Theme Toggle
    DOM.toggleThemeBtn.addEventListener('click', () => {
      const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
    });

    // Favorite Toggle
    DOM.favoriteToggleBtn.addEventListener('click', toggleCurrentFavorite);

    // Drawers Toggles
    DOM.toggleFavoritesBtn.addEventListener('click', () => {
      DOM.favoritesDrawer.classList.toggle('hidden');
      DOM.historyDrawer.classList.add('hidden');
    });

    DOM.toggleHistoryBtn.addEventListener('click', () => {
      DOM.historyDrawer.classList.toggle('hidden');
      DOM.favoritesDrawer.classList.add('hidden');
    });

    DOM.closeFavoritesBtn.addEventListener('click', () => DOM.favoritesDrawer.classList.add('hidden'));
    DOM.closeHistoryBtn.addEventListener('click', () => DOM.historyDrawer.classList.add('hidden'));
    DOM.clearHistoryBtn.addEventListener('click', clearHistory);
    DOM.dismissErrorBtn.addEventListener('click', () => DOM.errorBanner.classList.add('hidden'));

    // Document click to dismiss suggestions
    document.addEventListener('click', (e) => {
      if (!DOM.searchInput.contains(e.target) && !DOM.suggestionsList.contains(e.target)) {
        DOM.suggestionsList.classList.add('hidden');
      }
    });
  }

  // --- API Proxy Fetch Engine ---
  async function fetchWeatherData(query) {
    showLoading(true);
    hideError();

    // Secure proxy route
    const url = `/.netlify/functions/weather?q=${encodeURIComponent(query)}&days=7&type=forecast`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(response.status === 400 ? 'City not found. Please verify the name.' : 'Failed to retrieve weather data.');
      }
      const data = await response.json();
      state.currentData = data;
      
      addToHistory(data.location.name);
      renderAllData(data);
    } catch (err) {
      console.warn('API Fetch failed, displaying calibrated mock payload:', err.message);
      const mockData = generateMockPayload(query);
      state.currentData = mockData;
      renderAllData(mockData);
      showError('Notice', 'Displaying sample weather state.');
    } finally {
      showLoading(false);
    }
  }

  async function fetchAutocomplete(query) {
    // Secure proxy autocomplete route
    const url = `/.netlify/functions/weather?q=${encodeURIComponent(query)}&type=search`;
    try {
      const res = await fetch(url);
      if (res.ok) {
        const matches = await res.json();
        renderSuggestions(matches);
      }
    } catch {
      // Silent ignore for search suggestions
    }
  }

  // --- Render Orchestrator ---
  function renderAllData(data) {
    const isImperial = state.units === 'imperial';
    const loc = data.location;
    const current = data.current;
    const forecastDays = data.forecast.forecastday;

    // Header & Hero Metadata
    DOM.cityName.textContent = loc.name;
    DOM.countryCode.textContent = loc.country;
    updateFavoriteStarState(loc.name);

    // Clock and Timezone Setup
    startLocalClock(loc.tz_id);

    // Core Temperature Values
    const temp = isImperial ? current.temp_f : current.temp_c;
    const feelsLike = isImperial ? current.feelslike_f : current.feelslike_c;
    
    animateNumber(DOM.mainTemperature, Math.round(temp));
    DOM.feelsLikeTemp.textContent = Math.round(feelsLike);
    
    const diff = Math.round(temp - feelsLike);
    DOM.feelsLikeDiff.textContent = diff === 0 ? 'matching ambient' : `${Math.abs(diff)}° ${diff > 0 ? 'warmer' : 'cooler'} than actual`;

    DOM.weatherDescription.textContent = current.condition.text;
    DOM.weatherTagBadge.textContent = getConditionTagText(current.condition.code);

    // Weather Icon & Background Reaction
    const isDay = current.is_day === 1;
    const iconSymbol = getWeatherSymbol(current.condition.code, isDay);
    DOM.heroWeatherIcon.textContent = iconSymbol;

    updateDynamicAtmosphere(current.condition.code, isDay);
    DOM.weatherInsightQuote.textContent = generateInsightQuote(current.condition.code, temp, isImperial);

    // Air Quality Index (AQI)
    if (current.air_quality) {
      const epaIndex = current.air_quality['us-epa-index'] || 1;
      const aqiLabels = ['Good', 'Moderate', 'Unhealthy for Sensitive Groups', 'Unhealthy', 'Very Unhealthy', 'Hazardous'];
      DOM.aqiBadge.textContent = `${epaIndex} - ${aqiLabels[epaIndex - 1] || 'Good'}`;
      DOM.aqiProgress.style.width = `${(epaIndex / 6) * 100}%`;
    }

    // UV Index
    const uv = current.uv || 0;
    DOM.uvIndexValue.textContent = uv;
    DOM.uvIndexCategory.textContent = getUVCategory(uv);
    DOM.uvProgress.style.width = `${Math.min((uv / 11) * 100, 100)}%`;
    DOM.uvAdvice.textContent = getUVAdvice(uv);

    // Wind Dynamics
    const windSpd = isImperial ? current.wind_mph : current.wind_kph;
    DOM.windSpeed.textContent = Math.round(windSpd);
    DOM.windUnitLabel.textContent = isImperial ? 'mph' : 'km/h';
    DOM.windDirectionText.textContent = `Direction: ${current.wind_dir} (${current.wind_degree}°)`;
    DOM.compassNeedle.style.transform = `rotate(${current.wind_degree}deg)`;

    // Humidity
    DOM.humidityValue.textContent = current.humidity;
    DOM.humidityFill.style.height = `${current.humidity}%`;
    DOM.humidityDewpoint.textContent = `Dew point is approx ${Math.round(temp - ((100 - current.humidity) / 5))}°`;

    // Pressure & Visibility & Clouds
    DOM.pressureValue.textContent = current.pressure_mb;
    DOM.visibilityValue.textContent = isImperial ? current.vis_miles : current.vis_km;
    DOM.visibilityUnit.textContent = isImperial ? 'mi' : 'km';
    DOM.cloudCoverageValue.textContent = current.cloud;

    // Sun Orbit Cycle
    const astro = forecastDays[0].astro;
    DOM.sunriseTime.textContent = astro.sunrise;
    DOM.sunsetTime.textContent = astro.sunset;

    // Hourly Forecast Slider
    renderHourlyForecast(forecastDays[0].hour, isImperial);

    // 7-Day Daily Forecast List
    renderDailyForecast(forecastDays, isImperial);

    // Timestamp
    DOM.lastUpdatedTime.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  // --- Sub-renderers ---
  function renderHourlyForecast(hours, isImperial) {
    DOM.hourlyForecastContainer.innerHTML = '';
    const currentHour = new Date().getHours();
    
    const sliced = hours.slice(currentHour).concat(hours.slice(0, currentHour));

    sliced.forEach(item => {
      const timeStr = item.time.split(' ')[1] || item.time;
      const tempVal = isImperial ? item.temp_f : item.temp_c;
      const icon = getWeatherSymbol(item.condition.code, item.is_day === 1);

      const card = document.createElement('div');
      card.className = 'hourly-card';
      card.innerHTML = `
        <span class="hourly-time">${format12Hour(timeStr)}</span>
        <span class="hourly-icon">${icon}</span>
        <span class="hourly-temp">${Math.round(tempVal)}°</span>
        <span class="hourly-pop">💧 ${item.chance_of_rain}%</span>
      `;
      DOM.hourlyForecastContainer.appendChild(card);
    });
  }

  function renderDailyForecast(days, isImperial) {
    DOM.dailyForecastContainer.innerHTML = '';

    days.forEach((dayData, idx) => {
      const date = new Date(dayData.date);
      const dayName = idx === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
      const dayInfo = dayData.day;
      const minTemp = isImperial ? dayInfo.mintemp_f : dayInfo.mintemp_c;
      const maxTemp = isImperial ? dayInfo.maxtemp_f : dayInfo.maxtemp_c;
      const icon = getWeatherSymbol(dayInfo.condition.code, true);

      const row = document.createElement('div');
      row.className = 'daily-row';
      row.innerHTML = `
        <span class="daily-day">${dayName}</span>
        <span class="daily-icon">${icon}</span>
        <div class="daily-range-bar-wrapper">
          <span class="temp-low-text">${Math.round(minTemp)}°</span>
          <div class="daily-range-bar">
            <div class="range-fill" style="left: 20%; width: 60%;"></div>
          </div>
          <span class="temp-high-text">${Math.round(maxTemp)}°</span>
        </div>
        <span class="daily-pop-text">${dayInfo.daily_chance_of_rain > 0 ? '💧 ' + dayInfo.daily_chance_of_rain + '%' : ''}</span>
      `;
      DOM.dailyForecastContainer.appendChild(row);
    });
  }

  function renderSuggestions(matches) {
    DOM.suggestionsList.innerHTML = '';
    if (!matches || matches.length === 0) {
      DOM.suggestionsList.classList.add('hidden');
      return;
    }

    matches.forEach(m => {
      const li = document.createElement('li');
      li.className = 'suggestion-item';
      li.innerHTML = `<span>${m.name}, <small>${m.country}</small></span>`;
      li.addEventListener('click', () => {
        DOM.searchInput.value = m.name;
        DOM.suggestionsList.classList.add('hidden');
        fetchWeatherData(m.name);
      });
      DOM.suggestionsList.appendChild(li);
    });
    DOM.suggestionsList.classList.remove('hidden');
  }

  // --- Dynamic Weather Ambient Engine ---
  function updateDynamicAtmosphere(code, isDay) {
    const body = DOM.body;
    body.className = body.className.replace(/weather-\S+/g, '').trim();

    if ([1000].includes(code)) {
      body.classList.add(isDay ? 'weather-clear-day' : 'weather-clear-night');
      generateParticles('sunlight');
    } else if ([1003, 1006, 1009].includes(code)) {
      body.classList.add('weather-cloudy');
      generateParticles('clouds');
    } else if ([1063, 1180, 1183, 1186, 1189, 1192, 1195, 1240].includes(code)) {
      body.classList.add('weather-rain');
      generateParticles('rain');
    } else if ([1087, 1273, 1276].includes(code)) {
      body.classList.add('weather-thunder');
      generateParticles('rain');
      triggerLightning();
    } else if ([1066, 1114, 1210, 1213, 1216, 1219, 1222, 1225].includes(code)) {
      body.classList.add('weather-snow');
      generateParticles('snow');
    } else {
      body.classList.add(isDay ? 'weather-clear-day' : 'weather-clear-night');
      generateParticles('stars');
    }
  }

  function generateParticles(type) {
    DOM.particleContainer.innerHTML = '';
    const count = type === 'rain' ? 40 : 20;

    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      p.style.left = `${Math.random() * 100}%`;
      p.style.top = `${Math.random() * 100}%`;
      
      if (type === 'rain') {
        p.style.width = '1px';
        p.style.height = `${Math.random() * 20 + 10}px`;
        p.style.opacity = Math.random() * 0.5 + 0.3;
      } else if (type === 'snow') {
        p.style.width = `${Math.random() * 5 + 3}px`;
        p.style.height = p.style.width;
        p.style.opacity = Math.random() * 0.7 + 0.3;
      } else {
        p.style.width = '3px';
        p.style.height = '3px';
        p.style.opacity = Math.random() * 0.5;
      }
      DOM.particleContainer.appendChild(p);
    }
  }

  function triggerLightning() {
    setInterval(() => {
      if (Math.random() > 0.7) {
        DOM.lightning.classList.add('flash');
        setTimeout(() => DOM.lightning.classList.remove('flash'), 150);
      }
    }, 4000);
  }

  // --- Clock & Time Helpers ---
  function startLocalClock(timeZone) {
    if (state.clockInterval) clearInterval(state.clockInterval);

    const updateClock = () => {
      const now = new Date();
      try {
        DOM.localClock.textContent = now.toLocaleTimeString('en-US', { timeZone, hour12: true });
        DOM.localDate.textContent = now.toLocaleDateString('en-US', { timeZone, weekday: 'long', month: 'short', day: 'numeric' });
        
        const hour = parseInt(now.toLocaleTimeString('en-US', { timeZone, hour12: false }).split(':')[0], 10);
        DOM.greetingText.textContent = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening';
      } catch {
        DOM.localClock.textContent = now.toLocaleTimeString();
      }
    };

    updateClock();
    state.clockInterval = setInterval(updateClock, 1000);
  }

  // --- Favorites & History State Management ---
  function toggleCurrentFavorite() {
    if (!state.currentData) return;
    const city = state.currentData.location.name;
    const index = state.favorites.indexOf(city);

    if (index > -1) {
      state.favorites.splice(index, 1);
    } else {
      state.favorites.push(city);
    }

    localStorage.setItem('aether_favorites', JSON.stringify(state.favorites));
    updateFavoriteStarState(city);
    renderFavorites();
  }

  function updateFavoriteStarState(city) {
    const isFav = state.favorites.includes(city);
    DOM.favoriteToggleBtn.textContent = isFav ? '★' : '☆';
  }

  function renderFavorites() {
    DOM.favoritesList.innerHTML = '';
    if (state.favorites.length === 0) {
      DOM.favoritesList.innerHTML = '<p class="empty-state-text">No saved locations yet.</p>';
      return;
    }

    state.favorites.forEach(city => {
      const item = document.createElement('div');
      item.className = 'drawer-item';
      item.innerHTML = `<span>${city}</span> <button class="text-btn">Remove</button>`;
      item.querySelector('span').addEventListener('click', () => {
        fetchWeatherData(city);
        DOM.favoritesDrawer.classList.add('hidden');
      });
      item.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        state.favorites = state.favorites.filter(c => c !== city);
        localStorage.setItem('aether_favorites', JSON.stringify(state.favorites));
        renderFavorites();
        if (state.currentData) updateFavoriteStarState(state.currentData.location.name);
      });
      DOM.favoritesList.appendChild(item);
    });
  }

  function addToHistory(city) {
    state.history = [city, ...state.history.filter(c => c.toLowerCase() !== city.toLowerCase())].slice(0, 5);
    localStorage.setItem('aether_history', JSON.stringify(state.history));
    renderHistory();
  }

  function renderHistory() {
    DOM.historyList.innerHTML = '';
    if (state.history.length === 0) {
      DOM.historyList.innerHTML = '<p class="empty-state-text">No recent searches.</p>';
      return;
    }

    state.history.forEach(city => {
      const item = document.createElement('div');
      item.className = 'drawer-item';
      item.innerHTML = `<span>${city}</span>`;
      item.addEventListener('click', () => {
        fetchWeatherData(city);
        DOM.historyDrawer.classList.add('hidden');
      });
      DOM.historyList.appendChild(item);
    });
  }

  function clearHistory() {
    state.history = [];
    localStorage.removeItem('aether_history');
    renderHistory();
  }

  // --- Units & Theme Helpers ---
  function setUnit(unit) {
    if (state.units === unit) return;
    state.units = unit;
    localStorage.setItem('aether_units', unit);

    DOM.unitC.classList.toggle('active', unit === 'metric');
    DOM.unitF.classList.toggle('active', unit === 'imperial');

    if (state.currentData) renderAllData(state.currentData);
  }

  function applyTheme(theme) {
    state.theme = theme;
    localStorage.setItem('aether_theme', theme);
    
    if (theme === 'light') {
      DOM.body.classList.add('theme-light');
      DOM.themeIcon.textContent = '☀️';
    } else {
      DOM.body.classList.remove('theme-light');
      DOM.themeIcon.textContent = '🌙';
    }
  }

  // --- UI Animation & Utilities ---
  function animateNumber(element, targetVal) {
    let current = 0;
    const duration = 800;
    const stepTime = 20;
    const steps = duration / stepTime;
    const increment = targetVal / steps;

    const timer = setInterval(() => {
      current += increment;
      if ((increment >= 0 && current >= targetVal) || (increment < 0 && current <= targetVal)) {
        element.textContent = targetVal;
        clearInterval(timer);
      } else {
        element.textContent = Math.round(current);
      }
    }, stepTime);
  }

  function showLoading(isLoading) {
    DOM.heroSkeleton.classList.toggle('hidden', !isLoading);
    DOM.heroCard.classList.toggle('hidden', isLoading);
  }

  function showError(title, message) {
    DOM.errorTitle.textContent = title;
    DOM.errorDesc.textContent = message;
    DOM.errorBanner.classList.remove('hidden');
  }

  function hideError() {
    DOM.errorBanner.classList.add('hidden');
  }

  function format12Hour(time24) {
    const [h] = time24.split(':');
    const hour = parseInt(h, 10);
    const suffix = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12} ${suffix}`;
  }

  function getWeatherSymbol(code, isDay) {
    if ([1000].includes(code)) return isDay ? '☀️' : '🌙';
    if ([1003, 1006, 1009].includes(code)) return '🌥️';
    if ([1063, 1180, 1183, 1186, 1189, 1192, 1195, 1240].includes(code)) return '🌧️';
    if ([1087, 1273, 1276].includes(code)) return '🌩️';
    if ([1066, 1114, 1210, 1213, 1216, 1219, 1222, 1225].includes(code)) return '❄️';
    return '🌤️';
  }

  function getConditionTagText(code) {
    if ([1000].includes(code)) return 'Optimal Clarity';
    if ([1003, 1006].includes(code)) return 'Partial Clouds';
    if ([1063, 1180, 1189].includes(code)) return 'Precipitation Active';
    if ([1087].includes(code)) return 'Electrical Activity';
    return 'Stable Atmosphere';
  }

  function getUVCategory(uv) {
    if (uv <= 2) return 'Low';
    if (uv <= 5) return 'Moderate';
    if (uv <= 7) return 'High';
    if (uv <= 10) return 'Very High';
    return 'Extreme';
  }

  function getUVAdvice(uv) {
    if (uv <= 2) return 'No sun protection required.';
    if (uv <= 5) return 'Wear sunglasses on bright days.';
    if (uv <= 7) return 'Apply SPF 30+ sunscreen and seek shade.';
    return 'Avoid direct sun exposure during peak hours.';
  }

  function generateInsightQuote(code, temp, isImperial) {
    const celsius = isImperial ? (temp - 32) * (5 / 9) : temp;
    if (celsius > 28) return 'A warm, radiant day ahead. Remember to stay hydrated.';
    if (celsius < 5) return 'Chilly conditions detected. Dress in warm layers.';
    if ([1063, 1180, 1189].includes(code)) return 'Rain showers likely. Bringing an umbrella is recommended.';
    return 'Pleasant atmospheric conditions for outdoor endeavors.';
  }

  // --- Calibrated Mock Fallback Generator ---
  function generateMockPayload(cityName) {
    return {
      location: { name: cityName || 'London', country: 'United Kingdom', tz_id: 'Europe/London' },
      current: {
        temp_c: 21, temp_f: 70, feelslike_c: 20, feelslike_f: 68,
        condition: { text: 'Partly Cloudy', code: 1003 },
        wind_kph: 14, wind_mph: 9, wind_degree: 220, wind_dir: 'SW',
        pressure_mb: 1014, humidity: 55, cloud: 25, uv: 4.2, vis_km: 10, vis_miles: 6,
        is_day: 1, air_quality: { 'us-epa-index': 1 }
      },
      forecast: {
        forecastday: Array.from({ length: 7 }, (_, i) => ({
          date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
          astro: { sunrise: '06:15 AM', sunset: '08:45 PM' },
          day: {
            maxtemp_c: 22 + i, maxtemp_f: 72 + i, mintemp_c: 14 + i, mintemp_f: 57 + i,
            daily_chance_of_rain: i % 2 === 0 ? 10 : 40, condition: { code: 1003 }
          },
          hour: Array.from({ length: 24 }, (_, h) => ({
            time: `2026-08-05 ${h < 10 ? '0' + h : h}:00`,
            temp_c: 18 + Math.sin(h / 3) * 4, temp_f: 64 + Math.sin(h / 3) * 7,
            is_day: h >= 6 && h <= 20 ? 1 : 0, chance_of_rain: 15, condition: { code: 1003 }
          }))
        }))
      }
    };
  }

  // Start the Application
  document.addEventListener('DOMContentLoaded', init);
})();