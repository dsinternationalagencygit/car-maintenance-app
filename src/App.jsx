import { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Home, ClipboardList, Camera } from 'lucide-react';
import Dashboard from './components/Dashboard';
import AddCar from './components/AddCar';
import Scanner from './components/Scanner';
import ServiceLogs from './components/ServiceLogs';

const defaultCars = [
  {
    model: 'Octavia',
    year: 2023,
    engine: '2.0 TDI Style DSG',
    trim: 'Style',
    fuelType: 'Diesel',
    transmission: 'Automatic DSG',
    mileage: 42850,
    lastOilChange: 35000,
    partsAlerts: [
      { name: 'Front Brake Pads', dueIn: 5000 },
      { name: 'Cabin Filter Check', dueIn: 12000 }
    ],
    serviceHistory: [
      {
        id: '1',
        date: '2024-11-12',
        mileage: 15000,
        merchant: 'Skoda Official Prague',
        totalCost: 190,
        notes: 'First routine service: Engine oil change, oil filter swap, general inspection.'
      },
      {
        id: '2',
        date: '2025-06-20',
        mileage: 30000,
        merchant: 'Skoda Official Prague',
        totalCost: 260,
        notes: 'Second checkup: Engine oil change, air filter change, cabin dust filter replaced.'
      }
    ]
  }
];

// Official Skoda service interval guidelines
const skodaIntervals = {
  combustion: [
    { mileage: 15000, part: 'Engine Oil Change', key: 'oil' },
    { mileage: 30000, part: 'Cabin Filter & Brake Fluid', key: 'fluid' },
    { mileage: 60000, part: 'Spark Plugs Replacement', key: 'spark' }
  ],
  electric: [
    { mileage: 20000, part: 'Cabin Filter Check', key: 'cabin' },
    { mileage: 40000, part: 'Brake Fluid Flush', key: 'fluid' },
    { mileage: 80000, part: 'High Voltage System Check', key: 'voltage' }
  ]
};

