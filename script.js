"use strict";

// Weather App by Arham Naeem.
// Data comes from the free Open-Meteo APIs. No API key is needed.

const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");
const locationButton = document.getElementById("location-button");
const unitCelsiusButton = document.getElementById("unit-celsius");
const unitFahrenheitButton = document.getElementById("unit-fahrenheit");
const statusEl = document.getElementById("status");
const recentWrap = document.getElementById("recent");
const recentChips = document.getElementById("recent-chips");
const clearRecentButton = document.getElementById("clear-recent");
const favoritesWrap = document.getElementById("favorites");
const favoriteChips = document.getElementById("favorite-chips");
const favoriteButton = document.getElementById("favorite-button");
const copySummaryButton = document.getElementById("copy-summary-button");
const airQualityCard = document.getElementById("air-quality");
const uvCard = document.getElementById("uv-index");
const currentCard = document.getElementById("current");
const hourlyWrap = document.getElementById("hourly-wrap");
const hourlyEl = document.getElementById("hourly");
const forecastWrap = document.getElementById("forecast-wrap");
const forecastEl = document.getElementById("forecast");
const tomorrowSummaryEl = document.getElementById("tomorrow-summary");
const warmestDayEl = document.getElementById("warmest-day");

const RECENT_KEY = "weather-app-recent-cities";
const FAVORITES_KEY = "weather-app-favorite-cities";
const MAX_FAVORITES = 8;
const UNIT_KEY = "weather-app-unit";
const MAX_RECENT = 5;
const DEFAULT_CITY = "Faisalabad";

// The last result stays in memory so the unit toggle can redraw
// every temperature without calling the API again.
let lastPlace = null;
let lastWeather = null;
let unit = localStorage.getItem(UNIT_KEY) === "F" ? "F" : "C";

// Open-Meteo weather codes turned into plain words.
const CONDITIONS = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog with frost",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  77: "Snow grains",
  80: "Light rain showers",
  81: "Rain showers",
  82: "Heavy rain showers",
  85: "Snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail"
};

function conditionText(code) {
  return CONDITIONS[code] || "Unknown conditions";
}

// A short group name for the background accent class.
function conditionGroup(code) {
  if (code === 0 || code === 1) {
    return "clear";
  }
  if (code === 2 || code === 3 || code === 45 || code === 48) {
    return "cloudy";
  }
  if (code >= 71 && code <= 77 || code === 85 || code === 86) {
    return "snow";
  }
  if (code >= 95) {
    return "storm";
  }
  return "rain";
}

function setStatus(message, isError) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", Boolean(isError));
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  searchButton.textContent = isLoading ? "Searching..." : "Search";
  locationButton.disabled = isLoading;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Request failed with status " + response.status);
  }
  return response.json();
}

async function findCity(cityName) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(cityName) +
    "&count=1";
  const data = await fetchJson(url);
  if (!data.results || data.results.length === 0) {
    return null;
  }
  return data.results[0];
}

async function fetchWeather(latitude, longitude) {
  const url =
    "https://api.open-meteo.com/v1/forecast?latitude=" + latitude +
    "&longitude=" + longitude +
    "&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,weather_code" +
    "&hourly=temperature_2m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max" +
    "&forecast_days=6" +
    "&timezone=auto";
  return fetchJson(url);
}

async function fetchAirQuality(latitude, longitude) {
  const url =
    "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=" +
    latitude +
    "&longitude=" + longitude +
    "&current=european_aqi,pm2_5";
  return fetchJson(url);
}

// European AQI bands in plain words.
function airQualityLabel(aqi) {
  if (aqi <= 20) {
    return "Good";
  }
  if (aqi <= 40) {
    return "Fair";
  }
  if (aqi <= 60) {
    return "Moderate";
  }
  if (aqi <= 80) {
    return "Poor";
  }
  return "Very poor";
}

