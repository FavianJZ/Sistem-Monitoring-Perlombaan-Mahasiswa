import { jeda } from './delay'
import * as storeMock from './mockStore'
import * as storeSupabase from './supabaseStore'
import { apakahSupabaseAktif } from '@/lib/supabase'

const store = apakahSupabaseAktif() ? storeSupabase : storeMock
import {
  agendaTerdekat,
  bolehHapusLomba,
  bolehTandaiTidakLanjut,
  daftarPrestasi,
  filterLomba,
  filterPeserta,
  hitungKelengkapan,
  hitungStatistik,
  paginasi,
  ringkasLomba,
  tahapanPerTanggal,
  urutkanLomba,
} from './competitionQuery'
import { akhirBulan, awalBulan, toISODate } from '@/lib/date'
import { ALASAN_TIDAK_LANJUT, CAPAIAN_LOMBA, CATATAN_TIDAK_LANJUT_MAKS } from '@/config/domain'

class ServiceError extends Error {
  constructor(message, { status = 400, kode } = {}) {
    super(message)
    this.name = 'ServiceError'
    this.status = status
    this.kode = kode
  }
}

export { ServiceError }

function sekarang(opsi) {
  return opsi?.acuan ?? new Date()
}

export async function daftarLomba(filter = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  const tersaring = filterLomba(await store.bacaSemua(), filter, acuan)
  const terurut = urutkanLomba(tersaring, filter, acuan)
  const halaman = paginasi(terurut, filter)

  return {
    ...halaman,
    items: halaman.items.map((lomba) => ringkasLomba(lomba, acuan)),
  }
}

export async function semuaLombaTersaring(filter = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  const tersaring = filterLomba(await store.bacaSemua(), filter, acuan)
  return urutkanLomba(tersaring, filter, acuan).map((lomba) => ringkasLomba(lomba, acuan))
}

