-- Minat lomba: mahasiswa mencatat lomba yang pendaftarannya belum dibuka.
-- Disimpan di data_lomba dengan data.status = 'minat' dan data.minat = { tanggalBuka, catatan }.
-- Saat pendaftaran dibuka, baris yang sama diubah menjadi 'terdaftar'.

create or replace function public.minat_sah(d jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(d->'minat') = 'object'
      and (d->'minat'->>'tanggalBuka') ~ '^\d{4}-\d{2}-\d{2}$'
      and length(coalesce(d->'minat'->>'catatan', '')) <= 500
      and nullif(d->'hasil', 'null'::jsonb) is null
      and nullif(d->'tidakLanjut', 'null'::jsonb) is null
      and jsonb_array_length(coalesce(nullif(d->'tahapan', 'null'::jsonb), '[]'::jsonb)) = 0
      and jsonb_array_length(public.daftar_berkas(d)) = 0,
    false
  );
$$;

create or replace function public.transisi_lomba_sah(lama jsonb, baru jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  status_lama text := coalesce(lama->>'status', 'terdaftar');
  status_baru text := coalesce(baru->>'status', 'terdaftar');
  hasil_lama jsonb := nullif(lama->'hasil', 'null'::jsonb);
  hasil_baru jsonb := nullif(baru->'hasil', 'null'::jsonb);
  henti_lama jsonb := nullif(lama->'tidakLanjut', 'null'::jsonb);
  henti_baru jsonb := nullif(baru->'tidakLanjut', 'null'::jsonb);
begin
  -- Minat selalu harus berbentuk benar, baik saat dibuat maupun saat diubah.
  if status_baru = 'minat' and not public.minat_sah(baru) then
    return false;
  end if;

  if lama is null then
    return status_baru in ('terdaftar', 'minat') and hasil_baru is null and henti_baru is null;
  end if;

  if status_lama = status_baru
     and hasil_lama is not distinct from hasil_baru
     and henti_lama is not distinct from henti_baru
  then
    return true;
  end if;

  -- Minat hanya boleh berlanjut menjadi pendaftaran biasa, tanpa hasil atau penghentian.
  if status_lama = 'minat' then
    return status_baru = 'terdaftar'
      and hasil_baru is null
      and henti_baru is null;
  end if;

  -- Lomba yang sudah terdaftar tidak bisa kembali menjadi minat.
  if status_baru = 'minat' then
    return false;
  end if;

  if henti_lama is distinct from henti_baru then
    return status_lama in ('terdaftar', 'berlangsung')
      and status_baru = 'tidak_lanjut'
      and hasil_lama is null
      and hasil_baru is null
      and henti_lama is null
      and jsonb_typeof(henti_baru) = 'object'
      and public.alasan_tidak_lanjut_sah(henti_baru->>'alasan')
      and length(coalesce(henti_baru->>'catatan', '')) <= 500;
  end if;

  if hasil_baru is null
     or jsonb_typeof(hasil_baru) <> 'object'
     or not public.capaian_sah(hasil_baru->>'capaian')
     or status_baru <> 'selesai'
     or not public.punya_sertifikat(baru)
  then
    return false;
  end if;

  if hasil_lama is null then
    return status_lama in ('terdaftar', 'berlangsung');
  end if;

  return status_lama = 'selesai' and not public.punya_sertifikat(lama, 'diterima');
end;
$$;

-- Pemilik boleh membatalkan minat (menghapus barisnya).
create or replace function public.lomba_boleh_dihapus(d jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(d->>'status', 'terdaftar') in ('minat', 'terdaftar', 'berlangsung')
    and nullif(d->'hasil', 'null'::jsonb) is null
    and not exists (
      select 1 from jsonb_array_elements(public.daftar_berkas(d)) b
      where b->>'statusVerifikasi' = 'diterima'
    );
$$;

-- Jenis pengingat baru: email "pendaftaran sudah dibuka" untuk minat lomba.
alter table public.pengingat_terkirim
  drop constraint if exists pengingat_terkirim_jenis_pengingat_check;
alter table public.pengingat_terkirim
  add constraint pengingat_terkirim_jenis_pengingat_check
  check (jenis_pengingat in ('h3', 'h0', 'buka'));