// Air quality is a bonus card. If the call fails, hide it quietly
// and leave the weather display untouched.
async function showAirQuality(latitude, longitude) {
  try {
    const data = await fetchAirQuality(latitude, longitude);
    const current = data.current;
    if (!current || typeof current.european_aqi !== "number") {
      airQualityCard.hidden = true;
      return;
    }
    document.getElementById("air-label").textContent =
      airQualityLabel(current.european_aqi);
    document.getElementById("air-aqi").textContent =
      round(current.european_aqi);
    document.getElementById("air-pm25").textContent =
      typeof current.pm2_5 === "number"
        ? round(current.pm2_5) + " µg/m³"
        : "Not available";
    airQualityCard.hidden = false;
  } catch (error) {
    airQualityCard.hidden = true;
  }
}

// Wind direction degrees turned into compass words.
function compassDirection(degrees) {
  if (typeof degrees !== "number") {
    return "Not available";
  }
  const points = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round(((degrees % 360) + 360) % 360 / 45) % 8;
  return points[index];
}

// UV index bands in plain words.
function uvLabel(uv) {
  if (uv < 3) {
    return "Low";
  }
  if (uv < 6) {
    return "Moderate";
  }
  if (uv < 8) {
    return "High";
  }
  if (uv < 11) {
    return "Very high";
  }
  return "Extreme";
}

// UV is a bonus card. Hide it quietly when the value is missing.
function showUv(weather) {
  const daily = weather.daily;
  const uv = daily && daily.uv_index_max ? daily.uv_index_max[0] : null;
  if (typeof uv !== "number") {
    uvCard.hidden = true;
    return;
  }
  document.getElementById("uv-label").textContent = uvLabel(uv);
  document.getElementById("uv-value").textContent = uv.toFixed(1);
  uvCard.hidden = false;
}

function round(value) {
  return Math.round(value);
}

// API temperatures arrive in Celsius. Convert only for display.
function convertTemp(celsius) {
  if (unit === "F") {
    return round(celsius * 9 / 5 + 32);
  }
  return round(celsius);
}

function formatTemp(celsius) {
  return convertTemp(celsius) + "°" + unit;
}

// Sunrise and sunset arrive like "2026-12-20T07:12". Show "7:12 AM".
function formatTime(isoText) {
  if (!isoText) {
    return "Not available";
  }
  const date = new Date(isoText);
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit"
  });
}

// Daylight length is worked out from the sunrise and sunset times
// the API already returns. Show it like "10h 22m".
function formatDaylight(sunrise, sunset) {
  if (!sunrise || !sunset) {
    return "Not available";
  }
  const minutes = Math.round((new Date(sunset) - new Date(sunrise)) / 60000);
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return "Not available";
  }
  return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
}

// Plain clothing advice from how the temperature feels,
// plus an umbrella note when rain looks likely today.
function clothingSuggestion(feelsLikeCelsius, rainChance) {
  if (typeof feelsLikeCelsius !== "number") {
    return "Clothing suggestion is not available right now.";
  }

  let advice;
  if (feelsLikeCelsius < 0) {
    advice = "Wear a heavy coat, warm layers and gloves. It feels freezing.";
  } else if (feelsLikeCelsius < 8) {
    advice = "Wear a warm jacket or coat with a sweater.";
  } else if (feelsLikeCelsius < 15) {
    advice = "A light jacket should be enough.";
  } else if (feelsLikeCelsius < 22) {
    advice = "Light layers or long sleeves should feel comfortable.";
  } else if (feelsLikeCelsius < 30) {
    advice = "A T-shirt and light clothes should feel comfortable.";
  } else {
    advice = "Wear light, breathable clothes and keep water with you.";
  }

  if (typeof rainChance === "number" && rainChance >= 60) {
    advice += " Rain is likely today, so take an umbrella and waterproof shoes.";
  } else if (typeof rainChance === "number" && rainChance >= 30) {
    advice += " Rain is possible today, so carrying an umbrella is a good idea.";
  }

  return advice;
}