export async function detailLomba(id, opsi = {}) {
  await jeda(opsi.jeda)

  const lomba = await store.bacaSatu(id)
  if (!lomba) {
    throw new ServiceError(`Lomba ${id} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  return ringkasLomba(lomba, sekarang(opsi))
}

function bersihkanTahapan(tahapan = [], lombaId) {
  return tahapan
    .filter((tahap) => tahap?.tanggalMulai)
    .map((tahap, index) => ({
      id: tahap.id ?? `${lombaId}-thp-${index + 1}`,
      competitionId: lombaId,
      jenis: tahap.jenis,
      label: tahap.label ?? null,
      tanggalMulai: tahap.tanggalMulai,
      tanggalSelesai: tahap.tanggalSelesai ?? null,
    }))
}

function bersihkanAnggota(anggota = [], lombaId) {
  return anggota
    .filter((item) => item?.nim || item?.nama)
    .map((item, index) => ({
      id: item.id ?? `${lombaId}-ang-${index + 1}`,
      competitionId: lombaId,
      nim: String(item.nim ?? '').trim(),
      nama: String(item.nama ?? '').trim(),
      prodi: item.prodi ?? null,
      peran: item.peran ?? (index === 0 ? 'ketua' : 'anggota'),
    }))
}

function bersihkanBerkas(berkas = [], lombaId) {
  return berkas
    .filter((item) => item?.tipe)
    .map((item, index) => ({
      id: item.id ?? `${lombaId}-brk-${index + 1}`,
      competitionId: lombaId,
      tipe: item.tipe,
      namaFile: item.namaFile ?? null,
      mimeType: item.mimeType ?? null,
      size: item.size ?? null,
      url: item.url ?? null,
      diunggahPada: item.diunggahPada ?? toISODate(new Date()),
      statusVerifikasi: item.statusVerifikasi ?? 'menunggu',
      catatanPenolakan: item.catatanPenolakan ?? null,
      diverifikasiPada: item.diverifikasiPada ?? null,
      diverifikasiOleh: item.diverifikasiOleh ?? null,
    }))
}

export async function buatLomba(payload, opsi = {}) {
  await jeda(opsi.jeda)

  if (!payload?.nama?.trim()) {
    throw new ServiceError('Nama perlombaan wajib diisi.', { kode: 'NAMA_KOSONG' })
  }
  if (!payload?.createdBy) {
    throw new ServiceError('Pemilik data tidak diketahui.', { kode: 'PEMILIK_KOSONG' })
  }

  const id = await store.idLombaBaru()
  const record = {
    id,
    nama: payload.nama.trim(),
    penyelenggara: payload.penyelenggara?.trim() ?? '',
    bidang: payload.bidang ?? null,
    tingkat: payload.tingkat ?? null,
    jenis: payload.jenis ?? 'individu',
    namaTim: payload.jenis === 'tim' ? (payload.namaTim?.trim() ?? null) : null,
    dosenPembimbingId: payload.dosenPembimbingId ?? null,
    linkPublikasi: payload.linkPublikasi?.trim() || null,
    posterUrl: payload.posterUrl ?? null,
    status: 'terdaftar',
    createdBy: payload.createdBy,
    createdAt: toISODate(sekarang(opsi)),
    anggota: bersihkanAnggota(payload.anggota, id),
    berkas: bersihkanBerkas(payload.berkas, id),
    tahapan: bersihkanTahapan(payload.tahapan, id),
    hasil: null,
  }

  const tersimpan = await store.tambah(record)
  return ringkasLomba(tersimpan ?? record, sekarang(opsi))
}

const KOLOM_TERKUNCI = ['id', 'createdBy', 'status', 'hasil', 'tidakLanjut']

function tanpaKolomTerkunci(patch = {}) {
  return Object.fromEntries(
    Object.entries(patch).filter(([kunci]) => !KOLOM_TERKUNCI.includes(kunci)),
  )
}

export async function perbaruiLomba(id, patch = {}, opsi = {}) {
  await jeda(opsi.jeda)

  const hasil = await store.perbarui(id, (lomba) => ({
    ...lomba,
    ...tanpaKolomTerkunci(patch),
    anggota: patch.anggota ? bersihkanAnggota(patch.anggota, id) : lomba.anggota,
    berkas: patch.berkas ? bersihkanBerkas(patch.berkas, id) : lomba.berkas,
    tahapan: patch.tahapan ? bersihkanTahapan(patch.tahapan, id) : lomba.tahapan,
  }))

  if (!hasil) {
    throw new ServiceError(`Lomba ${id} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  return ringkasLomba(hasil, sekarang(opsi))
}

export async function laporkanHasil(id, laporan = {}, opsi = {}) {
  await jeda(opsi.jeda)

  if (!laporan.capaian) {
    throw new ServiceError('Capaian wajib dipilih.', { kode: 'CAPAIAN_KOSONG' })
  }
  if (!CAPAIAN_LOMBA[laporan.capaian]) {
    throw new ServiceError('Capaian tidak dikenal.', { kode: 'CAPAIAN_TIDAK_SAH' })
  }
  if (!(laporan.berkas ?? []).some((berkas) => berkas?.tipe === 'sertifikat')) {
    throw new ServiceError('Sertifikat wajib diunggah sebagai bukti capaian.', {
      kode: 'SERTIFIKAT_KOSONG',
    })
  }

  const acuan = sekarang(opsi)
  const hasil = await store.perbarui(id, (lomba) => {
    if (lomba.hasil) {
      throw new ServiceError('Hasil lomba ini sudah dilaporkan.', {
        status: 409,
        kode: 'SUDAH_LAPOR',
      })
    }
    if (lomba.status === 'tidak_lanjut') {
      throw new ServiceError('Lomba ini sudah ditandai tidak lanjut.', {
        status: 409,
        kode: 'TIDAK_LANJUT',
      })
    }

    const berkasBaru = bersihkanBerkas(laporan.berkas ?? [], id).map((berkas, index) => ({
      ...berkas,
      id: `${id}-brk-hasil-${index + 1}`,
    }))

    return {
      ...lomba,
      status: 'selesai',
      berkas: [...lomba.berkas, ...berkasBaru],
      hasil: {
        id: `${id}-hasil`,
        competitionId: id,
        capaian: laporan.capaian,
        linkBerita: laporan.linkBerita?.trim() || null,
        dilaporkanPada: toISODate(acuan),
      },
    }
  })

  if (!hasil) {
    throw new ServiceError(`Lomba ${id} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  return ringkasLomba(hasil, acuan)
}

export async function tandaiTidakLanjut(id, { alasan, tahapTerakhir = null, catatan = '' } = {}, opsi = {}) {
  await jeda(opsi.jeda)

  if (!ALASAN_TIDAK_LANJUT[alasan]) {
    throw new ServiceError('Alasan tidak melanjutkan lomba wajib dipilih.', {
      kode: 'ALASAN_KOSONG',
    })
  }
  const catatanBersih = String(catatan ?? '').trim()
  if (catatanBersih.length > CATATAN_TIDAK_LANJUT_MAKS) {
    throw new ServiceError(`Catatan maksimal ${CATATAN_TIDAK_LANJUT_MAKS} karakter.`, {
      kode: 'CATATAN_PANJANG',
    })
  }

  const acuan = sekarang(opsi)
  const hasil = await store.perbarui(id, (lomba) => {
    const izin = bolehTandaiTidakLanjut(lomba)
    if (!izin.boleh) {
      throw new ServiceError(izin.alasan, { status: 409, kode: izin.kode })
    }

    const tahapSah = (lomba.tahapan ?? []).some((tahap) => tahap.jenis === tahapTerakhir)

    return {
      ...lomba,
      status: 'tidak_lanjut',
      tidakLanjut: {
        alasan,
        tahapTerakhir: tahapSah ? tahapTerakhir : null,
        catatan: catatanBersih || null,
        dicatatPada: toISODate(acuan),
      },
    }
  })

  if (!hasil) {
    throw new ServiceError(`Lomba ${id} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  return ringkasLomba(hasil, acuan)
}

export async function verifikasiBerkas(
  idLomba,
  idBerkas,
  { statusVerifikasi, catatanPenolakan = null, diverifikasiOleh = null } = {},
  opsi = {},
) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  const hasil = await store.perbarui(idLomba, (lomba) => {
    const berkasBaru = (lomba.berkas ?? []).map((item) => {
      if (item.id === idBerkas || item.tipe === idBerkas) {
        return {
          ...item,
          statusVerifikasi,
          catatanPenolakan:
            statusVerifikasi === 'ditolak'
              ? catatanPenolakan?.trim() || 'Dokumen belum memenuhi persyaratan.'
              : null,
          diverifikasiPada: toISODate(acuan),
          diverifikasiOleh,
        }
      }
      return item
    })

    return {
      ...lomba,
      berkas: berkasBaru,
    }
  })

  if (!hasil) {
    throw new ServiceError(`Lomba ${idLomba} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  return ringkasLomba(hasil, acuan)
}

export async function unggahUlangBerkas(idLomba, idBerkas, berkasBaru = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  const hasil = await store.perbarui(idLomba, (lomba) => {
    const listBerkas = (lomba.berkas ?? []).map((item) => {
      if (item.id === idBerkas || item.tipe === idBerkas) {
        return {
          ...item,
          namaFile: berkasBaru.namaFile ?? item.namaFile,
          mimeType: berkasBaru.mimeType ?? item.mimeType,
          size: berkasBaru.size ?? item.size,
          url: berkasBaru.url ?? item.url,
          diunggahPada: toISODate(acuan),
          statusVerifikasi: 'menunggu',
          catatanPenolakan: null,
          diverifikasiPada: null,
          diverifikasiOleh: null,
        }
      }
      return item
    })

    return {
      ...lomba,
      berkas: listBerkas,
    }
  })

  if (!hasil) {
    throw new ServiceError(`Lomba ${idLomba} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  return ringkasLomba(hasil, acuan)
}

export async function hapusLomba(id, opsi = {}) {
  await jeda(opsi.jeda)

  const lomba = await store.bacaSatu(id)
  if (!lomba) {
    throw new ServiceError(`Lomba ${id} tidak ditemukan.`, { status: 404, kode: 'LOMBA_TIDAK_ADA' })
  }

  const izin = bolehHapusLomba(lomba)
  if (!izin.boleh) {
    throw new ServiceError(izin.alasan, { status: 409, kode: izin.kode })
  }

  const terhapus = await store.hapus(id)
  if (!terhapus) {
    throw new ServiceError('Lomba ini tidak bisa dihapus dengan akun Anda.', {
      status: 403,
      kode: 'HAPUS_DITOLAK',
    })
  }

  return { id }
}

export async function statistikLomba(filter = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  const tersaring = filterLomba(await store.bacaSemua(), filter, acuan)
  return hitungStatistik(tersaring, acuan)
}

export async function prestasiLomba(filter = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  return daftarPrestasi(filterLomba(await store.bacaSemua(), filter, acuan))
}

export async function agendaLomba(filter = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)

  const tersaring = filterLomba(await store.bacaSemua(), filter, acuan)
  return agendaTerdekat(tersaring, { limit: opsi.limit ?? 6, acuan })
}

export async function kalenderLomba({ bulan, filter = {} } = {}, opsi = {}) {
  await jeda(opsi.jeda)
  const acuan = sekarang(opsi)
  const patokan = bulan ?? acuan

  const tersaring = filterLomba(await store.bacaSemua(), { ...filter, mode: 'semua' }, acuan)
  const peta = tahapanPerTanggal(tersaring, {
    dari: awalBulan(patokan),
    sampai: akhirBulan(patokan),
  })

  return Object.fromEntries(peta)
}

export async function opsiFilter(opsi = {}) {
  await jeda(opsi.jeda)
  const semua = await store.bacaSemua()

  const ambilUnik = (kunci) =>
    [...new Set(semua.map((lomba) => lomba[kunci]).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'id-ID'),
    )

  return {
    bidang: ambilUnik('bidang'),
    tingkat: ambilUnik('tingkat'),
    prodi: [
      ...new Set(semua.flatMap((lomba) => (lomba.anggota ?? []).map((anggota) => anggota.prodi))),
    ]
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'id-ID')),
  }
}

export function resetDataMock(acuan) {
  return storeMock.resetStore(acuan)
}

export { hitungKelengkapan }

export const HARI_PENGINGAT = 3

export async function pengingatJadwal(pengguna, opsi = {}) {
  if (!pengguna) return []
  const filter =
    pengguna.role === 'mahasiswa'
      ? filterPeserta(pengguna)
      : pengguna.role === 'dosen'
        ? { dosenPembimbingId: pengguna.id }
        : {}
  const agenda = await agendaLomba(filter, { ...opsi, limit: 0 })
  return agenda.filter((item) => item.sisaHari >= 0 && item.sisaHari <= HARI_PENGINGAT)
}
