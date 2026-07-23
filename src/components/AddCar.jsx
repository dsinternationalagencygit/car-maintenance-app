import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Car } from 'lucide-react';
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

const modelDefaults = {
  'Octavia': {
    engine: '2.0 TDI',
    fuelType: 'Diesel',
    transmission: 'Automatic DSG',
    trim: 'Style'
  },
  'Superb': {
    engine: '2.0 TSI',
    fuelType: 'Petrol',
    transmission: 'Automatic DSG',
    trim: 'L&K'
  },
  'Kodiaq': {
    engine: '2.0 TSI AWD',
    fuelType: 'Petrol',
    transmission: 'Automatic DSG',
    trim: 'Sportline'
  },
  'Enyaq': {
    engine: 'Electric 85',
    fuelType: 'Electric',
    transmission: 'Single-Speed Electric',
    trim: 'Suite'
  }
};

const AddCar = ({ onAddCar, onBack }) => {
  const [model, setModel] = useState('Octavia');
  const [year, setYear] = useState('2024');
  const [engine, setEngine] = useState('2.0 TDI');
  const [trim, setTrim] = useState('Style');
  const [fuelType, setFuelType] = useState('Diesel');
  const [transmission, setTransmission] = useState('Automatic DSG');
  const [mileage, setMileage] = useState('42000');
  const [lastOilChange, setLastOilChange] = useState('35000');

  // Auto populate specs when model changes
  useEffect(() => {
    const defaults = modelDefaults[model];
    if (defaults) {
      setEngine(defaults.engine);
      setFuelType(defaults.fuelType);
      setTransmission(defaults.transmission);
      setTrim(defaults.trim);
    }
  }, [model]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!model || !year || !engine || !mileage) {
      alert("Please fill in all details");
      return;
    }

    // Determine initial parts alerts based on fuel/engine
    const initialAlerts = model === 'Enyaq' 
      ? [
          { name: 'Cabin Filter Check', dueIn: 10000 },
          { name: 'Brake Fluid Flush', dueIn: 18000 }
        ]
      : [
          { name: 'Front Brake Pads', dueIn: 5000 },
          { name: 'Cabin Filter Check', dueIn: 12000 }
        ];

    const newCar = {
      model,
      year: parseInt(year, 10),
      engine,
      trim,
      fuelType,
      transmission,
      mileage: parseInt(mileage, 10),
      lastOilChange: model === 'Enyaq' ? parseInt(mileage, 10) : (parseInt(lastOilChange, 10) || parseInt(mileage, 10)),
      partsAlerts: initialAlerts,
      serviceHistory: []
    };

    onAddCar(newCar);
  };

  const getCarImage = () => {
    return imageMap[model] || octaviaImg;
  };

  return (
    <motion.div 
      initial={{ opacity: 0, x: 25 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -25 }}
      transition={{ duration: 0.25 }}
      style={{ padding: '24px 20px' }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
        <button 
          onClick={onBack}
          style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1.5px solid var(--ink-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'none' }}
        >
          <ArrowLeft className="stroke-icon" size={18} />
        </button>
        <div>
          <p style={{ textTransform: 'uppercase', fontSize: '11px', fontWeight: 800, letterSpacing: '0.05em', color: 'var(--ink-light)' }}>GARAGE MANAGEMENT</p>
          <h2 style={{ fontSize: '22px', fontWeight: 800 }}>Add Skoda Vehicle</h2>
        </div>
      </div>

      {/* Realtime Car Preview */}
      <div 
        className="card-20" 
        style={{ 
          backgroundColor: '#FFFFFF', 
          marginBottom: '28px',
          borderColor: 'var(--ink-color)',
          textAlign: 'center',
          overflow: 'hidden',
          padding: '20px 20px 10px'
        }}
      >
        <span className="pill-tag" style={{ fontSize: '10px', padding: '4px 10px', backgroundColor: 'var(--pastel-grey)', border: 'none' }}>
          SKODA {model.toUpperCase()} PREVIEW
        </span>
        <div style={{ position: 'relative', height: '140px', display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '10px' }}>
          <img 
            src={getCarImage()} 
            alt={model} 
            style={{ width: '92%', height: '100%', objectFit: 'contain' }}
          />
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        <div>
          <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
            Skoda Model Select
          </label>
          <select 
            value={model} 
            onChange={(e) => setModel(e.target.value)}
          >
            <option value="Octavia">Skoda Octavia (Sedan / Combi)</option>
            <option value="Superb">Skoda Superb (Premium Sedan)</option>
            <option value="Kodiaq">Skoda Kodiaq (7-Seater SUV)</option>
            <option value="Enyaq">Skoda Enyaq iV (All-Electric SUV)</option>
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
              Model Year
            </label>
            <input 
              type="number" 
              value={year} 
              onChange={(e) => setYear(e.target.value)} 
              placeholder="e.g. 2024"
              min="2010"
              max="2027"
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
              Engine / Spec
            </label>
            <input 
              type="text" 
              value={engine} 
              onChange={(e) => setEngine(e.target.value)} 
              placeholder="e.g. 2.0 TDI"
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
              Fuel Group
            </label>
            <select 
              value={fuelType} 
              onChange={(e) => setFuelType(e.target.value)}
            >
              <option value="Petrol">Petrol (TSI)</option>
              <option value="Diesel">Diesel (TDI)</option>
              <option value="Electric">Electric (iV)</option>
              <option value="PHEV">Plug-in Hybrid (iV)</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
              Gearbox
            </label>
            <select 
              value={transmission} 
              onChange={(e) => setTransmission(e.target.value)}
            >
              <option value="Automatic DSG">Automatic DSG</option>
              <option value="Manual">6-Speed Manual</option>
              <option value="Single-Speed">Single-Speed Electric</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
              Current Mileage (km)
            </label>
            <input 
              type="number" 
              value={mileage} 
              onChange={(e) => setMileage(e.target.value)} 
              placeholder="e.g. 42000"
              required
            />
          </div>
          {model !== 'Enyaq' && (
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: '8px' }}>
                Last Oil Change (km)
              </label>
              <input 
                type="number" 
                value={lastOilChange} 
                onChange={(e) => setLastOilChange(e.target.value)} 
                placeholder="e.g. 35000"
              />
            </div>
          )}
        </div>

        <div style={{ marginTop: '16px' }}>
          <button type="submit" className="btn-primary">
            <Car size={18} className="stroke-icon" /> Initialize Skoda Vehicle
          </button>
        </div>
      </form>
    </motion.div>
  );
};

export default AddCar;
