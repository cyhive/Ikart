import React from 'react';
import { EyeRx, LensType, Prescription } from '../types/optical';

interface RxMatrixEditorProps {
  value: Prescription;
  onChange: (next: Prescription) => void;
  savedPrescriptions?: Prescription[];
  onLoadSaved?: (rx: Prescription) => void;
}

const LENS_TYPES: LensType[] = [
  'Single Vision',
  'Progressive',
  'Bifocal',
  'Zero Power / Blue Cut',
  'Reading',
];

const QUICK_POWERS = [
  '0.00',
  '-0.50',
  '-1.00',
  '-1.50',
  '-2.00',
  '-2.50',
  '-3.00',
  '+0.50',
  '+1.00',
  '+1.50',
  '+2.00',
];

export const RxMatrixEditor: React.FC<RxMatrixEditorProps> = ({
  value,
  onChange,
  savedPrescriptions = [],
  onLoadSaved,
}) => {
  const updateEye = (eye: 'od' | 'os', field: keyof EyeRx, nextVal: string) => {
    onChange({
      ...value,
      [eye]: {
        ...value[eye],
        [field]: nextVal,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Lens Type
            </label>
            <select
              value={value.lensType}
              onChange={(e) =>
                onChange({ ...value, lensType: e.target.value as LensType })
              }
              className="h-9 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-sky-700 focus:outline-none"
            >
              {LENS_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {lt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Optometrist / Clinic
            </label>
            <input
              type="text"
              value={value.optometrist}
              onChange={(e) => onChange({ ...value, optometrist: e.target.value })}
              placeholder="Dr. Name"
              className="h-9 w-44 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Binocular PD (mm)
            </label>
            <input
              type="text"
              value={value.pdTotal}
              onChange={(e) => onChange({ ...value, pdTotal: e.target.value })}
              placeholder="62"
              className="h-9 w-24 rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
        </div>

        {savedPrescriptions.length > 0 && onLoadSaved && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Load Saved Rx:</span>
            <select
              defaultValue=""
              onChange={(e) => {
                const found = savedPrescriptions.find((r) => r.id === e.target.value);
                if (found) onLoadSaved(found);
              }}
              className="h-9 rounded-md border border-sky-200 bg-sky-50/60 px-2.5 text-xs font-medium text-sky-900 focus:border-sky-700 focus:outline-none"
            >
              <option value="" disabled>
                Select previous Rx ({savedPrescriptions.length})
              </option>
              {savedPrescriptions.map((rx) => (
                <option key={rx.id} value={rx.id}>
                  {rx.date} · {rx.lensType} (OD {rx.od.sph || '0.00'} / OS {rx.os.sph || '0.00'})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-600">
              <th className="px-3 py-2 w-28">Eye</th>
              <th className="px-2 py-2">SPH (Sphere)</th>
              <th className="px-2 py-2">CYL (Cylinder)</th>
              <th className="px-2 py-2">AXIS (0–180°)</th>
              <th className="px-2 py-2">ADD (Near)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 bg-white">
            <tr>
              <td className="px-3 py-2 text-xs font-semibold text-slate-800">
                OD (Right)
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  list="ikart-power-presets"
                  value={value.od.sph}
                  onChange={(e) => updateEye('od', 'sph', e.target.value)}
                  placeholder="0.00"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  list="ikart-power-presets"
                  value={value.od.cyl}
                  onChange={(e) => updateEye('od', 'cyl', e.target.value)}
                  placeholder="0.00"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  value={value.od.axis}
                  onChange={(e) => updateEye('od', 'axis', e.target.value)}
                  placeholder="180"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  value={value.od.add}
                  onChange={(e) => updateEye('od', 'add', e.target.value)}
                  placeholder="+1.50"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
            </tr>
            <tr>
              <td className="px-3 py-2 text-xs font-semibold text-slate-800">
                OS (Left)
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  list="ikart-power-presets"
                  value={value.os.sph}
                  onChange={(e) => updateEye('os', 'sph', e.target.value)}
                  placeholder="0.00"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  list="ikart-power-presets"
                  value={value.os.cyl}
                  onChange={(e) => updateEye('os', 'cyl', e.target.value)}
                  placeholder="0.00"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  value={value.os.axis}
                  onChange={(e) => updateEye('os', 'axis', e.target.value)}
                  placeholder="180"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
              <td className="px-2 py-2">
                <input
                  type="text"
                  value={value.os.add}
                  onChange={(e) => updateEye('os', 'add', e.target.value)}
                  placeholder="+1.50"
                  className="h-8 w-full rounded border border-slate-200 px-2 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <datalist id="ikart-power-presets">
        {QUICK_POWERS.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">
          Fitting / Optometry Notes
        </label>
        <input
          type="text"
          value={value.notes || ''}
          onChange={(e) => onChange({ ...value, notes: e.target.value })}
          placeholder="e.g., Segment height 19mm, vertex distance 12mm"
          className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
        />
      </div>
    </div>
  );
};
