import React, { useState } from 'react';

const genders = ['Male', 'Female', 'Other'];
const categories = ['Sports', 'Cruiser', 'Adventure', 'Touring', 'Scooter', 'Electric'];
const levels = ['Beginner', 'Intermediate', 'Advanced'];

export default function BikerwalaRiderSetup({ onSave, onSkip }) {
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');
  const [bikeCategory, setBikeCategory] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [error, setError] = useState('');
  const completed = [age, gender, city.trim(), bikeCategory, experienceLevel].filter(Boolean).length;

  const choices = (values, selected, onChange, label) => (
    <div role="group" aria-label={label} className="grid grid-cols-3 gap-2">
      {values.map((value) => (
        <button key={value} type="button" aria-pressed={selected === value} onClick={() => onChange(value)} className={`min-w-0 rounded-2xl border px-1 py-3 text-xs font-bold ${selected === value ? 'border-[#FF5722] bg-orange-50 text-[#E64A19]' : 'border-slate-200 bg-white text-slate-600'}`}>
          {value}
        </button>
      ))}
    </div>
  );

  const submit = (event) => {
    event.preventDefault();
    if (age && (!Number.isInteger(Number(age)) || Number(age) < 1 || Number(age) > 120)) {
      setError('Enter an age between 1 and 120, or leave it blank.');
      return;
    }
    const fields = {};
    if (age) fields.age = age;
    if (gender) fields.gender = gender;
    if (city.trim()) fields.city = city.trim();
    if (bikeCategory) fields.bikeCategory = bikeCategory;
    if (experienceLevel) fields.experienceLevel = experienceLevel;
    if (!onSave(fields)) setError('Unable to save your rider profile on this device. Please try again.');
  };

  return (
    <main className="min-h-[100dvh] bg-[#F4F6F9] overflow-y-auto px-5 py-6 text-slate-900">
      <form onSubmit={submit} className="max-w-md mx-auto space-y-5">
        <div>
          <div className="flex items-center justify-between text-xs font-bold"><span className="text-[#FF5722]">RIDER SETUP</span><span className="text-slate-500">{completed}/5 completed</span></div>
          <div className="mt-2 h-1.5 rounded-full bg-slate-200"><div className="h-full rounded-full bg-[#FF5722]" style={{ width: `${completed * 20}%` }} /></div>
        </div>
        <div>
          <h1 className="text-2xl font-black">Complete Your Profile</h1>
          <p className="mt-1 text-sm text-slate-500">Personalize your rider profile. You can change these details later.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <label className="block text-sm font-bold">Age
            <input type="number" inputMode="numeric" min="1" max="120" value={age} onChange={(event) => setAge(event.target.value)} placeholder="25" className="mt-2 w-full min-w-0 rounded-2xl bg-slate-200 px-3 py-3 text-sm font-normal outline-none focus:ring-2 focus:ring-orange-400" />
          </label>
          <div className="col-span-2"><p className="mb-2 text-sm font-bold">Gender</p>{choices(genders, gender, setGender, 'Gender')}</div>
        </div>
        <label className="block text-sm font-bold">City
          <input type="text" value={city} onChange={(event) => setCity(event.target.value)} placeholder="e.g. Delhi, Bangalore, Mumbai" className="mt-2 w-full rounded-2xl bg-slate-200 px-4 py-3 text-sm font-normal outline-none focus:ring-2 focus:ring-orange-400" />
        </label>
        <div><p className="mb-2 text-sm font-bold">What do you ride?</p>{choices(categories, bikeCategory, setBikeCategory, 'Bike category')}</div>
        <div><p className="mb-2 text-sm font-bold">Riding experience</p>{choices(levels, experienceLevel, setExperienceLevel, 'Riding experience')}</div>
        <p className="rounded-2xl bg-slate-200 px-4 py-3 text-xs text-slate-600">Public profile visibility and referral codes are not available yet.</p>
        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
        <button type="submit" className="w-full rounded-full bg-[#FF5722] px-5 py-4 text-sm font-bold text-white">Finish Setup &amp; Ride</button>
        <button type="button" onClick={onSkip} className="w-full py-2 text-sm font-bold text-slate-500">Skip for now</button>
      </form>
    </main>
  );
}
