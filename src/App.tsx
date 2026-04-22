import { useState } from "react"

interface WeatherResponse {
  name: string;
  sys: {
    country: string;
  };
  main: {
    temp: number;
    humidity: number;
  };
  weather: {
    description: string;
  }[]; // The [] means this is an array of objects
  wind: {
    speed: number;
  };
}

function App() {
  const [city,setCity]=useState("");

  const [weatherData, setWeatherData] = useState<WeatherResponse | null>(null);

  const [error, setError] = useState<string | null>(null);

  const API_KEY = 'ffab6462ec7a2e489145c4f3124a4add'; 

  const fetchWeather = async () => {
    
    if (!city) return;

    setError(null);
    setWeatherData(null);
    
    try {
     
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric`
      );
      
      if (!response.ok) {
        throw new Error("City not found. Please check your spelling!");
      }

      const data = await response.json();

      console.log("Here is the data from the API:", data);
      
      setWeatherData(data);
    } catch (err: any) {
      console.error("Fetch error:", err.message);
      setError(err.message);
    }
  };
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center py-10">
      <h1 className="text-3xl font-bold text-blue-500 mb-8">
        Weather App
      </h1>

      <div className="flex gap-2 mb-8">
        <input
          type="text"
          placeholder="Enter a city..."
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />
        <button 
          onClick={fetchWeather}
          className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors"
        >
          Search
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {weatherData && weatherData.weather && (
        <div className="bg-white p-8 rounded-xl shadow-lg flex flex-col items-center w-80">
          <h2 className="text-2xl font-bold text-gray-800">
            {weatherData.name}, {weatherData.sys.country}
          </h2>
          
          <p className="text-6xl font-light text-blue-500 my-4">
            {Math.round(weatherData.main.temp)}°C
          </p>
          
          <p className="text-xl capitalize text-gray-600">
            {weatherData.weather[0].description}
          </p>

          <div className="w-full mt-6 pt-6 border-t border-gray-200 flex justify-between text-gray-500">
            <div className="flex flex-col items-center">
              <span className="font-semibold">Humidity</span>
              <span>{weatherData.main.humidity}%</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="font-semibold">Wind</span>
              <span>{weatherData.wind.speed} m/s</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App