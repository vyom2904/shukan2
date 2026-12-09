import { motion } from 'framer-motion';
import { prettyPlate, roleLabel, titleCase, typeLabel, vehicleTitle, visiblePhone } from '../lib/format.js';
import { BikeIcon, CarIcon, MapPinIcon, ScooterIcon } from './Icons.jsx';
import CallButtons from './CallButtons.jsx';
import PlateBadge from './ui/PlateBadge.jsx';
import Chip from './ui/Chip.jsx';
import Avatar from './ui/Avatar.jsx';

function TypeIcon({ type, className = 'h-6 w-6' }) {
  if (type === 'bike') return <BikeIcon className={className} />;
  if (type === 'scooter') return <ScooterIcon className={className} />;
  return <CarIcon className={className} />;
}

/** One vehicle: plate first, then the owner and the two big actions. */
export default function VehicleCard({ vehicle, onContact }) {
  const owner = vehicle.owner || {};

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="card overflow-hidden p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <PlateBadge value={vehicle.vehicleNumber} />
          <p className="mt-2 truncate text-base font-semibold text-slate-800 dark:text-slate-100">
            {vehicleTitle(vehicle)}
            {vehicle.color ? (
              <span className="font-normal text-slate-500 dark:text-slate-400"> · {titleCase(vehicle.color)}</span>
            ) : null}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip>{typeLabel(vehicle.type)}</Chip>
            {vehicle.parkingSlot ? (
              <Chip icon={MapPinIcon}>Slot {vehicle.parkingSlot}</Chip>
            ) : null}
          </div>
        </div>

        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <TypeIcon type={vehicle.type} />
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <Avatar name={owner.name} photoUrl={owner.photoUrl} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-semibold leading-tight">{owner.name || 'Unknown owner'}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Flat <span className="font-semibold">{owner.flatLabel || '—'}</span>
            {owner.role ? ` · ${roleLabel(owner.role)}` : ''}
          </p>
          {owner.phone ? (
            <p className="font-mono text-sm text-slate-500 dark:text-slate-400">{visiblePhone(owner.phone)}</p>
          ) : null}
        </div>
      </div>

      {owner.phone ? (
        <CallButtons
          phone={owner.phone}
          name={owner.name}
          vehicleNumber={prettyPlate(vehicle.vehicleNumber)}
          onContact={onContact}
        />
      ) : null}
    </motion.article>
  );
}
