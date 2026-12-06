import { useCallback, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/auth/AuthContext'
import { useAsync } from '@/hooks/useAsync'
import { prestasiLomba } from '@/services/competitionService'
import { filterPeserta } from '@/services/competitionQuery'
import { KartuPrestasi, LEBAR_KARTU, TINGGI_KARTU } from '@/features/prestasi/KartuPrestasi'
import { SkalaPas } from '@/features/prestasi/SkalaPas'
import { DaftarPrestasi } from '@/features/prestasi/DaftarPrestasi'
import { namaBerkasAman, unduhElemenPng } from '@/lib/unduhGambar'

export default function PrestasiSaya() {
  const { user } = useAuth()
  const { toast } = useToast()
  const kartu = useRef(null)
  const [mengunduh, setMengunduh] = useState(false)

  const ambil = useCallback(() => prestasiLomba(filterPeserta(user)), [user])
  const { data: prestasi, loading, error } = useAsync(ambil, [ambil])

  async function unduh() {
    setMengunduh(true)
    try {
      await unduhElemenPng(kartu.current, {
        namaBerkas: `prestasi-${namaBerkasAman(user.nama, 'mahasiswa')}`,
        lebar: LEBAR_KARTU,
        tinggi: TINGGI_KARTU,
      })
      toast({ title: 'Gambar diunduh', description: 'Siap diunggah ke LinkedIn.', variant: 'success' })
    } catch (galat) {
      toast({
        title: 'Gagal membuat gambar',
        description: `${galat.message} Coba lagi, atau ambil screenshot kartu ini.`,
        variant: 'danger',
      })
    } finally {
      setMengunduh(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Prestasi Saya"
        description="Kartu prestasi yang sudah diverifikasi dosen pembimbing, siap dibagikan ke LinkedIn."
        actions={
          <Button
            leadingIcon={Download}
            onClick={unduh}
            loading={mengunduh}
            disabled={!prestasi?.length || mengunduh}
          >
            Unduh PNG
          </Button>
        }
      />

      {error && (
        <Card className="mb-6 border-danger-200">
          <CardContent>
            <p className="text-sm font-semibold text-danger-700">Gagal memuat prestasi</p>
            <p className="mt-1 text-sm text-slate-600">{error.message}</p>
          </CardContent>
        </Card>
      )}

      {loading && <Skeleton className="aspect-[1200/627] w-full rounded-xl" />}

      {prestasi && (
        <>
          <SkalaPas lebar={LEBAR_KARTU} tinggi={TINGGI_KARTU}>
            <KartuPrestasi ref={kartu} user={user} prestasi={prestasi} />
          </SkalaPas>

          <DaftarPrestasi prestasi={prestasi} />
        </>
      )}
    </div>
  )
}
