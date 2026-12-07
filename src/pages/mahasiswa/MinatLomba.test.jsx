import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ACUAN_UJI, SESI_DOSEN, SESI_MAHASISWA, buatSesi, renderApp } from '@/test/utils'
import { buatMinat, daftarLomba, detailLomba, resetDataMock } from '@/services/competitionService'
import { kunciDraft } from '@/features/pendaftaran/draft'
import { tambahHari, toISODate } from '@/lib/date'

const BESOK_LUSA = () => toISODate(tambahHari(new Date(), 20))

beforeEach(() => {
  resetDataMock(ACUAN_UJI)
  window.localStorage.clear()
})

async function minatAda(ubahan = {}) {
  const mahasiswa = buatSesi('mhs-1').user
  return buatMinat({
    nama: 'Hackathon Nasional 2027',
    penyelenggara: 'Kementerian Uji',
    bidang: 'Programming',
    tingkat: 'Nasional',
    jenis: 'individu',
    dosenPembimbingId: 'dsn-1',
    tanggalBuka: BESOK_LUSA(),
    catatan: 'Konfirmasi tema ke dosen.',
    createdBy: mahasiswa.id,
    anggota: [{ nim: mahasiswa.nim, nama: mahasiswa.nama, prodi: mahasiswa.prodi, peran: 'ketua' }],
    ...ubahan,
  })
}

describe('Catat minat lomba', () => {
  it('menyimpan minat lalu membuka halaman detailnya', async () => {
    const user = userEvent.setup()
    renderApp('/lomba-saya/minat/baru', { sesi: SESI_MAHASISWA() })

    await user.type(await screen.findByLabelText(/Nama Perlombaan/), 'Hackathon Uji 2027')
    await user.type(screen.getByLabelText(/Instansi Penyelenggara/), 'Kementerian Uji')
    await user.selectOptions(screen.getByLabelText(/Bidang Lomba/), 'Programming')
    await user.selectOptions(screen.getByLabelText(/Tingkat Lomba/), 'Nasional')
    await waitFor(() => expect(screen.getByLabelText(/Dosen Pembimbing/).options.length).toBeGreaterThan(1))
    const pilihanDosen = screen.getByLabelText(/Dosen Pembimbing/)
    await user.selectOptions(pilihanDosen, pilihanDosen.options[1].value)
    fireEvent.change(screen.getByLabelText(/Tanggal Pendaftaran Dibuka/), { target: { value: BESOK_LUSA() } })
    await user.click(screen.getByRole('button', { name: /Simpan minat/ }))

    expect(await screen.findByText('Detail minat')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Hackathon Uji 2027' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Lanjutkan pendaftaran/ })).toBeInTheDocument()

    const tersimpan = await daftarLomba({ status: 'minat', search: 'Hackathon Uji 2027' })
    expect(tersimpan.items).toHaveLength(1)
    expect(tersimpan.items[0].dosenPembimbingId).toBe(pilihanDosen.options[1].value)
  })

  it('menolak isian kosong dan tanggal yang sudah lewat tanpa menyimpan', async () => {
    const user = userEvent.setup()
    renderApp('/lomba-saya/minat/baru', { sesi: SESI_MAHASISWA() })

    await user.click(await screen.findByRole('button', { name: /Simpan minat/ }))
    expect(screen.getByText('Nama perlombaan wajib diisi.')).toBeInTheDocument()
    expect(screen.getByText('Isi tanggal pendaftaran dibuka.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Tanggal Pendaftaran Dibuka/), { target: { value: '2020-01-01' } })
    await user.click(screen.getByRole('button', { name: /Simpan minat/ }))
    expect(screen.getByText(/sudah lewat/)).toBeInTheDocument()
    expect((await daftarLomba({ status: 'minat' })).total).toBe(0)
  })
})

describe('Detail minat', () => {
  it('pemilik melihat tombol lanjutkan, ubah, dan batalkan', async () => {
    const minat = await minatAda()
    renderApp(`/lomba-saya/${minat.id}`, { sesi: SESI_MAHASISWA() })

    expect(await screen.findByText('Detail minat')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Lanjutkan pendaftaran/ })).toHaveAttribute(
      'href',
      `/lomba-saya/baru?dariMinat=${minat.id}`,
    )
    expect(screen.getByRole('link', { name: /Ubah/ })).toBeInTheDocument()
    expect(screen.getByText('Konfirmasi tema ke dosen.')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Dokumen/ })).not.toBeInTheDocument()
  })

  it('membatalkan minat menghapusnya dan kembali ke daftar', async () => {
    const user = userEvent.setup()
    const minat = await minatAda()
    renderApp(`/lomba-saya/${minat.id}`, { sesi: SESI_MAHASISWA() })

    await user.click(await screen.findByRole('button', { name: /Batalkan minat/ }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: /Batalkan minat/ }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Lomba Saya' })).toBeInTheDocument()
    await expect(detailLomba(minat.id)).rejects.toThrow()
  })

  it('dosen melihat minat mahasiswa bimbingannya tanpa tombol aksi', async () => {
    const minat = await minatAda()
    renderApp(`/monitoring/lomba/${minat.id}`, { sesi: SESI_DOSEN() })

    expect(await screen.findByText('Detail minat')).toBeInTheDocument()
    expect(screen.getByText(/User-Mahasiswa\(1\)/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Lanjutkan pendaftaran/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Batalkan minat/ })).not.toBeInTheDocument()
  })

  it('muncul di monitoring dosen saat disaring status Minat', async () => {
    const user = userEvent.setup()
    await minatAda()
    renderApp('/monitoring/lomba?tampilan=tabel', { sesi: SESI_DOSEN() })

    await user.selectOptions(await screen.findByLabelText('Status'), 'minat')

    expect(await screen.findByText('Hackathon Nasional 2027')).toBeInTheDocument()
    expect(screen.getAllByText('Belum perlu').length).toBeGreaterThan(0)
  })
})

