const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      // Se não há conteúdo, retorna null
      if (response.status === 204) {
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Métodos para Estoque
  async getInventory(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/inventory${queryString ? `?${queryString}` : ''}`);
  }

  async createInventoryItem(item) {
    return this.request('/inventory', {
      method: 'POST',
      body: item,
    });
  }

  async updateInventoryItem(id, item) {
    return this.request(`/inventory/${id}`, {
      method: 'PUT',
      body: item,
    });
  }

  async deleteInventoryItem(id) {
    return this.request(`/inventory/${id}`, {
      method: 'DELETE',
    });
  }

  async getInventoryMovements(itemId) {
    return this.request(`/inventory/${itemId}/movements`);
  }

  async getLowStockItems() {
    return this.request('/inventory/low-stock');
  }

  async getInventoryCategories() {
    return this.request('/inventory/categories');
  }

  // Métodos para Clientes
  async getClients(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/clients${queryString ? `?${queryString}` : ''}`);
  }

  async createClient(client) {
    return this.request('/clients', {
      method: 'POST',
      body: client,
    });
  }

  async updateClient(id, client) {
    return this.request(`/clients/${id}`, {
      method: 'PUT',
      body: client,
    });
  }

  async deleteClient(id) {
    return this.request(`/clients/${id}`, {
      method: 'DELETE',
    });
  }

  async getClient(id) {
    return this.request(`/clients/${id}`);
  }

  // Métodos para Agendamentos
  async getAppointments(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/appointments${queryString ? `?${queryString}` : ''}`);
  }

  async createAppointment(appointment) {
    return this.request('/appointments', {
      method: 'POST',
      body: appointment,
    });
  }

  async updateAppointment(id, appointment) {
    return this.request(`/appointments/${id}`, {
      method: 'PUT',
      body: appointment,
    });
  }

  async deleteAppointment(id) {
    return this.request(`/appointments/${id}`, {
      method: 'DELETE',
    });
  }

  async getAppointment(id) {
    return this.request(`/appointments/${id}`);
  }

  async completeAppointment(id) {
    return this.request(`/appointments/${id}/complete`, {
      method: 'POST',
    });
  }

  async getDashboardData() {
    return this.request('/appointments/dashboard');
  }

  // Métodos para Orçamentos
  async getBudgets(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/budgets${queryString ? `?${queryString}` : ''}`);
  }

  async createBudget(budget) {
    return this.request('/budgets', {
      method: 'POST',
      body: budget,
    });
  }

  async updateBudget(id, budget) {
    return this.request(`/budgets/${id}`, {
      method: 'PUT',
      body: budget,
    });
  }

  async deleteBudget(id) {
    return this.request(`/budgets/${id}`, {
      method: 'DELETE',
    });
  }

  async getBudget(id) {
    return this.request(`/budgets/${id}`);
  }

  async approveBudget(id) {
    return this.request(`/budgets/${id}/approve`, {
      method: 'POST',
    });
  }

  async rejectBudget(id) {
    return this.request(`/budgets/${id}/reject`, {
      method: 'POST',
    });
  }

  async sendBudget(id) {
    return this.request(`/budgets/${id}/send`, {
      method: 'POST',
    });
  }

  async convertBudgetToAppointment(id, appointmentData) {
    return this.request(`/budgets/${id}/convert-to-appointment`, {
      method: 'POST',
      body: appointmentData,
    });
  }
}

export default new ApiService();

