// Pilihan kelas untuk layar guru (Kelola Materi, Pilih Tugas Penilaian). Pemilik: PJ-2.
// Pakai bersama <ClassPicker classes={classes} classId={classId} onChange={setClassId} />.
// Kelas terakhir yang dipilih diingat selama aplikasi terbuka, supaya tidak perlu memilih ulang
// saat pindah tab. Memuat ulang daftar kelas setiap layar mendapat fokus.
import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getTeachingClasses } from '../services/kelas';

let lastClassId = null;

export const classLabel = (kelas) => `${kelas.name} · ${kelas.subject}`;

export default function useTeachingClass() {
  const [classes, setClasses] = useState(null); // null = belum dimuat
  const [classId, setClassIdState] = useState(lastClassId);
  const [error, setError] = useState(null);

  const setClassId = useCallback((id) => {
    lastClassId = id;
    setClassIdState(id);
  }, []);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const data = await getTeachingClasses();
      setClasses(data);
      const keep = data.some((kelas) => kelas.id === lastClassId) ? lastClassId : data[0]?.id ?? null;
      setClassId(keep);
    } catch (e) {
      setError(e.message);
      setClasses((current) => current ?? []);
    }
  }, [setClassId]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const kelas = classes?.find((item) => item.id === classId) ?? null;

  // Siap dipakai: <SelectInput {...selectProps} />
  const selectProps = {
    label: 'Kelas',
    value: kelas ? classLabel(kelas) : '',
    placeholder: 'Pilih kelas',
    options: (classes ?? []).map(classLabel),
    onChange: (label) => {
      const picked = classes.find((item) => classLabel(item) === label);
      if (picked) setClassId(picked.id);
    },
  };

  return { classes, classId, setClassId, kelas, loading: classes === null, error, reload, selectProps };
}