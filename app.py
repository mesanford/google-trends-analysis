from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from pytrends.request import TrendReq
from datetime import datetime, timedelta
import time
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__, static_folder='.', static_url_path='')

# Configure CORS
allowed_origins = os.getenv('ALLOWED_ORIGINS', '*')
if allowed_origins == '*':
    CORS(app)
else:
    origins_list = [origin.strip() for origin in allowed_origins.split(',')]
    CORS(app, origins=origins_list)

# Production configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
app.config['DEBUG'] = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'

# Initialize pytrends
pytrends = TrendReq(hl='en-US', tz=360)

# Serve static files
@app.route('/')
def index():
    """Serve the main application page"""
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files (CSS, JS, etc.)"""
    return send_from_directory('.', path)

@app.route('/api/trends', methods=['POST'])
def get_trends():
    """
    Fetch Google Trends data for specified keywords
    
    Expected JSON body:
    {
        "keywords": ["keyword1", "keyword2", ...],  // up to 100 keywords
        "timeframe": "30"  // days (30 or 90)
    }
    """
    try:
        data = request.get_json()
        keywords = data.get('keywords', [])
        
        # Handle timeframe - accept both int and string
        timeframe_raw = data.get('timeframe', 30)
        try:
            timeframe_days = int(timeframe_raw)
        except (ValueError, TypeError) as e:
            return jsonify({
                'error': f'Invalid timeframe value: {timeframe_raw}. Must be 30 or 90 (integer).'
            }), 400
        
        # Validate inputs
        if not keywords:
            return jsonify({'error': 'No keywords provided'}), 400
        
        if len(keywords) > 100:
            return jsonify({'error': 'Maximum 100 keywords allowed'}), 400
        
        if timeframe_days not in [30, 90]:
            return jsonify({'error': f'Timeframe must be 30 or 90 days, got {timeframe_days}'}), 400
        
        # Calculate date range
        end_date = datetime.now()
        start_date = end_date - timedelta(days=timeframe_days)
        timeframe_str = f'{start_date.strftime("%Y-%m-%d")} {end_date.strftime("%Y-%m-%d")}'
        
        # Google Trends API allows max 5 keywords per request
        # We'll process in batches and combine results
        all_results = {}
        
        # Process keywords in batches of 5
        batch_size = 5
        for i in range(0, len(keywords), batch_size):
            batch = keywords[i:i + batch_size]
            
            try:
                # Build payload for this batch
                pytrends.build_payload(
                    batch,
                    cat=0,
                    timeframe=timeframe_str,
                    geo='US',
                    gprop=''
                )
                
                # Get interest over time
                interest_df = pytrends.interest_over_time()
                
                if not interest_df.empty:
                    # Remove 'isPartial' column if it exists
                    if 'isPartial' in interest_df.columns:
                        interest_df = interest_df.drop(columns=['isPartial'])
                    
                    # Convert to dictionary format
                    for keyword in batch:
                        if keyword in interest_df.columns:
                            all_results[keyword] = {
                                'dates': interest_df.index.strftime('%Y-%m-%d').tolist(),
                                'values': interest_df[keyword].tolist()
                            }
                
                # Rate limiting - wait between batches to avoid being blocked
                if i + batch_size < len(keywords):
                    time.sleep(2)
                    
            except Exception as batch_error:
                error_msg = str(batch_error)
                print(f"Error processing batch {batch}: {error_msg}")
                
                # If it's a rate limit error, return immediately
                if '429' in error_msg or 'rate' in error_msg.lower():
                    return jsonify({
                        'error': 'Google Trends rate limit exceeded. Please wait a few minutes and try again.',
                        'details': error_msg
                    }), 429
                
                # Continue with next batch for other errors
                continue
        
        if not all_results:
            return jsonify({'error': 'No data retrieved from Google Trends'}), 500
        
        return jsonify({
            'success': True,
            'data': all_results,
            'timeframe': timeframe_days,
            'region': 'US',
            'fetched_at': datetime.now().isoformat()
        })
        
    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})

@app.route('/api/trends/demo', methods=['POST'])
def get_trends_demo():
    """
    Demo endpoint with mock data for testing the UI
    Use this when Google Trends is rate-limiting requests
    """
    try:
        data = request.get_json()
        keywords = data.get('keywords', [])
        timeframe_days = int(data.get('timeframe', 30))
        
        if not keywords:
            return jsonify({'error': 'No keywords provided'}), 400
        
        # Generate mock data
        import random
        from datetime import datetime, timedelta
        
        end_date = datetime.now()
        start_date = end_date - timedelta(days=timeframe_days)
        
        # Generate date range
        dates = []
        current_date = start_date
        while current_date <= end_date:
            dates.append(current_date.strftime('%Y-%m-%d'))
            current_date += timedelta(days=1)
        
        # Generate mock trends data for each keyword
        all_results = {}
        for keyword in keywords[:100]:  # Limit to 100 keywords
            # Use keyword hash as seed for consistent data
            # Same keyword will always generate the same data
            seed = hash(keyword) % (2**32)
            rng = random.Random(seed)
            
            # Generate realistic-looking trend data
            base_value = rng.randint(40, 80)
            values = []
            for i in range(len(dates)):
                # Add some variation
                variation = rng.randint(-10, 10)
                value = max(0, min(100, base_value + variation))
                values.append(value)
                # Slowly drift the base value
                if rng.random() > 0.7:
                    base_value = max(30, min(90, base_value + rng.randint(-5, 5)))
            
            all_results[keyword] = {
                'dates': dates,
                'values': values
            }
        
        return jsonify({
            'success': True,
            'data': all_results,
            'timeframe': timeframe_days,
            'region': 'US (DEMO DATA)',
            'fetched_at': datetime.now().isoformat(),
            'demo': True
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5000))
    host = os.getenv('HOST', '0.0.0.0')
    debug = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    
    print("Starting Google Trends API server...")
    print(f"Server running on http://{host}:{port}")
    print("NOTE: Use /api/trends/demo for mock data if Google Trends is rate-limiting")
    
    if debug:
        print("WARNING: Running in DEBUG mode - not suitable for production!")
    
    app.run(host=host, port=port, debug=debug)
