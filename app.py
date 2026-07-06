import os
import json
import random
from datetime import datetime
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

# Ensure data directory exists
BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
os.makedirs(DATA_DIR, exist_ok=True)

# Helper functions to read/write JSON files safely
def read_json(filename, default):
    filepath = os.path.join(DATA_DIR, filename)
    if not os.path.exists(filepath):
        # Create empty template if it doesn't exist
        write_json(filename, default)
        return default
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error reading {filename}: {e}")
        return default

def write_json(filename, data):
    filepath = os.path.join(DATA_DIR, filename)
    try:
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return True
    except Exception as e:
        print(f"Error writing {filename}: {e}")
        return False

# Page Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/journal')
def journal():
    return render_template('journal.html')

@app.route('/planner')
def planner():
    return render_template('planner.html')

@app.route('/settings')
def settings():
    return render_template('settings.html')

# API: Quotes
@app.route('/api/quotes', methods=['GET'])
def get_quote():
    data = read_json('quotes.json', {"quotes": []})
    quotes = data.get("quotes", [])
    
    category = request.args.get('category')
    if category and category.lower() != 'all':
        filtered = [q for q in quotes if q.get('category', '').lower() == category.lower()]
        if filtered:
            return jsonify(random.choice(filtered))
            
    if quotes:
        return jsonify(random.choice(quotes))
    return jsonify({
        "text": "Quiet the mind and the soul will speak.",
        "category": "Peace",
        "author": "Ma Jaya Sati Bhagavati"
    })

# API: Journal
@app.route('/api/journal', methods=['GET', 'POST'])
def handle_journal():
    journal_data = read_json('journal.json', [])
    if request.method == 'GET':
        return jsonify(journal_data)
        
    elif request.method == 'POST':
        entry = request.json
        if not entry or 'text' not in entry or 'mood' not in entry:
            return jsonify({"error": "Invalid entries"}), 400
            
        entry_id = str(int(datetime.now().timestamp() * 1000))
        new_entry = {
            "id": entry_id,
            "date": entry.get("date", datetime.now().strftime("%Y-%m-%d")),
            "time": datetime.now().strftime("%H:%M"),
            "mood": entry.get("mood"),
            "text": entry.get("text"),
            "goals": entry.get("goals", "")
        }
        journal_data.append(new_entry)
        write_json('journal.json', journal_data)
        return jsonify(new_entry), 201

@app.route('/api/journal/<entry_id>', methods=['DELETE'])
def delete_journal(entry_id):
    journal_data = read_json('journal.json', [])
    updated = [e for e in journal_data if e.get('id') != entry_id]
    if len(updated) == len(journal_data):
        return jsonify({"error": "Entry not found"}), 404
    write_json('journal.json', updated)
    return jsonify({"success": True})

# API: Tasks (Daily Planner)
@app.route('/api/tasks', methods=['GET', 'POST'])
def handle_tasks():
    tasks_data = read_json('tasks.json', [])
    if request.method == 'GET':
        return jsonify(tasks_data)
        
    elif request.method == 'POST':
        task = request.json
        if not task or 'title' not in task:
            return jsonify({"error": "Title required"}), 400
            
        new_task = {
            "id": str(int(datetime.now().timestamp() * 1000)),
            "title": task.get("title"),
            "priority": task.get("priority", "medium"), # high, medium, low
            "deadline": task.get("deadline", ""),
            "completed": False
        }
        tasks_data.append(new_task)
        write_json('tasks.json', tasks_data)
        return jsonify(new_task), 201

@app.route('/api/tasks/<task_id>', methods=['PUT', 'DELETE'])
def update_delete_task(task_id):
    tasks_data = read_json('tasks.json', [])
    
    if request.method == 'PUT':
        update_data = request.json
        found = False
        for t in tasks_data:
            if t.get('id') == task_id:
                t['completed'] = update_data.get('completed', t.get('completed', False))
                if 'title' in update_data:
                    t['title'] = update_data['title']
                if 'priority' in update_data:
                    t['priority'] = update_data['priority']
                if 'deadline' in update_data:
                    t['deadline'] = update_data['deadline']
                found = True
                break
        if not found:
            return jsonify({"error": "Task not found"}), 404
        write_json('tasks.json', tasks_data)
        return jsonify({"success": True})
        
    elif request.method == 'DELETE':
        updated = [t for t in tasks_data if t.get('id') != task_id]
        if len(updated) == len(tasks_data):
            return jsonify({"error": "Task not found"}), 404
        write_json('tasks.json', updated)
        return jsonify({"success": True})

