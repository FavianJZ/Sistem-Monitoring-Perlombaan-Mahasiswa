import { useLayoutEffect, useRef, useState } from 'react'

// Menampilkan elemen berukuran tetap, diperkecil agar pas dengan lebar wadah.
// Elemen aslinya tetap berukuran penuh, sehingga hasil unduhan tidak ikut mengecil.
export function SkalaPas({ lebar, tinggi, children }) {
  const wadah = useRef(null)
  const [skala, setSkala] = useState(1)

  useLayoutEffect(() => {
    const el = wadah.current
    if (!el) return undefined
    const hitung = () => {
      const tersedia = el.clientWidth
      if (tersedia > 0) setSkala(Math.min(1, tersedia / lebar))
    }
    hitung()
    if (typeof ResizeObserver === 'undefined') return undefined
    const pengamat = new ResizeObserver(hitung)
    pengamat.observe(el)
    return () => pengamat.disconnect()
  }, [lebar])

  return (
    <div ref={wadah} className="w-full">
      <div
        className="overflow-hidden rounded-xl border border-slate-200 shadow-sm"
        style={{ width: lebar * skala, height: tinggi * skala }}
      >
        <div style={{ width: lebar, height: tinggi, transform: `scale(${skala})`, transformOrigin: 'top left' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
