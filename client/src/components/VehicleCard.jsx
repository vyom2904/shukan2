import { prettyPlate, roleLabel, titleCase, typeLabel, vehicleTitle, visiblePhone } from '../lib/format.js';
import { BikeIcon, CarIcon, ScooterIcon } from './Icons.jsx';
import CallButtons from './CallButtons.jsx';

function TypeIcon({ type }) {
  const className = 'h-7 w-7';
  if (type === 'bike') return <BikeIcon className={className} />;
  if (type === 'scooter') return <ScooterIcon className={className} />;
  return <CarIcon className={className} />;
}

export default function VehicleCard({ vehicle, onContact }) {
  const owner = vehicle.owner || {};
  const name = vehicleTitle(vehicle);

  return (
    <article className="card animate-fade-in overflow-hidden p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="plate break-all">{prettyPlate(vehicle.vehicleNumber)}</p>
          <p className="mt-1 text-base font-medium text-slate-700 dark:text-slate-200">
            {name}
            {vehicle.color ? <span className="text-slate-500 dark:text-slate-400"> · {titleCase(vehicle.color)}</span> : null}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {typeLabel(vehicle.type)}
            </span>
            {vehicle.parkingSlot ? (
              <span className="chip bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Slot {vehicle.parkingSlot}
              </span>
            ) : null}
          </div>
        </div>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <TypeIcon type={vehicle.type} />
        </span>
      </div>

      <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <p className="section-title">Owner</p>
        <p className="mt-0.5 text-lg font-semibold leading-tight">{owner.name || 'Unknown'}</p>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Flat <span className="font-semibold">{owner.flatLabel || '—'}</span>
          {owner.role ? ` · ${roleLabel(owner.role)}` : ''}
        </p>
        {owner.phone ? (
          <p className="mt-1 font-mono text-sm text-slate-500 dark:text-slate-400">{visiblePhone(owner.phone)}</p>
        ) : null}
      </div>

      {owner.phone ? (
        <CallButtons
          phone={owner.phone}
          name={owner.name}
          vehicleNumber={vehicle.vehicleNumber}
          onContact={onContact}
        />
      ) : null}
    </article>
  );
}
