import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, User, Calendar, DollarSign, Plus, Send, Check, X } from 'lucide-react';
import ApiService from '../services/api';

export default function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadBudgets();
  }, []);

  const loadBudgets = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getBudgets();
      setBudgets(data);
    } catch (err) {
      setError('Erro ao carregar orçamentos: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case 'pending':
        return { label: 'Pendente', color: 'var(--brand-highlight)', icon: FileText };
      case 'sent':
        return { label: 'Enviado', color: 'var(--brand-primary)', icon: Send };
      case 'approved':
        return { label: 'Aprovado', color: 'var(--brand-secondary)', icon: Check };
      case 'rejected':
        return { label: 'Rejeitado', color: 'var(--brand-alert)', icon: X };
      case 'expired':
        return { label: 'Expirado', color: 'var(--brand-neutral)', icon: X };
      default:
        return { label: status, color: 'var(--brand-neutral)', icon: FileText };
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Não definido';
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const handleStatusChange = async (budgetId, newStatus) => {
    try {
      let response;
      switch (newStatus) {
        case 'sent':
          response = await ApiService.sendBudget(budgetId);
          break;
        case 'approved':
          response = await ApiService.approveBudget(budgetId);
          break;
        case 'rejected':
          response = await ApiService.rejectBudget(budgetId);
          break;
        default:
          return;
      }
      
      // Atualizar a lista
      setBudgets(budgets.map(budget => 
        budget.id === budgetId ? { ...budget, status: newStatus } : budget
      ));
    } catch (err) {
      setError('Erro ao atualizar status: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6 bg-gray-50 min-h-screen pb-20">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando orçamentos...</div>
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
          Orçamentos
        </h1>
      </div>

      {/* Lista de Orçamentos */}
      <div className="space-y-4">
        {budgets.map((budget) => {
          const statusInfo = getStatusInfo(budget.status);
          const StatusIcon = statusInfo.icon;
          
          return (
            <Card key={budget.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{budget.title}</h3>
                      <p className="text-sm text-gray-600">{budget.description}</p>
                    </div>
                    <Badge 
                      variant="outline"
                      className="flex items-center gap-1"
                      style={{ 
                        borderColor: statusInfo.color,
                        color: statusInfo.color 
                      }}
                    >
                      <StatusIcon className="h-3 w-3" />
                      {statusInfo.label}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User className="h-4 w-4" />
                      <span>{budget.client_name}</span>
                    </div>
                    
                    {budget.event_date && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar className="h-4 w-4" />
                        <span>Evento: {formatDate(budget.event_date)}</span>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <DollarSign className="h-4 w-4" />
                      <span>Válido até: {formatDate(budget.valid_until)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-lg font-bold" style={{ color: 'var(--brand-primary)' }}>
                      R$ {budget.total_amount?.toFixed(2) || '0.00'}
                    </span>
                    
                    {budget.status === 'pending' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(budget.id, 'sent')}
                          className="text-xs"
                        >
                          <Send className="h-3 w-3 mr-1" />
                          Enviar
                        </Button>
                      </div>
                    )}
                    
                    {budget.status === 'sent' && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleStatusChange(budget.id, 'approved')}
                          className="text-xs"
                          style={{ backgroundColor: 'var(--brand-secondary)' }}
                        >
                          <Check className="h-3 w-3 mr-1" />
                          Aprovar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleStatusChange(budget.id, 'rejected')}
                          className="text-xs text-red-600 border-red-600"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Rejeitar
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {budgets.length === 0 && (
        <div className="text-center py-8">
          <FileText className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg mb-2">Nenhum orçamento encontrado</p>
          <p className="text-gray-400 text-sm">Clique no botão + para criar seu primeiro orçamento</p>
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

