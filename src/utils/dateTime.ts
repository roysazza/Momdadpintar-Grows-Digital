import type { Timestamp } from 'firebase/firestore';

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatIndonesianClock(date: Date): string {
  return `${pad2(date.getHours())}.${pad2(date.getMinutes())}.${pad2(date.getSeconds())} WIB`;
}

export function formatIndonesianDate(date: Date): string {
  return `${DAYS_ID[date.getDay()]}, ${date.getDate()} ${MONTHS_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatShortDateTime(input?: Timestamp | Date | null): string {
  if (!input) return '-';
  const date = input instanceof Date ? input : input.toDate();
  return `${pad2(date.getDate())} ${MONTHS_ID[date.getMonth()].slice(0, 3)} ${date.getFullYear()}, ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatIsoDateTime(input?: Timestamp | Date | null): string {
  if (!input) return '';
  const date = input instanceof Date ? input : input.toDate();
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}`;
}

export function getIndonesianGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}
