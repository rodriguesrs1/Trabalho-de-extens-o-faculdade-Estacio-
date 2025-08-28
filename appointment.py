from flask import Blueprint, jsonify, request
from datetime import datetime, timedelta
from src.models.appointment import Appointment, AppointmentItem, db
from src.models.inventory import InventoryItem, InventoryMovement
from src.models.client import Client

appointment_bp = Blueprint('appointment', __name__)

@appointment_bp.route('/appointments', methods=['GET'])
def get_appointments():
    """Obter todos os agendamentos"""
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    status = request.args.get('status')
    client_id = request.args.get('client_id')
    
    query = Appointment.query
    
    if start_date:
        query = query.filter(Appointment.event_date >= datetime.fromisoformat(start_date))
    
    if end_date:
        query = query.filter(Appointment.event_date <= datetime.fromisoformat(end_date))
    
    if status:
        query = query.filter(Appointment.status == status)
    
    if client_id:
        query = query.filter(Appointment.client_id == client_id)
    
    appointments = query.order_by(Appointment.event_date).all()
    return jsonify([appointment.to_dict() for appointment in appointments])

@appointment_bp.route('/appointments', methods=['POST'])
def create_appointment():
    """Criar novo agendamento"""
    data = request.json
    
    # Verificar se cliente existe
    client = Client.query.get(data['client_id'])
    if not client:
        return jsonify({'error': 'Cliente não encontrado'}), 404
    
    appointment = Appointment(
        client_id=data['client_id'],
        event_name=data['event_name'],
        event_type=data.get('event_type', ''),
        event_date=datetime.fromisoformat(data['event_date']),
        event_end_date=datetime.fromisoformat(data['event_end_date']) if data.get('event_end_date') else None,
        delivery_address=data['delivery_address'],
        delivery_date=datetime.fromisoformat(data['delivery_date']),
        pickup_date=datetime.fromisoformat(data['pickup_date']),
        notes=data.get('notes', '')
    )
    
    db.session.add(appointment)
    db.session.flush()  # Para obter o ID do agendamento
    
    total_amount = 0
    
    # Adicionar itens ao agendamento
    for item_data in data.get('items', []):
        inventory_item = InventoryItem.query.get(item_data['item_id'])
        if not inventory_item:
            return jsonify({'error': f'Item {item_data["item_id"]} não encontrado'}), 404
        
        if inventory_item.available_quantity < item_data['quantity']:
            return jsonify({'error': f'Quantidade insuficiente para {inventory_item.name}'}), 400
        
        # Calcular preço total do item
        unit_price = item_data.get('unit_price', inventory_item.rental_price)
        total_price = unit_price * item_data['quantity']
        
        appointment_item = AppointmentItem(
            appointment_id=appointment.id,
            item_id=item_data['item_id'],
            quantity=item_data['quantity'],
            unit_price=unit_price,
            total_price=total_price
        )
        
        db.session.add(appointment_item)
        
        # Reservar itens no estoque
        inventory_item.available_quantity -= item_data['quantity']
        
        # Registrar movimento de estoque
        movement = InventoryMovement(
            item_id=item_data['item_id'],
            movement_type='reserved',
            quantity=item_data['quantity'],
            reference_type='appointment',
            reference_id=appointment.id,
            notes=f'Reservado para agendamento: {appointment.event_name}'
        )
        db.session.add(movement)
        
        total_amount += total_price
    
    appointment.total_amount = total_amount
    db.session.commit()
    
    return jsonify(appointment.to_dict()), 201

@appointment_bp.route('/appointments/<int:appointment_id>', methods=['GET'])
def get_appointment(appointment_id):
    """Obter agendamento específico"""
    appointment = Appointment.query.get_or_404(appointment_id)
    result = appointment.to_dict()
    result['items'] = [item.to_dict() for item in appointment.items]
    return jsonify(result)

