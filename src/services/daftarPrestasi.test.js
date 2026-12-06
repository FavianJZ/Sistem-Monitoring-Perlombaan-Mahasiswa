import { describe, expect, it } from 'vitest'
import { daftarPrestasi } from './competitionQuery'

function lomba(id, { capaian, tingkat = 'Nasional', tanggal = '2026-06-01', sertifikat = 'diterima' } = {}) {
  return {
    id,
    nama: `Lomba ${id}`,
    penyelenggara: 'Penyelenggara',
    tingkat,
    status: 'selesai',
    hasil: capaian ? { capaian, dilaporkanPada: tanggal } : undefined,
    tahapan: [{ id: `${id}-p`, jenis: 'pengumuman', tanggalMulai: tanggal }],
    berkas: sertifikat
      ? [{ id: `${id}-s`, tipe: 'sertifikat', statusVerifikasi: sertifikat, url: 'https://x/s.pdf' }]
      : [],
  }
}

describe('daftarPrestasi', () => {
  it('mengurutkan dari peringkat tertinggi ke terendah', () => {
    const hasil = daftarPrestasi([
      lomba('a', { capaian: 'juara_3' }),
      lomba('b', { capaian: 'peserta' }),
      lomba('c', { capaian: 'juara_1' }),
      lomba('d', { capaian: 'finalis' }),
      lomba('e', { capaian: 'juara_2' }),
    ])

    expect(hasil.map((item) => item.capaian)).toEqual([
      'juara_1',
      'juara_2',
      'juara_3',
      'finalis',
      'peserta',
    ])
  })

  it('peringkat sama diurutkan dari tingkat tertinggi, lalu tanggal terbaru', () => {
    const hasil = daftarPrestasi([
      lomba('regional', { capaian: 'juara_1', tingkat: 'Regional' }),
      lomba('nasional-lama', { capaian: 'juara_1', tanggal: '2026-01-10' }),
      lomba('internasional', { capaian: 'juara_1', tingkat: 'Internasional' }),
      lomba('nasional-baru', { capaian: 'juara_1', tanggal: '2026-09-10' }),
    ])

    expect(hasil.map((item) => item.id)).toEqual([
      'internasional',
      'nasional-baru',
      'nasional-lama',
      'regional',
    ])
  })

  it('menolak capaian yang sertifikatnya belum disetujui, ditolak, atau tidak ada', () => {
    const hasil = daftarPrestasi([
      lomba('menunggu', { capaian: 'juara_1', sertifikat: 'menunggu' }),
      lomba('ditolak', { capaian: 'juara_1', sertifikat: 'ditolak' }),
      lomba('tanpa', { capaian: 'juara_1', sertifikat: null }),
      lomba('belum-lapor'),
      lomba('sah', { capaian: 'juara_2' }),
    ])

    expect(hasil.map((item) => item.id)).toEqual(['sah'])
  })

  it('menyertakan sertifikat yang disetujui sebagai bukti', () => {
    const [item] = daftarPrestasi([lomba('a', { capaian: 'juara_1' })])

    expect(item.sertifikat).toMatchObject({ tipe: 'sertifikat', statusVerifikasi: 'diterima' })
    expect(item.peringkat).toBe(1)
    expect(item.tanggal).toBe('2026-06-01')
  })

  it('mengabaikan capaian yang tidak dikenal', () => {
    expect(daftarPrestasi([lomba('a', { capaian: 'juara_99' })])).toEqual([])
  })
})
