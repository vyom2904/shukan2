import { initials, prettyPlate, roleLabel, vehicleTitle, visiblePhone } from '../lib/format.js';
import { BikeIcon, CarIcon, ScooterIcon } from './Icons.jsx';
import CallButtons from './CallButtons.jsx';

function VehicleRow({ vehicle }) {
  const Icon = vehicle.type === 'bike' ? BikeIcon : vehicle.type === 'scooter' ? ScooterIcon : CarIcon;
  return (
    <li className="flex items-center gap-2 rounded-lg bg-white px-2.5 py-2 dark:bg-slate-900">
      <Icon className="h-4 w-4 shrink-0 text-slate-400" />
      <span className="font-mono text-sm font-semibold tracking-wide">{prettyPlate(vehicle.vehicleNumber)}</span>
      <span className="truncate text-sm text-slate-500 dark:text-slate-400">{vehicleTitle(vehicle)}</span>
    </li>
  );
}

export default function MemberCard({ member }) {
  return (
    <article className="card animate-fade-in overflow-hidden p-4">
      <div className="flex items-start gap-3">
        {member.photoUrl ? (
          <img
            src={member.photoUrl}
            alt=""
            className="h-14 w-14 shrink-0 rounded-full object-cover"
            onError={(event) => {
              event.currentTarget.style.display = 'none';
            }}
          />
        ) : (
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-100 text-lg font-bold text-brand-700 dark:bg-brand-900/50 dark:text-brand-200">
            {initials(member.name)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold leading-tight">{member.name}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Flat <span className="font-semibold">{member.flatLabel}</span> · {roleLabel(member.role)}
          </p>
          {member.phone ? (
            <p className="mt-0.5 font-mono text-sm text-slate-500 dark:text-slate-400">{visiblePhone(member.phone)}</p>
          ) : null}
        </div>
      </div>

      {member.vehicles?.length ? (
        <div className="mt-3 rounded-xl bg-slate-50 p-2 dark:bg-slate-800/60">
          <p className="section-title px-1 py-1">
            {member.vehicles.length} vehicle{member.vehicles.length > 1 ? 's' : ''}
          </p>
          <ul className="mt-1 space-y-1">
            {member.vehicles.map((vehicle) => (
              <VehicleRow key={vehicle.id} vehicle={vehicle} />
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No vehicles registered.</p>
      )}

      {member.phone ? <CallButtons phone={member.phone} name={member.name} /> : null}
    </article>
  );
}
