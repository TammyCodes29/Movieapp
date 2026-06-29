import { useState, useEffect, useRef } from "react"

interface WeatherResponse {
  name: string;
  sys: {
    country: string;
    sunrise: number;
    sunset: number;
  };
  main: {
    temp: number;
    humidity: number;
    feels_like: number;
    pressure: number;
  };
  weather: {
    description: string;
    main: string;
    icon: string;
  }[];
  wind: {
    speed: number;
  };
  visibility: number;
  clouds: {
    all: number;
  };
}

interface CityOption {
  name: string;
  country: string;
  coord: {
    lat: number;
    lon: number;
  };
}

interface WeatherListItem {
  name: string;
  sys: {
    country: string;
  };
  coord: {
    lat: number;
    lon: number;
  };
  main: {
    temp: number;
    humidity: number;
    feels_like: number;
    pressure: number;
  };
  weather: Array<{
    description: string;
    main: string;
  }>;
  wind: {
    speed: number;
  };
  visibility: number;
  clouds: {
    all: number;
  };
}

interface FindWeatherResponse {
  list: WeatherListItem[];
  message?: string;
}

// Weather icon mapping
const getWeatherEmoji = (description: string): string => {
  const desc = description.toLowerCase();
  if (desc.includes("sunny") || desc.includes("clear")) return "☀️";
  if (desc.includes("cloud")) return "☁️";
  if (desc.includes("rain")) return "🌧️";
  if (desc.includes("thunderstorm")) return "⛈️";
  if (desc.includes("snow")) return "❄️";
  if (desc.includes("mist") || desc.includes("fog")) return "🌫️";
  if (desc.includes("drizzle")) return "🌦️";
  return "🌤️";
};

