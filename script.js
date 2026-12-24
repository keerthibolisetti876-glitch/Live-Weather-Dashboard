
const weatherForm = document.getElementById("weatherForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");
const weatherContent = document.getElementById("weatherContent");
const forecastContainer = document.getElementById("forecast");

// Weather condition descriptions and icons
function getWeatherInfo(code) {
    if (code === 0) return { text: "Clear Sky", icon: "☀️" };
    if (code <= 3) return { text: "Partly Cloudy", icon: "⛅" };
    if (code <= 48) return { text: "Foggy", icon: "🌫️" };
    if (code <= 57) return { text: "Drizzle", icon: "🌦️" };
    if (code <= 67) return { text: "Rainy", icon: "🌧️" };
    if (code <= 77) return { text: "Snowy", icon: "❄️" };
    if (code <= 82) return { text: "Rain Showers", icon: "🌦️" };
    if (code <= 86) return { text: "Snow Showers", icon: "🌨️" };
    if (code <= 99) return { text: "Thunderstorm", icon: "⛈️" };

    return { text: "Unknown", icon: "🌤️" };
}

// Display messages
function showMessage(text) {
    message.textContent = text;
}

// Search for city coordinates
async function getCityCoordinates(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please enter a valid city name.");
    }

    return data.results[0];
}

// Fetch weather information
async function getWeather(latitude, longitude) {
    const params = new URLSearchParams({
        latitude,
        longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        forecast_days: "5",
        timezone: "auto"
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params}`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Weather information is currently unavailable.");
    }

    return await response.json();
}

// Display current weather
function displayCurrentWeather(city, weather) {
    const current = weather.current;
    const info = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent =
        `${city.name}, ${city.country}`;

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("weatherIcon").textContent = info.icon;

    document.getElementById("temperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;

    document.getElementById("condition").textContent = info.text;

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("wind").textContent =
        `${current.wind_speed_10m} km/h`;

    document.getElementById("feelsLike").textContent =
        `${Math.round(current.apparent_temperature)}°C`;
}

// Display five-day forecast
function displayForecast(daily) {
    forecastContainer.replaceChildren();

    daily.time.forEach((date, index) => {
        const info = getWeatherInfo(daily.weather_code[index]);

        const card = document.createElement("div");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = new Date(date + "T12:00:00")
            .toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric"
            });

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = info.icon;

        const condition = document.createElement("p");
        condition.textContent = info.text;

        const maxTemp = document.createElement("p");
        maxTemp.textContent =
            `High: ${Math.round(daily.temperature_2m_max[index])}°C`;

        const minTemp = document.createElement("p");
        minTemp.textContent =
            `Low: ${Math.round(daily.temperature_2m_min[index])}°C`;

        card.append(day, icon, condition, maxTemp, minTemp);
        forecastContainer.appendChild(card);
    });
}

// Main weather search function
async function searchWeather(cityName) {
    const city = cityName.trim();

    if (!city) {
        showMessage("Please enter a city name.");
        return;
    }

    if (city.length > 80) {
        showMessage("Please enter a shorter city name.");
        return;
    }

    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";
    weatherContent.classList.add("hidden");
    showMessage("Fetching live weather information...");

    try {
        // Get city details
        const cityData = await getCityCoordinates(city);

        // Get weather details
        const weatherData = await getWeather(
            cityData.latitude,
            cityData.longitude
        );

        // Display results
        displayCurrentWeather(cityData, weatherData);
        displayForecast(weatherData.daily);

        weatherContent.classList.remove("hidden");
        showMessage(`Weather updated for ${cityData.name}.`);

        // Remember the last searched city
        try {
            localStorage.setItem("lastCity", cityData.name);
        } catch (storageError) {
            console.warn("Could not save the last city.");
        }

    } catch (error) {
        weatherContent.classList.add("hidden");
        showMessage(error.message || "Something went wrong. Please try again.");
    } finally {
        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// Search when the form is submitted
weatherForm.addEventListener("submit", function(event) {
    event.preventDefault();
    searchWeather(cityInput.value);
});

// Load previously searched city
window.addEventListener("DOMContentLoaded", function() {
    let lastCity = "";

    try {
        lastCity = localStorage.getItem("lastCity") || "";
    } catch (error) {
        console.warn("Could not read saved city.");
    }

    if (lastCity) {
        cityInput.value = lastCity;
        searchWeather(lastCity);
    }
});
