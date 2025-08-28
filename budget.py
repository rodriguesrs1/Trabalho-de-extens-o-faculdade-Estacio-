from flask import Blueprint, jsonify, request
from datetime import datetime, timedelta
from src.models.budget import Budget, BudgetItem, db
from src.models.inventory import InventoryItem
from src.models.client import Client

budget_bp = Blueprint('budget', __name__)

@budget_bp.route('/budgets', methods=['GET'])
def get_budgets():
    """Obter todos os orçamentos"""
    status = request.args.get('status')
    client_id = request.args.get('client_id')
    
    query = Budget.query
    
    if status:
        query = query.filter(Budget.status == status)
    
    if client_id:
        query = query.filter(Budget.client_id == client_id)
    
    budgets = query.order_by(Budget.created_at.desc()).all()
    return jsonify([budget.to_dict() for budget in budgets])

@budget_bp.route('/budgets', methods=['POST'])
def create_budget():
    """Criar novo orçamento"""
    data = request.json
    
    # Verificar se cliente existe
    client = Client.query.get(data['client_id'])
    if not client:
        return jsonify({'error': 'Cliente não encontrado'}), 404
    
    # Calcular data de validade (30 dias por padrão)
    valid_until = datetime.now() + timedelta(days=data.get('valid_days', 30))
    
    budget = Budget(
        client_id=data['client_id'],
        title=data['title'],
        description=data.get('description', ''),
        event_date=datetime.fromisoformat(data['event_date']) if data.get('event_date') else None,
        delivery_address=data.get('delivery_address', ''),
        discount=data.get('discount', 0.0),
        tax=data.get('tax', 0.0),
        valid_until=valid_until,
        notes=data.get('notes', '')
    )
    
    db.session.add(budget)
    db.session.flush()  # Para obter o ID do orçamento
    
    subtotal = 0
    
    # Adicionar itens ao orçamento
    for item_data in data.get('items', []):
        inventory_item = InventoryItem.query.get(item_data['item_id'])
        if not inventory_item:
            return jsonify({'error': f'Item {item_data["item_id"]} não encontrado'}), 404
        
        # Calcular preço total do item
        unit_price = item_data.get('unit_price', inventory_item.rental_price)
        total_price = unit_price * item_data['quantity']
        
        budget_item = BudgetItem(
            budget_id=budget.id,
            item_id=item_data['item_id'],
            quantity=item_data['quantity'],
            unit_price=unit_price,
            total_price=total_price
        )
        
        db.session.add(budget_item)
        subtotal += total_price
    
    # Calcular total final
    budget.subtotal = subtotal
    budget.total_amount = subtotal - budget.discount + budget.tax
    
    db.session.commit()
    
    return jsonify(budget.to_dict()), 201

@budget_bp.route('/budgets/<int:budget_id>', methods=['GET'])
def get_budget(budget_id):
    """Obter orçamento específico"""
    budget = Budget.query.get_or_404(budget_id)
    result = budget.to_dict()
    result['items'] = [item.to_dict() for item in budget.items]
    return jsonify(result)

@budget_bp.route('/budgets/<int:budget_id>', methods=['PUT'])
def update_budget(budget_id):
    """Atualizar orçamento"""
    budget = Budget.query.get_or_404(budget_id)
    data = request.json
    
    budget.title = data.get('title', budget.title)
    budget.description = data.get('description', budget.description)
    budget.delivery_address = data.get('delivery_address', budget.delivery_address)
    budget.discount = data.get('discount', budget.discount)
    budget.tax = data.get('tax', budget.tax)
    budget.notes = data.get('notes', budget.notes)
    
    if 'event_date' in data:
        budget.event_date = datetime.fromisoformat(data['event_date']) if data['event_date'] else None
    
    if 'valid_until' in data:
        budget.valid_until = datetime.fromisoformat(data['valid_until']) if data['valid_until'] else None
    
    if 'status' in data:
        budget.status = data['status']
    
    # Recalcular total se necessário
    if 'discount' in data or 'tax' in data:
        budget.total_amount = budget.subtotal - budget.discount + budget.tax
    
    db.session.commit()
    return jsonify(budget.to_dict())

