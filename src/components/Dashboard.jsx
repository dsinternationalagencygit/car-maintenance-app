import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, AlertCircle, Wrench, Plus, ArrowRight, Droplet, Trash2, Check } from 'lucide-react';
import octaviaImg from '../assets/skoda_octavia.jpg';
import kodiaqImg from '../assets/skoda_kodiaq.jpg';
import superbImg from '../assets/skoda_superb.jpg';
import enyaqImg from '../assets/skoda_enyaq.jpg';

const imageMap = {
  'Octavia': octaviaImg,
  'Kodiaq': kodiaqImg,
  'Superb': superbImg,
  'Enyaq': enyaqImg
};

const Dashboard = ({ 
  car, 
  carsList = [], 
  activeCarIndex = 0, 
  onChangeActiveCar, 
  onNavigate, 
  onUpdateMileage,
  onDeleteCar,
  onResolveAlert
}) => {
  const [showOdoModal, setShowOdoModal] = useState(false);
  const [typedOdo, setTypedOdo] = useState(car.mileage.toString());
  const [odoError, setOdoError] = useState('');

  const getCarImage = () => {
    return imageMap[car.model] || octaviaImg;
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
        type: "spring",
        stiffness: 100
      }
    }
  };

  const tileVariants = {
    hidden: { opacity: 0, scale: 0.9, y: 20 },
    show: { 
      opacity: 1, 
      scale: 1, 
      y: 0,
      transition: {
        type: "spring",
        stiffness: 120,
        damping: 14
      }
    }
  };

  const handleOpenOdoModal = () => {
    setTypedOdo(car.mileage.toString());
    setOdoError('');
    setShowOdoModal(true);
  };

  const handleOdoChange = (val) => {
    setTypedOdo(val);
    const num = parseInt(val, 10);
    if (isNaN(num)) {
      setOdoError('Please enter a valid mileage');
    } else if (num < car.mileage) {
      setOdoError(`Odometer cannot be less than current (${car.mileage.toLocaleString()} km)`);
    } else {
      setOdoError('');
    }
  };

  const handleSaveOdo = (e) => {
    e.preventDefault();
    const num = parseInt(typedOdo, 10);
    if (!isNaN(num) && num >= car.mileage) {
      onUpdateMileage(num);
      setShowOdoModal(false);
    }
  };

  const oilAge = car.mileage - car.lastOilChange;
  const isOilOverdue = oilAge >= 10000;

  const odoDigits = typedOdo.padStart(6, '0').split('');

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ padding: '24px 20px' }}
    >
      {/* Garage Switcher Header */}
      <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ textTransform: 'uppercase', fontSize: '11px', fontWeight: 800, letterSpacing: '0.05em', color: 'var(--ink-light)' }}>
              SKODA GARAGE
            </p>
          </div>
          <button 
            onClick={() => onNavigate('add-car')} 
            style={{ 
              width: '38px', 
              height: '38px', 
              borderRadius: '50%', 
              border: '1.5px solid var(--ink-color)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              cursor: 'pointer', 
              background: 'none' 
            }}
            title="Add new Skoda"
          >
            <Plus className="stroke-icon" size={18} />
          </button>
        </div>
        
        {/* Selector */}
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select
            value={activeCarIndex}
            onChange={(e) => onChangeActiveCar(parseInt(e.target.value, 10))}
            style={{
              border: '1.5px solid var(--ink-color)',
              borderRadius: '9999px',
              padding: '10px 18px',
              fontSize: '15px',
              fontWeight: 700,
              flex: 1,
              backgroundColor: '#FFFFFF',
              cursor: 'pointer'
            }}
          >
            {carsList.map((c, idx) => (
              <option key={idx} value={idx}>
                {c.model} ({c.year}) - {c.engine}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hero Card */}
      <div 
        className="card-20" 
        style={{ 
          position: 'relative', 
          backgroundColor: 'var(--primary-color)', 
          color: '#FFFFFF',
          overflow: 'hidden',
          marginBottom: '28px',
          borderWidth: '1.5px',
          borderColor: 'var(--ink-color)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 10 }}>
          <div>
            <span 
              className="pill-tag" 
              style={{ 
                backgroundColor: 'var(--accent-color)', 
                color: 'var(--primary-color)',
                borderColor: 'var(--primary-color)',
                fontSize: '10px', 
                padding: '4px 10px',
                fontWeight: 800
              }}
            >
              CONNECTED
            </span>
            <p style={{ marginTop: '16px', color: 'rgba(255, 255, 255, 0.75)', fontWeight: 600, fontSize: '13px', letterSpacing: '0.02em' }}>ODOMETER</p>
            <h2 style={{ fontSize: '42px', fontWeight: 800, color: '#FFFFFF', marginTop: '2px', fontFamily: 'monospace', letterSpacing: '-0.02em' }}>
              {car.mileage.toLocaleString()} <span style={{ fontSize: '18px', fontWeight: 500 }}>km</span>
            </h2>
          </div>
        </div>
        
        {/* Car Image */}
        <div style={{ marginTop: '16px', width: '100%', display: 'flex', justifyContent: 'center', position: 'relative', height: '145px', overflow: 'hidden' }}>
          <img 
            src={getCarImage()} 
            alt={`Skoda ${car.model}`}
            style={{ 
              width: '102%', 
              objectFit: 'contain', 
              position: 'absolute', 
              bottom: '-12px'
            }} 
          />
        </div>

        {/* Hero Footer Controls */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '10px', borderTop: '1.5px solid rgba(255, 255, 255, 0.15)', position: 'relative', zIndex: 10 }}>
          <span style={{ fontSize: '13px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.9)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={16} className="stroke-icon" style={{ stroke: 'var(--accent-color)' }} /> Active Garage
          </span>
          <button 
            onClick={handleOpenOdoModal} 
            style={{ 
              background: '#FFFFFF', 
              color: 'var(--primary-color)', 
              border: 'none', 
              borderRadius: '9999px', 
              padding: '6px 14px', 
              fontSize: '12px', 
              fontWeight: 800, 
              cursor: 'pointer',
              textTransform: 'uppercase'
            }}
          >
            Update Odometer
          </button>
        </div>
      </div>

      {/* Bento Grid */}
      <div>
        <h3 style={{ fontSize: '16px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-light)', marginBottom: '12px' }}>
          STATUS OVERVIEW
        </h3>
        
        <motion.div 
          className="bento-grid"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {/* Tile 1: Last Oil Change */}
          <motion.div 
            className="bento-tile" 
            variants={tileVariants} 
            style={{ backgroundColor: isOilOverdue ? 'var(--pastel-rose)' : 'var(--pastel-mint)' }}
            onClick={() => onNavigate('logs')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Droplet className="stroke-icon" size={24} style={{ color: isOilOverdue ? '#C62828' : 'var(--primary-color)' }} />
              <ArrowRight className="stroke-icon" size={16} />
            </div>
            <div>
              <p style={{ fontSize: '10px', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>LAST OIL CHANGE</p>
              <h4 style={{ fontSize: '20px', fontWeight: 700, marginTop: '2px', color: 'var(--ink-color)' }}>
                {car.lastOilChange.toLocaleString()} <span style={{ fontSize: '11px' }}>km</span>
              </h4>
              <p style={{ fontSize: '11px', marginTop: '2px', color: isOilOverdue ? '#C62828' : 'var(--ink-light)', fontWeight: isOilOverdue ? 700 : 400 }}>
                {isOilOverdue ? 'Overdue!' : `${(car.mileage - car.lastOilChange).toLocaleString()} km ago`}
              </p>
            </div>
          </motion.div>

          {/* Tile 2: Next Service */}
          <motion.div 
            className="bento-tile" 
            variants={tileVariants} 
            style={{ backgroundColor: 'var(--pastel-blue)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Wrench className="stroke-icon" size={24} style={{ color: 'var(--primary-color)' }} />
              <span style={{ fontSize: '10px', border: '1.5px solid var(--ink-color)', borderRadius: '9999px', padding: '2px 8px', fontWeight: 700, backgroundColor: '#FFFFFF' }}>DUE</span>
            </div>
            <div>
              <p style={{ fontSize: '10px', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>NEXT SERVICE DUE</p>
              <h4 style={{ fontSize: '20px', fontWeight: 700, marginTop: '2px', color: 'var(--ink-color)' }}>
                50,000 <span style={{ fontSize: '11px' }}>km</span>
              </h4>
              <p style={{ fontSize: '11px', marginTop: '2px', color: 'var(--ink-light)' }}>
                {(50000 - car.mileage).toLocaleString()} km left
              </p>
            </div>
          </motion.div>

          {/* Tile 3: Servicing Alerts */}
          <motion.div 
            className="bento-tile" 
            variants={tileVariants} 
            style={{ 
              backgroundColor: car.partsAlerts.length > 0 ? 'var(--pastel-yellow)' : 'var(--pastel-mint)',
              gridColumn: 'span 2',
              minHeight: '120px'
            }}
            onClick={() => onNavigate('logs')}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <AlertCircle className="stroke-icon" size={24} style={{ color: car.partsAlerts.length > 0 ? '#B79500' : 'var(--primary-color)' }} />
                <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>
                  {car.partsAlerts.length > 0 ? 'Servicing Actions Needed' : 'No Actions Needed'}
                </span>
              </span>
              <ArrowRight className="stroke-icon" size={16} />
            </div>
            <div style={{ marginTop: '12px' }}>
              {car.partsAlerts.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {car.partsAlerts.map((part, index) => (
                    <span 
                      key={index} 
                      className="pill-tag" 
                      onClick={(e) => {
                        e.stopPropagation();
                        onResolveAlert(part.name);
                      }}
                      style={{ 
                        fontSize: '11px', 
                        backgroundColor: '#FFFFFF', 
                        padding: '4px 10px', 
                        textTransform: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer'
                      }}
                      title="Tap to resolve alert"
                    >
                      {part.name} <Check size={12} style={{ color: 'var(--primary-color)', strokeWidth: '3px' }} />
                    </span>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>Spark plugs, cabin filters, brake fluid check are all in order.</p>
              )}
            </div>
          </motion.div>

          {/* Tile 4: Scan Receipt */}
          <motion.div 
            className="bento-tile" 
            variants={tileVariants} 
            style={{ 
              backgroundColor: 'var(--pastel-purple)', 
              gridColumn: 'span 2',
              minHeight: '120px'
            }}
            onClick={() => onNavigate('scan')}
          >
            <div>
              <span className="pill-tag" style={{ backgroundColor: '#FFFFFF', fontSize: '9px', padding: '3px 8px', marginBottom: '8px' }}>
                LOG INSTANTLY
              </span>
              <h3 style={{ fontSize: '18px', fontWeight: 800, marginTop: '4px' }}>Scan Bill & Log Service</h3>
              <p style={{ fontSize: '13px', marginTop: '2px', color: 'var(--ink-muted)' }}>
                Scan mechanical work invoice to extract parts log and service costs.
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary-color)' }}>
                Open Camera <ArrowRight className="stroke-icon" size={14} />
              </span>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Vehicle Specs */}
      <div className="card-20" style={{ marginTop: '28px', backgroundColor: '#FFFFFF' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1.5px solid var(--border-color)', paddingBottom: '8px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-color)' }}>
            VEHICLE DETAILS
          </h3>
          <button 
            onClick={onDeleteCar}
            style={{ background: 'none', border: 'none', color: '#C62828', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700 }}
          >
            <Trash2 size={14} /> Delete Car
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 20px' }}>
          <div>
            <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Model Year</p>
            <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-color)' }}>{car.year}</p>
          </div>
          <div>
            <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Engine Type</p>
            <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-color)' }}>{car.engine}</p>
          </div>
          <div>
            <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Fuel Group</p>
            <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-color)' }}>{car.fuelType}</p>
          </div>
          <div>
            <p style={{ fontSize: '11px', fontWeight: 600, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Gearbox</p>
            <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-color)' }}>{car.transmission}</p>
          </div>
        </div>
      </div>

      {/* Engaging Custom Odometer Modal */}
      <AnimatePresence>
        {showOdoModal && (
          <div 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(7, 22, 14, 0.7)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px'
            }}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, transition: { type: "spring", stiffness: 130 } }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="card-20"
              style={{
                width: '100%',
                maxWidth: '400px',
                backgroundColor: '#FFFFFF',
                borderColor: 'var(--ink-color)',
                borderWidth: '2px',
                padding: '24px',
                textAlign: 'center'
              }}
            >
              <h3 style={{ fontSize: '18px', fontWeight: 800, textTransform: 'uppercase', marginBottom: '10px' }}>
                Update Odometer
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--ink-muted)', marginBottom: '16px' }}>
                Type in the current reading shown on your Skoda's dashboard.
              </p>

              {/* Engaging Odometer Display blocks */}
              <div 
                style={{ 
                  display: 'flex', 
                  gap: '4px', 
                  justifyContent: 'center', 
                  margin: '20px 0', 
                  backgroundColor: '#111111', 
                  padding: '16px 12px', 
                  borderRadius: '16px',
                  border: '1.5px solid var(--ink-color)'
                }}
              >
                {odoDigits.map((char, idx) => (
                  <div 
                    key={idx} 
                    style={{ 
                      width: '32px', 
                      height: '46px', 
                      backgroundColor: '#222222', 
                      color: 'var(--accent-color)', 
                      borderRadius: '8px', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'center', 
                      fontSize: '24px', 
                      fontWeight: 800, 
                      fontFamily: 'monospace', 
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      textShadow: '0 0 5px var(--accent-color)'
                    }}
                  >
                    {char}
                  </div>
                ))}
                <span style={{ color: '#FFFFFF', alignSelf: 'flex-end', marginLeft: '6px', fontSize: '13px', fontWeight: 700, fontFamily: 'monospace' }}>
                  km
                </span>
              </div>

              <form onSubmit={handleSaveOdo} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <input 
                    type="number" 
                    value={typedOdo}
                    onChange={(e) => handleOdoChange(e.target.value)}
                    placeholder="Enter current km..."
                    autoFocus
                    required
                    style={{ textAlign: 'center', fontSize: '18px', fontWeight: 700, letterSpacing: '0.05em' }}
                  />
                  {odoError && (
                    <p style={{ color: '#C62828', fontSize: '12px', marginTop: '8px', fontWeight: 600 }}>
                      {odoError}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                  <button 
                    type="submit" 
                    className="btn-primary" 
                    disabled={!!odoError}
                    style={{ opacity: odoError ? 0.5 : 1, cursor: odoError ? 'not-allowed' : 'pointer' }}
                  >
                    Save Odometer
                  </button>
                  <button 
                    type="button" 
                    className="btn-secondary"
                    onClick={() => setShowOdoModal(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Dashboard;
