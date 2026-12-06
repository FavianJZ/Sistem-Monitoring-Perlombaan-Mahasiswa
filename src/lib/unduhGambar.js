// Gambar 1x1 transparan, dipakai bila gambar lintas domain (mis. foto Google) gagal dimuat.
const PIKSEL_KOSONG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

export function namaBerkasAman(teks, cadangan = 'gambar') {
  const bersih = String(teks ?? '')
    .normalize('NFKD')
    .replace(/[^\w-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
  return bersih || cadangan
}

// Mengubah elemen menjadi PNG lalu mengunduhnya. Library dimuat saat dipakai saja.
export async function unduhElemenPng(elemen, { namaBerkas, lebar, tinggi, skala = 2 } = {}) {
  if (!elemen) throw new Error('Elemen yang akan diunduh tidak ditemukan.')
  const { domToPng } = await import('modern-screenshot')

  const dataUrl = await domToPng(elemen, {
    width: lebar,
    height: tinggi,
    scale: skala,
    style: { transform: 'none' },
    fetch: { placeholderImage: PIKSEL_KOSONG },
  })

  const tautan = document.createElement('a')
  tautan.href = dataUrl
  tautan.download = `${namaBerkas ?? 'gambar'}.png`
  document.body.appendChild(tautan)
  tautan.click()
  tautan.remove()
  return dataUrl
}
