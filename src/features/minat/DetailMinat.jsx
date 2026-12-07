import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BellRing, CalendarClock, CircleAlert, Pencil, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Modal } from '@/components/ui/Modal'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { BarisInfo, TautanLuar } from '@/features/lomba/InfoLomba'
import { hapusLomba } from '@/services/competitionService'
import { namaPengguna } from '@/services/userService'
import { formatTanggalDenganHari, toneSisaHari } from '@/lib/date'
import { cn } from '@/lib/cn'
import { teksBukaMinat } from './InfoBukaMinat'

function ModalBatalMinat({ open, onClose, lomba, onTerhapus }) {
  const [galat, setGalat] = useState(null)
  const [memproses, setMemproses] = useState(false)

  async function batalkan() {
    setGalat(null)
    setMemproses(true)
    try {
      await hapusLomba(lomba.id)
      onTerhapus?.(lomba)
    } catch (kesalahan) {
      setGalat(kesalahan.message)
      setMemproses(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => !memproses && onClose?.()}
      title="Batalkan minat?"
      description={`${lomba.nama} akan dihapus dari daftar minatmu, dan pengingat email tidak akan dikirim.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={memproses}>
            Kembali
          </Button>
          <Button variant="danger" leadingIcon={Trash2} onClick={batalkan} loading={memproses}>
            Batalkan minat
          </Button>
        </>
      }
    >
      {galat && (
        <p role="alert" className="flex items-start gap-2 text-sm text-danger-700">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {galat}
        </p>
      )}
    </Modal>
  )
}

// Halaman detail untuk lomba yang baru dicatat sebagai minat.
// role 'mahasiswa' + pemilik: bisa lanjut daftar, ubah, atau batalkan. Selain itu baca saja.
export function DetailMinat({ lomba, role, pemilik = false, kembaliKe, onTerhapus }) {
  const [modalBatal, setModalBatal] = useState(false)
  const namaPembimbing = lomba.dosenPembimbingId ? namaPengguna(lomba.dosenPembimbingId) : null
  const info = lomba.infoMinat
  const ketua = lomba.anggota?.[0]
  const bolehUbah = role === 'mahasiswa' && pemilik

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={lomba.nama}
        description={lomba.penyelenggara}
        actions={
          <Button as={Link} to={kembaliKe} variant="ghost" leadingIcon={ArrowLeft}>
            Kembali ke daftar
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <StatusBadge status={lomba.status} />
        {lomba.bidang && <Badge tone="primary">{lomba.bidang}</Badge>}
        {lomba.tingkat && <Badge>{lomba.tingkat}</Badge>}
      </div>

      <Card className={cn('mb-6', info?.sudahBuka ? 'border-success-200' : 'border-warning-200')}>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span
            className={cn(
              'grid size-12 shrink-0 place-items-center rounded-full',
              info?.sudahBuka ? 'bg-success-50 text-success-600' : 'bg-warning-50 text-warning-600',
            )}
          >
            {info?.sudahBuka ? (
              <BellRing className="size-6" aria-hidden="true" />
            ) : (
              <CalendarClock className="size-6" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900">{teksBukaMinat(info)}</p>
            <p className="text-sm text-slate-600">
              {info?.sudahBuka
                ? bolehUbah
                  ? 'Lanjutkan pendaftaran agar jadwal dan berkasnya tercatat.'
                  : 'Mahasiswa sudah bisa melanjutkan pendaftaran.'
                : `Pendaftaran dibuka ${formatTanggalDenganHari(info?.tanggalBuka)}. Pengingat email dikirim pada hari itu${
                    lomba.dosenPembimbingId ? ', dengan tembusan ke dosen pembimbing' : ''
                  }.`}
            </p>
          </div>
          {bolehUbah && (
            <Button
              as={Link}
              to={`/lomba-saya/baru?dariMinat=${encodeURIComponent(lomba.id)}`}
              trailingIcon={ArrowRight}
              variant={info?.sudahBuka ? 'primary' : 'outline'}
            >
              Lanjutkan pendaftaran
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          actions={
            bolehUbah && (
              <div className="flex gap-2">
                <Button as={Link} to={`/lomba-saya/minat/${lomba.id}/ubah`} size="sm" variant="outline" leadingIcon={Pencil}>
                  Ubah
                </Button>
                <Button size="sm" variant="ghost" leadingIcon={Trash2} onClick={() => setModalBatal(true)}>
                  Batalkan minat
                </Button>
              </div>
            )
          }
        >
          <CardTitle>Detail minat</CardTitle>
        </CardHeader>
        <CardContent>
          <dl>
            {role !== 'mahasiswa' && ketua && (
              <BarisInfo label="Mahasiswa" nilai={[ketua.nama, ketua.nim].filter(Boolean).join(' · ')} />
            )}
            <BarisInfo label="Penyelenggara" nilai={lomba.penyelenggara} />
            <BarisInfo
              label="Keikutsertaan"
              nilai={lomba.jenis === 'tim' ? `Tim${lomba.namaTim ? ` ${lomba.namaTim}` : ''}` : 'Perorangan'}
            />
            <BarisInfo label="Dosen pembimbing" nilai={namaPembimbing || 'Belum dipilih'} />
            <BarisInfo label="Pendaftaran dibuka" nilai={formatTanggalDenganHari(info?.tanggalBuka)} />
            <BarisInfo
              label="Info lomba"
              nilai={lomba.linkPublikasi ? <TautanLuar href={lomba.linkPublikasi} /> : null}
            />
            <BarisInfo label="Catatan" nilai={info?.catatan || null} />
          </dl>
          {info && !info.sudahBuka && (
            <Badge tone={toneSisaHari(info.sisaHari)} size="sm" className="mt-4">
              {teksBukaMinat(info)}
            </Badge>
          )}
        </CardContent>
      </Card>

      {bolehUbah && (
        <ModalBatalMinat
          open={modalBatal}
          onClose={() => setModalBatal(false)}
          lomba={lomba}
          onTerhapus={(terhapus) => {
            setModalBatal(false)
            onTerhapus?.(terhapus)
          }}
        />
      )}
    </div>
  )
}
