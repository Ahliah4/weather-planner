import { useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const API_KEY = "4ab3f855c15340867e51615ad2751d1d";

async function fetchWeather(city) {
  const res = await fetch(
    `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`
  );
  if (!res.ok) throw new Error("City not found");
  return res.json();
}

function processForecast(data) {
  const dailyTemps = {};
  const dailyRain = {};
  data.list.forEach((item) => {
    const date = item.dt_txt.split(" ")[0];
    if (!dailyTemps[date]) { dailyTemps[date] = []; dailyRain[date] = []; }
    dailyTemps[date].push(item.main.temp);
    dailyRain[date].push((item.pop || 0) * 100);
  });
  const days = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  return Object.keys(dailyTemps).slice(0, 7).map((date) => {
    const temps = dailyTemps[date];
    const rains = dailyRain[date];
    const avgTemp = Math.round(temps.reduce((a, b) => a + b, 0) / temps.length);
    const avgRain = Math.round(rains.reduce((a, b) => a + b, 0) / rains.length);
    return { day: days[new Date(date).getDay()], temp: avgTemp, rain: avgRain };
  });
}

function generateInsight(forecast) {
  const hot = forecast.find((d) => d.temp > 35);
  if (hot) return { type: "warn", text: `Very hot day expected on ${hot.day} (${hot.temp}°C) — stay hydrated!` };
  const cold = forecast.find((d) => d.temp < 5);
  if (cold) return { type: "warn", text: `Very cold day expected on ${cold.day} (${cold.temp}°C) — dress warmly!` };
  const rain = forecast.find((d) => d.rain > 60);
  if (rain) return { type: "info", text: `Rain expected on ${rain.day} (${rain.rain}% chance) — carry an umbrella.` };
  const best = forecast.reduce((a, b) => {
    const score = (d) => (100 - Math.abs(d.temp - 20) * 5) * 0.6 + (100 - d.rain) * 0.4;
    return score(a) > score(b) ? a : b;
  });
  return { type: "good", text: `Best day to go out: ${best.day} (${best.temp}°C, ${best.rain}% rain chance)` };
}

export default function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [insight, setInsight] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    if (!city.trim()) { setError("Please enter a city name."); return; }
    setLoading(true); setError(""); setWeather(null);
    try {
      const data = await fetchWeather(city);
      const fc = processForecast(data);
      setWeather({ city: data.city.name, country: data.city.country, temp: Math.round(data.list[0].main.temp), condition: data.list[0].weather[0].description });
      setForecast(fc);
      setInsight(generateInsight(fc));
    } catch (e) {
      setError(`Could not find "${city}". Please check the city name.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 750, margin: "0 auto", padding: "2rem 1rem", fontFamily: "sans-serif" }}>
      <h1 style={{ fontSize: 24, marginBottom: "1.5rem" }}>Weather Trend Planner</h1>

      {/* Search */}
      <div style={{ display: "flex", gap: 8, marginBottom: "1.5rem" }}>
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Enter city name..."
          style={{ flex: 1, padding: "8px 12px", fontSize: 15, border: "1px solid #ccc", borderRadius: 6 }}
        />
        <button
          onClick={handleSearch}
          disabled={loading}
          style={{ padding: "8px 20px", fontSize: 15, borderRadius: 6, border: "1px solid #ccc", cursor: "pointer", background: "#f5f5f5" }}
        >
          {loading ? "Loading..." : "Search"}
        </button>
      </div>

      {/* Error */}
      {error && <div style={{ color: "red", marginBottom: "1rem", padding: "10px", background: "#fff0f0", borderRadius: 6 }}>{error}</div>}

      {/* Current Weather */}
      {weather && (
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "1rem 1.25rem", marginBottom: "1.25rem", background: "#f9f9f9" }}>
          <div style={{ fontSize: 20, fontWeight: 600 }}>{weather.city}, {weather.country}</div>
          <div style={{ fontSize: 36, fontWeight: 700, margin: "4px 0" }}>{weather.temp}°C</div>
          <div style={{ color: "#666", textTransform: "capitalize" }}>{weather.condition}</div>
        </div>
      )}

      {/* Chart */}
      {forecast.length > 0 && (
        <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "1rem 1.25rem", marginBottom: "1.25rem", background: "#fff" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#888", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 16 }}>Temperature Trend</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={forecast}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="day" tick={{ fontSize: 13 }} />
              <YAxis tickFormatter={(v) => `${v}°C`} tick={{ fontSize: 13 }} />
              <Tooltip formatter={(v) => [`${v}°C`, "Temp"]} />
              <Line type="monotone" dataKey="temp" stroke="#534AB7" strokeWidth={2} dot={{ r: 4, fill: "#534AB7" }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Daily Cards */}
      {forecast.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(85px, 1fr))", gap: 8, marginBottom: "1.25rem" }}>
          {forecast.map((d) => (
            <div key={d.day} style={{ background: "#f5f5f5", borderRadius: 8, padding: "10px 8px", textAlign: "center" }}>
              <div style={{ fontSize: 12, color: "#888", marginBottom: 4 }}>{d.day}</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{d.temp}°C</div>
              <div style={{ fontSize: 11, color: "#5b8def", marginTop: 3 }}>{d.rain}% rain</div>
            </div>
          ))}
        </div>
      )}

      {/* Insight */}
      {insight && (
        <div style={{
          padding: "12px 16px", borderRadius: 8,
          background: insight.type === "good" ? "#eafaf1" : insight.type === "warn" ? "#fff8e1" : "#e8f4fd",
          color: insight.type === "good" ? "#1e7e45" : insight.type === "warn" ? "#856404" : "#1565c0",
        }}>
          <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>Insight</div>
          {insight.text}
        </div>
      )}
    </div>
  );
}