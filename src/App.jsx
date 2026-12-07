import { Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthProvider } from '@/auth/AuthContext'
import { RequireAuth } from '@/auth/RequireAuth'
import DashboardMahasiswa from '@/pages/mahasiswa/DashboardMahasiswa'
import LombaSaya from '@/pages/mahasiswa/LombaSaya'
import PendaftaranLomba from '@/pages/mahasiswa/PendaftaranLomba'
import DetailLombaSaya from '@/pages/mahasiswa/DetailLombaSaya'
import Profil from '@/pages/mahasiswa/Profil'
import PrestasiSaya from '@/pages/mahasiswa/PrestasiSaya'
import FormMinat from '@/pages/mahasiswa/FormMinat'
import DashboardMonitoring from '@/pages/dosen/DashboardMonitoring'
import MonitoringLomba from '@/pages/dosen/MonitoringLomba'
import DetailLombaDosen from '@/pages/dosen/DetailLombaDosen'
import KalenderAgenda from '@/pages/dosen/KalenderAgenda'
import ArsipPrestasi from '@/pages/dosen/ArsipPrestasi'
import KelolaPengguna from '@/pages/dosen/KelolaPengguna'
import StyleGuide from '@/pages/StyleGuide'
import DataMock from '@/pages/DataMock'
import Login from '@/pages/Login'
import Register from '@/pages/Register'
import RegisterStaf from '@/pages/RegisterStaf'
import LupaSandi from '@/pages/LupaSandi'
import LengkapiProfil from '@/pages/LengkapiProfil'
import Privasi from '@/pages/Privasi'
import NotFound from '@/pages/NotFound'
import { MODE_DEMO } from '@/config/mode'

const ROLE_PEMANTAU = ['dosen', 'admin']

export default function App({ sesiAwal }) {
  return (
    <AuthProvider sesiAwal={sesiAwal}>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/daftar" element={<Register />} />
          <Route path="/daftar-staf" element={<RegisterStaf />} />
          <Route path="/lupa-sandi" element={<LupaSandi />} />
          <Route path="/privasi" element={<Privasi />} />

          <Route element={<RequireAuth />}>
            <Route path="lengkapi-profil" element={<LengkapiProfil />} />
            <Route element={<AppShell />}>

              <Route element={<RequireAuth roles={['mahasiswa']} />}>
                <Route index element={<DashboardMahasiswa />} />
                <Route path="lomba-saya" element={<LombaSaya />} />
                <Route path="lomba-saya/baru" element={<PendaftaranLomba />} />
                <Route path="lomba-saya/minat/baru" element={<FormMinat />} />
                <Route path="lomba-saya/minat/:id/ubah" element={<FormMinat />} />
                <Route path="lomba-saya/:id" element={<DetailLombaSaya />} />
                <Route path="prestasi" element={<PrestasiSaya />} />
              </Route>

              <Route element={<RequireAuth roles={ROLE_PEMANTAU} />}>
                <Route path="monitoring" element={<DashboardMonitoring />} />
                <Route path="monitoring/lomba" element={<MonitoringLomba />} />
                <Route path="monitoring/lomba/:id" element={<DetailLombaDosen />} />
                <Route path="monitoring/kalender" element={<KalenderAgenda />} />
                <Route path="monitoring/arsip" element={<ArsipPrestasi />} />
              </Route>

              <Route element={<RequireAuth roles={['admin']} />}>
                <Route path="monitoring/pengguna" element={<KelolaPengguna />} />
              </Route>

              <Route path="profil" element={<Profil />} />
              {MODE_DEMO && <Route path="styleguide" element={<StyleGuide />} />}
              {MODE_DEMO && <Route path="data-mock" element={<DataMock />} />}
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>
        </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
