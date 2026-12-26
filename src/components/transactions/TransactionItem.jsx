import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Pencil, Trash2 } from 'lucide-react';
import { decodeTransactionNote } from '../../lib/finance';
import { formatRupiah, formatShortDate, formatTime } from '../../lib/format';

export function TransactionItem({
  transaction,
  category,
  sourceWallet,
  targetWallet,
  masked = false,
  onEdit,
  onDelete,
  showActions = true,
}) {
  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';
  const isCustom = category?.name?.toLowerCase() === 'custom';
  const { customLabel, noteText } = decodeTransactionNote(transaction.note, isCustom);

  const amountColor = isIncome
    ? 'text-[#6EE7B7]'
    : isTransfer
      ? 'text-[#D8C28A]'
      : 'text-[#F28B82]';

  const badgeBg = isIncome
    ? 'border-[#6EE7B7]/60 text-[#6EE7B7]'
    : isTransfer
      ? 'border-[#D8C28A]/60 text-[#D8C28A]'
      : 'border-[#F28B82]/60 text-[#F28B82]';

  const titleText = isCustom && customLabel
    ? customLabel
    : category?.name || (isIncome ? 'Pemasukan' : isTransfer ? 'Pindah Saldo' : 'Pengeluaran');

  const walletRouteLabel = isTransfer
    ? `${sourceWallet?.name || 'Dompet'} → ${targetWallet?.name || 'Dompet'}`
    : sourceWallet?.name || 'Dompet';

  const TypeIcon = isIncome
    ? ArrowDownLeft
    : isTransfer
      ? ArrowLeftRight
      : ArrowUpRight;

  return (
    <div
      data-tx-item
      className="bg-[#0F2A24] border-[1.5px] border-[#8FA39B]/70 rounded-[2px] p-2.5 flex items-start justify-between gap-2.5"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <div
          className={`w-7 h-7 shrink-0 flex items-center justify-center bg-[#173B32] border rounded-[2px] mt-0.5 ${badgeBg}`}
        >
          <TypeIcon className="w-3.5 h-3.5" />
        </div>

        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-[#F2EEE3] truncate">
              {titleText}
            </span>
            {isCustom && (
              <span className="text-[9px] px-1.5 py-0.5 bg-[#173B32] border border-[#6EE7B7]/60 text-[#6EE7B7] rounded-[2px] uppercase">
                Custom
              </span>
            )}
          </div>

          <p className="text-[10px] text-[#8FA39B]">
            {walletRouteLabel} • {formatShortDate(transaction.transaction_date)}{' '}
            {formatTime(transaction.transaction_date)}
          </p>

          {noteText && (
            <p className="text-[11px] text-[#D7D3C7] truncate">{noteText}</p>
          )}

          {transaction.admin_fee > 0 && (
            <p className="text-[10px] text-[#F28B82]">
              Biaya admin: {formatRupiah(transaction.admin_fee, { masked })}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <span className={`text-xs font-bold ${amountColor}`}>
          {isIncome ? '+' : isTransfer ? '⇄ ' : '-'}
          {formatRupiah(transaction.amount, { masked })}
        </span>

        {showActions && (onEdit || onDelete) && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(transaction)}
                aria-label="Edit transaksi"
                className="p-1 bg-[#173B32] border border-[#8FA39B]/70 text-[#D8C28A] hover:border-[#D8C28A] rounded-[2px] cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(transaction)}
                aria-label="Hapus transaksi"
                className="p-1 bg-[#173B32] border border-[#8FA39B]/70 text-[#F28B82] hover:border-[#F28B82] rounded-[2px] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
