const $ = (selector) => document.querySelector(selector);
const form = $('#search-form');
const cityInput = $('#city-input');
const searchButton = $('#search-button');
const recentSelect = $('#recent-cities');
const statusBox = $('#status');
let selectedUnits = 'metric';
let activeCity = '';
let latestWeather = null;
const RECENT_KEY = 'skyloom-recent-cities';

const iconEmoji = (code, condition) => {
  const id = Number.parseInt(code || '800', 10);
  if (id >= 200 && id < 300) return '⛈';
  if (id >= 300 && id < 600) return '🌧';
  if (id >= 600 && id < 700) return '❄';
  if (id >= 700 && id < 800) return '🌫';
  if (id === 800) return String(code).endsWith('n') ? '☾' : '☀';
  if (id <= 802) return '⛅';
  return '☁';
};

function setStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle('error', isError);
}

function getRecentCities() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); }
  catch { return []; }
}

function saveRecentCity(city) {
  const cities = [city, ...getRecentCities().filter(item => item.toLowerCase() !== city.toLowerCase())].slice(0, 6);
  localStorage.setItem(RECENT_KEY, JSON.stringify(cities));
  renderRecentCities();
}

function renderRecentCities() {
  const cities = getRecentCities();
  recentSelect.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = cities.length ? 'Jump to a recent city' : 'No recent cities yet';
  recentSelect.append(placeholder);
  cities.forEach(city => {
    const option = document.createElement('option');
    option.value = city;
    option.textContent = city;
    recentSelect.append(option);
  });
}

function weatherMood(condition, icon) {
  const text = `${condition || ''} ${icon || ''}`.toLowerCase();
  document.body.classList.remove('weather-clear', 'weather-rain', 'weather-clouds', 'weather-snow', 'weather-storm');
  let mood = 'weather-clear';
  if (/thunder|storm/.test(text)) mood = 'weather-storm';
  else if (/rain|drizzle/.test(text)) mood = 'weather-rain';
  else if (/snow|sleet/.test(text)) mood = 'weather-snow';
  else if (/cloud|mist|fog|haze|smoke|dust/.test(text)) mood = 'weather-clouds';
  document.body.classList.add(mood);
}

function renderForecast(days, unit) {
  const container = $('#forecast-list');
  container.innerHTML = '';
  if (!days || !days.length) {
    container.innerHTML = '<div class="forecast-empty">No forecast data is available for this location.</div>';
    return;
  }
  days.forEach((day, index) => {
    const article = document.createElement('article');
    article.className = `forecast-day${index === 0 ? ' today' : ''}`;
    article.innerHTML = `
      <div class="day-name">${day.day}</div>
      <div class="day-date">${day.date_label}</div>
      <div class="forecast-icon" aria-hidden="true">${iconEmoji(day.icon, day.condition)}</div>
      <div class="forecast-desc">${day.description}</div>
      <div class="forecast-temps"><span>${day.max}°</span><span>${day.min}°</span></div>
      <div class="rain-chance">${day.pop}% chance of rain</div>`;
    container.append(article);
  });
}

function displayWeather(data) {
  latestWeather = data;
  const current = data.current;
  const unit = data.units.temperature;
  const windUnit = data.units.wind;
  $('#location').textContent = `${data.location.city}, ${data.location.country}`.replace(/,\s*$/, '').toUpperCase();
  const localCityDate = new Date(Date.now() + data.timezone_offset * 1000);
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  $('#local-date').textContent = `${weekdays[localCityDate.getUTCDay()]}, ${months[localCityDate.getUTCMonth()]} ${localCityDate.getUTCDate()}`;
  $('#temperature').textContent = current.temp;
  $('#temp-unit').textContent = unit;
  $('#condition').textContent = current.condition;
  $('#description').textContent = current.description;
  $('#feels-like').textContent = `${current.feels_like}${unit}`;
  $('#detail-feels').textContent = `${current.feels_like}${unit}`;
  $('#high').textContent = `${current.max}°`;
  $('#low').textContent = `${current.min}°`;
  $('#updated').textContent = data.updated;
  $('#atmosphere').textContent = current.condition.toUpperCase();
  $('#humidity').textContent = `${current.humidity}%`;
  $('#wind').textContent = `${current.wind} ${windUnit}`;
  $('#wind-unit').textContent = 'Current wind speed';
  $('#visibility').textContent = `${current.visibility} km`;
  $('#pressure').textContent = `${current.pressure} hPa`;
  $('#clouds').textContent = `${current.clouds}%`;
  $('#sunrise').textContent = current.sunrise;
  $('#sunset').textContent = current.sunset;
  weatherMood(current.condition, current.icon);
  renderForecast(data.forecast, unit);
  setStatus(`Weather found for ${data.location.city}. The sky is looking ${current.description.toLowerCase()}.`);
}

async function searchCity(city) {
  const cleanCity = city.trim();
  if (!cleanCity) { setStatus('Type a city name first.', true); return; }
  document.body.classList.add('loading');
  searchButton.textContent = 'Loading…';
  setStatus(`Looking up the sky over ${cleanCity}…`);
  try {
    const response = await fetch(`/api/weather?city=${encodeURIComponent(cleanCity)}&units=${selectedUnits}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    activeCity = data.location.city;
    cityInput.value = data.location.city;
    displayWeather(data);
    saveRecentCity(data.location.city);
  } catch (error) {
    setStatus(error.message || 'Could not load weather. Please try again.', true);
  } finally {
    document.body.classList.remove('loading');
    searchButton.innerHTML = 'Explore <span>↗</span>';
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  searchCity(cityInput.value);
});
recentSelect.addEventListener('change', () => {
  if (recentSelect.value) searchCity(recentSelect.value);
});
document.querySelectorAll('.unit-button').forEach(button => {
  button.addEventListener('click', () => {
    if (button.dataset.unit === selectedUnits) return;
    selectedUnits = button.dataset.unit;
    document.querySelectorAll('.unit-button').forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    if (activeCity) searchCity(activeCity);
  });
});

renderRecentCities();
// Start with a useful example so the dashboard isn't empty on first launch.
searchCity('Kathmandu');
