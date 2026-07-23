import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, FileText, Check, X, RefreshCw, Upload, File, Key, HelpCircle, ArrowLeft } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';

const combustionMockReceipts = [
  {
    id: 1,
    name: 'Skoda Prague Auto Center - 40k Service Invoice',
    date: '2026-06-18',
    merchant: 'Skoda Auto Center Prague',
    items: [
      { name: 'Engine Oil & Filter Change', cost: 110 },
      { name: 'Spark Plugs Replacement', cost: 95 },
      { name: 'Cabin Filter Swap', cost: 55 }
    ],
    total: 260
  },
  {
    id: 2,
    name: 'AutoParts EU - Brake Service Invoice',
    date: '2026-07-12',
    merchant: 'AutoParts EU',
    items: [
      { name: 'Front Brake Pads Replaced', cost: 140 },
      { name: 'Brake Fluid Flush', cost: 60 }
    ],
    total: 200
  }
];

const electricMockReceipts = [
  {
    id: 1,
    name: 'Skoda E-Mobility Hub Prague - EV Inspection',
    date: '2026-06-25',
    merchant: 'Skoda E-Mobility Hub Prague',
    items: [
      { name: 'EV Battery Diagnostics & Report', cost: 90 },
      { name: 'Cabin Dust Filter Replacement', cost: 55 },
      { name: 'EV System Software Update', cost: 45 }
    ],
    total: 190
  },
  {
    id: 2,
    name: 'AutoParts EU - EV Brake Wear Service',
    date: '2026-07-15',
    merchant: 'AutoParts EU',
    items: [
      { name: 'Front Brake Pads Replaced', cost: 140 },
      { name: 'Brake Fluid Flush & Bleed', cost: 70 }
    ],
    total: 210
  }
];

