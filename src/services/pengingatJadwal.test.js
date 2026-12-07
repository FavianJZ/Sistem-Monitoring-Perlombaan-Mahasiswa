import { describe, expect, it } from 'vitest'
import {
  daftarPengingat,
  geserTanggal,
  isiEmailPengingat,
  pemanggilSah,
  penerimaPengingat,
  tanggalHariIni,
} from '../../supabase/functions/kirim-pengingat/pengingat.js'

const HARI_INI = '2026-11-19'

function baris(id, data, createdBy = 'uid-pemilik') {
  return { id, created_by: createdBy, data }
}

const PROFIL = [
  { id: 'uid-pemilik', email: 'User.Mahasiswa1@binus.ac.id', nim: '2502019876' },
  { id: 'uid-anggota', email: 'user.mahasiswa2@binus.ac.id', nim: '2502011234' },
]

describe('tanggal pengingat', () => {
  it('memakai tanggal Jakarta, bukan UTC', () => {
    expect(tanggalHariIni(new Date('2026-11-19T18:30:00Z'))).toBe('2026-11-20')
    expect(tanggalHariIni(new Date('2026-11-19T16:59:00Z'))).toBe('2026-11-19')
  })

  it('menggeser tanggal melewati batas bulan dan tahun', () => {
    expect(geserTanggal('2026-11-29', 3)).toBe('2026-12-02')
    expect(geserTanggal('2026-12-30', 3)).toBe('2027-01-02')
  })
})

describe('daftarPengingat', () => {
  const lomba = baris('lomba-01', {
    nama: 'GEMASTIK XIX',
    status: 'berlangsung',
    anggota: [{ nim: '2502019876' }, { nim: '2502011234' }],
    tahapan: [
      { jenis: 'tm', tanggalMulai: '2026-11-22' },
      { jenis: 'final', tanggalMulai: HARI_INI },
      { jenis: 'semifinal', tanggalMulai: '2026-11-21' },
      { jenis: 'pengumuman', tanggalMulai: '2026-11-20' },
    ],
  })

  it('memilih tahapan H-3 dan hari H saja', () => {
    const hasil = daftarPengingat([lomba], HARI_INI)
    expect(hasil.map((p) => [p.tahap.jenis, p.jadwal.kode])).toEqual([
      ['tm', 'h3'],
      ['final', 'h0'],
    ])
    expect(hasil[0].kunciTahap).toBe('0:tm:2026-11-22')
  })

  it('melewati lomba yang sudah selesai atau tidak lanjut', () => {
    const selesai = baris('lomba-02', { ...lomba.data, status: 'selesai' })
    const berhenti = baris('lomba-03', { ...lomba.data, status: 'tidak_lanjut' })
    expect(daftarPengingat([selesai, berhenti], HARI_INI)).toEqual([])
  })

  it('melewati tahapan tanpa tanggal yang sah', () => {
    const rusak = baris('lomba-04', {
      status: 'terdaftar',
      tahapan: [{ jenis: 'tm' }, { jenis: 'final', tanggalMulai: '22/11/2026' }, null],
    })
    expect(daftarPengingat([rusak, baris('lomba-05', {})], HARI_INI)).toEqual([])
  })
})

describe('penerimaPengingat', () => {
  it('mengirim ke pemilik dan anggota yang punya akun, tanpa duplikat', () => {
    const [pengingat] = daftarPengingat(
      [
        baris('lomba-01', {
          status: 'terdaftar',
          anggota: [{ nim: '2502019876' }, { nim: '2502011234' }, { nim: '9999999999' }],
          tahapan: [{ jenis: 'final', tanggalMulai: HARI_INI }],
        }),
      ],
      HARI_INI,
    )
    expect(penerimaPengingat(pengingat, PROFIL)).toEqual([
      'user.mahasiswa1@binus.ac.id',
      'user.mahasiswa2@binus.ac.id',
    ])
  })

  it('mengembalikan daftar kosong bila tidak ada akun yang cocok', () => {
    expect(
      penerimaPengingat({ pemilikId: 'uid-hilang', nimAnggota: ['123'] }, PROFIL),
    ).toEqual([])
  })
})

describe('isiEmailPengingat', () => {
  const pengingat = (selisihHari, nama = 'GEMASTIK XIX') => ({
    lombaId: 'lomba-01',
    namaLomba: nama,
    namaTim: 'Sanca Digital',
    tahap: { jenis: 'final', tanggalMulai: '2026-11-22' },
    jadwal: { kode: selisihHari ? 'h3' : 'h0', selisihHari, judul: selisihHari ? '3 hari lagi' : 'hari ini' },
  })

  it('menulis subjek berbeda untuk H-3 dan hari H', () => {
    expect(isiEmailPengingat(pengingat(3), 'https://situs.test').subjek).toBe(
      'Final 3 hari lagi - GEMASTIK XIX',
    )
    expect(isiEmailPengingat(pengingat(0), 'https://situs.test').subjek).toBe(
      'Hari ini: Final - GEMASTIK XIX',
    )
  })

  it('memuat tanggal dan tautan detail lomba', () => {
    const { teks, html } = isiEmailPengingat(pengingat(3), 'https://situs.test/')
    expect(teks).toContain('Minggu, 22 November 2026')
    expect(html).toContain('https://situs.test/lomba-saya/lomba-01')
  })

  it('meloloskan HTML dari nama lomba isian pengguna', () => {
    const { html } = isiEmailPengingat(pengingat(3, '<img src=x onerror=alert(1)>'), 'https://situs.test')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
  })
})

