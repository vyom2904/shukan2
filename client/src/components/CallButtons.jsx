import { phoneDial } from '../lib/format.js';
import { PhoneIcon, WhatsAppIcon } from './Icons.jsx';

/** Two large thumb-sized actions: Call and WhatsApp. */
export default function CallButtons({ phone, name, vehicleNumber, compact = false }) {
  const dial = phoneDial(phone);
  const waNumber = dial.replace(/^\+/, '');

  const message = vehicleNumber
    ? `Hi ${name}, this is a resident of the society. Your vehicle ${vehicleNumber} is blocking a vehicle in the parking area. Could you please move it? Thank you.`
    : `Hi ${name}, this is a resident of the society.`;

  return (
    <div className={`grid grid-cols-2 gap-3 ${compact ? 'mt-2' : 'mt-4'}`}>
      <a href={`tel:${dial}`} className="btn-call" aria-label={`Call ${name} at ${dial}`}>
        <PhoneIcon className="h-5 w-5" />
        Call
      </a>
      <a
        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-whatsapp"
        aria-label={`Message ${name} on WhatsApp`}
      >
        <WhatsAppIcon className="h-5 w-5" />
        WhatsApp
      </a>
    </div>
  );
}
