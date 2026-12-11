"""Skyloom Weather — small Flask backend for the browser interface."""
from collections import defaultdict
from datetime import datetime, timezone, timedelta

import requests
from flask import Flask, jsonify, render_template, request

from config import API_KEY, REQUEST_TIMEOUT

app = Flask(__name__)
BASE = "https://api.openweathermap.org/data/2.5"


def api_get(endpoint, **params):
    if not API_KEY or API_KEY == "your_api_key_here":
        raise ValueError("Your OpenWeatherMap API key is missing. Add it to the .env file.")
    params.update({"appid": API_KEY, "units": params.get("units", "metric")})
    try:
        response = requests.get(f"{BASE}/{endpoint}", params=params, timeout=REQUEST_TIMEOUT)
    except requests.RequestException:
        raise ValueError("Could not connect to the weather service. Check your internet connection.")
    if response.status_code == 404:
        raise ValueError("We couldn't find that city. Check the spelling and try again.")
    if response.status_code in (401, 403):
        raise ValueError("The weather service rejected the API key. Check your .env file and key activation.")
    if response.status_code == 429:
        raise ValueError("The weather service is receiving too many requests. Please try again shortly.")
    if not response.ok:
        raise ValueError("The weather service is temporarily unavailable. Please try again.")
    return response.json()


def clock_time(timestamp, timezone_offset):
    local = datetime.fromtimestamp(timestamp, timezone.utc) + timedelta(seconds=timezone_offset)
    return local.strftime("%I:%M %p").lstrip("0")


def build_forecast(items, timezone_offset, units):
    grouped = defaultdict(list)
    for item in items:
        local_date = (datetime.fromtimestamp(item["dt"], timezone.utc) + timedelta(seconds=timezone_offset)).date()
        grouped[local_date].append(item)

    days = []
    for day, entries in sorted(grouped.items())[:5]:
        low = min(entry["main"]["temp_min"] for entry in entries)
        high = max(entry["main"]["temp_max"] for entry in entries)
        representative = min(entries, key=lambda entry: abs((datetime.fromtimestamp(entry["dt"], timezone.utc) + timedelta(seconds=timezone_offset)).hour - 13))
        weather = representative["weather"][0]
        days.append({
            "date": day.isoformat(),
            "day": day.strftime("%a"),
            "date_label": day.strftime("%b %d"),
            "min": round(low),
            "max": round(high),
            "condition": weather["main"],
            "description": weather["description"].title(),
            "icon": weather["icon"],
            "pop": round(max((entry.get("pop", 0) for entry in entries), default=0) * 100),
        })
    return days


@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/weather")
def weather():
    city = request.args.get("city", "").strip()
    units = request.args.get("units", "metric").strip().lower()
    if not city:
        return jsonify({"error": "Type a city name to see its weather."}), 400
    if units not in ("metric", "imperial"):
        units = "metric"
    try:
        current = api_get("weather", q=city, units=units)
        forecast = api_get("forecast", lat=current["coord"]["lat"], lon=current["coord"]["lon"], units=units)
        offset = current.get("timezone", 0)
        weather_now = current["weather"][0]
        speed_unit = "m/s" if units == "metric" else "mph"
        temp_unit = "°C" if units == "metric" else "°F"
        visibility = current.get("visibility", 0) / 1000
        payload = {
            "location": {"city": current["name"], "country": current.get("sys", {}).get("country", "")},
            "current": {
                "temp": round(current["main"]["temp"]),
                "feels_like": round(current["main"]["feels_like"]),
                "min": round(current["main"]["temp_min"]),
                "max": round(current["main"]["temp_max"]),
                "humidity": current["main"]["humidity"],
                "pressure": current["main"]["pressure"],
                "wind": round(current.get("wind", {}).get("speed", 0), 1),
                "visibility": round(visibility, 1),
                "clouds": current.get("clouds", {}).get("all", 0),
                "condition": weather_now["main"],
                "description": weather_now["description"].capitalize(),
                "icon": weather_now["icon"],
                "sunrise": clock_time(current["sys"]["sunrise"], offset),
                "sunset": clock_time(current["sys"]["sunset"], offset),
            },
            "forecast": build_forecast(forecast.get("list", []), offset, units),
            "units": {"temperature": temp_unit, "wind": speed_unit},
            "updated": datetime.now().strftime("%I:%M %p").lstrip("0"),
            "timezone_offset": offset,
        }
        return jsonify(payload)
    except (ValueError, KeyError, TypeError) as error:
        return jsonify({"error": str(error)}), 400


if __name__ == "__main__":
    app.run(debug=True, port=5000)
