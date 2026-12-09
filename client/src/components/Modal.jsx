import BottomSheet from './ui/BottomSheet.jsx';

/** Kept for existing screens: a sheet on phones, a dialog on desktop. */
export default function Modal({ open, title, description, onClose, children, wide = false }) {
  return (
    <BottomSheet open={open} title={title} description={description} onClose={onClose} wide={wide}>
      {children}
    </BottomSheet>
  );
}
