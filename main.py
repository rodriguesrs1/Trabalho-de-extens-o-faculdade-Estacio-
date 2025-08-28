import os
import sys
# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory
from flask_cors import CORS
from src.models.user import db
from src.models.inventory import InventoryItem, InventoryMovement
from src.models.client import Client
from src.models.appointment import Appointment, AppointmentItem
from src.models.budget import Budget, BudgetItem
from src.routes.user import user_bp
from src.routes.inventory import inventory_bp
from src.routes.client import client_bp
from src.routes.appointment import appointment_bp
from src.routes.budget import budget_bp

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = 'asdf#FGSgvasgf$5$WGT'

# Configurar CORS
CORS(app)

# Registrar blueprints
app.register_blueprint(user_bp, url_prefix='/api')
app.register_blueprint(inventory_bp, url_prefix='/api')
app.register_blueprint(client_bp, url_prefix='/api')
app.register_blueprint(appointment_bp, url_prefix='/api')
app.register_blueprint(budget_bp, url_prefix='/api')

# Configuração do banco de dados
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database', 'app.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)

with app.app_context():
    db.create_all()
    
    # Adicionar dados de exemplo se não existirem
    if InventoryItem.query.count() == 0:
        sample_items = [
            InventoryItem(
                name='Mesa Redonda 1,5m',
                category='Mesas',
                description='Mesa redonda para 8 pessoas',
                total_quantity=30,
                available_quantity=25,
                rental_price=15.00
            ),
            InventoryItem(
                name='Cadeira Plástica Branca',
                category='Cadeiras',
                description='Cadeira plástica resistente',
                total_quantity=200,
                available_quantity=180,
                rental_price=2.50
            ),
            InventoryItem(
                name='Mesa Retangular 2m',
                category='Mesas',
                description='Mesa retangular para 10 pessoas',
                total_quantity=20,
                available_quantity=15,
                rental_price=20.00
            ),
            InventoryItem(
                name='Toalha Branca 1,5m',
                category='Toalhas',
                description='Toalha de mesa branca',
                total_quantity=50,
                available_quantity=5,
                rental_price=8.00
            )
        ]
        
        for item in sample_items:
            db.session.add(item)
        
        # Adicionar cliente de exemplo
        sample_client = Client(
            name='João Silva',
            email='joao@exemplo.com',
            phone='(11) 99999-9999',
            address='Rua das Flores, 123 - São Paulo, SP',
            document='123.456.789-00',
            document_type='cpf'
        )
        db.session.add(sample_client)
        
        db.session.commit()

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
            return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, 'index.html')
        else:
            return "index.html not found", 404


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