@appointment_bp.route('/appointments/<int:appointment_id>', methods=['PUT'])
def update_appointment(appointment_id):
    """Atualizar agendamento"""
    appointment = Appointment.query.get_or_404(appointment_id)
    data = request.json
    
    appointment.event_name = data.get('event_name', appointment.event_name)
    appointment.event_type = data.get('event_type', appointment.event_type)
    appointment.delivery_address = data.get('delivery_address', appointment.delivery_address)
    appointment.notes = data.get('notes', appointment.notes)
    
    if 'event_date' in data:
        appointment.event_date = datetime.fromisoformat(data['event_date'])
    
    if 'event_end_date' in data:
        appointment.event_end_date = datetime.fromisoformat(data['event_end_date']) if data['event_end_date'] else None
    
    if 'delivery_date' in data:
        appointment.delivery_date = datetime.fromisoformat(data['delivery_date'])
    
    if 'pickup_date' in data:
        appointment.pickup_date = datetime.fromisoformat(data['pickup_date'])
    
    if 'status' in data:
        appointment.status = data['status']
    
    db.session.commit()
    return jsonify(appointment.to_dict())

@appointment_bp.route('/appointments/<int:appointment_id>', methods=['DELETE'])
def delete_appointment(appointment_id):
    """Deletar agendamento"""
    appointment = Appointment.query.get_or_404(appointment_id)
    
    # Devolver itens ao estoque
    for item in appointment.items:
        inventory_item = InventoryItem.query.get(item.item_id)
        if inventory_item:
            inventory_item.available_quantity += item.quantity
            
            # Registrar movimento de devolução
            movement = InventoryMovement(
                item_id=item.item_id,
                movement_type='returned',
                quantity=item.quantity,
                reference_type='appointment_cancelled',
                reference_id=appointment.id,
                notes=f'Devolvido por cancelamento do agendamento: {appointment.event_name}'
            )
            db.session.add(movement)
    
    db.session.delete(appointment)
    db.session.commit()
    return '', 204

@appointment_bp.route('/appointments/<int:appointment_id>/complete', methods=['POST'])
def complete_appointment(appointment_id):
    """Marcar agendamento como concluído e devolver itens"""
    appointment = Appointment.query.get_or_404(appointment_id)
    
    if appointment.status != 'delivered':
        return jsonify({'error': 'Agendamento deve estar com status "delivered" para ser concluído'}), 400
    
    # Devolver itens ao estoque
    for item in appointment.items:
        inventory_item = InventoryItem.query.get(item.item_id)
        if inventory_item:
            inventory_item.available_quantity += item.quantity
            
            # Registrar movimento de devolução
            movement = InventoryMovement(
                item_id=item.item_id,
                movement_type='returned',
                quantity=item.quantity,
                reference_type='appointment_completed',
                reference_id=appointment.id,
                notes=f'Devolvido após conclusão do agendamento: {appointment.event_name}'
            )
            db.session.add(movement)
    
    appointment.status = 'completed'
    db.session.commit()
    
    return jsonify(appointment.to_dict())

@appointment_bp.route('/appointments/dashboard', methods=['GET'])
def get_dashboard_data():
    """Obter dados para o dashboard"""
    today = datetime.now().date()
    week_start = today - timedelta(days=today.weekday())
    week_end = week_start + timedelta(days=6)
    
    # Agendamentos de hoje
    today_appointments = Appointment.query.filter(
        Appointment.event_date >= datetime.combine(today, datetime.min.time()),
        Appointment.event_date < datetime.combine(today + timedelta(days=1), datetime.min.time())
    ).count()
    
    # Agendamentos desta semana
    week_appointments = Appointment.query.filter(
        Appointment.event_date >= datetime.combine(week_start, datetime.min.time()),
        Appointment.event_date <= datetime.combine(week_end, datetime.max.time())
    ).count()
    
    return jsonify({
        'today_appointments': today_appointments,
        'week_appointments': week_appointments
    })