function App() {
  const [cars, setCars] = useState(() => {
    const saved = localStorage.getItem('skoda_garage_cars');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.error("Failed to parse garage cache", e);
      }
    }
    return defaultCars;
  });

  const [activeCarIndex, setActiveCarIndex] = useState(() => {
    const saved = localStorage.getItem('skoda_active_car_index');
    if (saved) {
      const idx = parseInt(saved, 10);
      return isNaN(idx) ? 0 : idx;
    }
    return 0;
  });

  const [activeScreen, setActiveScreen] = useState('dashboard');

  // Modal State for service intervals check
  const [showIntervalModal, setShowIntervalModal] = useState(false);
  const [pendingIntervals, setPendingIntervals] = useState([]);
  const [lastCheckedOdo, setLastCheckedOdo] = useState(0);

  // Sync state to localStorage
  useEffect(() => {
    if (Array.isArray(cars) && cars.length > 0) {
      localStorage.setItem('skoda_garage_cars', JSON.stringify(cars));
    }
  }, [cars]);

  useEffect(() => {
    localStorage.setItem('skoda_active_car_index', activeCarIndex.toString());
  }, [activeCarIndex]);

  const activeCarIdxNormalized = (Array.isArray(cars) && activeCarIndex < cars.length) ? activeCarIndex : 0;
  const activeCar = (Array.isArray(cars) && cars[activeCarIdxNormalized]) || defaultCars[0];

  // Function to run interval audit
  const auditVehicleIntervals = (carToCheck) => {
    if (!carToCheck) return;
    
    const isEv = carToCheck.fuelType === 'Electric';
    const guidelines = isEv ? skodaIntervals.electric : skodaIntervals.combustion;
    const crossedIntervals = guidelines.filter(g => carToCheck.mileage >= g.mileage);
    
    const dueIntervals = [];

    crossedIntervals.forEach(g => {
      // Check if this service is in history
      const keyLower = g.key.toLowerCase();
      const history = carToCheck.serviceHistory || [];
      const inHistory = history.some(log => 
        (log.notes || '').toLowerCase().includes(keyLower) || 
        log.items?.some(item => (item.name || '').toLowerCase().includes(keyLower))
      );
      
      // Check if it is already in reminders to avoid double popups
      const alerts = carToCheck.partsAlerts || [];
      const inAlerts = alerts.some(alert => 
        (alert.name || '').toLowerCase().includes(g.part.toLowerCase())
      );

      if (!inHistory && !inAlerts) {
        dueIntervals.push(g);
      }
    });

    if (dueIntervals.length > 0) {
      setPendingIntervals(dueIntervals);
      setShowIntervalModal(true);
    }
  };

  // Trigger service check on car selector changes
  useEffect(() => {
    if (activeCar && activeCar.mileage !== lastCheckedOdo) {
      auditVehicleIntervals(activeCar);
      setLastCheckedOdo(activeCar.mileage);
    }
  }, [activeCarIndex, activeCar?.mileage]);

  const handleUpdateMileage = (newMileage) => {
    setCars(prevCars => {
      const updated = [...prevCars];
      if (updated[activeCarIdxNormalized]) {
        updated[activeCarIdxNormalized] = {
          ...updated[activeCarIdxNormalized],
          mileage: newMileage
        };
      }
      return updated;
    });
  };

  const handleAddCar = (newCar) => {
    setCars(prevCars => [...prevCars, newCar]);
    setActiveCarIndex(cars.length);
    setActiveScreen('dashboard');
  };

  const handleDeleteActiveCar = () => {
    if (cars.length <= 1) {
      alert("You must keep at least one vehicle in your garage!");
      return;
    }
    if (confirm(`Are you sure you want to remove the Skoda ${activeCar.model} from your garage?`)) {
      const remainingCars = cars.filter((_, idx) => idx !== activeCarIdxNormalized);
      setCars(remainingCars);
      setActiveCarIndex(0);
    }
  };

  // User confirmed the maintenance was done
  const handleConfirmIntervals = (completedItems) => {
    const serviceItems = completedItems.map(item => ({
      name: item.part,
      cost: item.key === 'oil' ? 120 : item.key === 'fluid' ? 180 : 90
    }));
    
    const totalCost = serviceItems.reduce((acc, item) => acc + item.cost, 0);

    const logEntry = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      mileage: activeCar.mileage,
      merchant: 'Logged on suggestion check',
      totalCost,
      notes: `Completed manufacturer recommended maintenance interval items: ${completedItems.map(i => i.part).join(', ')}`,
      items: serviceItems
    };

    handleAddServiceLog(logEntry);
    setShowIntervalModal(false);
  };

  // User declined - save them as dashboard alerts/reminders
  const handleDeclineIntervals = () => {
    setCars(prevCars => {
      const updated = [...prevCars];
      const currentCar = updated[activeCarIdxNormalized];
      if (!currentCar) return prevCars;

      const newAlerts = [...(currentCar.partsAlerts || [])];
      pendingIntervals.forEach(g => {
        if (!newAlerts.some(a => a.name === g.part)) {
          newAlerts.push({
            name: g.part,
            dueIn: 0
          });
        }
      });

      updated[activeCarIdxNormalized] = {
        ...currentCar,
        partsAlerts: newAlerts
      };

      return updated;
    });

    setShowIntervalModal(false);
  };

  // Resolve alert immediately via checkmark
  const handleResolveAlert = (alertName) => {
    const costInput = prompt(`Enter service cost for "${alertName}" (€):`, "120");
    if (costInput === null) return;
    
    const cost = parseFloat(costInput) || 0;
    const workshop = prompt("Enter workshop name:", "Skoda Official Service") || "Skoda Service";

    const logEntry = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      mileage: activeCar.mileage,
      merchant: workshop,
      totalCost: cost,
      notes: `Resolved alert reminder: Completed replacement of ${alertName}.`,
      items: [{ name: alertName, cost }]
    };

    handleAddServiceLog(logEntry);
    alert(`Resolved: "${alertName}" logged to service history.`);
  };

  const handleAddServiceLog = (newLog) => {
    setCars(prevCars => {
      const updated = [...prevCars];
      const currentCar = updated[activeCarIdxNormalized];
      if (!currentCar) return prevCars;
      
      const updatedHistory = [newLog, ...(currentCar.serviceHistory || [])];
      const updatedMileage = Math.max(currentCar.mileage, newLog.mileage);
      
      const isOilChange = (newLog.notes || '').toLowerCase().includes('oil') || 
                           (newLog.items || []).some(item => (item.name || '').toLowerCase().includes('oil'));
      const updatedLastOilChange = isOilChange ? newLog.mileage : currentCar.lastOilChange;

      // Filter/recalculate partsAlerts based on the new service log
      const currentAlerts = currentCar.partsAlerts || [];
      const updatedPartsAlerts = currentAlerts.filter(alert => {
        const alertLower = (alert.name || '').toLowerCase();
        const replaced = (newLog.notes || '').toLowerCase().includes(alertLower) || 
                         (newLog.items || []).some(item => {
                           const itemLower = (item.name || '').toLowerCase();
                           const words = ['oil', 'brake', 'fluid', 'filter', 'spark', 'plug', 'cabin', 'voltage', 'diagnostics'];
                           const matchingWord = words.find(w => alertLower.includes(w) && itemLower.includes(w));
                           return !!matchingWord || itemLower.includes(alertLower) || alertLower.includes(itemLower);
                         });
        return !replaced;
      });

      updated[activeCarIdxNormalized] = {
        ...currentCar,
        mileage: updatedMileage,
        lastOilChange: updatedLastOilChange,
        serviceHistory: updatedHistory,
        partsAlerts: updatedPartsAlerts
      };

      return updated;
    });

    setActiveScreen('logs');
  };

  return (
    <>
      {/* Scrollable Viewport Wrapper */}
      <div style={{ flex: 1, width: '100%' }}>
        <AnimatePresence mode="wait">
          {activeScreen === 'dashboard' && (
            <Dashboard 
              key="dashboard"
              car={activeCar} 
              carsList={cars}
              activeCarIndex={activeCarIdxNormalized}
              onChangeActiveCar={setActiveCarIndex}
              onNavigate={setActiveScreen} 
              onUpdateMileage={handleUpdateMileage}
              onDeleteCar={handleDeleteActiveCar}
              onResolveAlert={handleResolveAlert}
            />
          )}

          {activeScreen === 'add-car' && (
            <AddCar 
              key="add-car"
              onAddCar={handleAddCar} 
              onBack={() => setActiveScreen('dashboard')} 
            />
          )}

          {activeScreen === 'scan' && (
            <Scanner 
              key="scan"
              car={activeCar} 
              onAddServiceLog={handleAddServiceLog} 
              onBack={() => setActiveScreen('dashboard')}
            />
          )}

          {activeScreen === 'logs' && (
            <ServiceLogs 
              key="logs"
              car={activeCar} 
              serviceHistory={activeCar.serviceHistory || []}
              onAddServiceLog={handleAddServiceLog} 
              onResolveAlert={handleResolveAlert}
              onBack={() => setActiveScreen('dashboard')}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Service Interval Audit Pop-up Modal */}
      <AnimatePresence>
        {showIntervalModal && (
          <div 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(7, 22, 14, 0.65)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { type: "spring", stiffness: 120 } }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="card-20"
              style={{
                width: '100%',
                maxWidth: '400px',
                backgroundColor: '#FFFFFF',
                borderColor: 'var(--ink-color)',
                borderWidth: '2px',
                padding: '24px',
                boxShadow: 'none',
                textAlign: 'left'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <ClipboardList size={26} style={{ color: '#D35400' }} />
                <h3 style={{ fontSize: '18px', fontWeight: 800, textTransform: 'uppercase' }}>
                  Skoda Interval Check
                </h3>
              </div>
              
              <p style={{ fontSize: '14px', color: 'var(--ink-muted)', marginBottom: '18px', lineHeight: '1.4' }}>
                Your Skoda {activeCar.model} is currently at <strong>{activeCar.mileage.toLocaleString()} km</strong>. According to official manufacturer guidelines, the following items should have been replaced:
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
                {pendingIntervals.map((g, idx) => (
                  <div 
                    key={idx}
                    style={{
                      border: '1.5px solid var(--ink-color)',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      backgroundColor: 'var(--pastel-yellow)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-color)' }}>{g.part}</p>
                      <p style={{ fontSize: '11px', color: 'var(--ink-light)' }}>Recommended at {g.mileage.toLocaleString()} km</p>
                    </div>
                    <span style={{ fontSize: '10px', fontWeight: 800, backgroundColor: '#FFFEE0', padding: '3px 8px', borderRadius: '9999px', color: '#907000', border: '1px solid #EAE300' }}>
                      OVERDUE
                    </span>
                  </div>
                ))}
              </div>

              <h4 style={{ fontSize: '14px', fontWeight: 800, marginBottom: '14px' }}>
                Have you already completed these tasks?
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button 
                  onClick={() => handleConfirmIntervals(pendingIntervals)}
                  className="btn-primary"
                  style={{ gap: '6px' }}
                >
                  <Check size={16} /> Yes, Log as Completed
                </button>
                <button 
                  onClick={handleDeclineIntervals}
                  className="btn-secondary"
                >
                  No, Keep as Reminders
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation */}
      {activeScreen !== 'add-car' && (
        <nav className="bottom-nav">
          <button 
            className={`nav-item ${activeScreen === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveScreen('dashboard')}
          >
            <Home className="stroke-icon" size={22} />
            <span>Garage</span>
          </button>
          
          <button 
            className={`nav-item-scan ${activeScreen === 'scan' ? 'active' : ''}`}
            onClick={() => setActiveScreen('scan')}
            title="Scan Service Invoice"
          >
            <Camera className="stroke-icon" size={24} />
          </button>

          <button 
            className={`nav-item ${activeScreen === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveScreen('logs')}
          >
            <ClipboardList className="stroke-icon" size={22} />
            <span>History</span>
          </button>
        </nav>
      )}
    </>
  );
}

export default App;
