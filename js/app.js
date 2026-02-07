// Weather Dashboard App
// Uses OpenWeatherMap API (free tier)

const API_KEY = ''; // Add your OpenWeatherMap API key here
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

const weatherEmojis = {
    '01d': '☀️', '01n': '🌙',
    '02d': '⛅', '02n': '☁️',
    '03d': '☁️', '03n': '☁️',
    '04d': '☁️', '04n': '☁️',
    '09d': '🌧️', '09n': '🌧️',
    '10d': '🌦️', '10n': '🌧️',
    '11d': '⛈️', '11n': '⛈️',
    '13d': '❄️', '13n': '❄️',
    '50d': '🌫️', '50n': '🌫️',
};

class WeatherDashboard {
    constructor() {
        this.init();
    }

    init() {
        document.getElementById('searchBtn').addEventListener('click', () => this.search());
        document.getElementById('cityInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.search();
        });

        document.querySelectorAll('.city-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                document.getElementById('cityInput').value = chip.dataset.city;
                this.search();
            });
        });

        // Load last searched city
        const lastCity = localStorage.getItem('lastCity');
        if (lastCity) {
            document.getElementById('cityInput').value = lastCity;
            this.search();
        }
    }

    async search() {
        const city = document.getElementById('cityInput').value.trim();
        if (!city) return;

        this.showLoading(true);
        this.hideError();

        try {
            // If no API key, use demo data
            if (!API_KEY) {
                await this.loadDemoData(city);
                return;
            }

            const [current, forecast] = await Promise.all([
                fetch(`${BASE_URL}/weather?q=${city}&units=metric&appid=${API_KEY}`).then(r => r.json()),
                fetch(`${BASE_URL}/forecast?q=${city}&units=metric&appid=${API_KEY}`).then(r => r.json()),
            ]);

            if (current.cod !== 200) throw new Error(current.message);

            this.displayCurrent(current);
            this.displayForecast(forecast);
            this.displayHourly(forecast);
            localStorage.setItem('lastCity', city);

            document.getElementById('welcome').style.display = 'none';
            document.getElementById('weatherContent').style.display = 'block';
        } catch (err) {
            this.showError(`❌ ${err.message || 'City not found. Please try again.'}`);
        } finally {
            this.showLoading(false);
        }
    }

    async loadDemoData(city) {
        // Generate realistic demo data when no API key
        const temp = Math.round(15 + Math.random() * 20);
        const conditions = ['Clear', 'Clouds', 'Rain', 'Mist', 'Drizzle'];
        const icons = ['01d', '02d', '03d', '10d', '50d'];
        const idx = Math.floor(Math.random() * conditions.length);

        const demoData = {
            name: city.charAt(0).toUpperCase() + city.slice(1),
            sys: {
                country: 'XX',
                sunrise: Math.floor(Date.now() / 1000) - 21600,
                sunset: Math.floor(Date.now() / 1000) + 21600,
            },
            main: {
                temp,
                feels_like: temp - 2,
                humidity: 40 + Math.floor(Math.random() * 40),
            },
            wind: { speed: 2 + Math.random() * 10 },
            visibility: 8000 + Math.floor(Math.random() * 2000),
            weather: [{ description: conditions[idx].toLowerCase(), icon: icons[idx] }],
        };

        this.displayCurrent(demoData);

        // Generate forecast
        const forecastList = [];
        for (let i = 0; i < 40; i++) {
            const futureDate = new Date(Date.now() + i * 3 * 3600000);
            const fIdx = Math.floor(Math.random() * conditions.length);
            forecastList.push({
                dt: Math.floor(futureDate.getTime() / 1000),
                main: {
                    temp: temp + Math.floor(Math.random() * 10 - 5),
                    temp_min: temp - 3,
                    temp_max: temp + 4,
                },
                weather: [{ description: conditions[fIdx].toLowerCase(), icon: icons[fIdx] }],
            });
        }

        this.displayForecast({ list: forecastList });
        this.displayHourly({ list: forecastList });
        localStorage.setItem('lastCity', city);

        document.getElementById('welcome').style.display = 'none';
        document.getElementById('weatherContent').style.display = 'block';
        this.showLoading(false);
    }

    displayCurrent(data) {
        const icon = data.weather[0].icon;
        document.getElementById('currentIcon').textContent = weatherEmojis[icon] || '🌤️';
        document.getElementById('currentTemp').textContent = `${Math.round(data.main.temp)}°C`;
        document.getElementById('currentDesc').textContent = data.weather[0].description;
        document.getElementById('cityName').textContent = `${data.name}, ${data.sys.country}`;
        document.getElementById('dateTime').textContent = new Date().toLocaleDateString('en-IN', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        document.getElementById('feelsLike').textContent = `${Math.round(data.main.feels_like)}°C`;
        document.getElementById('humidity').textContent = `${data.main.humidity}%`;
        document.getElementById('wind').textContent = `${Math.round(data.wind.speed * 3.6)} km/h`;
        document.getElementById('visibility').textContent = `${(data.visibility / 1000).toFixed(1)} km`;
        document.getElementById('sunrise').textContent = new Date(data.sys.sunrise * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        document.getElementById('sunset').textContent = new Date(data.sys.sunset * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    }

    displayForecast(data) {
        const dailyMap = {};
        data.list.forEach(item => {
            const date = new Date(item.dt * 1000).toLocaleDateString();
            if (!dailyMap[date]) dailyMap[date] = [];
            dailyMap[date].push(item);
        });

        const days = Object.entries(dailyMap).slice(1, 6); // skip today
        const container = document.getElementById('forecastCards');
        container.innerHTML = days.map(([date, items]) => {
            const temps = items.map(i => i.main.temp);
            const maxT = Math.round(Math.max(...temps));
            const minT = Math.round(Math.min(...temps));
            const midItem = items[Math.floor(items.length / 2)];
            const icon = midItem.weather[0].icon;
            const dayName = new Date(midItem.dt * 1000).toLocaleDateString('en-IN', { weekday: 'short' });

            return `
                <div class="forecast-card">
                    <div class="forecast-day">${dayName}</div>
                    <div class="forecast-icon">${weatherEmojis[icon] || '🌤️'}</div>
                    <div class="forecast-temp">${maxT}°</div>
                    <div class="forecast-range">${minT}° / ${maxT}°</div>
                    <div class="forecast-desc">${midItem.weather[0].description}</div>
                </div>
            `;
        }).join('');
    }

    displayHourly(data) {
        const container = document.getElementById('hourlyCards');
        const hours = data.list.slice(0, 8);
        container.innerHTML = hours.map(item => {
            const time = new Date(item.dt * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
            const icon = item.weather[0].icon;
            return `
                <div class="hourly-card">
                    <div class="hourly-time">${time}</div>
                    <div class="hourly-icon">${weatherEmojis[icon] || '🌤️'}</div>
                    <div class="hourly-temp">${Math.round(item.main.temp)}°C</div>
                </div>
            `;
        }).join('');
    }

    showLoading(show) {
        document.getElementById('loading').style.display = show ? 'block' : 'none';
    }

    showError(msg) {
        const el = document.getElementById('error');
        el.textContent = msg;
        el.style.display = 'block';
        document.getElementById('weatherContent').style.display = 'none';
    }

    hideError() {
        document.getElementById('error').style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => new WeatherDashboard());
