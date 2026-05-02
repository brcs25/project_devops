from flask import Flask, request, jsonify
from models import SessionLocal, Task
from flask_cors import CORS
from datetime import datetime

app = Flask(__name__)
CORS(app)

@app.route('/')
def index():
    return app.send_static_file('index.html')

@app.route('/api/tasks', methods=['GET'])
def get_tasks():
    db = SessionLocal()
    project = request.args.get('project', 'Входящие')
    if project == 'Входящие':
        tasks = db.query(Task).filter(Task.completed == False).all()
    elif project == 'Сегодня':
        from datetime import date
        today = date.today()
        tasks = db.query(Task).filter(
            Task.completed == False,
            Task.due_date >= datetime(today.year, today.month, today.day),
            Task.due_date < datetime(today.year, today.month, today.day, 23, 59, 59)
        ).all()
    elif project == 'Завтра':
        from datetime import date, timedelta
        tomorrow = date.today() + timedelta(days=1)
        tasks = db.query(Task).filter(
            Task.completed == False,
            Task.due_date >= datetime(tomorrow.year, tomorrow.month, tomorrow.day),
            Task.due_date < datetime(tomorrow.year, tomorrow.month, tomorrow.day, 23, 59, 59)
        ).all()
    elif project == 'Завершённые':
        tasks = db.query(Task).filter(Task.completed == True).all()
    else:
        tasks = db.query(Task).filter(Task.project == project).all()
    
    db.close()
    return jsonify([{
        'id': t.id,
        'title': t.title,
        'description': t.description,
        'completed': t.completed,
        'priority': t.priority,
        'due_date': t.due_date.isoformat() if t.due_date else None,
        'project': t.project,
        'created_at': t.created_at.isoformat()
    } for t in tasks])

@app.route('/api/tasks', methods=['POST'])
def add_task():
    data = request.get_json()
    title = data.get('title')
    description = data.get('description', '')
    priority = data.get('priority', 3)
    due_date_str = data.get('due_date')
    project = data.get('project', 'Входящие')
    
    if not title:
        return jsonify({'error': 'Title is required'}), 400
    
    due_date = None
    if due_date_str:
        try:
            due_date = datetime.fromisoformat(due_date_str)
        except:
            pass
    
    db = SessionLocal()
    new_task = Task(
        title=title,
        description=description,
        priority=priority,
        due_date=due_date,
        project=project
    )
    db.add(new_task)
    db.commit()
    task_id = new_task.id
    db.close()
    return jsonify({'id': task_id, 'message': 'Task added'}), 201

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    db = SessionLocal()
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        db.close()
        return jsonify({'error': 'Task not found'}), 404
    
    data = request.get_json()
    if 'title' in data:
        task.title = data['title']
    if 'description' in data:
        task.description = data['description']
    if 'completed' in data:
        task.completed = data['completed']
    if 'priority' in data:
        task.priority = data['priority']
    if 'due_date' in data:
        if data['due_date']:
            task.due_date = datetime.fromisoformat(data['due_date'])
        else:
            task.due_date = None
    if 'project' in data:
        task.project = data['project']
    
    db.commit()
    db.close()
    return jsonify({'message': 'Task updated'})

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