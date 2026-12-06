import { beforeEach, describe, expect, it } from 'vitest'
import { ACUAN_UJI, buatSesi } from '@/test/utils'
import {
  agendaLomba,
  buatMinat,
  daftarLomba,
  detailLomba,
  hapusLomba,
  lanjutkanMinat,
  perbaruiLomba,
  perbaruiMinat,
  resetDataMock,
  statistikLomba,
  tandaiTidakLanjut,
  validasiMinat,
} from './competitionService'
import { bolehLaporHasil, filterPeserta, infoMinat } from './competitionQuery'

const OPSI = { acuan: ACUAN_UJI }
const MAHASISWA = buatSesi('mhs-1').user

function payloadMinat(ubahan = {}) {
  return {
    nama: 'Hackathon Nasional 2027',
    penyelenggara: 'Kementerian Uji',
    bidang: 'Programming',
    tingkat: 'Nasional',
    jenis: 'tim',
    namaTim: 'Tim Uji',
    dosenPembimbingId: 'dsn-1',
    tanggalBuka: '2026-10-15',
    catatan: 'Tanya Pak dosen soal tema.',
    linkPublikasi: 'https://contoh.test/hackathon',
    createdBy: MAHASISWA.id,
    anggota: [{ nim: MAHASISWA.nim, nama: MAHASISWA.nama, prodi: MAHASISWA.prodi, peran: 'ketua' }],
    ...ubahan,
  }
}

beforeEach(() => {
  resetDataMock(ACUAN_UJI)
})

describe('validasiMinat', () => {
  it('menerima minat yang lengkap', () => {
    expect(validasiMinat(payloadMinat(), ACUAN_UJI).valid).toBe(true)
  })

  it('menolak isian wajib yang kosong', () => {
    const { valid, error } = validasiMinat(
      payloadMinat({ nama: ' ', penyelenggara: '', bidang: '', tingkat: '', jenis: 'x' }),
      ACUAN_UJI,
    )
    expect(valid).toBe(false)
    expect(Object.keys(error).sort()).toEqual(['bidang', 'jenis', 'nama', 'penyelenggara', 'tingkat'])
  })

  it('menolak tanggal buka yang kosong, tidak valid, atau sudah lewat', () => {
    expect(validasiMinat(payloadMinat({ tanggalBuka: '' }), ACUAN_UJI).error.tanggalBuka).toBeTruthy()
    expect(validasiMinat(payloadMinat({ tanggalBuka: '2026-13-40' }), ACUAN_UJI).error.tanggalBuka).toBeTruthy()
    expect(validasiMinat(payloadMinat({ tanggalBuka: '15/10/2026' }), ACUAN_UJI).error.tanggalBuka).toBeTruthy()
    expect(validasiMinat(payloadMinat({ tanggalBuka: '2026-09-23' }), ACUAN_UJI).error.tanggalBuka).toMatch(
      /sudah lewat/,
    )
  })

  it('menerima tanggal buka hari ini', () => {
    expect(validasiMinat(payloadMinat({ tanggalBuka: '2026-09-24' }), ACUAN_UJI).valid).toBe(true)
  })

  it('menolak catatan terlalu panjang dan tautan tanpa http', () => {
    const { error } = validasiMinat(
      payloadMinat({ catatan: 'a'.repeat(501), linkPublikasi: 'javascript:alert(1)' }),
      ACUAN_UJI,
    )
    expect(error.catatan).toBeTruthy()
    expect(error.linkPublikasi).toBeTruthy()
  })
})

describe('buatMinat', () => {
  it('menyimpan minat tanpa tahapan dan berkas, dengan tanggal buka sebagai pengingat', async () => {
    const hasil = await buatMinat(payloadMinat(), OPSI)

    expect(hasil.status).toBe('minat')
    expect(hasil.minat).toEqual({ tanggalBuka: '2026-10-15', catatan: 'Tanya Pak dosen soal tema.' })
    expect(hasil.berkas).toEqual([])
    expect(hasil.tahapan).toEqual([])
    expect(hasil.infoMinat).toMatchObject({ tanggalBuka: '2026-10-15', sisaHari: 21, sudahBuka: false })
    expect(hasil.tahapanBerikutnya).toMatchObject({ jenis: 'pendaftaran', tanggalMulai: '2026-10-15' })
  })

  it('menolak payload tidak valid tanpa menyimpan apa pun', async () => {
    const sebelum = (await daftarLomba({ status: 'minat' }, OPSI)).total

    await expect(buatMinat(payloadMinat({ tanggalBuka: '2026-01-01' }), OPSI)).rejects.toThrow(/sudah lewat/)
    expect((await daftarLomba({ status: 'minat' }, OPSI)).total).toBe(sebelum)
  })

  it('bisa disaring dosen pembimbing dengan filter status minat', async () => {
    await buatMinat(payloadMinat(), OPSI)
    await buatMinat(payloadMinat({ nama: 'Minat lain', dosenPembimbingId: 'dsn-2' }), OPSI)

    const milikDosen1 = await daftarLomba({ status: 'minat', dosenPembimbingId: 'dsn-1' }, OPSI)
    expect(milikDosen1.items.map((item) => item.nama)).toEqual(['Hackathon Nasional 2027'])
  })
})

