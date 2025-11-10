
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from datetime import datetime


app = Flask(__name__, template_folder='templates', static_folder='static')
# allow cross-origin requests from the frontend during development
CORS(app)

# In-memory storage for logged items (seeded with sample data so the UI shows entries)
log_history = [
    {"type": "exercise", "value": "Running - 30 minutes", "timestamp": datetime.now().strftime('%Y-%m-%d %H:%M:%S')},
    {"type": "meal", "value": "Breakfast (450 cal)", "timestamp": datetime.now().strftime('%Y-%m-%d %H:%M:%S')},
    {"type": "bmi", "value": "BMI: 22.5", "timestamp": datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
]

@app.route('/')
def index():
    # Render the main HTML page
    return render_template('index.html')

@app.route('/log', methods=['POST'])
def log_data():
    data = request.json
    exercise = data.get('exercise')
    meal = data.get('meal')
    calories = data.get('calories')
    weight = data.get('weight')
    height = data.get('height')

    timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')

    if exercise:
        log_history.append({'type': 'exercise', 'value': exercise, 'timestamp': timestamp})

    if meal and calories:
        log_history.append({'type': 'meal', 'value': f'{meal} ({calories} cal)', 'timestamp': timestamp})

    if weight and height:
        try:
            bmi = round(float(weight) / ((float(height) / 100) ** 2), 2)
            log_history.append({'type': 'bmi', 'value': f'BMI: {bmi}', 'timestamp': timestamp})
        except ValueError:
            return jsonify({'error': 'Invalid weight or height'}), 400

    return jsonify({'message': 'All data logged successfully!', 'log_history': log_history}), 200

@app.route('/logs', methods=['GET'])
def get_logs():
    return jsonify({'log_history': log_history}), 200

if __name__ == '__main__':
    # bind to all interfaces so it's reachable from the browser and other tools
    app.run(host='0.0.0.0', port=5000, debug=True)