function App() {
  const [city, setCity] = useState("");
  const [weatherData, setWeatherData] = useState<WeatherResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [citySuggestions, setCitySuggestions] = useState<CityOption[]>([]);
  const [suggestionsWeather, setSuggestionsWeather] = useState<{
    [key: string]: WeatherResponse;
  }>({});
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const API_KEY = 'ffab6462ec7a2e489145c4f3124a4add';

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("recentSearches");
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
  }, []);

  // Get user's location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          fetchWeatherByCoords(latitude, longitude);
        },
        (err) => {
          console.log("Geolocation not available:", err);
        }
      );
    }
  }, []);

  // Fetch city suggestions as user types
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (city.trim().length < 2) {
      setCitySuggestions([]);
      setSuggestionsWeather({});
      return;
    }

    debounceTimer.current = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/find?q=${city}&type=like&sort=population&cnt=5&appid=${API_KEY}`
        );
        const data: FindWeatherResponse = await response.json();

        if (data.list && data.list.length > 0) {
          const suggestions = data.list.map((item: WeatherListItem) => ({
            name: item.name,
            country: item.sys.country,
            coord: item.coord,
          }));
          setCitySuggestions(suggestions);

          // Fetch weather for each suggestion
          const weatherMap: { [key: string]: WeatherResponse } = {};
          for (const item of data.list) {
            weatherMap[`${item.name},${item.sys.country}`] = item as unknown as WeatherResponse;
          }
          setSuggestionsWeather(weatherMap);
          setShowSuggestions(true);
        }
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error(String(err));
        console.error("Error fetching suggestions:", error);
      }
    }, 300); // Debounce for 300ms

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [city]);

  const handleSelectCity = async (selectedCity: CityOption) => {
    setCity("");
    setCitySuggestions([]);
    setSuggestionsWeather({});
    setShowSuggestions(false);
    
    // Fetch full weather data for selected city
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${selectedCity.coord.lat}&lon=${selectedCity.coord.lon}&appid=${API_KEY}&units=metric`
      );
      if (!response.ok) throw new Error("Failed to fetch weather");
      const data = await response.json();
      setWeatherData(data);

      // Add to recent searches
      const cityName = `${selectedCity.name}, ${selectedCity.country}`;
      const updated = [
        cityName,
        ...recentSearches.filter((s) => s !== cityName),
      ].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem("recentSearches", JSON.stringify(updated));
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCoords = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`
      );
      if (!response.ok) throw new Error("Failed to fetch weather");
      const data = await response.json();
      setWeatherData(data);
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeather = async (searchCity?: string) => {
    const cityToSearch = searchCity || city;
    if (!cityToSearch) return;

    setLoading(true);
    setError(null);
    setWeatherData(null);

    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${cityToSearch}&appid=${API_KEY}&units=metric`
      );

      if (!response.ok) {
        throw new Error("City not found. Please check your spelling!");
      }

      const data = await response.json();
      setWeatherData(data);

      // Add to recent searches
      const updated = [cityToSearch, ...recentSearches.filter(s => s !== cityToSearch)].slice(0, 5);
      setRecentSearches(updated);
      localStorage.setItem("recentSearches", JSON.stringify(updated));
      
      setCity("");
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      fetchWeather();
    }
  };

  // Get background gradient based on weather
  const getBackgroundGradient = (): string => {
    if (!weatherData) {
      return isDarkMode
        ? "from-gray-900 via-gray-800 to-gray-900"
        : "from-blue-400 via-blue-300 to-purple-400";
    }

    const weatherMain = weatherData.weather[0].main.toLowerCase();
    
    if (weatherMain.includes("rain")) {
      return isDarkMode ? "from-gray-800 to-gray-700" : "from-gray-600 to-blue-500";
    }
    if (weatherMain.includes("cloud")) {
      return isDarkMode ? "from-gray-700 to-gray-600" : "from-gray-400 to-blue-400";
    }
    if (weatherMain.includes("clear") || weatherMain.includes("sunny")) {
      return isDarkMode ? "from-indigo-900 to-purple-800" : "from-yellow-300 via-blue-400 to-purple-500";
    }
    if (weatherMain.includes("thunderstorm")) {
      return isDarkMode ? "from-gray-900 to-gray-800" : "from-purple-600 to-gray-700";
    }
    if (weatherMain.includes("snow")) {
      return isDarkMode ? "from-blue-900 to-gray-700" : "from-blue-200 to-blue-400";
    }

    return isDarkMode
      ? "from-gray-800 to-gray-700"
      : "from-blue-400 via-blue-300 to-purple-400";
  };

  const textColor = isDarkMode ? "text-white" : "text-white";
  const cardBgColor = isDarkMode ? "bg-gray-800 bg-opacity-40" : "bg-white bg-opacity-10";
  const inputBgColor = isDarkMode ? "bg-gray-700" : "bg-white bg-opacity-20";

  return (
    <div className={`min-h-screen bg-gradient-to-br ${getBackgroundGradient()} transition-all duration-1000 flex flex-col items-center justify-center py-8 px-4`}>
      {/* Dark mode toggle */}
      <button
        onClick={() => setIsDarkMode(!isDarkMode)}
        className={`absolute top-6 right-6 px-4 py-2 rounded-full font-semibold transition-all hover:scale-105 ${
          isDarkMode ? "bg-yellow-400 text-gray-900" : "bg-gray-800 bg-opacity-30 text-white"
        }`}
      >
        {isDarkMode ? "☀️ Light" : "🌙 Dark"}
      </button>

      {/* Header */}
      <div className="text-center mb-12">
        <h1 className={`text-5xl md:text-6xl font-bold ${textColor} mb-3 drop-shadow-lg`}>
          🌍 Weather App
        </h1>
        <p className={`text-lg ${textColor} opacity-80`}>
          Get real-time weather information for any city
        </p>
      </div>

      {/* Search Bar */}
      <div className="w-full max-w-md mb-8">
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            placeholder="Search for a city..."
            className={`flex-1 px-6 py-3 rounded-full focus:outline-none focus:ring-2 focus:ring-yellow-300 transition-all backdrop-blur-md ${inputBgColor} ${textColor} placeholder-opacity-60 placeholder-white`}
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyPress={handleKeyPress}
            onFocus={() => city.trim().length >= 2 && setShowSuggestions(true)}
          />
          <button
            onClick={() => fetchWeather()}
            disabled={loading}
            className={`px-8 py-3 rounded-full font-bold transition-all hover:scale-105 disabled:opacity-50 ${
              isDarkMode
                ? "bg-yellow-400 text-gray-900 hover:bg-yellow-300"
                : "bg-white text-blue-600 hover:bg-yellow-100"
            } shadow-lg`}
          >
            {loading ? "⏳" : "🔍"}
          </button>
        </div>

        {/* City Suggestions Dropdown */}
        {showSuggestions && citySuggestions.length > 0 && (
          <div
            className={`mb-4 rounded-2xl overflow-hidden shadow-xl backdrop-blur-md border border-white border-opacity-20 ${
              isDarkMode
                ? "bg-gray-800 bg-opacity-50"
                : "bg-white bg-opacity-20"
            }`}
          >
            <div className="max-h-96 overflow-y-auto">
              {citySuggestions.map((suggestion, idx) => {
                const weatherKey = `${suggestion.name},${suggestion.country}`;
                const weather = suggestionsWeather[weatherKey];

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectCity(suggestion)}
                    className={`w-full p-4 border-b border-white border-opacity-10 transition-all flex items-center justify-between text-left ${
                      isDarkMode
                        ? "hover:bg-gray-700"
                        : "hover:bg-white hover:bg-opacity-30"
                    }`}
                  >
                    <div className="flex-1">
                      <p className={`font-bold ${textColor}`}>
                        {suggestion.name}, {suggestion.country}
                      </p>
                      {weather && (
                        <div className="flex items-center gap-3 mt-2">
                          <span className="text-2xl">
                            {getWeatherEmoji(weather.weather[0].description)}
                          </span>
                          <div>
                            <p className={`${textColor} font-semibold`}>
                              {Math.round(weather.main.temp)}°C
                            </p>
                            <p className={`${textColor} opacity-75 text-sm capitalize`}>
                              {weather.weather[0].description}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                    <span className={`text-2xl ml-4 ${textColor} opacity-75`}>→</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Recent Searches */}
        {recentSearches.length > 0 && !showSuggestions && (
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((search, idx) => (
              <button
                key={idx}
                onClick={() => fetchWeather(search)}
                className={`px-3 py-1 rounded-full text-sm font-semibold transition-all hover:scale-105 backdrop-blur-md ${
                  isDarkMode
                    ? "bg-gray-700 text-white hover:bg-gray-600"
                    : "bg-white bg-opacity-20 text-white hover:bg-opacity-30"
                }`}
              >
                {search}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="w-full max-w-md mb-6 p-4 rounded-xl bg-red-500 bg-opacity-90 backdrop-blur-md text-white font-semibold shadow-lg animate-pulse">
          ❌ {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-white border-opacity-30 border-t-white rounded-full animate-spin"></div>
          <p className={`${textColor} font-semibold`}>Fetching weather data...</p>
        </div>
      )}

      {/* Weather Card */}
      {weatherData && weatherData.weather && (
        <div className={`w-full max-w-2xl ${cardBgColor} backdrop-blur-md p-8 rounded-3xl shadow-2xl border border-white border-opacity-20 transform transition-all animate-fade-in`}>
          {/* Location */}
          <h2 className={`text-4xl font-bold ${textColor} text-center mb-2`}>
            {weatherData.name}, {weatherData.sys.country}
          </h2>
          <p className={`text-center ${textColor} opacity-75 mb-6`}>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>

          {/* Temperature with emoji */}
          <div className="flex items-center justify-center gap-6 mb-8">
            <div className="text-9xl">
              {getWeatherEmoji(weatherData.weather[0].description)}
            </div>
            <div>
              <p className={`text-7xl font-light ${textColor}`}>
                {Math.round(weatherData.main.temp)}°C
              </p>
              <p className={`text-2xl capitalize ${textColor} opacity-80`}>
                {weatherData.weather[0].description}
              </p>
            </div>
          </div>

          {/* Feels Like */}
          <div className="text-center mb-8">
            <p className={`text-lg ${textColor} opacity-75`}>
              Feels like <span className="font-bold">{Math.round(weatherData.main.feels_like)}°C</span>
            </p>
          </div>

          {/* Weather Details Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className={`${isDarkMode ? "bg-gray-700 bg-opacity-50" : "bg-white bg-opacity-20"} rounded-2xl p-4 text-center backdrop-blur-sm`}>
              <p className={`${textColor} opacity-75 text-sm font-semibold mb-2`}>
                💧 Humidity
              </p>
              <p className={`text-3xl font-bold ${textColor}`}>
                {weatherData.main.humidity}%
              </p>
            </div>

            <div className={`${isDarkMode ? "bg-gray-700 bg-opacity-50" : "bg-white bg-opacity-20"} rounded-2xl p-4 text-center backdrop-blur-sm`}>
              <p className={`${textColor} opacity-75 text-sm font-semibold mb-2`}>
                💨 Wind
              </p>
              <p className={`text-3xl font-bold ${textColor}`}>
                {weatherData.wind.speed.toFixed(1)}
              </p>
              <p className={`${textColor} opacity-75 text-xs`}>m/s</p>
            </div>

            <div className={`${isDarkMode ? "bg-gray-700 bg-opacity-50" : "bg-white bg-opacity-20"} rounded-2xl p-4 text-center backdrop-blur-sm`}>
              <p className={`${textColor} opacity-75 text-sm font-semibold mb-2`}>
                ☁️ Clouds
              </p>
              <p className={`text-3xl font-bold ${textColor}`}>
                {weatherData.clouds.all}%
              </p>
            </div>

            <div className={`${isDarkMode ? "bg-gray-700 bg-opacity-50" : "bg-white bg-opacity-20"} rounded-2xl p-4 text-center backdrop-blur-sm`}>
              <p className={`${textColor} opacity-75 text-sm font-semibold mb-2`}>
                🔍 Visibility
              </p>
              <p className={`text-3xl font-bold ${textColor}`}>
                {(weatherData.visibility / 1000).toFixed(1)}
              </p>
              <p className={`${textColor} opacity-75 text-xs`}>km</p>
            </div>
          </div>

          {/* Additional Details */}
          <div className="grid grid-cols-2 gap-4">
            <div className={`${isDarkMode ? "bg-gray-700 bg-opacity-50" : "bg-white bg-opacity-20"} rounded-2xl p-4 backdrop-blur-sm`}>
              <p className={`${textColor} opacity-75 text-sm font-semibold mb-2`}>
                🌡️ Pressure
              </p>
              <p className={`text-2xl font-bold ${textColor}`}>
                {weatherData.main.pressure} hPa
              </p>
            </div>

            <div className={`${isDarkMode ? "bg-gray-700 bg-opacity-50" : "bg-white bg-opacity-20"} rounded-2xl p-4 backdrop-blur-sm`}>
              <p className={`${textColor} opacity-75 text-sm font-semibold mb-2`}>
                🌅 Sunrise/Sunset
              </p>
              <p className={`text-sm font-bold ${textColor}`}>
                {new Date(weatherData.sys.sunrise * 1000).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                /{" "}
                {new Date(weatherData.sys.sunset * 1000).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!weatherData && !loading && !error && (
        <div className="text-center">
          <p className={`text-2xl font-semibold ${textColor} opacity-75`}>
            Search for a city to see the weather 🔍
          </p>
        </div>
      )}
    </div>
  );
}

export default App