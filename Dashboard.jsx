import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Package, AlertTriangle, MessageSquare, Plus, Eye } from 'lucide-react';
import ApiService from '../services/api';

export default function Dashboard({ onNavigate }) {
  const [dashboardData, setDashboardData] = useState({
    today_appointments: 0,
    week_appointments: 0
  });
  const [lowStockCount, setLowStockCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Carregar dados do dashboard
      const dashData = await ApiService.getDashboardData();
      setDashboardData(dashData);
      
      // Carregar itens com estoque baixo
      const lowStockItems = await ApiService.getLowStockItems();
      setLowStockCount(lowStockItems.length);
      
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const newMessages = 3;
  const newBudgets = 1;

  if (loading) {
    return (
      <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando dashboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold" style={{ color: 'var(--brand-primary)' }}>
          Dashboard
        </h1>
      </div>

      {/* Resumo de Agendamentos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" style={{ color: 'var(--brand-secondary)' }} />
            Agendamentos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: 'var(--brand-primary)' }}>
                {dashboardData.today_appointments}
              </div>
              <div className="text-sm text-gray-600">Hoje</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold" style={{ color: 'var(--brand-primary)' }}>
                {dashboardData.week_appointments}
              </div>
              <div className="text-sm text-gray-600">Esta Semana</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alertas de Estoque */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" style={{ color: 'var(--brand-alert)' }} />
            Estoque Baixo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <Badge variant="destructive">{lowStockCount}</Badge>
            <span className="text-sm text-gray-600">produtos com estoque baixo</span>
          </div>
        </CardContent>
      </Card>

      {/* Notificações */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" style={{ color: 'var(--brand-primary)' }} />
            Notificações
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--brand-secondary)' }}></div>
            <span className="text-sm">{newMessages} novas mensagens</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--brand-secondary)' }}></div>
            <span className="text-sm">{newBudgets} novo orçamento</span>
          </div>
        </CardContent>
      </Card>

      {/* Atalhos */}
      <div className="grid grid-cols-2 gap-4">
        <Button 
          onClick={() => onNavigate('appointments')}
          className="h-20 flex flex-col items-center gap-2"
          style={{ backgroundColor: 'var(--brand-secondary)' }}
        >
          <Plus className="h-6 w-6" />
          <span className="text-sm">Adicionar Agendamento</span>
        </Button>
        <Button 
          onClick={() => onNavigate('stock')}
          variant="outline"
          className="h-20 flex flex-col items-center gap-2"
          style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
        >
          <Eye className="h-6 w-6" />
          <span className="text-sm">Ver Estoque</span>
        </Button>
      </div>
    </div>
  );
}