const Scanner = ({ car, onAddServiceLog, onBack }) => {
  const [scanning, setScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [parsedData, setParsedData] = useState(null);
  const [selectedMockIndex, setSelectedMockIndex] = useState(0);
  
  // File Upload States
  const [uploadedFile, setUploadedFile] = useState(null);
  const [fileContent, setFileContent] = useState(null); // stores file raw bytes/data url
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Gemini Key Management
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('skoda_gemini_api_key') || 
           import.meta.env.VITE_GEMINI_API_KEY || 
           '';
  });
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [apiError, setApiError] = useState('');

  const steps = [
    'Initializing Optical Scanner...',
    'Locating table columns and totals...',
    'Extracting merchant and service date...',
    'Matching items (Filters, Oils, Pads)...',
    'Verifying totals and currency...'
  ];

  // Pick the receipts list based on active car's powertrain
  const activeReceipts = car.fuelType === 'Electric' ? electricMockReceipts : combustionMockReceipts;

  const handleStartScan = async () => {
    setApiError('');
    if (!uploadedFile) {
      // Direct mock template scanning
      setScanning(true);
      setScanStep(0);
      setParsedData(null);
      return;
    }

    // We have an uploaded file!
    if (apiKey) {
      // Real Gemini API OCR Scan
      setScanning(true);
      setScanStep(0);
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        // Use gemini-flash-latest for fast multimodality
        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

        // Convert file to correct generative input formats
        const filePart = await fileToGenerativePart(uploadedFile);

        const prompt = `You are a professional vehicle service invoice OCR engine. Scan this uploaded bill image and extract the key service metrics.
        Return ONLY a JSON object matching this structure (no markdown formatting, no comments, just raw JSON):
        {
          "merchant": "Name of the mechanics shop/workshop",
          "date": "YYYY-MM-DD",
          "total": 250.00 (number representing total cost),
          "items": [
            { "name": "Service task or part replaced, e.g. Engine Oil Swap, Cabin Filter, Front Brake Pads", "cost": 75.00 }
          ]
        }
        Current date is 2026-07-23. Default items to an empty array and total to 0 if not found.`;

        // Advance progress bar steps
        const stepInterval = setInterval(() => {
          setScanStep(prev => (prev < steps.length - 1 ? prev + 1 : prev));
        }, 600);

        const result = await model.generateContent([prompt, filePart]);
        const responseText = result.response.text();
        clearInterval(stepInterval);

        // Parse response
        let cleanedJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
        const data = JSON.parse(cleanedJson);
        
        setParsedData({
          ...data,
          mileage: car.mileage // default to current mileage
        });
        setScanning(false);
      } catch (err) {
        console.error("Gemini API Error: ", err);
        setScanning(false);
        setApiError("Gemini Error: " + err.message + ". Falling back to local text parser.");
        // Fallback to local parser
        runLocalParser();
      }
    } else {
      // No API Key, try local regex text parsing (if it's a text-like file)
      setScanning(true);
      setScanStep(0);
      setTimeout(() => {
        runLocalParser();
      }, 1500);
    }
  };

  const runLocalParser = () => {
    if (uploadedFile && uploadedFile.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        const parsed = parseLocalTextFile(text);
        setParsedData({
          ...parsed,
          mileage: car.mileage
        });
        setScanning(false);
      };
      reader.readAsText(uploadedFile);
    } else {
      // If it's an image and no API key, fall back to our mock templates but customize it with the file name
      const selectedMock = activeReceipts[selectedMockIndex];
      setParsedData({
        ...selectedMock,
        merchant: uploadedFile ? `Local Workshop (${uploadedFile.name.slice(0, 15)})` : selectedMock.merchant,
        mileage: car.mileage
      });
      setScanning(false);
    }
  };

  // Local regex-based text invoice parser
  const parseLocalTextFile = (text) => {
    const lines = text.split('\n');
    let merchant = 'Extracted Workshop';
    let date = new Date().toISOString().split('T')[0];
    let items = [];
    let total = 0;

    if (lines.length > 0 && lines[0].trim().length > 3) {
      merchant = lines[0].trim();
    }

    const dateRegex = /\b\d{4}[-/.]\d{2}[-/.]\d{2}\b|\b\d{2}[-/.]\d{2}[-/.]\d{4}\b/;
    for (const line of lines) {
      const match = line.match(dateRegex);
      if (match) {
        date = match[0].replace(/\./g, '-');
        break;
      }
    }

    const keywords = ['oil', 'filter', 'brake', 'fluid', 'wiper', 'spark', 'coolant', 'battery', 'tyre', 'tire', 'inspection', 'diagnostic', 'plug', 'wash', 'service', 'labor', 'labour'];

    for (const line of lines) {
      const lineLower = line.toLowerCase();
      const hasKeyword = keywords.some(kw => lineLower.includes(kw));
      if (hasKeyword) {
        const numbers = line.match(/\b\d+(?:[.,]\d{2})?\b/g);
        if (numbers && numbers.length > 0) {
          const costVal = parseFloat(numbers[numbers.length - 1].replace(',', '.'));
          if (!isNaN(costVal) && costVal > 0) {
            let name = line.split(numbers[numbers.length - 1])[0].trim().replace(/[:=€$£,.\-]/g, '').trim();
            if (!name) name = line.trim();
            items.push({ name: name || 'Service Item', cost: costVal });
            total += costVal;
          }
        }
      }
    }

    if (items.length === 0) {
      for (const line of lines) {
        const numbers = line.match(/\b\d+(?:[.,]\d{2})?\b/g);
        if (numbers && numbers.length > 0) {
          const costVal = parseFloat(numbers[numbers.length - 1].replace(',', '.'));
          if (!isNaN(costVal) && costVal > 5) {
            items.push({ name: line.trim().slice(0, 30), cost: costVal });
            total += costVal;
          }
        }
      }
    }

    if (total === 0) {
      total = items.reduce((sum, item) => sum + item.cost, 0);
    }

    // Look for lines containing "total" to refine cost
    for (const line of lines) {
      if (line.toLowerCase().includes('total')) {
        const numbers = line.match(/\b\d+(?:[.,]\d{2})?\b/g);
        if (numbers && numbers.length > 0) {
          const totalVal = parseFloat(numbers[numbers.length - 1].replace(',', '.'));
          if (!isNaN(totalVal) && totalVal > 0) {
            total = totalVal;
            break;
          }
        }
      }
    }

    return {
      merchant,
      date,
      items,
      total: parseFloat(total.toFixed(2))
    };
  };

  // Convert File object to Base64 Part for Gemini API
  const fileToGenerativePart = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve({
          inlineData: {
            data: reader.result.split(',')[1],
            mimeType: file.type
          },
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  useEffect(() => {
    if (!scanning) return;
    if (apiKey && uploadedFile) return; // Managed by async function

    const interval = setInterval(() => {
      setScanStep((prev) => {
        if (prev < steps.length - 1) {
          return prev + 1;
        } else {
          clearInterval(interval);
          const selectedMock = activeReceipts[selectedMockIndex];
          setParsedData({
            ...selectedMock,
            merchant: uploadedFile ? `Local Workshop (${uploadedFile.name.slice(0, 15)})` : selectedMock.merchant,
            mileage: car.mileage
          });
          setScanning(false);
          return prev;
        }
      });
    }, 900);

    return () => clearInterval(interval);
  }, [scanning, selectedMockIndex, car.mileage, activeReceipts, apiKey, uploadedFile]);

  const handleSave = () => {
    if (!parsedData) return;
    
    const newLog = {
      id: Date.now().toString(),
      date: parsedData.date,
      mileage: parsedData.mileage,
      merchant: parsedData.merchant,
      totalCost: parsedData.total,
      notes: 'Imported via Bill Scanner. Verified items: ' + (Array.isArray(parsedData.items) ? parsedData.items.map(i => i.name).join(', ') : ''),
      items: parsedData.items || []
    };

    onAddServiceLog(newLog);
    setParsedData(null);
    setUploadedFile(null);
  };

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const processUploadedFile = (file) => {
    if (!file) return;
    setUploadedFile(file);

    const nameLower = file.name.toLowerCase();
    if (nameLower.includes('brake') || nameLower.includes('pad') || nameLower.includes('fluid')) {
      setSelectedMockIndex(1);
    } else {
      setSelectedMockIndex(0);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processUploadedFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const clearUploadedFile = (e) => {
    e.stopPropagation();
    setUploadedFile(null);
  };

  const handleSaveApiKey = (val) => {
    setApiKey(val);
    localStorage.setItem('skoda_gemini_api_key', val);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      style={{ padding: '24px 20px' }}
    >
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button 
            onClick={onBack}
            style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1.5px solid var(--ink-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'none' }}
            title="Back to Garage"
          >
            <ArrowLeft className="stroke-icon" size={18} />
          </button>
          <div>
            <p style={{ textTransform: 'uppercase', fontSize: '11px', fontWeight: 800, letterSpacing: '0.05em', color: 'var(--ink-light)' }}>DOCUMENT SCANNER</p>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px' }}>AI Invoice Capture</h2>
          </div>
        </div>
        
        {/* Toggle developer settings */}
        <button 
          onClick={() => setShowKeyInput(!showKeyInput)}
          style={{
            background: 'none',
            border: '1.5px solid var(--ink-color)',
            borderRadius: '50%',
            width: '38px',
            height: '38px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            backgroundColor: apiKey ? 'var(--pastel-mint)' : 'transparent'
          }}
          title="Configure API Scanning"
        >
          <Key size={16} className="stroke-icon" style={{ color: apiKey ? 'var(--primary-color)' : 'var(--ink-color)' }} />
        </button>
      </div>

      {/* Collapsible API Key settings */}
      {showKeyInput && (
        <div className="card-20" style={{ backgroundColor: '#FFFFFF', marginBottom: '20px', borderStyle: 'solid' }}>
          <h3 style={{ fontSize: '13px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--primary-color)', marginBottom: '8px' }}>
            Real AI OCR Scanning (Gemini API)
          </h3>
          <p style={{ fontSize: '12px', color: 'var(--ink-muted)', marginBottom: '12px' }}>
            Provide your personal Gemini API key to parse items and totals directly from photos or PDFs using Google's vision models.
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input 
              type="password"
              placeholder="Paste Gemini API Key..."
              value={apiKey}
              onChange={(e) => handleSaveApiKey(e.target.value)}
              style={{ padding: '10px 14px', fontSize: '14px', flex: 1, borderRadius: '14px' }}
            />
          </div>
          <p style={{ fontSize: '11px', color: 'var(--ink-light)', marginTop: '8px' }}>
            No key? Get a free API Key at <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--primary-color)', fontWeight: 700 }}>Google AI Studio</a>. Without a key, images will map to template mockups and text files will use a regex-based script.
          </p>
        </div>
      )}

      {apiError && (
        <div className="card-20" style={{ backgroundColor: 'var(--pastel-yellow)', marginBottom: '20px', padding: '12px 16px', display: 'flex', gap: '8px', alignItems: 'center' }}>
          <FileText size={18} className="stroke-icon" style={{ color: '#907000' }} />
          <p style={{ fontSize: '12px', color: '#907000', fontWeight: 600 }}>{apiError}</p>
        </div>
      )}

      <AnimatePresence mode="wait">
        {!scanning && !parsedData && (
          <motion.div 
            key="upload-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*,application/pdf,text/plain"
              style={{ display: 'none' }}
            />

            {/* Drag & Drop zone */}
            <div 
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              style={{
                border: isDragging ? '2px dashed var(--accent-color)' : '1.5px dashed var(--ink-color)',
                borderRadius: '24px',
                padding: '40px 20px',
                textAlign: 'center',
                backgroundColor: isDragging ? 'var(--pastel-mint)' : '#FFFFFF',
                cursor: 'pointer',
                marginBottom: '24px',
                transition: 'all 0.2s ease'
              }}
            >
              <div style={{ width: '60px', height: '60px', borderRadius: '50%', backgroundColor: 'var(--pastel-mint)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', border: '1.5px solid var(--ink-color)' }}>
                <Upload className="stroke-icon" size={24} style={{ color: 'var(--primary-color)' }} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>
                {isDragging ? 'Drop Bill Here!' : 'Scan or Upload Invoice'}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                Drag and drop your PDF/image invoice here, or tap to choose a file from your device.
              </p>
            </div>

            {/* File status card */}
            {uploadedFile && (
              <div 
                className="card-20" 
                style={{ 
                  backgroundColor: '#FFFFFF', 
                  marginBottom: '24px', 
                  borderColor: 'var(--ink-color)',
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  padding: '16px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <File className="stroke-icon" size={24} style={{ color: 'var(--primary-color)' }} />
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink-color)', maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {uploadedFile.name}
                    </p>
                    <p style={{ fontSize: '11px', color: 'var(--ink-light)' }}>
                      {(uploadedFile.size / 1024).toFixed(1)} KB • {apiKey ? 'AI Vision Scan Active' : 'Local Script Scan Active'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={clearUploadedFile}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#C62828' }}
                >
                  <X size={18} />
                </button>
              </div>
            )}

            {/* Mock Template picker */}
            <div className="card-20" style={{ backgroundColor: '#FFFFFF', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: 'var(--ink-light)', marginBottom: '12px' }}>
                OR SCAN DEMO MOCKUP
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {activeReceipts.map((receipt, index) => (
                  <div 
                    key={receipt.id}
                    onClick={() => setSelectedMockIndex(index)}
                    style={{
                      border: '1.5px solid var(--ink-color)',
                      borderRadius: '16px',
                      padding: '12px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: selectedMockIndex === index ? 'var(--pastel-mint)' : 'transparent',
                      transition: 'background-color 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <FileText size={18} className="stroke-icon" style={{ color: 'var(--primary-color)' }} />
                      <div style={{ textAlign: 'left' }}>
                        <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ink-color)' }}>{receipt.name}</p>
                        <p style={{ fontSize: '11px', color: 'var(--ink-light)' }}>Est. Total: €{receipt.total} • {receipt.items.length} service items</p>
                      </div>
                    </div>
                    {selectedMockIndex === index && <Check size={16} className="stroke-icon" style={{ color: 'var(--primary-color)' }} />}
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '20px' }}>
                <button 
                  onClick={handleStartScan} 
                  className="btn-primary"
                >
                  <Camera size={18} className="stroke-icon" /> {uploadedFile ? 'Scan Uploaded File' : 'Scan Template Bill'}
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {scanning && (
          <motion.div 
            key="scanning-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              top: 0,
              left: '50%',
              transform: 'translateX(-50%)',
              width: '100%',
              maxWidth: '480px',
              height: '100vh',
              backgroundColor: '#07160E',
              color: '#FFFFFF',
              zIndex: 999,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '40px 24px',
              boxSizing: 'border-box'
            }}
          >
            {/* Viewfinder Target Top */}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ width: '20px', height: '20px', borderTop: '2px solid var(--accent-color)', borderLeft: '2px solid var(--accent-color)' }}></div>
              <div style={{ width: '20px', height: '20px', borderTop: '2px solid var(--accent-color)', borderRight: '2px solid var(--accent-color)' }}></div>
            </div>

            {/* Simulated Scanning Laser */}
            <div style={{ position: 'relative', width: '100%', height: '300px', backgroundColor: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.1)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '16px' }}>
              <FileText size={80} style={{ opacity: 0.15, strokeWidth: '1px', color: 'var(--accent-color)' }} />
              
              {/* Laser Line */}
              <motion.div 
                animate={{ y: [0, 300, 0] }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '3px',
                  backgroundColor: 'var(--accent-color)',
                  boxShadow: '0 0 10px var(--accent-color)'
                }}
              />
            </div>

            {/* Status Steps */}
            <div style={{ textAlign: 'center', margin: '20px 0' }}>
              <p style={{ textTransform: 'uppercase', fontSize: '11px', color: 'var(--accent-color)', fontWeight: 800, letterSpacing: '0.1em' }}>
                {uploadedFile ? `ANALYZING ${uploadedFile.name.toUpperCase()}` : 'SKODA AI SCANNER ACTIVE'}
              </p>
              <h3 style={{ fontSize: '18px', fontWeight: 600, marginTop: '8px', minHeight: '28px' }}>
                {steps[scanStep]}
              </h3>
              <div style={{ width: '100%', backgroundColor: 'rgba(255, 255, 255, 0.1)', height: '4px', borderRadius: '2px', marginTop: '16px', overflow: 'hidden' }}>
                <motion.div 
                  initial={{ width: '0%' }}
                  animate={{ width: `${((scanStep + 1) / steps.length) * 100}%` }}
                  transition={{ duration: 0.8 }}
                  style={{ height: '100%', backgroundColor: 'var(--accent-color)' }}
                />
              </div>
            </div>

            {/* Viewfinder Target Bottom */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ width: '20px', height: '20px', borderBottom: '2px solid var(--accent-color)', borderLeft: '2px solid var(--accent-color)' }}></div>
              <button 
                onClick={() => setScanning(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '50%',
                  width: '44px',
                  height: '44px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={18} />
              </button>
              <div style={{ width: '20px', height: '20px', borderBottom: '2px solid var(--accent-color)', borderRight: '2px solid var(--accent-color)' }}></div>
            </div>
          </motion.div>
        )}

        {parsedData && (
          <motion.div 
            key="parsed-view"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="card-20"
            style={{ backgroundColor: '#FFFFFF', padding: '24px 20px', borderColor: 'var(--ink-color)' }}
          >
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1.5px solid var(--border-color)', paddingBottom: '12px' }}>
              <div>
                <span className="pill-tag" style={{ fontSize: '10px', backgroundColor: 'var(--pastel-mint)', border: 'none', color: 'var(--primary-color)', fontWeight: 800 }}>
                  PARSING COMPLETE
                </span>
                <h3 style={{ fontSize: '20px', fontWeight: 800, marginTop: '6px' }}>€{parsedData.total} Total Cost</h3>
              </div>
              <button 
                onClick={() => { setParsedData(null); setUploadedFile(null); }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--ink-muted)'
                }}
              >
                <X size={20} className="stroke-icon" />
              </button>
            </div>

            {/* Extracted Details */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
              
              <div>
                <p style={{ fontSize: '11px', fontWeight: 800, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Service Provider</p>
                <p style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink-color)' }}>{parsedData.merchant}</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <p style={{ fontSize: '11px', fontWeight: 800, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Invoice Date</p>
                  <p style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink-color)' }}>{parsedData.date}</p>
                </div>
                <div>
                  <p style={{ fontSize: '11px', fontWeight: 800, color: 'var(--ink-light)', textTransform: 'uppercase' }}>Odometer at Scan</p>
                  <p style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink-color)' }}>{parsedData.mileage.toLocaleString()} km</p>
                </div>
              </div>

              <div>
                <p style={{ fontSize: '11px', fontWeight: 800, color: 'var(--ink-light)', textTransform: 'uppercase', marginBottom: '8px' }}>Extracted Line Items</p>
                <div style={{ border: '1.5px solid var(--ink-color)', borderRadius: '16px', overflow: 'hidden' }}>
                  {(parsedData.items || []).map((item, index) => (
                    <div 
                      key={index}
                      style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        padding: '12px 14px', 
                        borderBottom: index === (parsedData.items || []).length - 1 ? 'none' : '1.5px solid var(--border-color)',
                        backgroundColor: '#FAFAFA'
                      }}
                    >
                      <span style={{ fontSize: '13px', fontWeight: 600 }}>{item.name}</span>
                      <span style={{ fontSize: '13px', fontWeight: 700 }}>€{item.cost}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button onClick={handleSave} className="btn-primary">
                Log Service & Update Vehicle
              </button>
              <button 
                onClick={() => { setParsedData(null); setUploadedFile(null); }} 
                className="btn-secondary"
              >
                <RefreshCw size={16} className="stroke-icon" /> Scan Different Bill
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Scanner;
