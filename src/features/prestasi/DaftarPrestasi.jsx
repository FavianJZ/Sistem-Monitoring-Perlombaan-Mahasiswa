import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileCheck, Medal, Newspaper, Trophy } from 'lucide-react'
import { Card, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { CapaianBadge } from '@/components/ui/StatusBadge'
import { ModalPratinjauDokumen } from '@/features/lomba/ModalPratinjauDokumen'
import { cn } from '@/lib/cn'
import { formatBulanTahun } from '@/lib/date'

const WARNA_MEDALI = {
  1: 'bg-amber-100 text-amber-600',
  2: 'bg-slate-200 text-slate-600',
  3: 'bg-orange-100 text-orange-700',
}

export function DaftarPrestasi({ prestasi = [] }) {
  const [pratinjau, setPratinjau] = useState(null)

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Semua prestasi ({prestasi.length})</CardTitle>
      </CardHeader>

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
