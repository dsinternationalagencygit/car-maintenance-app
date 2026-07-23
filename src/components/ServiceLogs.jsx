import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Calendar, Wrench, X, Check, ArrowLeft } from 'lucide-react';

const commonCombustionItems = [
  { name: 'Engine Oil Change', key: 'oil' },
  { name: 'Brake Fluid Flush', key: 'fluid' },
  { name: 'Cabin Pollen Filter', key: 'cabin' },
  { name: 'Front Brake Pads', key: 'brake' },
  { name: 'Spark Plugs Replacement', key: 'spark' },
  { name: 'Air Filter Check', key: 'filter' }
];

const commonElectricItems = [
  { name: 'Cabin Pollen Filter', key: 'cabin' },
  { name: 'Brake Fluid Flush', key: 'fluid' },
  { name: 'Front Brake Pads', key: 'brake' },
  { name: 'EV System Diagnostics', key: 'diagnostics' },
  { name: 'EV Coolant Flush', key: 'coolant' }
];

const ServiceLogs = ({ car, serviceHistory = [], onAddServiceLog, onResolveAlert, onBack }) => {
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [mileage, setMileage] = useState(car.mileage.toString());
  const [merchant, setMerchant] = useState('');
  const [cost, setCost] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);

  const isEv = car.fuelType === 'Electric';
  const availableItemsList = isEv ? commonElectricItems : commonCombustionItems;

  const listVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 100 } }
  };

  useEffect(() => {
    setMileage(car.mileage.toString());
  }, [car.mileage]);

  const handleToggleItem = (item) => {
    setSelectedItems(prev => {
      const exists = prev.some(i => i.name === item.name);
      if (exists) {
        return prev.filter(i => i.name !== item.name);
      } else {
        return [...prev, item];
      }
    });
  };

  useEffect(() => {
    if (selectedItems.length > 0) {
      const itemsStr = selectedItems.map(i => i.name).join(', ');
      setNotes(`Serviced and replaced: ${itemsStr}.`);
    } else {
      setNotes('');
    }
  }, [selectedItems]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!merchant || !cost || !mileage) {
      alert("Please fill in required fields.");
      return;
    }

    const costNum = parseFloat(cost);
    const mileageNum = parseInt(mileage, 10);

    const loggedItems = selectedItems.length > 0 
      ? selectedItems.map(item => ({ name: item.name, cost: parseFloat((costNum / selectedItems.length).toFixed(2)) }))
      : [{ name: notes || 'General Maintenance Check', cost: costNum }];

    const newLog = {
      id: Date.now().toString(),
      date,
      mileage: mileageNum,
      merchant,
      totalCost: costNum,
      notes: notes || 'General Maintenance completed.',
      items: loggedItems
    };

    onAddServiceLog(newLog);
    setShowForm(false);
    
    setMerchant('');
    setCost('');
    setNotes('');
    setSelectedItems([]);
    setMileage(car.mileage.toString());
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ padding: '24px 20px' }}
    >
      {/* Header with back navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            onClick={onBack}
            style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1.5px solid var(--ink-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'none' }}
            title="Back to Garage"
          >
            <ArrowLeft className="stroke-icon" size={18} />
          </button>
          <div>
            <p style={{ textTransform: 'uppercase', fontSize: '11px', fontWeight: 800, letterSpacing: '0.05em', color: 'var(--ink-light)' }}>MAINTENANCE LOGS</p>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>Service History</h2>
          </div>
        </div>
        <button 
          onClick={() => setShowForm(!showForm)} 
          style={{ 
            width: '40px', 
            height: '40px', 
            borderRadius: '50%', 
            border: '1.5px solid var(--ink-color)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            cursor: 'pointer', 
            background: showForm ? 'var(--primary-color)' : 'none',
            color: showForm ? '#FFFFFF' : 'var(--ink-color)',
            transition: 'all 0.2s ease'
          }}
        >
          {showForm ? <X size={18} /> : <Plus size={18} />}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {showForm ? (
          <motion.div 
            key="add-log-form"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="card-20"
            style={{ backgroundColor: '#FFFFFF', marginBottom: '28px', borderColor: 'var(--ink-color)' }}
          >
            <h3 style={{ fontSize: '15px', fontWeight: 800, textTransform: 'uppercase', marginBottom: '16px', color: 'var(--primary-color)' }}>
              Log Service Record
            </h3>
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '6px' }}>
                  Merchant / Workshop *
                </label>
                <input 
                  type="text" 
                  value={merchant} 
                  onChange={(e) => setMerchant(e.target.value)} 
                  placeholder="e.g. Skoda Prague Auto Center"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '6px' }}>
                    Odometer (km) *
                  </label>
                  <input 
                    type="number" 
                    value={mileage} 
                    onChange={(e) => setMileage(e.target.value)} 
                    placeholder="e.g. 42000"
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '6px' }}>
                    Cost (€) *
                  </label>
                  <input 
                    type="number" 
                    value={cost} 
                    onChange={(e) => setCost(e.target.value)} 
                    placeholder="e.g. 150"
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '6px' }}>
                  Service Date
                </label>
                <input 
                  type="date" 
                  value={date} 
                  onChange={(e) => setDate(e.target.value)} 
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
                  Select Services/Parts Fixed
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {availableItemsList.map((item, idx) => {
                    const isChecked = selectedItems.some(i => i.name === item.name);
                    return (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => handleToggleItem(item)}
                        style={{
                          border: '1.5px solid var(--ink-color)',
                          borderRadius: '9999px',
                          padding: '6px 14px',
                          fontSize: '12px',
                          fontWeight: 700,
                          backgroundColor: isChecked ? 'var(--primary-color)' : '#FFFFFF',
                          color: isChecked ? '#FFFFFF' : 'var(--ink-color)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {isChecked ? '✓ ' : ''}{item.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '6px' }}>
                  Service Details / Notes
                </label>
                <textarea 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  placeholder="e.g. Completed routine diagnostics, general checks."
                  style={{
                    fontFamily: 'inherit',
                    width: '100%',
                    minHeight: '80px',
                    borderRadius: '20px',
                    border: '1.5px solid var(--ink-color)',
                    padding: '12px 14px',
                    outline: 'none',
                    fontSize: '15px'
                  }}
                />
              </div>

              <div style={{ marginTop: '8px' }}>
                <button type="submit" className="btn-primary">
                  Save Service Entry
                </button>
              </div>
            </form>
          </motion.div>
        ) : (
          <motion.div 
            key="logs-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Parts alerts checkmarks resolver */}
            {car.partsAlerts.length > 0 && (
              <div 
                className="card-20" 
                style={{ 
                  backgroundColor: 'var(--pastel-yellow)', 
                  marginBottom: '24px', 
                  borderColor: 'var(--ink-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px'
                }}
              >
                <h3 style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-color)' }}>
                  ATTENTION NEEDED
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {car.partsAlerts.map((part, index) => (
                    <div 
                      key={index} 
                      style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        padding: '10px 14px', 
                        backgroundColor: '#FFFFFF', 
                        borderRadius: '14px', 
                        border: '1.5px solid var(--ink-color)' 
                      }}
                    >
                      <span style={{ fontSize: '13px', fontWeight: 700 }}>{part.name}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#907000', backgroundColor: '#FFFEE0', padding: '3px 8px', borderRadius: '9999px', border: '1px solid #EAE300' }}>
                          {part.dueIn === 0 ? 'OVERDUE' : `Due in ${part.dueIn} km`}
                        </span>
                        <button
                          onClick={() => onResolveAlert(part.name)}
                          style={{
                            background: 'var(--primary-color)',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '50%',
                            width: '28px',
                            height: '28px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer'
                          }}
                          title="Mark completed"
                        >
                          <Check size={14} style={{ strokeWidth: '3px' }} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Logs List */}
            {serviceHistory.length === 0 ? (
              <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--ink-light)' }}>
                <Wrench size={32} className="stroke-icon" style={{ margin: '0 auto 12px', opacity: 0.5, color: 'var(--primary-color)' }} />
                <p style={{ fontSize: '14px', fontWeight: 500 }}>No service logs recorded.</p>
                <p style={{ fontSize: '12px', marginTop: '4px' }}>Try scanning a bill or log service manually above.</p>
              </div>
            ) : (
              <motion.div 
                variants={listVariants}
                initial="hidden"
                animate="show"
                style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              >
                {serviceHistory.map((log) => (
                  <motion.div 
                    key={log.id} 
                    variants={itemVariants}
                    className="card-20"
                    style={{ backgroundColor: '#FFFFFF', borderColor: 'var(--ink-color)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                      <div>
                        <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--primary-color)' }}>{log.merchant}</h3>
                        <div style={{ display: 'flex', gap: '12px', marginTop: '4px', color: 'var(--ink-light)', fontSize: '12px' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Calendar size={13} /> {log.date}
                          </span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700, color: 'var(--ink-muted)' }}>
                            Odometer: {log.mileage.toLocaleString()} km
                          </span>
                        </div>
                      </div>
                      <span className="pill-tag" style={{ border: '1.5px solid var(--ink-color)', fontSize: '12px', fontWeight: 800, padding: '4px 10px', backgroundColor: 'var(--pastel-mint)' }}>
                        €{log.totalCost}
                      </span>
                    </div>

                    <div style={{ backgroundColor: 'var(--pastel-grey)', borderRadius: '12px', padding: '10px 12px', border: '1.5px solid var(--border-color)' }}>
                      <p style={{ fontSize: '13px', color: 'var(--ink-muted)', lineHeight: '1.4' }}>
                        {log.notes}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default ServiceLogs;
