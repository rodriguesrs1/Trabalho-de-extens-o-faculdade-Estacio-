import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, User, Plus } from 'lucide-react';
import ApiService from '../services/api';

export default function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAppointments();
      setAppointments(data);
    } catch (err) {
      setError('Erro ao carregar agendamentos: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status) => {
    switch (status) {
      case 'pending':
        return { label: 'Pendente', color: 'var(--brand-highlight)' };
      case 'confirmed':
        return { label: 'Confirmado', color: 'var(--brand-secondary)' };
      case 'delivered':
        return { label: 'Entregue', color: 'var(--brand-primary)' };
      case 'completed':
        return { label: 'Concluído', color: 'var(--brand-secondary)' };
      case 'cancelled':
        return { label: 'Cancelado', color: 'var(--brand-alert)' };
      default:
        return { label: status, color: 'var(--brand-neutral)' };
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="p-6 space-y-6 bg-gray-50 min-h-screen pb-20">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando agendamentos...</div>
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
          Agendamentos
        </h1>
      </div>

      {/* Lista de Agendamentos */}
      <div className="space-y-4">
        {appointments.map((appointment) => {
          const statusInfo = getStatusInfo(appointment.status);
          
          return (
            <Card key={appointment.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{appointment.event_name}</h3>
                      <p className="text-sm text-gray-600">{appointment.event_type}</p>
                    </div>
                    <Badge 
                      variant="outline"
                      style={{ 
                        borderColor: statusInfo.color,
                        color: statusInfo.color 
                      }}
                    >
                      {statusInfo.label}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User className="h-4 w-4" />
                      <span>{appointment.client_name}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="h-4 w-4" />
                      <span>{formatDate(appointment.event_date)}</span>
                      <Clock className="h-4 w-4 ml-2" />
                      <span>{formatTime(appointment.event_date)}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin className="h-4 w-4" />
                      <span className="truncate">{appointment.delivery_address}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <span className="text-sm font-medium">
                      Total: R$ {appointment.total_amount?.toFixed(2) || '0.00'}
                    </span>
                    <div className="text-xs text-gray-500">
                      Entrega: {formatDate(appointment.delivery_date)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {appointments.length === 0 && (
        <div className="text-center py-8">
          <Calendar className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500 text-lg mb-2">Nenhum agendamento encontrado</p>
          <p className="text-gray-400 text-sm">Clique no botão + para criar seu primeiro agendamento</p>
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

