import React from 'react';

export default function MapViewToggle({ mode, onChange, loading }) {
  return (
    <div role="group" aria-label="Map view" className="flex rounded-full bg-white border border-slate-200 shadow-md p-1">
      {['2d', '3d'].map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          aria-label={`${value.toUpperCase()} map${value === '3d' && loading ? ', loading' : ''}`}
          disabled={value === '3d' && loading}
          onClick={() => onChange(value)}
          className={`rounded-full px-3 py-2 text-xs font-bold disabled:opacity-50 ${mode === value ? 'bg-[#FF5722] text-white' : 'text-slate-700'}`}
        >
          {value.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
