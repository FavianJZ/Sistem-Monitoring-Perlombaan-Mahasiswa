import { forwardRef } from 'react'
import { BadgeCheck, Medal, Trophy } from 'lucide-react'
import { LOGO_BINUS, MOTIF_BINUS } from '@/components/brand/BinusLogo'
import { Avatar } from '@/components/ui/Avatar'
import { CAPAIAN_LOMBA } from '@/config/domain'
import { cn } from '@/lib/cn'
import { toDate } from '@/lib/date'

// Ukuran gambar postingan LinkedIn (rasio 1.91 : 1).
export const LEBAR_KARTU = 1200
export const TINGGI_KARTU = 627
export const MAKS_SOROTAN = 3

const GAYA_MEDALI = {
  1: { lingkar: 'bg-amber-100 text-amber-600', garis: 'border-amber-300' },
  2: { lingkar: 'bg-slate-200 text-slate-600', garis: 'border-slate-300' },
  3: { lingkar: 'bg-orange-100 text-orange-700', garis: 'border-orange-300' },
}
const GAYA_LAIN = { lingkar: 'bg-primary-50 text-primary-600', garis: 'border-primary-200' }

function tahun(nilai) {
  return toDate(nilai)?.getFullYear() ?? ''
}

export function ringkasCapaian(prestasi) {
  const jumlah = {}
  for (const item of prestasi) jumlah[item.capaian] = (jumlah[item.capaian] ?? 0) + 1
  return Object.entries(CAPAIAN_LOMBA)
    .filter(([kunci]) => jumlah[kunci])
    .map(([kunci, meta]) => ({ kunci, label: meta.label, jumlah: jumlah[kunci] }))
}

function BlokSorotan({ item }) {
  const gaya = GAYA_MEDALI[item.peringkat] ?? GAYA_LAIN

  return (
    <div
      className={cn(
        'flex min-h-[236px] min-w-0 max-w-[400px] flex-1 flex-col rounded-2xl border-2 bg-white p-6 shadow-sm',
        gaya.garis,
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn('grid size-14 shrink-0 place-items-center rounded-full', gaya.lingkar)}>
          <Medal className="size-7" aria-hidden="true" />
        </span>
        <span className="text-2xl font-extrabold text-slate-900">
          {CAPAIAN_LOMBA[item.capaian]?.label}
        </span>
      </div>
      <p className="mt-4 line-clamp-2 text-xl font-bold leading-snug text-slate-900">{item.nama}</p>
      <p className="mt-1.5 line-clamp-1 text-base text-slate-600">
        {[item.penyelenggara, item.namaTim && `Tim ${item.namaTim}`].filter(Boolean).join(' · ')}
      </p>
      <p className="mt-auto pt-4 text-sm font-semibold text-primary-700">
        {[item.tingkat, item.bidang, tahun(item.tanggal)].filter(Boolean).join(' · ')}
      </p>
    </div>
  )
}

export const KartuPrestasi = forwardRef(function KartuPrestasi({ user, prestasi = [] }, ref) {
  const sorotan = prestasi.slice(0, MAKS_SOROTAN)
  const sisa = prestasi.length - sorotan.length
  const ringkasan = ringkasCapaian(prestasi)

  return (
    <div
      ref={ref}
      data-testid="kartu-prestasi"
      style={{ width: LEBAR_KARTU, height: TINGGI_KARTU }}
      className="relative flex flex-col overflow-hidden bg-gradient-to-br from-white via-slate-50 to-primary-50 px-14 py-11 font-sans"
    >
      <img
        src={MOTIF_BINUS}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-10 h-56 w-auto opacity-20"
      />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-5">
          <Avatar nama={user.nama} src={user.avatarUrl} size="xl" className="ring-4 ring-white" />
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary-600">
              Portofolio Prestasi Lomba
            </p>
            <p className="mt-1 text-4xl font-extrabold text-slate-900">{user.nama}</p>
            <p className="mt-1 text-lg text-slate-600">
              {[user.prodi, user.nim].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <img src={LOGO_BINUS} alt="BINUS University" className="relative h-16 w-auto" />
      </div>

      {sorotan.length === 0 ? (
        <div className="mt-8 flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-slate-500">
          <Trophy className="size-12" aria-hidden="true" />
          <p className="mt-3 text-xl font-semibold">Belum ada prestasi terverifikasi</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-1 items-center gap-5">
          {sorotan.map((item) => (
            <BlokSorotan key={item.id} item={item} />
          ))}
        </div>
      )}

      <div className="mt-7 flex items-center justify-between gap-6 text-base">
        <p className="font-semibold text-slate-700">
          {[
            sisa > 0 && `+${sisa} prestasi lain`,
            ...ringkasan.map((item) => `${item.jumlah}× ${item.label}`),
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </p>
        <p className="flex shrink-0 items-center gap-1.5 text-sm text-slate-500">
          <BadgeCheck className="size-4 text-success-600" aria-hidden="true" />
          Terverifikasi dosen pembimbing · SiMonLomba
        </p>
      </div>
    </div>
  )
})
