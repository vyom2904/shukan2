/**
 * One icon set for the whole app: lucide-react.
 * The old export names are kept so existing screens keep working.
 */
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bike,
  Car,
  CarFront,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Download,
  FileSpreadsheet,
  Inbox,
  Info,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Pencil,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  SearchX,
  Settings,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';

function make(Icon) {
  return function IconWrapper({ className = 'h-5 w-5', strokeWidth = 2, ...props }) {
    return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" {...props} />;
  };
}

export const SearchIcon = make(Search);
export const SearchXIcon = make(SearchX);
export const XIcon = make(X);
export const XCircleIcon = make(XCircle);
export const PhoneIcon = make(Phone);
export const CarIcon = make(Car);
export const CarFrontIcon = make(CarFront);
export const BikeIcon = make(Bike);
export const ScooterIcon = make(Bike);
export const ShieldIcon = make(ShieldCheck);
export const ShieldAlertIcon = make(ShieldAlert);
export const UserIcon = make(User);
export const UsersIcon = make(Users);
export const PlusIcon = make(Plus);
export const TrashIcon = make(Trash2);
export const EditIcon = make(Pencil);
export const DownloadIcon = make(Download);
export const UploadIcon = make(Upload);
export const SunIcon = make(Sun);
export const MoonIcon = make(Moon);
export const LogOutIcon = make(LogOut);
export const CheckIcon = make(Check);
export const CheckCircleIcon = make(CheckCircle2);
export const AlertIcon = make(AlertTriangle);
export const RefreshIcon = make(RefreshCw);
export const CopyIcon = make(Copy);
export const SpinnerIcon = make(Loader2);
export const ChevronDownIcon = make(ChevronDown);
export const ChevronRightIcon = make(ChevronRight);
export const ArrowLeftIcon = make(ArrowLeft);
export const ArrowRightIcon = make(ArrowRight);
export const MapPinIcon = make(MapPin);
export const KeyIcon = make(KeyRound);
export const InfoIcon = make(Info);
export const MenuIcon = make(Menu);
export const SettingsIcon = make(Settings);
export const ClipboardIcon = make(ClipboardList);
export const QrIcon = make(QrCode);
export const FileIcon = make(FileSpreadsheet);
export const InboxIcon = make(Inbox);
export const DashboardIcon = make(LayoutDashboard);
export const ShareIcon = make(Share2);
export const PhoneDeviceIcon = make(Smartphone);
export const ClockIcon = make(Clock);
export const WifiOffIcon = make(WifiOff);

/** WhatsApp has no lucide icon, so keep the brand mark. */
export function WhatsAppIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.6 2 2.2 6.4 2.2 11.84c0 1.74.46 3.44 1.32 4.94L2 22l5.36-1.4a9.83 9.83 0 0 0 4.68 1.2h.01c5.43 0 9.84-4.4 9.84-9.84C21.89 6.4 17.48 2 12.04 2Zm5.78 14.03c-.24.68-1.4 1.3-1.94 1.35-.54.06-1.05.24-3.5-.73-2.95-1.16-4.8-4.2-4.95-4.4-.15-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.02-2.41.26-.3.58-.37.78-.37l.56.01c.18 0 .42-.07.65.5.24.58.82 2 .89 2.14.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.3.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.45.29.15.46.12.63-.07.17-.2.72-.84.92-1.13.19-.29.38-.24.64-.14.26.1 1.67.79 1.96.93.29.15.48.22.55.34.07.13.07.73-.17 1.41Z" />
    </svg>
  );
}
