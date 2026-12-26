import Swal from 'sweetalert2';

export const retroSwal = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  customClass: {
    popup: 'retro-swal-popup',
    title: 'retro-swal-title',
    htmlContainer: 'retro-swal-html',
    actions: 'retro-swal-actions',
    confirmButton: 'retro-swal-confirm',
    cancelButton: 'retro-swal-cancel',
  },
});

export function showSuccessAlert(title, text) {
  return retroSwal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonText: 'OK',
  });
}

export function showErrorAlert(title, text) {
  return retroSwal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonText: 'Tutup',
  });
}

export async function showWarningConfirm({
  title,
  text,
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
}) {
  const result = await retroSwal.fire({
    icon: 'warning',
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
  });

  return result.isConfirmed;
}
