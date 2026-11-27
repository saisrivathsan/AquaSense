# 🔑 AquaSense API Keys & Setup Guide

> **Important Note:** API keys are tied to individual developer accounts and billing setups. As an AI assistant, I cannot register an account or access personal credentials for you. However, **Google provides a $200 monthly free credit** and **AquaSense has built-in smart vector simulation**, meaning the app is **100% operational immediately** even before you add any keys!

---

## 1. Google Maps Platform (Core Map & Topography)

Google provides **$200 in free credit every month** (automatically renewed). For hackathons, prototypes, and college submissions, this gives thousands of map interactions for $0.

### APIs to Enable in Google Cloud Console:
1. **Maps JavaScript API** — Interactive map rendering, marker clustering, and severity heatmap.
2. **Elevation API** — Topographical elevation calculations used for predicting flood accumulation in low-lying zones.
3. **Geocoding API** — Reverse-geocodes GPS coordinates (`latitude, longitude`) into street and administrative ward addresses.
4. **Directions API** — Calculates dynamic emergency evacuation routes avoiding flooded segments.

### Step-by-Step Instructions (Takes ~3 minutes):
1. Navigate to the [Google Cloud Console - Maps Overview](https://console.cloud.google.com/google/maps-apis/overview).
2. Create a new project (e.g. `AquaSense-SIH1291`).
3. Under **APIs & Services > Credentials**, click **Create Credentials > API key**.
4. Go to **Enabled APIs & Services**, click **+ ENABLE APIS AND SERVICES**, and enable the 4 APIs above.
5. Copy your key and paste it into `frontend/.env.local`:
   ```env
   NEXT_PUBLIC_GMAPS_KEY=AIzaSyYourActualKeyHere
   ```
6. Save the file. The map will immediately switch from the vector simulation to high-resolution Google Maps tiles!

---

## 2. OpenWeatherMap API (Rainfall Intensity)

*Optional: Used by the predictive flood engine to incorporate real-time precipitation rates (`mm/hr`).*

- **Cost:** Free tier includes 1,000 calls per day.
- **Link:** [OpenWeatherMap Sign Up](https://openweathermap.org/api)
- **Configuration:** Add your key to `backend/.env` or the root `.env`:
  ```env
  OPEN_WEATHER_API_KEY=your_openweather_key_here
  ```
- *Note:* When no key is provided, AquaSense automatically uses simulated precipitation data based on monsoon weather patterns.

---

## 3. Computer Vision & AI Models

- **Cost:** 100% Free & Local.
- **No external API key is needed.** The AI validation runs on PyTorch (`MobileNetV3`) and EXIF parsing directly within the Python FastAPI backend (`backend/app/ml/validator.py`).

---

## 🚀 1-Click Startup & Operation

We've packaged the entire platform into instant Windows batch scripts:

### ▶️ To Start Everything:
Double click **`START_AQUASENSE.bat`** in the project root:
```
C:\Users\saisr\.gemini\antigravity\scratch\aquasense\START_AQUASENSE.bat
```
This automatically:
- Configures environment paths.
- Launches the **FastAPI Backend** on `http://localhost:8000`.
- Launches the **Next.js Frontend** on `http://localhost:3000`.
- Opens `http://localhost:3000/dashboard` in your browser.

### ⏹️ To Stop Everything:
Double click **`STOP_AQUASENSE.bat`** to cleanly kill background server processes.