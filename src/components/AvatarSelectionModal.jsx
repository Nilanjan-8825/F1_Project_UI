import { useState, useRef, useCallback } from 'react';
import { X, Upload, Check } from 'lucide-react';
import { DriverPortrait } from './F1MediaComponents';

const DRIVER_PRESETS = [
  { id: 'driver-ver', code: 'VER', number: 1, label: 'Verstappen', team: 'Red Bull Racing', color: '#3671C6' },
  { id: 'driver-nor', code: 'NOR', number: 4, label: 'Norris', team: 'McLaren', color: '#FF8000' },
  { id: 'driver-lec', code: 'LEC', number: 16, label: 'Leclerc', team: 'Ferrari', color: '#E80020' },
  { id: 'driver-ham', code: 'HAM', number: 44, label: 'Hamilton', team: 'Ferrari', color: '#E80020' },
  { id: 'driver-pia', code: 'PIA', number: 81, label: 'Piastri', team: 'McLaren', color: '#FF8000' },
  { id: 'driver-rus', code: 'RUS', number: 63, label: 'Russell', team: 'Mercedes', color: '#27F4D2' },
  { id: 'driver-sai', code: 'SAI', number: 55, label: 'Sainz', team: 'Williams', color: '#64C4FF' },
  { id: 'driver-alo', code: 'ALO', number: 14, label: 'Alonso', team: 'Aston Martin', color: '#229971' },
  { id: 'driver-ant', code: 'ANT', number: 12, label: 'Antonelli', team: 'Mercedes', color: '#27F4D2' },
];

export default function AvatarSelectionModal({ isOpen, onClose, currentAvatar, onSelectAvatar }) {
  const [selectedPreset, setSelectedPreset] = useState(
    currentAvatar?.type === 'driver' ? currentAvatar.id : null
  );
  const [customImage, setCustomImage] = useState(
    currentAvatar?.type === 'custom' ? currentAvatar.src : null
  );
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileRead = useCallback((file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      setCustomImage(e.target.result);
      setSelectedPreset(null);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      handleFileRead(file);
    },
    [handleFileRead]
  );

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleFileInput = useCallback(
    (e) => {
      const file = e.target.files[0];
      handleFileRead(file);
    },
    [handleFileRead]
  );

  const handleSelectPreset = (preset) => {
    setSelectedPreset(preset.id);
    setCustomImage(null);
  };

  const handleApply = () => {
    if (customImage) {
      onSelectAvatar({ type: 'custom', src: customImage, id: 'custom' });
    } else if (selectedPreset) {
      const preset = DRIVER_PRESETS.find((p) => p.id === selectedPreset);
      if (preset) {
        onSelectAvatar({
          type: 'driver',
          id: preset.id,
          code: preset.code,
          number: preset.number,
          label: preset.label,
          team: preset.team,
          color: preset.color,
        });
      }
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md bg-[#12141D] border border-[#232736] rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#232736] bg-[#0E1018]">
          <div>
            <h2 className="font-heading font-bold italic uppercase text-base text-white tracking-wide">
              Select Driver Profile
            </h2>
            <p className="text-[11px] text-slate-400">
              Official studio portraits or custom Pit Wall badge
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          <div>
            <p className="text-[11px] font-mono text-slate-400 uppercase tracking-wider font-semibold mb-3">
              F1 Driver Portraits
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {DRIVER_PRESETS.map((preset) => {
                const isSelected = selectedPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`relative group flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-all duration-200 ${
                      isSelected
                        ? 'border-[#E10600] bg-[#E10600]/10 shadow-lg shadow-[#E10600]/15'
                        : 'border-[#232736] bg-[#0B0C10] hover:border-slate-600'
                    }`}
                  >
                    <DriverPortrait
                      code={preset.code}
                      team={preset.team}
                      number={preset.number}
                      year={2025}
                      size="md"
                      className="group-hover:scale-105 transition-transform"
                    />
                    <div className="flex items-center gap-1 leading-none mt-0.5">
                      <span className="font-mono text-[10px] font-bold text-slate-400">
                        #{preset.number}
                      </span>
                      <span className="font-heading font-bold italic uppercase text-xs text-white">
                        {preset.code}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-[#E10600] rounded-full flex items-center justify-center shadow">
                        <Check className="w-3 h-3 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-mono text-slate-400 uppercase tracking-wider font-semibold mb-2.5">
              Custom Badge Upload
            </p>
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`relative cursor-pointer rounded-xl p-5 flex flex-col items-center gap-2.5 transition-all ${
                isDragging
                  ? 'border-2 border-dashed border-[#00E5FF] bg-[#00E5FF]/10'
                  : customImage
                    ? 'border border-[#E10600] bg-[#E10600]/5'
                    : 'border border-dashed border-[#2A3044] bg-[#0B0C10] hover:border-slate-500'
              }`}
            >
              {customImage ? (
                <div className="flex items-center gap-3.5">
                  <img
                    src={customImage}
                    alt="Custom avatar"
                    className="w-12 h-12 rounded-lg object-cover border border-[#E10600]"
                  />
                  <div className="text-left">
                    <p className="text-xs text-white font-semibold">Custom image ready</p>
                    <p className="text-[11px] text-slate-400">Click to replace file</p>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-[#E10600]" />
                  <div className="text-center">
                    <p className="text-xs text-white font-semibold">Upload Custom Image</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Drag & drop or browse PNG / JPG</p>
                  </div>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInput}
                className="hidden"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-5 py-4 border-t border-[#232736] bg-[#0E1018]">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg border border-[#262B3D] text-slate-300 hover:text-white hover:bg-white/5 transition-colors text-xs font-semibold uppercase tracking-wider"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!selectedPreset && !customImage}
            className="flex-1 px-4 py-2.5 rounded-lg bg-[#E10600] text-white font-heading font-bold italic uppercase tracking-wider text-xs hover:bg-[#B00500] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Save Profile
          </button>
        </div>
      </div>
    </div>
  );
}
