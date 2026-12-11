"""Loads the OpenWeatherMap API key from the local .env file."""
import os
from pathlib import Path
from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_PATH)
API_KEY = os.getenv("OPENWEATHER_API_KEY", "").strip()
REQUEST_TIMEOUT = 10