describe('minat dalam statistik dan agenda', () => {
  it('tidak dihitung sebagai lomba aktif atau dokumen belum lengkap', async () => {
    const sebelum = await statistikLomba(filterPeserta(MAHASISWA), OPSI)
    await buatMinat(payloadMinat(), OPSI)
    const sesudah = await statistikLomba(filterPeserta(MAHASISWA), OPSI)

    expect(sesudah.perStatus.minat).toBe(sebelum.perStatus.minat + 1)
    expect(sesudah.perStatus.terdaftar).toBe(sebelum.perStatus.terdaftar)
    expect(sesudah.dokumenBelumLengkap).toBe(sebelum.dokumenBelumLengkap)
    expect(sesudah.mahasiswaAktif).toBe(sebelum.mahasiswaAktif)
  })

  it('tanggal pendaftaran dibuka muncul di agenda', async () => {
    const minat = await buatMinat(payloadMinat({ tanggalBuka: '2026-09-25' }), OPSI)
    const agenda = await agendaLomba(filterPeserta(MAHASISWA), { ...OPSI, limit: 0 })

    const item = agenda.find((baris) => baris.lombaId === minat.id)
    expect(item).toMatchObject({ sisaHari: 1, tahap: { jenis: 'pendaftaran', tanggalMulai: '2026-09-25' } })
  })

  it('tidak ikut filter dokumen belum lengkap', async () => {
    const minat = await buatMinat(payloadMinat(), OPSI)
    const hasil = await daftarLomba({ hanyaDokumenBelumLengkap: true, pageSize: 100 }, OPSI)
    expect(hasil.items.some((item) => item.id === minat.id)).toBe(false)
  })
})

describe('aturan minat', () => {
  it('tidak bisa ditandai tidak lanjut atau dilaporkan hasilnya', async () => {
    const minat = await buatMinat(payloadMinat(), OPSI)

    await expect(tandaiTidakLanjut(minat.id, { alasan: 'mundur' }, OPSI)).rejects.toThrow(/dibatalkan/)
    expect(bolehLaporHasil(minat, ACUAN_UJI)).toMatchObject({ boleh: false, kode: 'MINAT' })
  })

  it('bisa dibatalkan (dihapus) oleh pemiliknya', async () => {
    const minat = await buatMinat(payloadMinat(), OPSI)
    await hapusLomba(minat.id, OPSI)
    expect(await detailLomba(minat.id, OPSI).catch(() => null)).toBeNull()
  })

  it('status minat tidak bisa diubah lewat perbaruiLomba biasa', async () => {
    const minat = await buatMinat(payloadMinat(), OPSI)
    const hasil = await perbaruiLomba(minat.id, { status: 'selesai', minat: null, nama: 'Ganti nama' }, OPSI)

    expect(hasil.status).toBe('minat')
    expect(hasil.minat.tanggalBuka).toBe('2026-10-15')
    expect(hasil.nama).toBe('Ganti nama')
  })

  it('perbaruiMinat mengubah tanggal buka dan menolak tanggal yang lewat', async () => {
    const minat = await buatMinat(payloadMinat(), OPSI)

    const hasil = await perbaruiMinat(minat.id, payloadMinat({ tanggalBuka: '2026-11-01' }), OPSI)
    expect(hasil.minat.tanggalBuka).toBe('2026-11-01')

    await expect(perbaruiMinat(minat.id, payloadMinat({ tanggalBuka: '2026-01-01' }), OPSI)).rejects.toThrow()
  })
})

describe('lanjutkanMinat', () => {
  it('mengubah minat menjadi pendaftaran pada baris yang sama', async () => {
    const minat = await buatMinat(payloadMinat(), OPSI)

    const hasil = await lanjutkanMinat(
      minat.id,
      {
        ...payloadMinat(),
        tahapan: [{ jenis: 'pendaftaran', tanggalMulai: '2026-10-15', tanggalSelesai: '2026-10-30' }],
        berkas: [{ tipe: 'bukti_daftar', namaFile: 'a.pdf', mimeType: 'application/pdf', size: 10, url: 'data:x' }],
      },
      OPSI,
    )

    expect(hasil.id).toBe(minat.id)
    expect(hasil.status).toBe('terdaftar')
    expect(hasil.minat).toBeNull()
    expect(hasil.infoMinat).toBeNull()
    expect(hasil.dosenPembimbingId).toBe('dsn-1')
    expect(hasil.tahapan).toHaveLength(1)
    expect(hasil.berkas[0]).toMatchObject({ tipe: 'bukti_daftar', statusVerifikasi: 'menunggu' })
  })

  it('menolak lomba yang bukan minat', async () => {
    const { items } = await daftarLomba({ status: 'terdaftar', pageSize: 1 }, OPSI)
    const terdaftar = items[0]

    await expect(lanjutkanMinat(terdaftar.id, payloadMinat(), OPSI)).rejects.toThrow(/sudah didaftarkan/)
    expect((await detailLomba(terdaftar.id, OPSI)).status).toBe('terdaftar')
  })

  it('menolak minat yang sudah dibatalkan', async () => {
    await expect(lanjutkanMinat('lomba-tidak-ada', payloadMinat(), OPSI)).rejects.toThrow(/tidak ditemukan/)
  })
})

describe('infoMinat', () => {
  it('menandai sudah buka pada hari H dan sesudahnya', () => {
    const lomba = { status: 'minat', minat: { tanggalBuka: '2026-09-24' } }
    expect(infoMinat(lomba, ACUAN_UJI)).toMatchObject({ sisaHari: 0, sudahBuka: true })
    expect(infoMinat({ status: 'terdaftar' }, ACUAN_UJI)).toBeNull()
  })
})
