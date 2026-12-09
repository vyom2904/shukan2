import { phoneDial } from '../lib/format.js';
import { PhoneIcon, WhatsAppIcon } from './Icons.jsx';

export default function CallButtons({ phone, name, vehicleNumber, compact = false }) {
  const dial = phoneDial(phone);
  const waNumber = dial.replace(/^\+/, '');

  const message = vehicleNumber
    ? `Hi ${name}, this is a resident of the society. Your vehicle ${vehicleNumber} is blocking a vehicle in the parking area. Could you please move it? Thank you.`
    : `Hi ${name}, this is a resident of the society.`;

  return (
    <div className={`grid grid-cols-2 gap-3 ${compact ? 'mt-2' : 'mt-3'}`}>
      <a
        href={`tel:${dial}`}
        className="btn bg-emerald-600 text-white shadow-sm hover:bg-emerald-700"
        aria-label={`Call ${name} at ${dial}`}
      >
        <PhoneIcon />
        Call
      </a>
      <a
        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn bg-[#25d366] text-slate-900 shadow-sm hover:bg-[#1fbe5b]"
        aria-label={`Message ${name} on WhatsApp`}
      >
        <WhatsAppIcon />
        WhatsApp
      </a>
    </div>
  );
}
