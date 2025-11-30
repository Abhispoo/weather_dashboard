// ---------------------------------------------------
// Weather Dashboard - Vanilla JS
// Uses OpenWeatherMap Current Weather + 5-Day Forecast
// ---------------------------------------------------

// TODO: REPLACE THIS WITH YOUR OWN API KEY FROM OPENWEATHERMAP
const API_KEY = "32ba4f6ef569485ab4b834bd14f545e0";

// Base URLs for OpenWeatherMap endpoints
const CURRENT_WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
const FORECAST_URL = "https://api.openweathermap.org/data/2.5/forecast";

// Key used to store recent cities in localStorage
const RECENT_STORAGE_KEY = "voc_weather_recent_cities";

// Grab DOM elements
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const errorMessage = document.getElementById("error-message");
const currentWeatherSection = document.getElementById("current-weather");
const forecastContainer = document.getElementById("forecast-container");
const recentContainer = document.getElementById("recent-container");
const clearRecentBtn = document.getElementById("clear-recent-btn");

// -----------------------------
// Event Listeners
// -----------------------------

searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (city) {
        fetchWeatherData(city);
    }
});

cityInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        const city = cityInput.value.trim();
        if (city) {
            fetchWeatherData(city);
        }
    }
});

clearRecentBtn.addEventListener("click", () => {
    localStorage.removeItem(RECENT_STORAGE_KEY);
    renderRecentSearches([]);
});

document.addEventListener("DOMContentLoaded", () => {
    const recent = getRecentSearches();
    renderRecentSearches(recent);

    if (recent.length > 0) {
        fetchWeatherData(recent[0]);
    }
});

// -----------------------------
// Fetch Weather Data
// -----------------------------

async function fetchWeatherData(city) {
    showError("");

    // 1) Check API key first
    if (!API_KEY || API_KEY === "YOUR_API_KEY_HERE") {
        showError("Please add your OpenWeatherMap API key in script.js first.");
        return;
    }

    try {
        showLoadingState(city);

        const currentUrl = `${CURRENT_WEATHER_URL}?q=${encodeURIComponent(
            city
        )}&appid=${API_KEY}&units=metric`;
        const forecastUrl = `${FORECAST_URL}?q=${encodeURIComponent(
            city
        )}&appid=${API_KEY}&units=metric`;

        console.log("Current URL:", currentUrl);
        console.log("Forecast URL:", forecastUrl);

        const [currentRes, forecastRes] = await Promise.all([
            fetch(currentUrl),
            fetch(forecastUrl),
        ]);

        // ---------- Current weather error handling ----------
        console.log("Current status:", currentRes.status);

        if (!currentRes.ok) {
            let raw = "";
            try {
                raw = await currentRes.text();
                console.log("Current error body:", raw);
            } catch (e) {
                console.log("Cannot read current error body");
            }

            let apiMsg = "";
            try {
                const json = JSON.parse(raw);
                apiMsg = json.message || "";
            } catch (e) {
                // ignore JSON parse error
            }

            if (currentRes.status === 404) {
                throw new Error("City not found. Please check the spelling.");
            } else if (apiMsg) {
                throw new Error(`Current weather error: ${apiMsg}`);
            } else {
                throw new Error(
                    `Error ${currentRes.status}: Could not fetch current weather data.`
                );
            }
        }

        // ---------- Forecast error handling ----------
        console.log("Forecast status:", forecastRes.status);

        if (!forecastRes.ok) {
            let raw = "";
            try {
                raw = await forecastRes.text();
                console.log("Forecast error body:", raw);
            } catch (e) {
                console.log("Cannot read forecast error body");
            }

            let apiMsg = "";
            try {
                const json = JSON.parse(raw);
                apiMsg = json.message || "";
            } catch (e) {
                // ignore
            }

            if (apiMsg) {
                throw new Error(`Forecast error: ${apiMsg}`);
            } else {
                throw new Error(
                    `Error ${forecastRes.status}: Could not fetch forecast data.`
                );
            }
        }

        const currentData = await currentRes.json();
        const forecastData = await forecastRes.json();

        console.log("Current data:", currentData);
        console.log("Forecast data:", forecastData);

        renderCurrentWeather(currentData);
        renderForecast(forecastData);
        addRecentSearch(currentData.name);
    } catch (error) {
        console.error("Fetch error:", error);
        showError(error.message || "Something went wrong. Please try again.");
        showPlaceholder();
    }
}

// -----------------------------
// UI Rendering - Current Weather
// -----------------------------

function showLoadingState(city) {
    currentWeatherSection.innerHTML = `
        <div class="placeholder">
            <p>Fetching weather for <strong>${escapeHtml(
                city
            )}</strong>...</p>
        </div>
    `;
    forecastContainer.innerHTML = "";
}