@budget_bp.route('/budgets/<int:budget_id>', methods=['DELETE'])
def delete_budget(budget_id):
    """Deletar orçamento"""
    budget = Budget.query.get_or_404(budget_id)
    db.session.delete(budget)
    db.session.commit()
    return '', 204

@budget_bp.route('/budgets/<int:budget_id>/approve', methods=['POST'])
def approve_budget(budget_id):
    """Aprovar orçamento"""
    budget = Budget.query.get_or_404(budget_id)
    budget.status = 'approved'
    db.session.commit()
    return jsonify(budget.to_dict())

@budget_bp.route('/budgets/<int:budget_id>/reject', methods=['POST'])
def reject_budget(budget_id):
    """Rejeitar orçamento"""
    budget = Budget.query.get_or_404(budget_id)
    budget.status = 'rejected'
    db.session.commit()
    return jsonify(budget.to_dict())

@budget_bp.route('/budgets/<int:budget_id>/send', methods=['POST'])
def send_budget(budget_id):
    """Marcar orçamento como enviado"""
    budget = Budget.query.get_or_404(budget_id)
    budget.status = 'sent'
    db.session.commit()
    return jsonify(budget.to_dict())

@budget_bp.route('/budgets/<int:budget_id>/convert-to-appointment', methods=['POST'])
def convert_budget_to_appointment(budget_id):
    """Converter orçamento aprovado em agendamento"""
    budget = Budget.query.get_or_404(budget_id)
    
    if budget.status != 'approved':
        return jsonify({'error': 'Apenas orçamentos aprovados podem ser convertidos'}), 400
    
    data = request.json
    
    # Importar aqui para evitar importação circular
    from src.models.appointment import Appointment, AppointmentItem
    from src.models.inventory import InventoryMovement
    
    # Criar agendamento baseado no orçamento
    appointment = Appointment(
        client_id=budget.client_id,
        event_name=budget.title,
        event_type=data.get('event_type', ''),
        event_date=budget.event_date or datetime.fromisoformat(data['event_date']),
        event_end_date=datetime.fromisoformat(data['event_end_date']) if data.get('event_end_date') else None,
        delivery_address=budget.delivery_address or data['delivery_address'],
        delivery_date=datetime.fromisoformat(data['delivery_date']),
        pickup_date=datetime.fromisoformat(data['pickup_date']),
        total_amount=budget.total_amount,
        notes=f'Convertido do orçamento #{budget.id}. {budget.notes}'
    )
    
    db.session.add(appointment)
    db.session.flush()
    
    # Copiar itens do orçamento para o agendamento
    for budget_item in budget.items:
        inventory_item = InventoryItem.query.get(budget_item.item_id)
        
        if inventory_item.available_quantity < budget_item.quantity:
            return jsonify({'error': f'Quantidade insuficiente para {inventory_item.name}'}), 400
        
        appointment_item = AppointmentItem(
            appointment_id=appointment.id,
            item_id=budget_item.item_id,
            quantity=budget_item.quantity,
            unit_price=budget_item.unit_price,
            total_price=budget_item.total_price
        )
        
        db.session.add(appointment_item)
        
        # Reservar itens no estoque
        inventory_item.available_quantity -= budget_item.quantity
        
        # Registrar movimento de estoque
        movement = InventoryMovement(
            item_id=budget_item.item_id,
            movement_type='reserved',
            quantity=budget_item.quantity,
            reference_type='appointment',
            reference_id=appointment.id,
            notes=f'Reservado para agendamento convertido do orçamento #{budget.id}'
        )
        db.session.add(movement)
    
    db.session.commit()
    
    return jsonify({
        'appointment': appointment.to_dict(),
        'message': 'Orçamento convertido em agendamento com sucesso'
    }), 201

