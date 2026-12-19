"use strict";

// Weather App by Arham Naeem.
// Data comes from the free Open-Meteo APIs. No API key is needed.

const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const searchButton = document.getElementById("search-button");
const statusEl = document.getElementById("status");
const recentWrap = document.getElementById("recent");
const recentChips = document.getElementById("recent-chips");
const currentCard = document.getElementById("current");
const forecastWrap = document.getElementById("forecast-wrap");
const forecastEl = document.getElementById("forecast");

const RECENT_KEY = "weather-app-recent-cities";
const MAX_RECENT = 5;
const DEFAULT_CITY = "Faisalabad";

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

function setStatus(message, isError) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", Boolean(isError));
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  searchButton.textContent = isLoading ? "Searching..." : "Search";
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
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
    "&timezone=auto";
  return fetchJson(url);
}

function round(value) {
  return Math.round(value);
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
    round(current.temperature_2m);
  document.getElementById("humidity").textContent =
    round(current.relative_humidity_2m) + "%";
  document.getElementById("wind").textContent =
    round(current.wind_speed_10m) + " km/h";
  document.getElementById("today-high").textContent =
    round(daily.temperature_2m_max[0]) + "°C";
  document.getElementById("today-low").textContent =
    round(daily.temperature_2m_min[0]) + "°C";

  currentCard.hidden = false;
}

function showForecast(weather) {
  const daily = weather.daily;
  forecastEl.innerHTML = "";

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
    highEl.textContent = round(daily.temperature_2m_max[i]) + "°";
    const lowEl = document.createElement("span");
    lowEl.textContent = " / " + round(daily.temperature_2m_min[i]) + "°";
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
    showCurrent(place, weather);
    showForecast(weather);
    setStatus("", false);
    saveRecent(place.name);
  } catch (error) {
    setStatus(
      "Could not load the weather. Check your internet connection and try again.",
      true
    );
  } finally {
    setLoading(false);
  }
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  loadWeather(input.value);
});

showRecent();
loadWeather(DEFAULT_CITY);