// Hours and minutes until the next sunrise or sunset, in plain words.
// Daily sunrise and sunset and the current time all arrive in the
// place's own local time, so comparing them directly is correct even
// when the visitor is in another timezone. Tomorrow's sunrise covers
// the evening after sunset. The line hides when no time is ahead.
function sunCountdownText(weather) {
  const daily = weather.daily;
  const now = new Date(weather.current.time);
  if (!daily || Number.isNaN(now.getTime())) {
    return "";
  }
  const events = [
    { label: "Sunrise", time: daily.sunrise ? daily.sunrise[0] : null },
    { label: "Sunset", time: daily.sunset ? daily.sunset[0] : null },
    { label: "Sunrise", time: daily.sunrise ? daily.sunrise[1] : null }
  ];
  for (const event of events) {
    if (!event.time) {
      continue;
    }
    const minutes = Math.round((new Date(event.time) - now) / 60000);
    if (!Number.isFinite(minutes) || minutes < 0) {
      continue;
    }
    let wait;
    if (minutes === 0) {
      wait = "less than a minute";
    } else if (minutes < 60) {
      wait = minutes + (minutes === 1 ? " minute" : " minutes");
    } else {
      const hours = Math.floor(minutes / 60);
      const rest = minutes % 60;
      wait = hours + (hours === 1 ? " hour" : " hours");
      if (rest > 0) {
        wait += " " + rest + (rest === 1 ? " minute" : " minutes");
      }
    }
    return event.label + " in " + wait + ", at " + formatTime(event.time) + ".";
  }
  return "";
}

function showCurrent(place, weather) {
  const current = weather.current;
  const daily = weather.daily;

  const placeName = place.country
    ? place.name + ", " + place.country
    : place.name;
  document.getElementById("place-name").textContent = placeName;
  document.getElementById("condition").textContent =
    conditionText(current.weather_code);
  document.getElementById("temperature").textContent =
    convertTemp(current.temperature_2m);
  document.getElementById("temperature-unit").textContent = "°" + unit;
  document.getElementById("feels-like").textContent =
    typeof current.apparent_temperature === "number"
      ? formatTemp(current.apparent_temperature)
      : "Not available";
  document.getElementById("humidity").textContent =
    round(current.relative_humidity_2m) + "%";
  document.getElementById("wind").textContent =
    round(current.wind_speed_10m) + " km/h";
  document.getElementById("wind-direction").textContent =
    compassDirection(current.wind_direction_10m);
  document.getElementById("today-high").textContent =
    formatTemp(daily.temperature_2m_max[0]);
  document.getElementById("today-low").textContent =
    formatTemp(daily.temperature_2m_min[0]);
  document.getElementById("sunrise").textContent =
    daily.sunrise ? formatTime(daily.sunrise[0]) : "Not available";
  document.getElementById("sunset").textContent =
    daily.sunset ? formatTime(daily.sunset[0]) : "Not available";
  document.getElementById("daylight").textContent = formatDaylight(
    daily.sunrise ? daily.sunrise[0] : null,
    daily.sunset ? daily.sunset[0] : null
  );

  const rainChance = daily.precipitation_probability_max
    ? daily.precipitation_probability_max[0]
    : null;
  document.getElementById("rain-chance").textContent =
    typeof rainChance === "number" ? round(rainChance) + "%" : "Not available";
  document.getElementById("clothing-suggestion").textContent =
    clothingSuggestion(current.apparent_temperature, rainChance);

  const sunCountdownEl = document.getElementById("sun-countdown");
  sunCountdownEl.textContent = sunCountdownText(weather);
  sunCountdownEl.hidden = sunCountdownEl.textContent === "";

  document.body.className = "condition-" + conditionGroup(current.weather_code);
  currentCard.hidden = false;
}

