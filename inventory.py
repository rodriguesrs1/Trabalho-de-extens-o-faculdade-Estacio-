from flask import Blueprint, jsonify, request
from src.models.inventory import InventoryItem, InventoryMovement, db

inventory_bp = Blueprint('inventory', __name__)

@inventory_bp.route('/inventory', methods=['GET'])
def get_inventory():
    """Obter todos os itens do estoque"""
    search = request.args.get('search', '')
    category = request.args.get('category', '')
    
    query = InventoryItem.query
    
    if search:
        query = query.filter(InventoryItem.name.contains(search))
    
    if category:
        query = query.filter(InventoryItem.category == category)
    
    items = query.all()
    return jsonify([item.to_dict() for item in items])

@inventory_bp.route('/inventory', methods=['POST'])
def create_inventory_item():
    """Criar novo item no estoque"""
    data = request.json
    
    item = InventoryItem(
        name=data['name'],
        category=data['category'],
        description=data.get('description', ''),
        total_quantity=data['total_quantity'],
        available_quantity=data.get('available_quantity', data['total_quantity']),
        rental_price=data['rental_price'],
        image_url=data.get('image_url', '')
    )
    
    db.session.add(item)
    db.session.commit()
    
    # Registrar movimento de entrada
    movement = InventoryMovement(
        item_id=item.id,
        movement_type='in',
        quantity=item.total_quantity,
        reference_type='initial_stock',
        notes='Estoque inicial'
    )
    db.session.add(movement)
    db.session.commit()
    
    return jsonify(item.to_dict()), 201

@inventory_bp.route('/inventory/<int:item_id>', methods=['GET'])
def get_inventory_item(item_id):
    """Obter item específico do estoque"""
    item = InventoryItem.query.get_or_404(item_id)
    return jsonify(item.to_dict())

@inventory_bp.route('/inventory/<int:item_id>', methods=['PUT'])
def update_inventory_item(item_id):
    """Atualizar item do estoque"""
    item = InventoryItem.query.get_or_404(item_id)
    data = request.json
    
    old_total = item.total_quantity
    
    item.name = data.get('name', item.name)
    item.category = data.get('category', item.category)
    item.description = data.get('description', item.description)
    item.total_quantity = data.get('total_quantity', item.total_quantity)
    item.rental_price = data.get('rental_price', item.rental_price)
    item.image_url = data.get('image_url', item.image_url)
    
    # Ajustar quantidade disponível se a quantidade total mudou
    if 'total_quantity' in data and data['total_quantity'] != old_total:
        difference = data['total_quantity'] - old_total
        item.available_quantity += difference
        
        # Registrar movimento
        movement = InventoryMovement(
            item_id=item.id,
            movement_type='in' if difference > 0 else 'out',
            quantity=abs(difference),
            reference_type='adjustment',
            notes=f'Ajuste de estoque: {old_total} -> {data["total_quantity"]}'
        )
        db.session.add(movement)
    
    db.session.commit()
    return jsonify(item.to_dict())

@inventory_bp.route('/inventory/<int:item_id>', methods=['DELETE'])
def delete_inventory_item(item_id):
    """Deletar item do estoque"""
    item = InventoryItem.query.get_or_404(item_id)
    db.session.delete(item)
    db.session.commit()
    return '', 204

@inventory_bp.route('/inventory/<int:item_id>/movements', methods=['GET'])
def get_inventory_movements(item_id):
    """Obter histórico de movimentações de um item"""
    item = InventoryItem.query.get_or_404(item_id)
    movements = InventoryMovement.query.filter_by(item_id=item_id).order_by(InventoryMovement.created_at.desc()).all()
    return jsonify([movement.to_dict() for movement in movements])

@inventory_bp.route('/inventory/low-stock', methods=['GET'])
def get_low_stock_items():
    """Obter itens com estoque baixo"""
    items = InventoryItem.query.all()
    low_stock_items = [item for item in items if item.get_stock_status() == 'low']
    return jsonify([item.to_dict() for item in low_stock_items])

@inventory_bp.route('/inventory/categories', methods=['GET'])
def get_categories():
    """Obter todas as categorias de itens"""
    categories = db.session.query(InventoryItem.category).distinct().all()
    return jsonify([category[0] for category in categories if category[0]])

@inventory_bp.route('/inventory/<int:item_id>/reserve', methods=['POST'])
def reserve_inventory(item_id):
    """Reservar quantidade de um item"""
    item = InventoryItem.query.get_or_404(item_id)
    data = request.json
    quantity = data['quantity']
    
    if item.available_quantity < quantity:
        return jsonify({'error': 'Quantidade insuficiente em estoque'}), 400
    
    item.available_quantity -= quantity
    
    movement = InventoryMovement(
        item_id=item.id,
        movement_type='reserved',
        quantity=quantity,
        reference_type=data.get('reference_type', 'manual'),
        reference_id=data.get('reference_id'),
        notes=data.get('notes', '')
    )
    
    db.session.add(movement)
    db.session.commit()
    
    return jsonify(item.to_dict())

@inventory_bp.route('/inventory/<int:item_id>/return', methods=['POST'])
def return_inventory(item_id):
    """Devolver quantidade de um item"""
    item = InventoryItem.query.get_or_404(item_id)
    data = request.json
    quantity = data['quantity']
    
    item.available_quantity += quantity
    
    movement = InventoryMovement(
        item_id=item.id,
        movement_type='returned',
        quantity=quantity,
        reference_type=data.get('reference_type', 'manual'),
        reference_id=data.get('reference_id'),
        notes=data.get('notes', '')
    )
    
    db.session.add(movement)
    db.session.commit()
    
    return jsonify(item.to_dict())

