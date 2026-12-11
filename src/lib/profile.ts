/** Form rules shared by sign-up ("Tell us about you") and editing personal details. */
import type { Gender, User } from '@/data/types';
import type { ProfileUpdate } from '@/services/api';
import { ageFromDob, dobToIso } from '@/lib/format';

export type ProfileForm = {
  name: string;
  email: string;
  gender: Gender | null;
  /** "DD/MM/YYYY" as typed */
  dob: string;
  city: string;
  emergencyName: string;
  emergencyPhone: string;
};

export const EMPTY_PROFILE: ProfileForm = {
  name: '',
  email: '',
  gender: null,
  dob: '',
  city: '',
  emergencyName: '',
  emergencyPhone: '',
};

/** Formats raw digits as "DD/MM/YYYY" while typing. */
export function formatDobInput(text: string) {
  const d = text.replace(/\D/g, '').slice(0, 8);
  if (d.length <= 2) return d;
  if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
}

export function profileFormFrom(user: User): ProfileForm {
  const [y, m, d] = (user.dob ?? '').split('-');
  return {
    name: user.name ?? '',
    email: user.email ?? '',
    gender: user.gender,
    dob: y && m && d ? `${d}/${m}/${y}` : '',
    city: user.city ?? '',
    emergencyName: user.emergencyName ?? '',
    emergencyPhone: user.emergencyPhone ?? '',
  };
}

export function validateProfile(f: ProfileForm, ownPhone?: string) {
  const errors: Partial<Record<keyof ProfileForm, string>> = {};
  if (f.name.trim().length < 2) errors.name = 'Enter your full name as on your ID.';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) errors.email = 'Enter a valid email.';
  if (!f.gender) errors.gender = 'Choose one.';
  const age = dobToIso(f.dob) ? ageFromDob(f.dob) : null;
  if (age === null || age < 0 || age > 110) errors.dob = 'Use DD/MM/YYYY.';
  else if (age < 18) errors.dob = 'You need to be 18 or older to book.';
  if (f.city.trim().length < 2) errors.city = 'Enter your city.';
  if (f.emergencyName.trim().length < 2) errors.emergencyName = 'Who should we call in an emergency?';
  if (f.emergencyPhone.length !== 10) errors.emergencyPhone = 'Enter a 10-digit number.';
  else if (ownPhone && f.emergencyPhone === ownPhone) errors.emergencyPhone = 'Use someone else’s number, not your own.';
  return errors;
}

export function profileUpdateFrom(f: ProfileForm): ProfileUpdate {
  return {
    name: f.name.trim(),
    email: f.email.trim(),
    gender: f.gender!,
    dob: dobToIso(f.dob)!,
    city: f.city.trim(),
    emergencyName: f.emergencyName.trim(),
    emergencyPhone: f.emergencyPhone,
  };
}
