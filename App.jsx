import { useState } from 'react'
import './App.css'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import StockManagement from './components/StockManagement'
import Appointments from './components/Appointments'
import Budgets from './components/Budgets'
import Clients from './components/Clients'
import BottomNavigation from './components/BottomNavigation'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [currentView, setCurrentView] = useState('dashboard')

  const handleLogin = () => {
    setIsLoggedIn(true)
  }

  const handleNavigate = (view) => {
    setCurrentView(view)
  }

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />
  }

  const renderCurrentView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard onNavigate={handleNavigate} />
      case 'stock':
        return <StockManagement />
      case 'appointments':
        return <Appointments />
      case 'budgets':
        return <Budgets />
      case 'clients':
        return <Clients />
      default:
        return <Dashboard onNavigate={handleNavigate} />
    }
  }

  return (
    <div className="app">
      {renderCurrentView()}
      <BottomNavigation currentView={currentView} onNavigate={handleNavigate} />
    </div>
  )
}

export default App