// How rough an hour looks for going out, from its weather code alone.
// Clear hours score lowest. Rain, snow and storms score highest.
function conditionPenalty(code) {
  if (code === 0) {
    return 0;
  }
  if (code === 1) {
    return 1;
  }
  if (code === 2) {
    return 3;
  }
  if (code === 3) {
    return 6;
  }
  if (code === 45 || code === 48) {
    return 15;
  }
  if (code >= 95) {
    return 50;
  }
  if (code >= 71) {
    return 35;
  }
  if (code >= 61) {
    return 30;
  }
  return 20;
}

// Pick the most comfortable hour in the next 12 from the hourly data
// already fetched. A temperature near 21 degrees and a dry, clear sky
// win. No extra API call is needed.
function bestHourText(weather, start) {
  const hourly = weather.hourly;
  let bestIndex = -1;
  let bestScore = Infinity;

  for (let i = start; i < start + 12 && i < hourly.time.length; i++) {
    const temp = hourly.temperature_2m[i];
    if (typeof temp !== "number") {
      continue;
    }
    const score = conditionPenalty(hourly.weather_code[i]) +
      Math.abs(temp - 21) * 1.5;
    if (score < bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  if (bestIndex < 0) {
    return "";
  }

  const time = new Date(hourly.time[bestIndex]).toLocaleTimeString("en-US", {
    hour: "numeric"
  });
  const detail = time + ", " + formatTemp(hourly.temperature_2m[bestIndex]) +
    ", " + conditionText(hourly.weather_code[bestIndex]).toLowerCase();
  if (hourly.weather_code[bestIndex] >= 51) {
    return "No dry hour in the next 12 hours. The least rough hour " +
      "to go out looks like " + detail + ".";
  }
  return "Best hour to go out: " + detail +
    ". It looks the most comfortable in the next 12 hours.";
}

function showHourly(weather) {
  const hourly = weather.hourly;
  hourlyEl.innerHTML = "";

  if (!hourly || !hourly.time) {
    hourlyWrap.hidden = true;
    return;
  }

  // Start from the first hour that is still ahead of the current time.
  const now = new Date(weather.current.time);
  let start = hourly.time.findIndex(function (time) {
    return new Date(time) > now;
  });
  if (start < 0) {
    start = 0;
  }

  document.getElementById("best-hour").textContent =
    bestHourText(weather, start);

  for (let i = start; i < start + 12 && i < hourly.time.length; i++) {
    const date = new Date(hourly.time[i]);

    const card = document.createElement("article");
    card.className = "hour";

    const timeEl = document.createElement("p");
    timeEl.className = "hour-time";
    timeEl.textContent = date.toLocaleTimeString("en-US", {
      hour: "numeric"
    });

    const tempEl = document.createElement("p");
    tempEl.className = "hour-temp";
    tempEl.textContent = formatTemp(hourly.temperature_2m[i]);

    const conditionEl = document.createElement("p");
    conditionEl.className = "hour-condition";
    conditionEl.textContent = conditionText(hourly.weather_code[i]);

    card.appendChild(timeEl);
    card.appendChild(tempEl);
    card.appendChild(conditionEl);
    hourlyEl.appendChild(card);
  }

  hourlyWrap.hidden = false;
}

function showForecast(weather) {
  const daily = weather.daily;
  forecastEl.innerHTML = "";

  // One line for tomorrow, from the daily forecast already loaded.
  // Index 1 is tomorrow. The line stays hidden if that data is missing.
  if (daily.time.length > 1 &&
      typeof daily.temperature_2m_max[1] === "number" &&
      typeof daily.temperature_2m_min[1] === "number") {
    tomorrowSummaryEl.textContent =
      "Tomorrow: " + conditionText(daily.weather_code[1]).toLowerCase() +
      ", high " + formatTemp(daily.temperature_2m_max[1]) +
      ", low " + formatTemp(daily.temperature_2m_min[1]) + ".";
    tomorrowSummaryEl.hidden = false;
  } else {
    tomorrowSummaryEl.textContent = "";
    tomorrowSummaryEl.hidden = true;
  }

  // Warmest of the next five days, by daytime high. The line
  // stays hidden when no forecast day has a high temperature.
  let warmestIndex = -1;
  for (let i = 1; i <= 5 && i < daily.time.length; i++) {
    if (typeof daily.temperature_2m_max[i] === "number" &&
        (warmestIndex === -1 ||
         daily.temperature_2m_max[i] > daily.temperature_2m_max[warmestIndex])) {
      warmestIndex = i;
    }
  }
  if (warmestIndex !== -1) {
    const warmestDate = new Date(daily.time[warmestIndex] + "T00:00:00");
    warmestDayEl.textContent =
      "Warmest day ahead: " +
      warmestDate.toLocaleDateString("en-GB", { weekday: "long" }) +
      ", high " + formatTemp(daily.temperature_2m_max[warmestIndex]) + ".";
    warmestDayEl.hidden = false;
  } else {
    warmestDayEl.textContent = "";
    warmestDayEl.hidden = true;
  }

  // Index 0 is today. The next five days start at index 1.
  for (let i = 1; i <= 5 && i < daily.time.length; i++) {
    const date = new Date(daily.time[i] + "T00:00:00");
    const dayName = date.toLocaleDateString("en-GB", { weekday: "short" });
    const dayDate = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short"
    });

    const card = document.createElement("article");
    card.className = "day";

    const nameEl = document.createElement("p");
    nameEl.className = "day-name";
    nameEl.textContent = dayName;

    const dateEl = document.createElement("p");
    dateEl.className = "day-date";
    dateEl.textContent = dayDate;

    const conditionEl = document.createElement("p");
    conditionEl.className = "day-condition";
    conditionEl.textContent = conditionText(daily.weather_code[i]);

    const tempEl = document.createElement("p");
    tempEl.className = "day-temp";
    const highEl = document.createElement("strong");
    highEl.textContent = convertTemp(daily.temperature_2m_max[i]) + "°";
    const lowEl = document.createElement("span");
    lowEl.textContent = " / " + convertTemp(daily.temperature_2m_min[i]) + "°";
    tempEl.appendChild(highEl);
    tempEl.appendChild(lowEl);

    card.appendChild(nameEl);
    card.appendChild(dateEl);
    card.appendChild(conditionEl);
    card.appendChild(tempEl);
    forecastEl.appendChild(card);
  }

  forecastWrap.hidden = false;
}

