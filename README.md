# Skyloom Weather

A responsive weather dashboard built with **HTML, CSS, JavaScript, and a small Python Flask backend**. It uses the OpenWeatherMap API, keeping the API key on the server rather than exposing it in browser JavaScript.

## Features

- Current weather and atmospheric details
- Five-day forecast (daily high/low and rain probability)
- Weather-led animated-feeling colour palettes for clear, cloudy, rainy, snowy, and stormy conditions
- Celsius / Fahrenheit toggle
- Recently searched cities saved in the browser
- Local sunrise and sunset times
- Responsive layout for desktop, tablet, and mobile

## Run it on Windows (VS Code)

1. Open this `skyloom-weather` folder in VS Code.
2. Copy `.env.example` and rename the copy to `.env`.
3. Open `.env` and put your **new** OpenWeatherMap key after `OPENWEATHER_API_KEY=`.
4. In the VS Code terminal, create and activate a virtual environment (use `py`, as on your computer):

   ```powershell
   py -m venv venv
   .\venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, use Command Prompt and run `venv\Scripts\activate.bat`, or continue without activation using `py -m pip` / `py app.py` from the project folder.

5. Install dependencies:

   ```powershell
   py -m pip install -r requirements.txt
   ```

6. Start the app:

   ```powershell
   py app.py
   ```

7. Open **http://127.0.0.1:5000** in your browser.

Keep the terminal open while using the app. Press `Ctrl + C` in the terminal to stop the server.

## Important notes

- Do not share your `.env` file or upload it to GitHub. It is excluded by `.gitignore`.
- Your earlier API key was pasted into a chat. Revoke that exposed key in your OpenWeatherMap account and use a newly generated key in `.env`.
- The five-day forecast uses OpenWeatherMap's 5-day / 3-hour forecast endpoint and groups its entries by local calendar day.
- If the forecast endpoint is not enabled for your API account yet, check your OpenWeatherMap plan/key activation.

## Project structure

```text
skyloom-weather/
├── app.py
├── config.py
├── requirements.txt
├── .env.example
├── .gitignore
├── README.md
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── app.js
```
