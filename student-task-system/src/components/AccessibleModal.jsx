import { useEffect, useRef } from "react";

export default function AccessibleModal({
  label,
  busy,
  onDismiss,
  children,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  function handleCancel(event) {
    event.preventDefault();

    if (!busy) {
      onDismiss();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal modal-bottom sm:modal-middle"
      aria-label={label}
      onCancel={handleCancel}
    >
      <div className="modal-box rounded-t-3xl sm:rounded-3xl">
        {children}
      </div>
    </dialog>
  );
}
