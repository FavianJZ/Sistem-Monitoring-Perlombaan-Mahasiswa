import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DaftarPrestasi } from './DaftarPrestasi'

const USER = { nama: 'User-Mahasiswa(1)', nim: '2502019876', prodi: 'Software Engineering' }

function item(id, capaian, peringkat, extra = {}) {
  const sertifikat = {
    id: `${id}-s`,
    tipe: 'sertifikat',
    namaFile: 'sertifikat.pdf',
    url: 'https://contoh.test/sertifikat.pdf',
    statusVerifikasi: 'diterima',
  }
  return {
    id,
    nama: `Lomba ${id}`,
    penyelenggara: 'Penyelenggara Uji',
    tingkat: 'Nasional',
    capaian,
    peringkat,
    tanggal: '2026-06-01',
    sertifikat,
    linkBerita: null,
    lomba: { id, nama: `Lomba ${id}`, berkas: [sertifikat] },
    ...extra,
  }
}

function tampilkan(prestasi) {
  return render(
    <MemoryRouter>
      <DaftarPrestasi user={USER} prestasi={prestasi} />
    </MemoryRouter>,
  )
}

describe('DaftarPrestasi', () => {
  it('menampilkan identitas mahasiswa dan prestasi sesuai urutan yang diberikan', () => {
    tampilkan([item('a', 'juara_1', 1), item('b', 'juara_2', 2), item('c', 'juara_3', 3)])

    expect(screen.getByText('User-Mahasiswa(1)')).toBeInTheDocument()
    expect(screen.getByText(/2502019876 · Software Engineering/)).toBeInTheDocument()
    expect(screen.getByText('prestasi terverifikasi')).toBeInTheDocument()

    const baris = screen.getAllByRole('listitem')
    expect(baris).toHaveLength(3)
    expect(within(baris[0]).getByText('Lomba a')).toBeInTheDocument()
    expect(within(baris[0]).getByText('Juara 1')).toBeInTheDocument()
    expect(within(baris[2]).getByText('Juara 3')).toBeInTheDocument()
  })

  it('meringkas jumlah per capaian', () => {
    tampilkan([item('a', 'juara_1', 1), item('b', 'juara_1', 1), item('c', 'finalis', 5)])

    expect(screen.getByText('2× Juara 1')).toBeInTheDocument()
    expect(screen.getByText('1× Finalis')).toBeInTheDocument()
  })

  it('membuka pratinjau sertifikat tanpa tombol verifikasi atau unggah ulang', async () => {
    tampilkan([item('a', 'juara_1', 1)])

    await userEvent.click(screen.getByRole('button', { name: /Lihat sertifikat/ }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByRole('button', { name: /Setujui/ })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Unggah ulang/i })).not.toBeInTheDocument()
  })

  it('menampilkan keadaan kosong bila belum ada prestasi terverifikasi', () => {
    tampilkan([])

    expect(screen.getByText('Belum ada prestasi terverifikasi')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })
})
