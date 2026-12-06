import { afterEach, describe, expect, it, vi } from 'vitest'

const ss = vi.hoisted(() => ({ domToPng: vi.fn() }))
vi.mock('modern-screenshot', () => ({ domToPng: ss.domToPng }))

const { namaBerkasAman, unduhElemenPng } = await import('./unduhGambar')

afterEach(() => {
  ss.domToPng.mockReset()
  vi.restoreAllMocks()
})

describe('namaBerkasAman', () => {
  it('mengubah teks jadi nama berkas aman', () => {
    expect(namaBerkasAman('User-Mahasiswa(2)')).toBe('user-mahasiswa-2')
    expect(namaBerkasAman('Favian Junnanda Zahri')).toBe('favian-junnanda-zahri')
    expect(namaBerkasAman('../../etc/passwd')).toBe('etc-passwd')
  })

  it('memakai cadangan bila teks kosong atau tidak ada karakter aman', () => {
    expect(namaBerkasAman('', 'mahasiswa')).toBe('mahasiswa')
    expect(namaBerkasAman(null, 'mahasiswa')).toBe('mahasiswa')
    expect(namaBerkasAman('!!!', 'mahasiswa')).toBe('mahasiswa')
  })
})

describe('unduhElemenPng', () => {
  it('membuat PNG dengan ukuran asli dan skala 2, lalu mengunduhnya', async () => {
    ss.domToPng.mockResolvedValue('data:image/png;base64,AAAA')
    const klik = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const elemen = document.createElement('div')

    const hasil = await unduhElemenPng(elemen, { namaBerkas: 'prestasi-a', lebar: 1200, tinggi: 627 })

    expect(hasil).toBe('data:image/png;base64,AAAA')
    const [target, opsi] = ss.domToPng.mock.calls[0]
    expect(target).toBe(elemen)
    expect(opsi).toMatchObject({ width: 1200, height: 627, scale: 2, style: { transform: 'none' } })
    expect(opsi.fetch.placeholderImage).toMatch(/^data:image\/png;base64,/)
    expect(klik).toHaveBeenCalledTimes(1)
    expect(document.querySelector('a[download]')).toBeNull()
  })

  it('menolak bila elemen tidak ada', async () => {
    await expect(unduhElemenPng(null)).rejects.toThrow(/tidak ditemukan/)
    expect(ss.domToPng).not.toHaveBeenCalled()
  })

  it('meneruskan galat dari pembuat gambar tanpa mengunduh apa pun', async () => {
    ss.domToPng.mockRejectedValue(new Error('gagal'))
    const klik = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    await expect(unduhElemenPng(document.createElement('div'))).rejects.toThrow('gagal')
    expect(klik).not.toHaveBeenCalled()
  })
})
