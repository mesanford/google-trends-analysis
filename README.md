# Google Trends Analysis Web App

A modern web application that fetches and visualizes Google Trends data for up to 100 keywords, with beautiful interactive charts and automatic daily data refresh.

![Google Trends Analysis](https://img.shields.io/badge/Status-Ready-success)
![Python](https://img.shields.io/badge/Python-3.8+-blue)
![Flask](https://img.shields.io/badge/Flask-3.0.0-green)

## Features

- 📊 **Multi-Keyword Analysis**: Track up to 100 keywords simultaneously
- 🇺🇸 **US Market Focus**: Data specifically for the United States region
- 📅 **Flexible Time Ranges**: Choose between 30 or 90-day analysis periods
- 🔄 **Auto-Refresh**: Data automatically refreshes every 24 hours
- 💾 **Data Persistence**: Results saved locally for offline viewing
- 🎨 **Premium UI**: Modern dark mode design with glassmorphism effects
- 📱 **Responsive**: Works beautifully on desktop, tablet, and mobile

## Quick Links

- 📖 [Local Development Setup](#installation)
- 🚀 [Production Deployment](DEPLOYMENT.md)
- 🔧 [Troubleshooting](#troubleshooting)

## Prerequisites

- Python 3.8 or higher
- pip (Python package manager)
- Modern web browser (Chrome, Firefox, Safari, Edge)

## Installation

1. **Clone or navigate to the project directory**:
   ```bash
   cd /Users/marcussanford/Documents/VSCode/google-trends-analysis
   ```

2. **Create a virtual environment** (recommended):
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On macOS/Linux
   ```

3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

## Usage

### Starting the Backend Server

1. **Activate your virtual environment** (if not already activated):
   ```bash
   source venv/bin/activate
   ```

2. **Run the Flask server**:
   ```bash
   python3 app.py
   ```

   You should see:
   ```
   Starting Google Trends API server...
   Server running on http://localhost:5000
   NOTE: Use /api/trends/demo for mock data if Google Trends is rate-limiting
   ```

3. **Keep this terminal window open** - the server needs to run continuously.

### Using the Web Interface

> [!IMPORTANT]
> To avoid CORS issues, serve the frontend files using a local web server instead of opening `index.html` directly.

**Option 1: Using Python's built-in server (Recommended)**

In a **new terminal window**, run:
```bash
cd /Users/marcussanford/Documents/VSCode/google-trends-analysis
python3 -m http.server 8000
```

Then open your browser to: **http://localhost:8000**

**Option 2: Opening the file directly**

You can open `index.html` directly in your browser, but you'll need to modify `script.js` to use `127.0.0.1` instead of `localhost` for the API URL.

### Using the Application

1. **Add keywords**:
   - Type a keyword in the input field
   - Click "Add Keyword" or press Enter
   - Repeat for up to 100 keywords

2. **Configure settings**:
   - Select time range (30 or 90 days)
   - Region is automatically set to United States

3. **Fetch data**:
   - Click "Fetch Trends Data"
   - Wait for the data to load (may take a moment for many keywords)
   - View the interactive chart

4. **Auto-refresh**:
   - Data automatically refreshes every 24 hours
   - Last update time is displayed at the top

### Using Demo Data

> [!NOTE]
> Google Trends may rate-limit requests during testing. The app includes a demo endpoint with mock data.

To use demo data, the frontend is currently configured to use `/api/trends/demo`. To switch to real data:

1. Edit `script.js` line 2:
   ```javascript
   const API_URL = 'http://localhost:5000/api/trends';  // Real data
   ```

2. Refresh the page

2. **Add keywords**:
   - Type a keyword in the input field
   - Click "Add Keyword" or press Enter
   - Repeat for up to 100 keywords

3. **Configure settings**:
   - Select time range (30 or 90 days)
   - Region is automatically set to United States

4. **Fetch data**:
   - Click "Fetch Trends Data"
   - Wait for the data to load (may take a moment for many keywords)
   - View the interactive chart

5. **Auto-refresh**:
   - Data automatically refreshes every 24 hours
   - Last update time is displayed at the top

## API Endpoints

### `POST /api/trends`

Fetch Google Trends data for specified keywords.

**Request Body**:
```json
{
  "keywords": ["python", "javascript", "typescript"],
  "timeframe": 30
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "python": {
      "dates": ["2026-01-01", "2026-01-02", ...],
      "values": [75, 80, 78, ...]
    },
    "javascript": {
      "dates": ["2026-01-01", "2026-01-02", ...],
      "values": [65, 70, 68, ...]
    }
  },
  "timeframe": 30,
  "region": "US",
  "fetched_at": "2026-01-14T13:00:00"
}
```

### `GET /api/health`

Health check endpoint.

**Response**:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-14T13:00:00"
}
```

## How It Works

1. **Backend (Python + Flask)**:
   - Uses the `pytrends` library to fetch Google Trends data
   - Processes keywords in batches of 5 (Google Trends API limitation)
   - Implements rate limiting to avoid being blocked
   - Returns normalized data (0-100 scale)

2. **Frontend (HTML + CSS + JavaScript)**:
   - Modern, responsive UI with dark mode
   - Chart.js for interactive data visualization
   - LocalStorage for data persistence
   - Automatic 24-hour refresh cycle

## Troubleshooting

### Backend Issues

**Problem**: `ModuleNotFoundError: No module named 'flask'`
- **Solution**: Make sure you've activated the virtual environment and installed dependencies:
  ```bash
  source venv/bin/activate
  pip install -r requirements.txt
  ```

**Problem**: Server won't start or port 5000 is in use
- **Solution**: Kill the process using port 5000 or change the port in `app.py`:
  ```python
  app.run(debug=True, port=5001)  # Use a different port
  ```
  Then update `API_URL` in `script.js` to match.

**Problem**: "No data retrieved from Google Trends"
- **Solution**: This can happen due to rate limiting. Wait a few minutes and try again with fewer keywords.

### Frontend Issues

**Problem**: Chart not displaying
- **Solution**: 
  - Make sure the backend server is running
  - Check browser console for errors (F12)
  - Verify the API_URL in `script.js` matches your backend server

**Problem**: CORS errors
- **Solution**: The backend has CORS enabled. If you still see errors, make sure you're accessing the frontend via a proper URL (not `file://`). Use a local server instead.

## Limitations

- **Unofficial API**: Uses the unofficial `pytrends` library, which may break if Google updates their website
- **Rate Limiting**: Google may rate limit requests, especially for large keyword sets
- **Batch Processing**: Keywords are processed in batches of 5, so 100 keywords may take some time
- **Relative Data**: Google Trends provides relative search interest (0-100), not absolute search volumes

## Future Enhancements

- Export data to CSV/Excel
- Compare different time periods
- Regional breakdown within the US
- Email notifications for significant trend changes
- Historical data storage and comparison

## License

This project is provided as-is for educational and personal use.

## Credits

- Built with [Flask](https://flask.palletsprojects.com/)
- Data from [Google Trends](https://trends.google.com/) via [pytrends](https://github.com/GeneralMills/pytrends)
- Charts powered by [Chart.js](https://www.chartjs.org/)
- Fonts from [Google Fonts](https://fonts.google.com/)