function render() {
  if (!lastPlace || !lastWeather) {
    return;
  }
  showCurrent(lastPlace, lastWeather);
  updateFavoriteButton();
  showUv(lastWeather);
  showHourly(lastWeather);
  showForecast(lastWeather);
}

function setUnit(newUnit) {
  unit = newUnit;
  localStorage.setItem(UNIT_KEY, unit);
  unitCelsiusButton.setAttribute("aria-pressed", String(unit === "C"));
  unitFahrenheitButton.setAttribute("aria-pressed", String(unit === "F"));
  unitCelsiusButton.classList.toggle("active", unit === "C");
  unitFahrenheitButton.classList.toggle("active", unit === "F");
  render();
}

function loadRecent() {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function saveRecent(cityName) {
  const recent = loadRecent().filter(function (name) {
    return name.toLowerCase() !== cityName.toLowerCase();
  });
  recent.unshift(cityName);
  localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
  showRecent();
}

function showRecent() {
  const recent = loadRecent();
  recentChips.innerHTML = "";

  if (recent.length === 0) {
    recentWrap.hidden = true;
    return;
  }

  recent.forEach(function (cityName) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = cityName;
    chip.addEventListener("click", function () {
      input.value = cityName;
      loadWeather(cityName);
    });
    recentChips.appendChild(chip);
  });

  recentWrap.hidden = false;
}

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    if (!Array.isArray(saved)) {
      return [];
    }
    return saved.filter(function (place) {
      return place && typeof place.name === "string" &&
        typeof place.latitude === "number" &&
        typeof place.longitude === "number";
    });
  } catch (error) {
    return [];
  }
}

