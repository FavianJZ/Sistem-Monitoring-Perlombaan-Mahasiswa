import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileCheck, Medal, Newspaper, Trophy } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { CapaianBadge } from '@/components/ui/StatusBadge'
import { ModalPratinjauDokumen } from '@/features/lomba/ModalPratinjauDokumen'
import { CAPAIAN_LOMBA } from '@/config/domain'
import { cn } from '@/lib/cn'
import { formatBulanTahun } from '@/lib/date'

const WARNA_MEDALI = {
  1: 'bg-amber-100 text-amber-600',
  2: 'bg-slate-200 text-slate-600',
  3: 'bg-orange-100 text-orange-700',
}

function ringkasCapaian(prestasi) {
  const jumlah = {}
  for (const item of prestasi) jumlah[item.capaian] = (jumlah[item.capaian] ?? 0) + 1
  return Object.entries(CAPAIAN_LOMBA)
    .filter(([kunci]) => jumlah[kunci])
    .map(([kunci, meta]) => ({ kunci, label: meta.label, jumlah: jumlah[kunci] }))
}

export function DaftarPrestasi({ user, prestasi = [] }) {
  const [pratinjau, setPratinjau] = useState(null)
  const ringkasan = ringkasCapaian(prestasi)

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Daftar Prestasi</CardTitle>
      </CardHeader>

      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center">
        <Avatar nama={user.nama} src={user.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-slate-900">{user.nama}</p>
          <p className="text-sm text-slate-600">
            {[user.nim, user.prodi, 'BINUS University'].filter(Boolean).join(' · ')}
          </p>
          {ringkasan.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ringkasan.map((item) => (
                <Badge key={item.kunci} tone="neutral" size="sm">
                  {item.jumlah}× {item.label}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="text-left sm:text-right">
          <p className="text-3xl font-bold text-primary-700">{prestasi.length}</p>
          <p className="text-xs text-slate-500">prestasi terverifikasi</p>
        </div>
      </div>

      {prestasi.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="Belum ada prestasi terverifikasi"
          description="Prestasi muncul di sini setelah hasil lomba dilaporkan dan sertifikatnya disetujui dosen pembimbing."
        />
      ) : (
        <ol aria-label="Daftar prestasi" className="divide-y divide-slate-100">
          {prestasi.map((item, urutan) => (
            <li key={item.id} className="flex items-start gap-4 px-5 py-4">
              <span className="w-5 pt-2.5 text-right text-sm font-semibold text-slate-400">
                {urutan + 1}
              </span>
              <span
                className={cn(
                  'grid size-11 shrink-0 place-items-center rounded-full',
                  WARNA_MEDALI[item.peringkat] ?? 'bg-primary-50 text-primary-600',
                )}
              >
                <Medal className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CapaianBadge capaian={item.capaian} size="sm" />
                  <Badge tone="neutral" size="sm">
                    {item.tingkat}
                  </Badge>
                </div>
                <Link
                  to={`/lomba-saya/${item.id}`}
                  className="mt-1.5 block font-semibold text-slate-900 hover:text-primary-700 hover:underline"
                >
                  {item.nama}
                </Link>
                <p className="text-sm text-slate-600">
                  {[item.penyelenggara, item.namaTim && `Tim ${item.namaTim}`, formatBulanTahun(item.tanggal)]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.sertifikat && (
                    <Button
                      size="sm"
                      variant="outline"
                      leadingIcon={FileCheck}
                      onClick={() => setPratinjau(item)}
                    >
                      Lihat sertifikat
                    </Button>
                  )}
                  {item.linkBerita && (
                    <Button
                      as="a"
                      href={item.linkBerita}
                      target="_blank"
                      rel="noreferrer noopener"
                      size="sm"
                      variant="ghost"
                      leadingIcon={Newspaper}
                    >
                      Berita
                    </Button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <ModalPratinjauDokumen
        open={Boolean(pratinjau)}
        onClose={() => setPratinjau(null)}
        berkas={pratinjau?.sertifikat}
        lomba={pratinjau?.lomba}
        role="mahasiswa"
        bolehVerifikasi={false}
        bolehUnggahUlang={false}
      />
    </Card>
  )
}