# API: Sticky Notes
@app.route('/api/notes', methods=['GET', 'POST'])
def handle_notes():
    # Supports GET to retrieve all notes, and POST to update the entire array
    if request.method == 'GET':
        notes_data = read_json('notes.json', [])
        return jsonify(notes_data)
        
    elif request.method == 'POST':
        notes_data = request.json
        if not isinstance(notes_data, list):
            return jsonify({"error": "Invalid format, must be array of notes"}), 400
        write_json('notes.json', notes_data)
        return jsonify({"success": True})

# API: Statistics (Pomodoro & Hydration)
@app.route('/api/stats', methods=['GET', 'POST'])
def handle_stats():
    today = datetime.now().strftime("%Y-%m-%d")
    default_stats = {
        "focus_sessions_today": 0,
        "focus_time_today": 0,       # in minutes
        "break_time_today": 0,       # in minutes
        "longest_session": 0,        # in minutes
        "weekly_sessions": {
            "Monday": 0, "Tuesday": 0, "Wednesday": 0, "Thursday": 0, "Friday": 0, "Saturday": 0, "Sunday": 0
        },
        "hydration_today": 0,        # glasses consumed
        "hydration_goal": 8,
        "last_updated": today
    }
    
    stats_data = read_json('stats.json', default_stats)
    
    # Reset daily stats if it is a new day
    if stats_data.get("last_updated") != today:
        stats_data["focus_sessions_today"] = 0
        stats_data["focus_time_today"] = 0
        stats_data["break_time_today"] = 0
        stats_data["hydration_today"] = 0
        stats_data["last_updated"] = today
        write_json('stats.json', stats_data)
        
    if request.method == 'GET':
        return jsonify(stats_data)
        
    elif request.method == 'POST':
        update = request.json
        if not update:
            return jsonify({"error": "Invalid update"}), 400
            
        if "focus_session" in update:
            duration = int(update.get("duration", 25))
            stats_data["focus_sessions_today"] += 1
            stats_data["focus_time_today"] += duration
            if duration > stats_data["longest_session"]:
                stats_data["longest_session"] = duration
                
            # Add to weekly day stats
            current_day = datetime.now().strftime("%A")
            if current_day in stats_data["weekly_sessions"]:
                stats_data["weekly_sessions"][current_day] += duration
            else:
                stats_data["weekly_sessions"][current_day] = duration
                
        if "break_session" in update:
            duration = int(update.get("duration", 5))
            stats_data["break_time_today"] += duration
            
        if "hydration" in update:
            change = int(update.get("hydration", 1)) # Can be positive or negative
            stats_data["hydration_today"] = max(0, stats_data["hydration_today"] + change)
            
        if "hydration_goal" in update:
            stats_data["hydration_goal"] = max(1, int(update.get("hydration_goal", 8)))
            
        write_json('stats.json', stats_data)
        return jsonify(stats_data)

# API: Settings
@app.route('/api/settings', methods=['GET', 'POST'])
def handle_settings():
    default_settings = {
        "theme": "light", # light, dark, auto
        "accent": "lavender", # lavender, pastel-pink, baby-blue, sage-green, cream
        "animation_speed": "normal", # slow, normal, fast, off
        "rain_intensity": "medium", # light, medium, heavy
        "music_volume": 50,
        "ambient_volumes": {
            "rain": 0, "thunder": 0, "wind": 0, "forest": 0, 
            "birds": 0, "ocean": 0, "fireplace": 0, "coffeeshop": 0,
            "typing": 0, "fan": 0
        }
    }
    
    settings_data = read_json('settings.json', default_settings)
    
    if request.method == 'GET':
        return jsonify(settings_data)
        
    elif request.method == 'POST':
        update = request.json
        if not update:
            return jsonify({"error": "Invalid body"}), 400
            
        for key in default_settings.keys():
            if key in update:
                if key == "ambient_volumes" and isinstance(update[key], dict):
                    settings_data[key].update(update[key])
                else:
                    settings_data[key] = update[key]
                    
        write_json('settings.json', settings_data)
        return jsonify(settings_data)

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