function samePlace(a, b) {
  return Math.abs(a.latitude - b.latitude) < 0.01 &&
    Math.abs(a.longitude - b.longitude) < 0.01;
}

function isFavorite(place) {
  return loadFavorites().some(function (saved) {
    return samePlace(saved, place);
  });
}

function updateFavoriteButton() {
  if (!lastPlace) {
    return;
  }
  const saved = isFavorite(lastPlace);
  favoriteButton.innerHTML = saved ? "&#9733; Saved favorite" : "&#9734; Save favorite";
  favoriteButton.setAttribute("aria-pressed", String(saved));
  favoriteButton.classList.toggle("saved", saved);
}

// One plain line the user can paste anywhere, for example:
// "Faisalabad, Pakistan: Clear sky, 18°C (feels like 17°C), humidity 42%, wind 9 km/h NE"
function buildSummary() {
  if (!lastPlace || !lastWeather || !lastWeather.current) {
    return "";
  }
  const current = lastWeather.current;
  const placeName = lastPlace.country
    ? lastPlace.name + ", " + lastPlace.country
    : lastPlace.name;
  const feelsLike = typeof current.apparent_temperature === "number"
    ? formatTemp(current.apparent_temperature)
    : "not available";
  const direction = compassDirection(current.wind_direction_10m);
  const wind = round(current.wind_speed_10m) + " km/h" +
    (direction !== "Not available" ? " " + direction : "");
  return placeName + ": " + conditionText(current.weather_code) + ", " +
    formatTemp(current.temperature_2m) +
    " (feels like " + feelsLike + "), humidity " +
    round(current.relative_humidity_2m) + "%, wind " + wind;
}

// Older browsers and non-secure pages may not offer the clipboard API.
// Fall back to a temporary text box, and if that also fails, show the
// summary in the status line so it can still be copied by hand.
async function copySummary() {
  const summary = buildSummary();
  if (!summary) {
    setStatus("Load the weather first, then copy the summary.", true);
    return;
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(summary);
    } else {
      const box = document.createElement("textarea");
      box.value = summary;
      box.setAttribute("readonly", "");
      box.style.position = "absolute";
      box.style.left = "-9999px";
      document.body.appendChild(box);
      box.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(box);
      if (!copied) {
        throw new Error("Copy command was refused");
      }
    }
    setStatus("Summary copied: " + summary, false);
  } catch (error) {
    setStatus("Copying is not available here. Copy this summary: " + summary, true);
  }
}

function toggleFavorite() {
  if (!lastPlace) {
    return;
  }
  let favorites = loadFavorites();
  if (isFavorite(lastPlace)) {
    favorites = favorites.filter(function (saved) {
      return !samePlace(saved, lastPlace);
    });
    setStatus(lastPlace.name + " removed from favorites.", false);
  } else {
    if (favorites.length >= MAX_FAVORITES) {
      setStatus("You can save up to " + MAX_FAVORITES + " favorite cities. Remove one first.", true);
      return;
    }
    favorites.push({
      name: lastPlace.name,
      country: lastPlace.country || "",
      latitude: lastPlace.latitude,
      longitude: lastPlace.longitude
    });
    setStatus(lastPlace.name + " saved to favorites.", false);
  }
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  showFavorites();
  updateFavoriteButton();
}

function removeFavorite(place) {
  const favorites = loadFavorites().filter(function (saved) {
    return !samePlace(saved, place);
  });
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  showFavorites();
  updateFavoriteButton();
}