describe('Ubah minat', () => {
  it('menolak pengguna lain yang mencoba mengubah minat', async () => {
    const minat = await minatAda()
    renderApp(`/lomba-saya/minat/${minat.id}/ubah`, { sesi: buatSesi('mhs-2') })

    expect(await screen.findByText('Minat ini tidak bisa diubah')).toBeInTheDocument()
  })
})

describe('Lanjutkan pendaftaran dari minat', () => {
  it('mengisi otomatis data minat di form pendaftaran dengan draft terpisah', async () => {
    window.localStorage.setItem(kunciDraft('mhs-1'), JSON.stringify({ nama: 'Draft lain yang belum selesai' }))
    const minat = await minatAda({ jenis: 'tim', namaTim: 'Tim Uji' })
    renderApp(`/lomba-saya/baru?dariMinat=${minat.id}`, { sesi: SESI_MAHASISWA() })

    expect(await screen.findByRole('heading', { level: 1, name: 'Lanjutkan Pendaftaran' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText(/Nama Perlombaan/)).toHaveValue('Hackathon Nasional 2027'))
    expect(screen.getByLabelText(/Nama Tim/)).toHaveValue('Tim Uji')
    expect(screen.getByLabelText(/Dosen Pembimbing/)).toHaveValue('dsn-1')
    expect(JSON.parse(window.localStorage.getItem(kunciDraft('mhs-1'))).nama).toBe('Draft lain yang belum selesai')
  })

  it('menolak melanjutkan minat milik orang lain', async () => {
    const minat = await minatAda()
    renderApp(`/lomba-saya/baru?dariMinat=${minat.id}`, { sesi: buatSesi('mhs-2') })

    expect(await screen.findByText('Minat ini tidak bisa dilanjutkan')).toBeInTheDocument()
  })
})
