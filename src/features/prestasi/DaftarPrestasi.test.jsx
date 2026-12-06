import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { DaftarPrestasi } from './DaftarPrestasi'
import { KartuPrestasi } from './KartuPrestasi'

const USER = { nama: 'User-Mahasiswa(1)', nim: '2502019876', prodi: 'Software Engineering' }

function contohPrestasi(id, capaian, peringkat, extra = {}) {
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

describe('DaftarPrestasi', () => {
  it('menampilkan semua prestasi sesuai urutan yang diberikan', () => {
    render(
      <MemoryRouter>
        <DaftarPrestasi
          prestasi={[
            contohPrestasi('a', 'juara_1', 1),
            contohPrestasi('b', 'juara_2', 2),
            contohPrestasi('c', 'juara_3', 3),
          ]}
        />
      </MemoryRouter>,
    )

    expect(screen.getByText('Semua prestasi (3)')).toBeInTheDocument()
    const baris = within(screen.getByRole('list', { name: 'Daftar prestasi' })).getAllByRole('listitem')
    expect(baris).toHaveLength(3)
    expect(within(baris[0]).getByText('Lomba a')).toBeInTheDocument()
    expect(within(baris[2]).getByText('Juara 3')).toBeInTheDocument()
  })

  it('membuka pratinjau sertifikat tanpa tombol verifikasi atau unggah ulang', async () => {
    render(
      <MemoryRouter>
        <DaftarPrestasi prestasi={[contohPrestasi('a', 'juara_1', 1)]} />
      </MemoryRouter>,
    )

    await userEvent.click(screen.getByRole('button', { name: /Lihat sertifikat/ }))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByRole('button', { name: /Setujui/ })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Unggah ulang/i })).not.toBeInTheDocument()
  })

  it('menampilkan keadaan kosong bila belum ada prestasi terverifikasi', () => {
    render(
      <MemoryRouter>
        <DaftarPrestasi prestasi={[]} />
      </MemoryRouter>,
    )

    expect(screen.getByText('Belum ada prestasi terverifikasi')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Daftar prestasi' })).not.toBeInTheDocument()
  })
})

describe('KartuPrestasi', () => {
  it('berukuran gambar LinkedIn 1200 x 627 dan memuat identitas mahasiswa', () => {
    render(<KartuPrestasi user={USER} prestasi={[contohPrestasi('a', 'juara_1', 1)]} />)

    const kartu = screen.getByTestId('kartu-prestasi')
    expect(kartu.style.width).toBe('1200px')
    expect(kartu.style.height).toBe('627px')
    expect(within(kartu).getByText('User-Mahasiswa(1)')).toBeInTheDocument()
    expect(within(kartu).getByText('Software Engineering · 2502019876')).toBeInTheDocument()
  })

  it('hanya menyorot tiga prestasi teratas dan meringkas sisanya', () => {
    render(
      <KartuPrestasi
        user={USER}
        prestasi={[
          contohPrestasi('a', 'juara_1', 1),
          contohPrestasi('b', 'juara_1', 1),
          contohPrestasi('c', 'juara_2', 2),
          contohPrestasi('d', 'finalis', 5),
          contohPrestasi('e', 'peserta', 6),
        ]}
      />,
    )

    const kartu = screen.getByTestId('kartu-prestasi')
    expect(within(kartu).getByText('Lomba a')).toBeInTheDocument()
    expect(within(kartu).getByText('Lomba c')).toBeInTheDocument()
    expect(within(kartu).queryByText('Lomba d')).not.toBeInTheDocument()
    expect(within(kartu).queryByText('Lomba e')).not.toBeInTheDocument()
    expect(within(kartu).getByText(/\+2 prestasi lain/)).toBeInTheDocument()
    expect(within(kartu).getByText(/2× Juara 1/)).toBeInTheDocument()
  })

  it('menampilkan pesan kosong bila belum ada prestasi', () => {
    render(<KartuPrestasi user={USER} prestasi={[]} />)

    expect(screen.getByText('Belum ada prestasi terverifikasi')).toBeInTheDocument()
  })
})