function renderCurrentWeather(data) {
    const {
        name: cityName,
        sys: { country },
        main: { temp, feels_like, humidity, pressure },
        weather,
        wind: { speed: windSpeed },
        visibility,
        dt,
    } = data;

    const description = weather[0]?.description || "";
    const icon = weather[0]?.icon || "01d";

    const date = new Date(dt * 1000);
    const options = { weekday: "short", hour: "2-digit", minute: "2-digit" };
    const formattedDate = date.toLocaleString(undefined, options);

    currentWeatherSection.innerHTML = `
        <div class="current-top">
            <div class="current-location">
                <h2>${escapeHtml(cityName)}, ${escapeHtml(country)}</h2>
                <span>${formattedDate}</span>
            </div>
            <div class="current-meta">
                <span>Realtime data</span><br />
                <span>OpenWeatherMap</span>
            </div>
        </div>

        <div class="current-main">
            <div>
                <div class="current-temp">
                    <span class="current-temp-value">${Math.round(
                        temp
                    )}</span>
                    <span class="current-temp-unit">°C</span>
                </div>
                <p class="current-description">${escapeHtml(description)}</p>
            </div>
            <div class="current-icon-wrapper">
                <img
                    src="https://openweathermap.org/img/wn/${icon}@2x.png"
                    alt="Weather icon"
                />
                <p class="feels-like-text">Feels like ${Math.round(
                    feels_like
                )}°C</p>
            </div>
        </div>

        <div class="current-details">
            <div class="detail-item">
                <span class="detail-label">Humidity</span>
                <span class="detail-value">${humidity}%</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Wind Speed</span>
                <span class="detail-value">${windSpeed.toFixed(1)} m/s</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Pressure</span>
                <span class="detail-value">${pressure} hPa</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Visibility</span>
                <span class="detail-value">${
                    visibility ? visibility / 1000 : "N/A"
                } km</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Latitude</span>
                <span class="detail-value">${data.coord.lat.toFixed(2)}°</span>
            </div>
            <div class="detail-item">
                <span class="detail-label">Longitude</span>
                <span class="detail-value">${data.coord.lon.toFixed(
                    2
                )}°</span>
            </div>
        </div>
    `;
}

function showPlaceholder() {
    if (!currentWeatherSection.innerHTML.trim()) {
        currentWeatherSection.innerHTML = `
            <div class="placeholder">
                <p>Search for a city to see its current weather 🌤️</p>
            </div>
        `;
    }
}

// -----------------------------
// UI Rendering - 5 Day Forecast
// -----------------------------

function renderForecast(data) {
    const list = data.list || [];
    if (list.length === 0) {
        forecastContainer.innerHTML = "<p>No forecast data available.</p>";
        return;
    }

    const groupedByDate = {};

    list.forEach((item) => {
        const date = new Date(item.dt * 1000);
        const dateKey = date.toISOString().split("T")[0];

        if (!groupedByDate[dateKey]) {
            groupedByDate[dateKey] = [];
        }
        groupedByDate[dateKey].push(item);
    });

    const dateKeys = Object.keys(groupedByDate).slice(0, 5);

    forecastContainer.innerHTML = "";

    dateKeys.forEach((dateKey) => {
        const entries = groupedByDate[dateKey];

        let minTemp = Infinity;
        let maxTemp = -Infinity;

        entries.forEach((entry) => {
            minTemp = Math.min(minTemp, entry.main.temp_min);
            maxTemp = Math.max(maxTemp, entry.main.temp_max);
        });

        const middayEntry =
            entries.find((entry) =>
                entry.dt_txt.includes("12:00:00")
            ) || entries[Math.floor(entries.length / 2)];

        const description = middayEntry.weather[0].description;
        const icon = middayEntry.weather[0].icon;

        const date = new Date(dateKey);
        const options = { weekday: "short", day: "2-digit", month: "short" };
        const formattedDate = date.toLocaleDateString(undefined, options);

        const card = document.createElement("div");
        card.className = "forecast-card";
        card.innerHTML = `
            <div class="forecast-date">${formattedDate}</div>
            <img
                src="https://openweathermap.org/img/wn/${icon}@2x.png"
                alt="Weather icon"
                class="forecast-icon"
            />
            <div class="forecast-temp">
                <span class="max">${Math.round(maxTemp)}°C</span>
                <span class="min">${Math.round(minTemp)}°C</span>
            </div>
            <div class="forecast-desc">${escapeHtml(description)}</div>
        `;

        forecastContainer.appendChild(card);
    });
}

// -----------------------------
// Recent Searches (localStorage)
// -----------------------------

function getRecentSearches() {
    const stored = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!stored) return [];
    try {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        console.warn("Failed to parse recent searches from localStorage", e);
        return [];
    }
}

function addRecentSearch(cityName) {
    const normalized = cityName.trim();
    if (!normalized) return;

    let recent = getRecentSearches();

    recent = recent.filter(
        (city) => city.toLowerCase() !== normalized.toLowerCase()
    );

    recent.unshift(normalized);

    if (recent.length > 5) {
        recent = recent.slice(0, 5);
    }

    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recent));
    renderRecentSearches(recent);
}

function renderRecentSearches(recent) {
    recentContainer.innerHTML = "";

    if (!recent || recent.length === 0) {
        recentContainer.innerHTML =
            '<span style="font-size:0.8rem; color:rgba(255,255,255,0.6)">No recent cities yet.</span>';
        return;
    }

    recent.forEach((city) => {
        const btn = document.createElement("button");
        btn.className = "recent-btn";
        btn.textContent = city;
        btn.addEventListener("click", () => {
            cityInput.value = city;
            fetchWeatherData(city);
        });
        recentContainer.appendChild(btn);
    });
}

// -----------------------------
// Utility Functions
// -----------------------------

function showError(msg) {
    errorMessage.textContent = msg || "";
}

function escapeHtml(unsafe) {
    if (typeof unsafe !== "string") return "";
    return unsafe
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
