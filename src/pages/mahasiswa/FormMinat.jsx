import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, CircleAlert } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Input } from '@/components/ui/Input'
import { SkeletonText } from '@/components/ui/Skeleton'
import { Textarea } from '@/components/ui/Textarea'
import { useToast } from '@/components/ui/Toast'
import { useAuth } from '@/auth/AuthContext'
import { useAsync } from '@/hooks/useAsync'
import { daftarDosen } from '@/services/userService'
import { buatMinat, detailLomba, perbaruiMinat, validasiMinat } from '@/services/competitionService'
import { LangkahDetailUmum } from '@/features/pendaftaran/LangkahDetailUmum'
import { CATATAN_MINAT_MAKS, STATUS_MINAT } from '@/config/domain'
import { toISODate } from '@/lib/date'

function isianAwal() {
  return {
    nama: '',
    penyelenggara: '',
    bidang: '',
    tingkat: '',
    jenis: 'individu',
    namaTim: '',
    dosenPembimbingId: '',
    tanggalBuka: '',
    linkPublikasi: '',
    catatan: '',
  }
}

function dariLomba(lomba) {
  return {
    nama: lomba.nama ?? '',
    penyelenggara: lomba.penyelenggara ?? '',
    bidang: lomba.bidang ?? '',
    tingkat: lomba.tingkat ?? '',
    jenis: lomba.jenis ?? 'individu',
    namaTim: lomba.namaTim ?? '',
    dosenPembimbingId: lomba.dosenPembimbingId ?? '',
    tanggalBuka: lomba.minat?.tanggalBuka ?? '',
    linkPublikasi: lomba.linkPublikasi ?? '',
    catatan: lomba.minat?.catatan ?? '',
  }
}

export default function FormMinat() {
  const { id } = useParams()
  const ubahMode = Boolean(id)
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [isian, setIsian] = useState(isianAwal)
  const [error, setError] = useState({})
  const [menyimpan, setMenyimpan] = useState(false)
  const [galat, setGalat] = useState(null)

  const ambilDosen = useCallback(() => daftarDosen(), [])
  const { data: dosen, loading: memuatDosen } = useAsync(ambilDosen, [ambilDosen])

  const ambilLomba = useCallback(() => (id ? detailLomba(id) : Promise.resolve(null)), [id])
  const { data: lomba, loading: memuatLomba, error: galatMuat } = useAsync(ambilLomba, [ambilLomba])

  useEffect(() => {
    if (lomba) setIsian(dariLomba(lomba))
  }, [lomba])

  const ubah = (patch) => setIsian((sebelum) => ({ ...sebelum, ...patch }))

  async function simpan(event) {
    event.preventDefault()
    const hasilValidasi = validasiMinat(isian)
    if (!hasilValidasi.valid) {
      setError(hasilValidasi.error)
      toast({
        title: 'Ada data yang perlu diperbaiki',
        description: 'Periksa bagian yang ditandai merah.',
        variant: 'warning',
      })
      return
    }

    setError({})
    setGalat(null)
    setMenyimpan(true)
    try {
      const payload = {
        ...isian,
        createdBy: user.id,
        anggota: [{ nim: user.nim ?? '', nama: user.nama, prodi: user.prodi ?? null, peran: 'ketua' }],
      }
      const hasil = ubahMode ? await perbaruiMinat(id, payload) : await buatMinat(payload)
      toast({
        title: ubahMode ? 'Minat diperbarui' : 'Minat lomba tercatat',
        description: `Kamu akan diingatkan lewat email saat pendaftaran ${hasil.nama} dibuka.`,
        variant: 'success',
      })
      navigate(`/lomba-saya/${hasil.id}`)
    } catch (kesalahan) {
      setGalat(kesalahan.message)
      toast({ title: 'Gagal menyimpan minat', variant: 'danger' })
    } finally {
      setMenyimpan(false)
    }
  }

  if (ubahMode && memuatLomba) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card>
          <CardContent>
            <SkeletonText lines={6} />
          </CardContent>
        </Card>
      </div>
    )
  }

  const bukanMilik = lomba && (lomba.createdBy !== user.id || lomba.status !== STATUS_MINAT)
  if (ubahMode && (galatMuat || bukanMilik)) {
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          tone="danger"
          icon={CircleAlert}
          title="Minat ini tidak bisa diubah"
          description={galatMuat?.message ?? 'Minat ini bukan milikmu atau sudah didaftarkan.'}
          action={
            <Button as={Link} to="/lomba-saya" variant="outline" leadingIcon={ArrowLeft}>
              Kembali ke daftar lomba
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={ubahMode ? 'Ubah Minat Lomba' : 'Catat Minat Lomba'}
        description="Untuk lomba yang pendaftarannya belum dibuka. Dosen pembimbing bisa melihat minatmu, dan kamu diingatkan lewat email saat pendaftaran dibuka."
        actions={
          <Button
            as={Link}
            to={ubahMode ? `/lomba-saya/${id}` : '/lomba-saya'}
            variant="ghost"
            leadingIcon={ArrowLeft}
          >
            Kembali
          </Button>
        }
      />

      <form onSubmit={simpan} noValidate>
        <Card>
          <CardContent className="space-y-6">
            <LangkahDetailUmum
              draft={isian}
              ubah={ubah}
              error={error}
              dosen={dosen ?? []}
              memuatDosen={memuatDosen}
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                type="date"
                label="Tanggal Pendaftaran Dibuka"
                min={toISODate(new Date())}
                value={isian.tanggalBuka}
                onChange={(event) => ubah({ tanggalBuka: event.target.value })}
                error={error.tanggalBuka}
                hint="Email pengingat dikirim pada tanggal ini."
                required
              />
              <Input
                type="url"
                label="Tautan Info Lomba"
                placeholder="https://..."
                value={isian.linkPublikasi}
                onChange={(event) => ubah({ linkPublikasi: event.target.value })}
                error={error.linkPublikasi}
                hint="Opsional."
              />
            </div>

            <Textarea
              label="Catatan"
              placeholder="Contoh: perlu konfirmasi tema ke dosen pembimbing di kampus."
              value={isian.catatan}
              maxLength={CATATAN_MINAT_MAKS}
              onChange={(event) => ubah({ catatan: event.target.value })}
              error={error.catatan}
              hint={`Opsional, maksimal ${CATATAN_MINAT_MAKS} karakter.`}
              rows={3}
            />

            {galat && (
              <p role="alert" className="text-sm font-medium text-danger-700">
                {galat}
              </p>
            )}

            <div className="flex justify-end">
              <Button type="submit" leadingIcon={Bookmark} loading={menyimpan}>
                {ubahMode ? 'Simpan perubahan' : 'Simpan minat'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
