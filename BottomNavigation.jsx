import { Home, Package, Calendar, FileText, Users, MoreHorizontal } from 'lucide-react';

export default function BottomNavigation({ currentPage, onNavigate }) {
  const navItems = [
    { id: 'dashboard', icon: Home, label: 'Início' },
    { id: 'stock', icon: Package, label: 'Estoque' },
    { id: 'appointments', icon: Calendar, label: 'Agendamentos' },
    { id: 'budgets', icon: FileText, label: 'Orçamentos' },
    { id: 'clients', icon: Users, label: 'Clientes' },
    { id: 'more', icon: MoreHorizontal, label: 'Mais' }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
      <div className="flex justify-around items-center max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-colors ${
                isActive ? 'text-white' : 'text-gray-600 hover:text-gray-800'
              }`}
              style={{
                backgroundColor: isActive ? 'var(--brand-secondary)' : 'transparent'
              }}
            >
              <Icon className="h-5 w-5" />
              <span className="text-xs">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

