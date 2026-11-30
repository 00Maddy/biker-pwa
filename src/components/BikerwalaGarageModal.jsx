import React, { useState, useEffect, useRef } from 'react';
import { X, Bike, Camera, Plus, Trash2 } from 'lucide-react';

export default function BikerwalaGarageModal({
  isOpen,
  onClose,
  onSelectActiveBike
}) {
  const [garage, setGarage] = useState(() => {
    try {
      const saved = localStorage.getItem('bikerwala_garage_machines');
      const machines = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(machines)) throw new Error('Invalid garage data');
      return { machines, loadError: '', saveError: '' };
    } catch (error) {
      console.error('Unable to load garage:', error);
      return { machines: [], loadError: 'Unable to load garage data on this device.', saveError: '' };
    }
  });
  const { machines, loadError, saveError } = garage;

  const [isAddingMachine, setIsAddingMachine] = useState(false);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [engineCc, setEngineCc] = useState('');
  const [mileage, setMileage] = useState('');
  const [alias, setAlias] = useState('');
  const [buildStory, setBuildStory] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [imageError, setImageError] = useState('');
  const [imageReading, setImageReading] = useState(false);
  const [formError, setFormError] = useState('');
  const imageReaderRef = useRef(null);

  useEffect(() => () => imageReaderRef.current?.abort(), []);
  useEffect(() => {
    if (!isOpen) {
      imageReaderRef.current?.abort();
      setImageReading(false);
    }
  }, [isOpen]);

  const persistMachines = (updated) => {
    try {
      localStorage.setItem('bikerwala_garage_machines', JSON.stringify(updated));
      setGarage({ machines: updated, loadError: '', saveError: '' });
      return true;
    } catch (error) {
      console.error('Unable to save garage:', error);
      setGarage((current) => ({ ...current, saveError: 'Unable to save garage changes on this device.' }));
      return false;
    }
  };

  if (!isOpen) return null;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    imageReaderRef.current?.abort();
    setImagePreview(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 300 * 1024) {
      setImageReading(false);
      setImageError('Choose a JPEG, PNG or WebP image up to 300 KB.');
      e.target.value = '';
      return;
    }
    setImageError('');
    setImageReading(true);
    const reader = new FileReader();
    imageReaderRef.current = reader;
    reader.onload = () => {
      setImagePreview(reader.result);
      setImageReading(false);
    };
    reader.onerror = () => {
      console.error('Unable to read machine photo:', reader.error);
      setImageError('Unable to read this image. Please try another.');
      setImageReading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveMachine = (e) => {
    e?.preventDefault();
    if (!brand.trim() || !model.trim() || !year.trim() || imageReading || loadError) return;
    if (!/^\d{4}$/.test(year.trim())) {
      setFormError('Enter a four-digit year.');
      return;
    }
    setFormError('');

    const newMachine = {
      id: `bike-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      brand: brand.trim(),
      model: model.trim(),
      year: year.trim(),
      engineCc: engineCc.trim(),
      mileage: mileage.trim(),
      alias: alias.trim() || `${brand.trim()} ${model.trim()}`,
      buildStory: buildStory.trim(),
      image: imagePreview
    };

    if (!persistMachines([newMachine, ...machines])) return;
    onSelectActiveBike?.(newMachine);

    // Reset Form
    setIsAddingMachine(false);
    setBrand('');
    setModel('');
    setYear('');
    setEngineCc('');
    setMileage('');
    setAlias('');
    setBuildStory('');
    setImagePreview(null);
    setImageError('');
  };

  const handleDeleteMachine = (id, e) => {
    e.stopPropagation();
    persistMachines(machines.filter(m => m.id !== id));
  };

  return (
    <div className={`fixed inset-0 z-[700] flex justify-center ${isAddingMachine ? 'bg-white' : 'bg-black/60 backdrop-blur-sm items-end sm:items-center sm:p-4'}`}>
      <div 
        className={`w-full max-w-md bg-white flex flex-col shadow-2xl border border-slate-100 overflow-hidden ${isAddingMachine ? 'h-full' : 'rounded-t-3xl sm:rounded-3xl max-h-[92vh] animate-in slide-in-from-bottom duration-200'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <button 
            type="button"
            aria-label={isAddingMachine ? 'Back to garage' : 'Close garage'}
            onClick={() => {
              if (isAddingMachine) setIsAddingMachine(false);
              else onClose();
            }}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
          >
            <X className="w-4 h-4" />
          </button>

          <h3 className="text-base font-bold text-slate-900">
            {isAddingMachine ? 'Add Machine' : 'My Garage'}
          </h3>

          {isAddingMachine ? (
            <button
              onClick={handleSaveMachine}
              disabled={!brand.trim() || !model.trim() || !year.trim() || imageReading || Boolean(loadError)}
              className="px-4 py-1.5 rounded-full bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-bold transition disabled:opacity-50"
            >
              Save
            </button>
          ) : (
            <button
              onClick={() => setIsAddingMachine(true)}
              disabled={Boolean(loadError)}
              className="w-8 h-8 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722] hover:bg-orange-100 transition"
              title="Add Bike"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {(loadError || saveError) && <p role="alert" className="text-xs text-red-600">{loadError || saveError}</p>}
          {loadError ? null : isAddingMachine ? (
            /* Bikerwala Add Machine Form matching screenshot 13.15.59 */
            <form onSubmit={handleSaveMachine} className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 tracking-tight">Machine Details</h4>

              <div className="grid grid-cols-2 gap-3">
                {/* Left: Brand, Model, Year */}
                <div className="space-y-3">
                  <div>
                    <label htmlFor="machine-brand" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      BRAND *
                    </label>
                    <input
                      type="text"
                      id="machine-brand"
                      placeholder="e.g. Ducati"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="machine-model" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      MODEL *
                    </label>
                    <input
                      type="text"
                      id="machine-model"
                      placeholder="e.g. Panigale"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="machine-year" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      YEAR *
                    </label>
                    <input
                      type="text"
                      id="machine-year"
                      inputMode="numeric"
                      placeholder="2024"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* Right: Upload Photo Box */}
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    IMAGE
                  </span>
                  <label className="w-full h-[155px] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-2 cursor-pointer hover:border-[#FF5722] hover:bg-orange-50/20 transition overflow-hidden relative">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <div className="flex flex-col items-center text-slate-400">
                        <Camera className="w-8 h-8 mb-1" />
                        <span className="text-xs font-semibold">Upload</span>
                      </div>
                    )}
                    <input type="file" aria-label="Machine photo" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} className="sr-only" />
                  </label>
                  <p className="mt-1 text-[10px] text-slate-500">JPEG, PNG or WebP up to 300 KB</p>
                  {imageError && <p role="alert" className="mt-1 text-xs text-red-600">{imageError}</p>}
                </div>
              </div>

              {/* Engine CC */}
              <div>
                <label htmlFor="machine-engine" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  ENGINE CC
                </label>
                <input
                  type="text"
                  id="machine-engine"
                  placeholder="e.g. 1000cc"
                  value={engineCc}
                  onChange={(e) => setEngineCc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                />
              </div>

              {/* Mileage & Alias */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="machine-mileage" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    MILEAGE (KM)
                  </label>
                  <input
                    type="text"
                    id="machine-mileage"
                    placeholder="e.g. 4500"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label htmlFor="machine-alias" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    CUSTOM ALIAS
                  </label>
                  <input
                    type="text"
                    id="machine-alias"
                    placeholder="e.g. The Beast"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Build Story */}
              <div>
                <label htmlFor="machine-story" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  BUILD STORY
                </label>
                <textarea
                  id="machine-story"
                  rows={3}
                  placeholder="Modifications, parts breakdown, or your journey with this machine..."
                  value={buildStory}
                  onChange={(e) => setBuildStory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition resize-none"
                />
              </div>
              {formError && <p role="alert" className="text-xs text-red-600">{formError}</p>}
            </form>
          ) : machines.length === 0 ? (
            /* Bikerwala Empty Garage State */
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <Bike className="w-10 h-10" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">Your Garage is Empty</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Add your motorcycle's specs, photo and build story on this device.
              </p>
              <button
                onClick={() => setIsAddingMachine(true)}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#FF5722] text-white text-xs font-bold shadow-md hover:bg-[#F4511E] transition flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Machine</span>
              </button>
            </div>
          ) : (
            /* Garage Machine Cards */
            <div className="space-y-3">
              {machines.map((machine) => (
                <div
                  key={machine.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition relative"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button type="button" onClick={() => onSelectActiveBike?.(machine)} aria-label={`Select ${machine.alias || `${machine.brand} ${machine.model}`} as active bike`} className="flex items-center gap-3 min-w-0 text-left">
                      {machine.image ? (
                        <img 
                          src={machine.image} 
                          alt={machine.alias} 
                          className="w-14 h-14 rounded-xl object-cover border border-slate-100" 
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722]">
                          <Bike className="w-7 h-7" />
                        </div>
                      )}

                      <div>
                        <h4 className="text-sm font-bold text-slate-900">{machine.alias || `${machine.brand} ${machine.model}`}</h4>
                        <p className="text-xs text-slate-500 font-medium">
                          {machine.brand} {machine.model} • {machine.year}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          {machine.engineCc && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
                              {machine.engineCc}
                            </span>
                          )}
                          {machine.mileage && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
                              {machine.mileage} KM
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={(e) => handleDeleteMachine(machine.id, e)}
                      aria-label={`Remove ${machine.alias || `${machine.brand} ${machine.model}`}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition"
                      title="Remove Bike"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {machine.buildStory && (
                    <p className="text-xs text-slate-600 mt-3 pt-2 border-t border-slate-100 line-clamp-2">
                      {machine.buildStory}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
