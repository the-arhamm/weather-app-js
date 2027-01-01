<div align="center">

# Weather App

A small weather app built with plain HTML, CSS and JavaScript.
Type a city name and it shows the weather right now, the next 12 hours and a forecast for the next five days.

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Open-Meteo](https://img.shields.io/badge/Data-Open--Meteo-0F766E?style=flat-square)](https://open-meteo.com/)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-2E7D32?style=flat-square&logo=githubpages&logoColor=white)](https://the-arhamm.github.io/weather-app-js/)

</div>

## Features

- Search weather by city name.
- Use my location button loads weather for where you are.
- Current temperature, feels like temperature, humidity, wind speed and wind direction in compass words, like NE or SW.
- Sunrise and sunset times.
- Daylight length for today, worked out from the sunrise and sunset times.
- Sunrise and sunset countdown in plain words, like "Sunset in 3 hours 12 minutes". After sunset it counts to tomorrow's sunrise.
- Plain words for the weather condition, like clear sky, rain or thunderstorm.
- The page background tint changes with the condition.
- Today high and low temperature.
- Hourly forecast for the next 12 hours in a scroll row.
- Best hour to go out hint in plain words, picked from the hourly forecast. It favours a dry, clear hour near 21 degrees, and says so plainly when no dry hour is coming.
- Five day forecast cards with high and low for each day.
- One line tomorrow summary above the five day forecast, with the condition in plain words and the high and low.
- Warmest day ahead line above the five day forecast, picked by daytime high.
- Celsius and Fahrenheit toggle. The choice is remembered.
- Recent searches are saved in the browser and shown as clickable chips. A Clear button removes them.
- Save the current city as a favorite. Favorite cities stay as chips, one click loads the weather again, and the small cross removes a favorite.
- Copy summary button copies a one line summary of the current weather, with city, condition, temperature, feels like, humidity and wind, ready to paste anywhere.
- Clothing suggestion in plain words, based on the feels like temperature and today's rain chance. It adds an umbrella note when rain looks likely.
- UV index card for today, with a plain label from Low to Extreme. If that data is not available, the card simply stays hidden.
- Air quality card with European AQI in plain words, from Good to Very poor, plus PM2.5. If that data is not available, the card simply stays hidden.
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
- localStorage for recent searches, favorite cities and the temperature unit
- Browser geolocation for the use my location button

## Data source

Weather data comes from [Open-Meteo](https://open-meteo.com/).
City search uses the Open-Meteo geocoding API.
Forecast data uses the Open-Meteo forecast API.
Air quality data uses the Open-Meteo air quality API.
All are free and need no key.

## Credit

Inspired by open source JavaScript practice projects. The code in this repository was written from scratch.

## Author

Arham Naeem, Faisalabad, Pakistan.
LinkedIn: https://www.linkedin.com/in/arhammdev
