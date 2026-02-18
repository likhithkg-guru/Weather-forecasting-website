const API_KEY = "06f41f03a80cc6e3fe563425f6d98076";

let currentCity = "Bengaluru";
let unit = "metric";

let cachedGraphData = null;
let lastGraphCity = "";

// DOM
const searchBtn = document.getElementById("search-btn");
const locationInput = document.getElementById("user-location");
const converterSelect = document.getElementById("converter");

const cityNameEl = document.getElementById("city-name");
const mainTempEl = document.getElementById("main-temp");
const feelsLikeEl = document.getElementById("feels-like");
const descriptionEl = document.getElementById("description");
const mainIconEl = document.getElementById("main-icon");
const humidityEl = document.getElementById("humidity-value");
const windEl = document.getElementById("wind-value");
const sunriseEl = document.getElementById("sunrise-value");
const sunsetEl = document.getElementById("sunset-value");
const cloudsEl = document.getElementById("clouds-value");
const pressureEl = document.getElementById("pressure-value");
const forecastGrid = document.getElementById("forecast-grid");
const currentDateEl = document.getElementById("current-date");
const weatherNotificationEl = document.getElementById("weather-notification");

// Utils
const cToF = c => (c * 9 / 5) + 32;

// ---------------- NOTIFICATION ----------------
function showNotification(message) {
    if (!weatherNotificationEl) return;

    weatherNotificationEl.textContent = message;
    weatherNotificationEl.style.opacity = "1";
    weatherNotificationEl.style.transition = "opacity 0.5s ease";

    clearTimeout(weatherNotificationEl.timer);

    weatherNotificationEl.timer = setTimeout(() => {
        weatherNotificationEl.style.opacity = "0";
    }, 6000);
}

function climateNotification(current) {
    const condition = current.weather[0].main.toLowerCase();
    const temp = current.main.temp;
    const city = current.name;

    let msg = "";

    if (condition.includes("rain")) {
        msg = `🌧️ Rain expected today in ${city}. Carry an umbrella.`;
    } else if (condition.includes("cloud")) {
        msg = `☁️ Cloudy weather today in ${city}.`;
    } else if (condition.includes("clear")) {
        msg = `☀️ Clear and sunny day in ${city}.`;
    } else if (condition.includes("fog") || condition.includes("mist")) {
        msg = `🌫️ Foggy conditions in ${city}. Drive carefully.`;
    } else if (temp <= 15) {
        msg = `❄️ Cold weather today in ${city}. Stay warm.`;
    } else if (temp >= 35) {
        msg = `🔥 Hot weather today in ${city}. Stay hydrated.`;
    } else {
        msg = `🌤️ Pleasant weather today in ${city}.`;
    }

    showNotification(msg);
}

// ---------------- PREMIUM CHART ----------------
let climateChart = null;

function generateClimateGraph(data) {

    const ctx = document.getElementById("climateGraph").getContext("2d");

    if (climateChart) climateChart.destroy();

    climateChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: data.map(d => d.dayName),
            datasets: [{
                label: "Temperature Trend",
                data: data.map(d => d.avgTemp),
                borderColor: "#4facfe",
                borderWidth: 3,
                tension: 0.5,
                pointRadius: 5,
                pointHoverRadius: 8,
                pointBackgroundColor: "#ffffff",
                pointBorderColor: "#4facfe",
                pointBorderWidth: 2,
                fill: true,
                backgroundColor: (context) => {
                    const chart = context.chart;
                    const { ctx, chartArea } = chart;

                    if (!chartArea) return null;

                    const gradient = ctx.createLinearGradient(
                        0,
                        chartArea.top,
                        0,
                        chartArea.bottom
                    );
                    gradient.addColorStop(0, "rgba(79, 172, 254, 0.4)");
                    gradient.addColorStop(1, "rgba(79, 172, 254, 0.05)");

                    return gradient;
                }
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1200,
                easing: "easeInOutQuart"
            },
            interaction: {
                mode: "index",
                intersect: false
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: "#1e1e1e",
                    titleColor: "#ffffff",
                    bodyColor: "#ffffff",
                    padding: 12,
                    cornerRadius: 8,
                    displayColors: false,
                    callbacks: {
                        label: function(context) {
                            return context.parsed.y + "°C";
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: "#555" }
                },
                y: {
                    grid: { color: "rgba(0,0,0,0.05)" },
                    ticks: {
                        color: "#555",
                        callback: value => value + "°"
                    }
                }
            }
        }
    });
}

