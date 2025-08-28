from flask import Blueprint, jsonify, request
from src.models.client import Client, db

client_bp = Blueprint('client', __name__)

@client_bp.route('/clients', methods=['GET'])
def get_clients():
    """Obter todos os clientes"""
    search = request.args.get('search', '')
    
    query = Client.query
    
    if search:
        query = query.filter(
            Client.name.contains(search) | 
            Client.email.contains(search) |
            Client.phone.contains(search)
        )
    
    clients = query.order_by(Client.name).all()
    return jsonify([client.to_dict() for client in clients])

@client_bp.route('/clients', methods=['POST'])
def create_client():
    """Criar novo cliente"""
    data = request.json
    
    # Verificar se email já existe
    existing_client = Client.query.filter_by(email=data['email']).first()
    if existing_client:
        return jsonify({'error': 'Email já cadastrado'}), 400
    
    client = Client(
        name=data['name'],
        email=data['email'],
        phone=data.get('phone', ''),
        address=data.get('address', ''),
        document=data.get('document', ''),
        document_type=data.get('document_type', ''),
        notes=data.get('notes', '')
    )
    
    db.session.add(client)
    db.session.commit()
    
    return jsonify(client.to_dict()), 201

@client_bp.route('/clients/<int:client_id>', methods=['GET'])
def get_client(client_id):
    """Obter cliente específico"""
    client = Client.query.get_or_404(client_id)
    return jsonify(client.to_dict())

@client_bp.route('/clients/<int:client_id>', methods=['PUT'])
def update_client(client_id):
    """Atualizar cliente"""
    client = Client.query.get_or_404(client_id)
    data = request.json
    
    # Verificar se email já existe (exceto para o próprio cliente)
    if 'email' in data and data['email'] != client.email:
        existing_client = Client.query.filter_by(email=data['email']).first()
        if existing_client:
            return jsonify({'error': 'Email já cadastrado'}), 400
    
    client.name = data.get('name', client.name)
    client.email = data.get('email', client.email)
    client.phone = data.get('phone', client.phone)
    client.address = data.get('address', client.address)
    client.document = data.get('document', client.document)
    client.document_type = data.get('document_type', client.document_type)
    client.notes = data.get('notes', client.notes)
    
    db.session.commit()
    return jsonify(client.to_dict())

@client_bp.route('/clients/<int:client_id>', methods=['DELETE'])
def delete_client(client_id):
    """Deletar cliente"""
    client = Client.query.get_or_404(client_id)
    
    # Verificar se cliente tem agendamentos ou orçamentos
    if client.appointments or client.budgets:
        return jsonify({'error': 'Não é possível deletar cliente com agendamentos ou orçamentos'}), 400
    
    db.session.delete(client)
    db.session.commit()
    return '', 204

@client_bp.route('/clients/<int:client_id>/appointments', methods=['GET'])
def get_client_appointments(client_id):
    """Obter agendamentos de um cliente"""
    client = Client.query.get_or_404(client_id)
    return jsonify([appointment.to_dict() for appointment in client.appointments])

@client_bp.route('/clients/<int:client_id>/budgets', methods=['GET'])
def get_client_budgets(client_id):
    """Obter orçamentos de um cliente"""
    client = Client.query.get_or_404(client_id)
    return jsonify([budget.to_dict() for budget in client.budgets])

