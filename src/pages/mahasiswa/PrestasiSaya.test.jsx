import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ACUAN_UJI, SESI_DOSEN, SESI_MAHASISWA, buatSesi, renderApp } from '@/test/utils'
import { resetDataMock } from '@/services/competitionService'

const unduh = vi.hoisted(() => ({ unduhElemenPng: vi.fn() }))
vi.mock('@/lib/unduhGambar', async (asli) => ({ ...(await asli()), unduhElemenPng: unduh.unduhElemenPng }))

beforeEach(() => {
  resetDataMock(ACUAN_UJI)
  unduh.unduhElemenPng.mockReset()
})

describe('Halaman Prestasi Saya', () => {
  it('menampilkan kartu prestasi milik mahasiswa yang masuk, urut dari peringkat tertinggi', async () => {
    renderApp('/prestasi', { sesi: buatSesi('mhs-2') })

    const kartu = await screen.findByTestId('kartu-prestasi')
    expect(within(kartu).getByText('User-Mahasiswa(2)')).toBeInTheDocument()
    const nama = within(kartu).getAllByText(/Hackathon Bank Indonesia|Data Science Competition Telkom/)
    expect(nama.map((el) => el.textContent)).toEqual([
      'Hackathon Bank Indonesia Digital Rupiah',
      'Data Science Competition Telkom Indonesia',
    ])

    const daftar = screen.getByRole('list', { name: 'Daftar prestasi' })
    expect(within(daftar).getAllByRole('listitem')).toHaveLength(2)
  })

  it('tidak menampilkan prestasi mahasiswa lain dan menonaktifkan tombol unduh bila kosong', async () => {
    renderApp('/prestasi', { sesi: SESI_MAHASISWA() })

    expect(await screen.findAllByText('Belum ada prestasi terverifikasi')).not.toHaveLength(0)
    expect(screen.queryByText('Hackathon Bank Indonesia Digital Rupiah')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Unduh PNG/ })).toBeDisabled()
  })

  it('mengunduh kartu sebagai PNG 1200 x 627 dengan nama berkas dari nama mahasiswa', async () => {
    unduh.unduhElemenPng.mockResolvedValue('data:image/png;base64,AAAA')
    const user = userEvent.setup()
    renderApp('/prestasi', { sesi: buatSesi('mhs-2') })

    await user.click(await screen.findByRole('button', { name: /Unduh PNG/ }))

    expect(unduh.unduhElemenPng).toHaveBeenCalledTimes(1)
    const [elemen, opsi] = unduh.unduhElemenPng.mock.calls[0]
    expect(elemen).toBe(screen.getByTestId('kartu-prestasi'))
    expect(opsi).toMatchObject({ lebar: 1200, tinggi: 627, namaBerkas: 'prestasi-user-mahasiswa-2' })
    expect(await screen.findByText('Gambar diunduh')).toBeInTheDocument()
  })

  it('memberi tahu bila pembuatan gambar gagal', async () => {
    unduh.unduhElemenPng.mockRejectedValue(new Error('Gambar lintas domain diblokir.'))
    const user = userEvent.setup()
    renderApp('/prestasi', { sesi: buatSesi('mhs-2') })

    await user.click(await screen.findByRole('button', { name: /Unduh PNG/ }))

    expect(await screen.findByText('Gagal membuat gambar')).toBeInTheDocument()
    expect(screen.getByText(/Gambar lintas domain diblokir/)).toBeInTheDocument()
  })

  it('tidak bisa dibuka oleh dosen', async () => {
    renderApp('/prestasi', { sesi: SESI_DOSEN() })

    expect(await screen.findByRole('heading', { level: 1 })).not.toHaveTextContent('Prestasi Saya')
  })

  it('muncul di menu mahasiswa', async () => {
    renderApp('/', { sesi: SESI_MAHASISWA() })

    expect(await screen.findByRole('link', { name: 'Prestasi Saya' })).toHaveAttribute('href', '/prestasi')
  })
})
