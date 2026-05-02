from flask import Flask, request, jsonify
from models import SessionLocal, Task
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Для CORS, если нужно

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    db = SessionLocal()
    tasks = db.query(Task).all()
    db.close()
    return jsonify([{
        'id': t.id,
        'title': t.title,
        'description': t.description,
        'completed': t.completed,
        'created_at': t.created_at.isoformat()
    } for t in tasks])

@app.route('/api/tasks', methods=['POST'])
def add_task():
    data = request.get_json()
    title = data.get('title')
    description = data.get('description')
    if not title:
        return jsonify({'error': 'Title is required'}), 400
    db = SessionLocal()
    new_task = Task(title=title, description=description)
    db.add(new_task)
    db.commit()
    task_id = new_task.id
    db.close()
    return jsonify({'id': task_id, 'message': 'Task added'}), 201

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def complete_task(task_id):
    db = SessionLocal()
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        db.close()
        return jsonify({'error': 'Task not found'}), 404
    task.completed = True
    db.commit()
    db.close()
    return jsonify({'message': 'Task completed'})

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    db = SessionLocal()
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        db.close()
        return jsonify({'error': 'Task not found'}), 404
    db.delete(task)
    db.commit()
    db.close()
    return jsonify({'message': 'Task deleted'})

if __name__ == '__main__':
    app.run(debug=True)