function showFavorites() {
  const favorites = loadFavorites();
  favoriteChips.innerHTML = "";
  if (favorites.length === 0) {
    favoritesWrap.hidden = true;
    return;
  }
  favorites.forEach(function (place) {
    const wrap = document.createElement("span");
    wrap.className = "favorite-chip";
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip favorite-load";
    chip.textContent = "\u2605 " + place.name;
    chip.addEventListener("click", function () {
      input.value = place.name;
      loadFavorite(place);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "favorite-remove";
    remove.textContent = "\u00d7";
    remove.setAttribute("aria-label", "Remove " + place.name + " from favorites");
    remove.addEventListener("click", function () {
      removeFavorite(place);
    });
    wrap.appendChild(chip);
    wrap.appendChild(remove);
    favoriteChips.appendChild(wrap);
  });
  favoritesWrap.hidden = false;
}

async function loadFavorite(place) {
  setLoading(true);
  setStatus("Loading weather for " + place.name + "...", false);
  try {
    const weather = await fetchWeather(place.latitude, place.longitude);
    lastPlace = place;
    lastWeather = weather;
    render();
    setStatus("", false);
    showAirQuality(place.latitude, place.longitude);
  } catch (error) {
    setStatus("Could not load the weather. Check your internet connection and try again.", true);
  } finally {
    setLoading(false);
  }
}

async function loadWeather(cityName) {
  const query = cityName.trim();
  if (!query) {
    setStatus("Please type a city name first.", true);
    return;
  }

  setLoading(true);
  setStatus("Loading weather for " + query + "...", false);

  try {
    const place = await findCity(query);
    if (!place) {
      setStatus(
        "City not found. Check the spelling and try again.",
        true
      );
      return;
    }

    const weather = await fetchWeather(place.latitude, place.longitude);
    lastPlace = place;
    lastWeather = weather;
    render();
    setStatus("", false);
    saveRecent(place.name);
    showAirQuality(place.latitude, place.longitude);
  } catch (error) {
    setStatus(
      "Could not load the weather. Check your internet connection and try again.",
      true
    );
  } finally {
    setLoading(false);
  }
}

async function loadWeatherForCoordinates(latitude, longitude) {
  setLoading(true);
  setStatus("Loading weather for your location...", false);

  try {
    const weather = await fetchWeather(latitude, longitude);
    // Open-Meteo search cannot turn coordinates back into a place name,
    // so show the rounded coordinates instead.
    lastPlace = {
      name: "Your location (" + latitude.toFixed(2) + ", " +
        longitude.toFixed(2) + ")",
      country: "",
      latitude: latitude,
      longitude: longitude
    };
    lastWeather = weather;
    render();
    setStatus("", false);
    showAirQuality(latitude, longitude);
  } catch (error) {
    setStatus(
      "Could not load the weather. Check your internet connection and try again.",
      true
    );
  } finally {
    setLoading(false);
  }
}

function useMyLocation() {
  if (!navigator.geolocation) {
    setStatus("Your browser does not support location. Search by city instead.", true);
    return;
  }

  setStatus("Finding your location...", false);
  navigator.geolocation.getCurrentPosition(
    function (position) {
      loadWeatherForCoordinates(
        position.coords.latitude,
        position.coords.longitude
      );
    },
    function (error) {
      if (error.code === error.PERMISSION_DENIED) {
        setStatus(
          "Location permission was denied. Allow location in your browser, or search by city.",
          true
        );
      } else {
        setStatus(
          "Could not find your location. Search by city instead.",
          true
        );
      }
    },
    { timeout: 10000 }
  );
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  loadWeather(input.value);
});

locationButton.addEventListener("click", useMyLocation);
favoriteButton.addEventListener("click", toggleFavorite);
copySummaryButton.addEventListener("click", copySummary);
clearRecentButton.addEventListener("click", function () {
  localStorage.removeItem(RECENT_KEY);
  showRecent();
});
unitCelsiusButton.addEventListener("click", function () {
  setUnit("C");
});
unitFahrenheitButton.addEventListener("click", function () {
  setUnit("F");
});

setUnit(unit);
showRecent();
showFavorites();
loadWeather(DEFAULT_CITY);
