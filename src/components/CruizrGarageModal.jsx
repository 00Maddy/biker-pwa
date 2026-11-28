import React, { useState, useEffect } from 'react';
import { X, Bike, Camera, Plus, Trash2, Check, Sparkles, Wrench } from 'lucide-react';

export default function CruizrGarageModal({
  isOpen,
  onClose,
  onSelectActiveBike
}) {
  const [machines, setMachines] = useState(() => {
    try {
      const saved = localStorage.getItem('cruizr_garage_machines');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isAddingMachine, setIsAddingMachine] = useState(false);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('2024');
  const [engineCc, setEngineCc] = useState('');
  const [mileage, setMileage] = useState('');
  const [alias, setAlias] = useState('');
  const [buildStory, setBuildStory] = useState('');
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    localStorage.setItem('cruizr_garage_machines', JSON.stringify(machines));
  }, [machines]);

  if (!isOpen) return null;

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveMachine = (e) => {
    e?.preventDefault();
    if (!brand.trim() || !model.trim()) return;

    const newMachine = {
      id: `bike-${Date.now()}`,
      brand: brand.trim(),
      model: model.trim(),
      year: year.trim() || '2024',
      engineCc: engineCc.trim() || '650cc',
      mileage: mileage.trim() || '0',
      alias: alias.trim() || `${brand} ${model}`,
      buildStory: buildStory.trim(),
      image: imagePreview
    };

    const updated = [newMachine, ...machines];
    setMachines(updated);
    onSelectActiveBike?.(newMachine);

    // Reset Form
    setIsAddingMachine(false);
    setBrand('');
    setModel('');
    setYear('2024');
    setEngineCc('');
    setMileage('');
    setAlias('');
    setBuildStory('');
    setImagePreview(null);
  };

  const handleDeleteMachine = (id, e) => {
    e.stopPropagation();
    const filtered = machines.filter(m => m.id !== id);
    setMachines(filtered);
  };

  return (
    <div className="fixed inset-0 z-[700] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div 
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <button 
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
              disabled={!brand.trim() || !model.trim()}
              className="px-4 py-1.5 rounded-full bg-[#FF5722] hover:bg-[#F4511E] text-white text-xs font-bold transition disabled:opacity-50"
            >
              Save
            </button>
          ) : (
            <button
              onClick={() => setIsAddingMachine(true)}
              className="w-8 h-8 rounded-full bg-orange-50 border border-orange-100 flex items-center justify-center text-[#FF5722] hover:bg-orange-100 transition"
              title="Add Bike"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {isAddingMachine ? (
            /* Cruizr Add Machine Form matching screenshot 13.15.59 */
            <form onSubmit={handleSaveMachine} className="space-y-4">
              <h4 className="text-sm font-bold text-slate-900 tracking-tight">Machine Details</h4>

              <div className="grid grid-cols-2 gap-3">
                {/* Left: Brand, Model, Year */}
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      BRAND *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ducati"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      MODEL *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Panigale"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                      YEAR *
                    </label>
                    <input
                      type="text"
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
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    IMAGE
                  </label>
                  <label className="w-full h-[155px] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-2 cursor-pointer hover:border-[#FF5722] hover:bg-orange-50/20 transition overflow-hidden relative">
                    {imagePreview ? (
                      <img src={imagePreview} alt="Preview" className="w-full h-full object-cover rounded-xl" />
                    ) : (
                      <div className="flex flex-col items-center text-slate-400">
                        <Camera className="w-8 h-8 mb-1" />
                        <span className="text-xs font-semibold">Upload</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Engine CC */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  ENGINE CC
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1000cc"
                  value={engineCc}
                  onChange={(e) => setEngineCc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                />
              </div>

              {/* Mileage & Alias */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    MILEAGE (KM)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 4500"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    CUSTOM ALIAS
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. The Beast"
                    value={alias}
                    onChange={(e) => setAlias(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Build Story */}
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  BUILD STORY
                </label>
                <textarea
                  rows={3}
                  placeholder="Modifications, parts breakdown, or your journey with this machine..."
                  value={buildStory}
                  onChange={(e) => setBuildStory(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF5722] focus:bg-white transition resize-none"
                />
              </div>
            </form>
          ) : machines.length === 0 ? (
            /* Cruizr Empty Garage State */
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                <Bike className="w-10 h-10" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">Your Garage is Empty</h4>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Add your motorcycle to display its specs, photo, and build story to your convoy squad!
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
                  onClick={() => onSelectActiveBike?.(machine)}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition cursor-pointer relative"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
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
                    </div>

                    <button
                      onClick={(e) => handleDeleteMachine(machine.id, e)}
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
