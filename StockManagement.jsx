import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, Plus, Package } from 'lucide-react';
import ApiService from '../services/api';

export default function StockManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [stockItems, setStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    try {
      setLoading(true);
      const items = await ApiService.getInventory();
      setStockItems(items);
    } catch (err) {
      setError('Erro ao carregar estoque: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = stockItems.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStockStatusInfo = (status) => {
    switch (status) {
      case 'low':
        return { label: 'Baixo', color: 'var(--brand-alert)' };
      case 'medium':
        return { label: 'Médio', color: 'var(--brand-highlight)' };
      case 'high':
        return { label: 'Alto', color: 'var(--brand-secondary)' };
      default:
        return { label: 'Sem estoque', color: 'var(--brand-alert)' };
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6 bg-gray-50 min-h-screen pb-20">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando estoque...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 space-y-6 bg-gray-50 min-h-screen pb-20">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-red-600">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" style={{ color: 'var(--brand-primary)' }}>
          Gestão de Estoque
        </h1>
      </div>

      {/* Barra de Pesquisa e Filtros */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Pesquisar itens..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" size="icon">
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      {/* Lista de Itens */}
      <div className="space-y-4">
        {filteredItems.map((item) => {
          const stockStatus = getStockStatusInfo(item.stock_status);
          
          return (
            <Card key={item.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                    <Package className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{item.name}</h3>
                    <p className="text-sm text-gray-600">{item.category}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm">Disponível: {item.available_quantity}</span>
                      <Badge 
                        variant="outline"
                        style={{ 
                          borderColor: stockStatus.color,
                          color: stockStatus.color 
                        }}
                      >
                        {stockStatus.label}
                      </Badge>
                    </div>
                    <p className="text-sm font-medium mt-1">
                      R$ {item.rental_price.toFixed(2)}/dia
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredItems.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">Nenhum item encontrado</p>
        </div>
      )}

      {/* Botão Flutuante */}
      <Button
        className="fixed bottom-20 right-6 h-14 w-14 rounded-full shadow-lg"
        style={{ backgroundColor: 'var(--brand-secondary)' }}
      >
        <Plus className="h-6 w-6" />
      </Button>
    </div>
  );
}

