import { useEffect } from 'react';

// popup used for every add/edit form
// usage: <Modal open={show} title="Add Customer" onClose={() => setShow(false)}>...form...</Modal>
export default function Modal({ open, title, onClose, children }) {
  // close when the Escape key is pressed
  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      {/* stopPropagation so clicking inside the box doesn't close it */}
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}