describe('pemanggilSah (CRON_SECRET opsional)', () => {
  it('menerima semua pemanggil bila CRON_SECRET belum diisi', () => {
    expect(pemanggilSah(null, undefined)).toBe(true)
    expect(pemanggilSah('apa saja', '')).toBe(true)
  })

  it('hanya menerima header yang sama persis bila CRON_SECRET diisi', () => {
    expect(pemanggilSah('rahasia-uji-123', 'rahasia-uji-123')).toBe(true)
    expect(pemanggilSah(null, 'rahasia-uji-123')).toBe(false)
    expect(pemanggilSah('', 'rahasia-uji-123')).toBe(false)
    expect(pemanggilSah('rahasia-uji-124', 'rahasia-uji-123')).toBe(false)
    expect(pemanggilSah('rahasia-uji-1234', 'rahasia-uji-123')).toBe(false)
  })
})

describe('pengingat pendaftaran dibuka (minat)', () => {
  const PROFIL_DOSEN = [
    ...PROFIL,
    { id: 'uid-dosen', email: 'User.Dosen1@binus.ac.id', nim: null, nama: 'User-Dosen(1)' },
  ]
  const minat = (tanggalBuka, ubah = {}) => ({
    id: 'minat-01',
    created_by: 'uid-pemilik',
    dosen_pembimbing_id: 'uid-dosen',
    data: {
      nama: 'Hackathon 2027',
      penyelenggara: 'Kementerian Uji',
      status: 'minat',
      minat: { tanggalBuka, catatan: '' },
      tahapan: [],
      ...ubah,
    },
  })

  it('membuat pengingat pada tanggal buka', () => {
    const [pengingat, ...lain] = daftarPengingat([minat(HARI_INI)], HARI_INI)
    expect(lain).toHaveLength(0)
    expect(pengingat).toMatchObject({
      lombaId: 'minat-01',
      dosenPembimbingId: 'uid-dosen',
      kunciTahap: `minat:${HARI_INI}`,
      jadwal: { kode: 'buka' },
    })
  })

  it('mengejar pengingat yang terlewat sampai 7 hari, tidak lebih', () => {
    expect(daftarPengingat([minat(geserTanggal(HARI_INI, -7))], HARI_INI)).toHaveLength(1)
    expect(daftarPengingat([minat(geserTanggal(HARI_INI, -8))], HARI_INI)).toHaveLength(0)
  })

  it('tidak mengirim sebelum tanggal buka atau bila tanggalnya rusak', () => {
    expect(daftarPengingat([minat(geserTanggal(HARI_INI, 1))], HARI_INI)).toHaveLength(0)
    expect(daftarPengingat([minat('besok')], HARI_INI)).toHaveLength(0)
    expect(daftarPengingat([minat(undefined)], HARI_INI)).toHaveLength(0)
  })

  it('tidak mengirim email buka untuk lomba yang sudah terdaftar', () => {
    const terdaftar = minat(HARI_INI, { status: 'terdaftar' })
    expect(daftarPengingat([terdaftar], HARI_INI).some((p) => p.jadwal.kode === 'buka')).toBe(false)
  })

  it('dikirim ke mahasiswa dengan tembusan ke dosen pembimbing', () => {
    const [pengingat] = daftarPengingat([minat(HARI_INI)], HARI_INI)
    expect(penerimaPengingat(pengingat, PROFIL_DOSEN)).toEqual([
      'user.mahasiswa1@binus.ac.id',
      'user.dosen1@binus.ac.id',
    ])
  })

  it('tanpa dosen pembimbing tetap terkirim ke mahasiswa saja', () => {
    const [pengingat] = daftarPengingat([minat(HARI_INI)], HARI_INI)
    expect(penerimaPengingat({ ...pengingat, dosenPembimbingId: null }, PROFIL_DOSEN)).toEqual([
      'user.mahasiswa1@binus.ac.id',
    ])
  })

  it('pengingat jadwal biasa tidak menembuskan ke dosen', () => {
    const [pengingat] = daftarPengingat(
      [{ ...minat(HARI_INI, { status: 'terdaftar', tahapan: [{ jenis: 'final', tanggalMulai: HARI_INI }] }) }],
      HARI_INI,
    )
    expect(penerimaPengingat(pengingat, PROFIL_DOSEN)).toEqual(['user.mahasiswa1@binus.ac.id'])
  })

  it('isi email memuat nama lomba, tanggal, mahasiswa, dan tautan lanjutkan pendaftaran', () => {
    const [pengingat] = daftarPengingat([minat(HARI_INI)], HARI_INI)
    const { subjek, teks, html } = isiEmailPengingat(pengingat, 'https://situs.test/', {
      namaMahasiswa: 'User-Mahasiswa(1)',
    })

    expect(subjek).toBe('Pendaftaran sudah dibuka - Hackathon 2027')
    expect(teks).toContain('Mahasiswa: User-Mahasiswa(1)')
    expect(teks).toContain('https://situs.test/lomba-saya/minat-01')
    expect(html).toContain('Lanjutkan pendaftaran')
  })

  it('meloloskan karakter HTML dari isian mahasiswa', () => {
    const [pengingat] = daftarPengingat([minat(HARI_INI, { nama: '<script>alert(1)</script>' })], HARI_INI)
    const { html } = isiEmailPengingat(pengingat, 'https://situs.test')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })
})