// Time
function formatTime(ts) {
    return new Date(ts * 1000).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Fetch
async function getWeatherData(city) {
    const current = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${city}&units=metric&appid=${API_KEY}`
    ).then(r => r.json());

    const forecast = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${API_KEY}`
    ).then(r => r.json());

    updateUI(current, forecast);
}

// Update UI
function updateUI(current, forecast) {

    climateNotification(current);

    const isF = unit === "imperial";
    const tempUnit = isF ? "°F" : "°C";

    cityNameEl.textContent = current.name;
    currentDateEl.textContent = new Date().toDateString();

    const temp = isF ? cToF(current.main.temp) : current.main.temp;
    const feels = isF ? cToF(current.main.feels_like) : current.main.feels_like;

    mainTempEl.textContent = Math.round(temp) + tempUnit;
    feelsLikeEl.textContent = `Feels like ${Math.round(feels)}${tempUnit}`;
    descriptionEl.textContent = current.weather[0].description;
    mainIconEl.src = `https://openweathermap.org/img/wn/${current.weather[0].icon}@2x.png`;

    humidityEl.textContent = current.main.humidity + "%";
    windEl.textContent = current.wind.speed + " m/s";
    cloudsEl.textContent = current.clouds.all + "%";
    pressureEl.textContent = current.main.pressure + " hPa";

    sunriseEl.textContent = formatTime(current.sys.sunrise);
    sunsetEl.textContent = formatTime(current.sys.sunset);

    const daily = {};
    forecast.list.forEach(i => {
        const d = new Date(i.dt * 1000).toDateString();
        if (!daily[d]) {
            daily[d] = { min: i.main.temp_min, max: i.main.temp_max };
        } else {
            daily[d].min = Math.min(daily[d].min, i.main.temp_min);
            daily[d].max = Math.max(daily[d].max, i.main.temp_max);
        }
    });

    forecastGrid.innerHTML = "";
    const days = Object.keys(daily).slice(0, 5);

    days.forEach(d => {
        const day = daily[d];
        const name = new Date(d).toLocaleDateString("en-US", { weekday: "long" });

        forecastGrid.innerHTML += `
            <div class="forecast-card">
                <h4>${name}</h4>
                <p>
                  ${Math.round(isF ? cToF(day.max) : day.max)}${tempUnit} /
                  ${Math.round(isF ? cToF(day.min) : day.min)}${tempUnit}
                </p>
            </div>
        `;
    });

    if (current.name !== lastGraphCity) {
        cachedGraphData = [];
        lastGraphCity = current.name;

        days.forEach(d => {
            const day = daily[d];
            const name = new Date(d).toLocaleDateString("en-US", { weekday: "long" });

            cachedGraphData.push({
                dayName: name,
                avgTemp: Math.round((day.max + day.min) / 2)
            });
        });

        let lastTemp = cachedGraphData[cachedGraphData.length - 1].avgTemp;
        for (let i = 1; i <= 5; i++) {
            lastTemp += Math.random() * 1.2 - 0.6;
            cachedGraphData.push({
                dayName: `Day ${5 + i}`,
                avgTemp: Math.round(lastTemp)
            });
        }

        generateClimateGraph(cachedGraphData);
    }
}

// Events
searchBtn.onclick = () => {
    if (locationInput.value.trim()) {
        currentCity = locationInput.value.trim();
        getWeatherData(currentCity);
    }
};

converterSelect.onchange = e => {
    unit = e.target.value;
    getWeatherData(currentCity);
};

window.onload = () => getWeatherData(currentCity);