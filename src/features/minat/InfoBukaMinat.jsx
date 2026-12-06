import { formatTanggalDenganHari } from '@/lib/date'
import { cn } from '@/lib/cn'

export function teksBukaMinat(info) {
  if (!info?.tanggalBuka) return 'Tanggal buka belum diisi'
  if (info.sisaHari > 1) return `Dibuka ${info.sisaHari} hari lagi`
  if (info.sisaHari === 1) return 'Dibuka besok'
  return 'Pendaftaran sudah dibuka'
}

export function InfoBukaMinat({ lomba, className }) {
  const info = lomba.infoMinat
  return (
    <div className={className}>
      <p className="font-medium text-slate-900">Pendaftaran dibuka</p>
      <p className="text-xs text-slate-500">{formatTanggalDenganHari(info?.tanggalBuka)}</p>
      <p className={cn('mt-1 text-xs font-medium', info?.sudahBuka ? 'text-success-700' : 'text-warning-700')}>
        {teksBukaMinat(info)}
      </p>
    </div>
  )
}
