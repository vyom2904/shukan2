import { useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { phoneDial, prettyPlate, roleLabel, vehicleTitle, visiblePhone } from '../lib/format.js';
import { BikeIcon, CarIcon, ChevronDownIcon, PhoneIcon, ScooterIcon, WhatsAppIcon } from './Icons.jsx';
import CallButtons from './CallButtons.jsx';
import Avatar from './ui/Avatar.jsx';
import Chip from './ui/Chip.jsx';

function TypeIcon({ type, className = 'h-4 w-4' }) {
  if (type === 'bike') return <BikeIcon className={className} />;
  if (type === 'scooter') return <ScooterIcon className={className} />;
  return <CarIcon className={className} />;
}

function VehicleRow({ vehicle, ownerName }) {
  const dial = phoneDial(vehicle.owner?.phone || '');
  const message = `Hi ${ownerName}, this is a resident of the society. Your vehicle ${prettyPlate(
    vehicle.vehicleNumber
  )} is blocking a vehicle in the parking area. Could you please move it? Thank you.`;

  return (
    <li className="flex items-center gap-2 rounded-xl bg-white px-2.5 py-2 dark:bg-slate-900">
      <TypeIcon type={vehicle.type} className="h-4 w-4 shrink-0 text-slate-400" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-sm font-semibold tracking-wide">{prettyPlate(vehicle.vehicleNumber)}</p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          {vehicleTitle(vehicle)}
          {vehicle.parkingSlot ? ` · Slot ${vehicle.parkingSlot}` : ''}
        </p>
      </div>
      {dial ? (
        <div className="flex shrink-0 gap-1">
          <a
            href={`tel:${dial}`}
            className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
            aria-label={`Call about ${vehicle.vehicleNumber}`}
          >
            <PhoneIcon className="h-4 w-4" />
          </a>
          <a
            href={`https://wa.me/${dial.replace(/^\+/, '')}?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="grid h-9 w-9 place-items-center rounded-lg bg-[#25d366]/15 text-[#128c4a] dark:text-[#25d366]"
            aria-label={`WhatsApp about ${vehicle.vehicleNumber}`}
          >
            <WhatsAppIcon className="h-4 w-4" />
          </a>
        </div>
      ) : null}
    </li>
  );
}

/** One resident: avatar, flat, role, and their vehicles behind a tap. */
export default function MemberCard({ member }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const vehicles = member.vehicles || [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="card overflow-hidden p-4"
    >
      <div className="flex items-start gap-3">
        <Avatar name={member.name} photoUrl={member.photoUrl} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold leading-tight">{member.name}</p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Flat <span className="font-semibold">{member.flatLabel}</span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Chip tone="brand">{roleLabel(member.role)}</Chip>
            {member.phone ? (
              <span className="font-mono text-sm text-slate-500 dark:text-slate-400">{visiblePhone(member.phone)}</span>
            ) : null}
          </div>
        </div>
      </div>

      {vehicles.length ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={panelId}
            className="flex min-h-[2.75rem] w-full items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span>
              {vehicles.length} vehicle{vehicles.length > 1 ? 's' : ''}
            </span>
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence initial={false}>
            {open ? (
              <motion.div
                id={panelId}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <ul className="mt-2 space-y-1.5">
                  {vehicles.map((vehicle) => (
                    <VehicleRow key={vehicle.id} vehicle={vehicle} ownerName={member.name} />
                  ))}
                </ul>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No vehicles registered.</p>
      )}

      {member.phone ? <CallButtons phone={member.phone} name={member.name} /> : null}
    </motion.article>
  );
}
