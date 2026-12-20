# Weather App

A small weather app built with plain HTML, CSS and JavaScript.
Type a city name and it shows the weather right now, the next 12 hours and a forecast for the next five days.

## Features

- Search weather by city name.
- Use my location button loads weather for where you are.
- Current temperature, feels like temperature, humidity and wind speed.
- Sunrise and sunset times.
- Plain words for the weather condition, like clear sky, rain or thunderstorm.
- The page background tint changes with the condition.
- Today high and low temperature.
- Hourly forecast for the next 12 hours in a scroll row.
- Five day forecast cards with high and low for each day.
- Celsius and Fahrenheit toggle. The choice is remembered.
- Recent searches are saved in the browser and shown as clickable chips.
- Faisalabad loads by default when the page opens.
- Clear message when a city is not found, location is denied or the network fails.
- Works on mobile and desktop.

## How to run

Open `index.html` in any browser. That is all.
An internet connection is needed, because the weather data comes from an online service.
No API key and no setup is needed.

## Tech used

- HTML
- CSS
- Vanilla JavaScript
- Fetch API for loading data
- localStorage for recent searches and the temperature unit
- Browser geolocation for the use my location button

## Data source

Weather data comes from [Open-Meteo](https://open-meteo.com/).
City search uses the Open-Meteo geocoding API.
Forecast data uses the Open-Meteo forecast API.
Both are free and need no key.

## Credit

Inspired by open source JavaScript practice projects. The code in this repository was written from scratch.

## Author

Arham Naeem, Faisalabad, Pakistan.
LinkedIn: https://www.linkedin.com/in/arhammdev
