import React from 'react';
import { Eye, EyeOff, GraduationCap, ShieldCheck, UserCheck, type LucideIcon } from 'lucide-react';
import { DEMO_LOGIN_PROFILES, isDemoModeEnabled, type DemoProfileIconKey } from './loginModalPresets';

const PROFILE_ICONS: Record<DemoProfileIconKey, LucideIcon> = {
  student: GraduationCap,
  professor: UserCheck,
  admin: ShieldCheck,
};

interface LoginCredentialsFieldsProps {
  email: string;
  password: string;
  selectedTermInModal: string;
  availableClassGroups?: string[];
  showPassword: boolean;
  onSelectProfile: (email: string, password: string) => void;
  onEmailChange: (value: string) => void;
  onTermChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onToggleShowPassword: () => void;
}

export const LoginCredentialsFields: React.FC<LoginCredentialsFieldsProps> = ({
  email,
  password,
  selectedTermInModal,
  availableClassGroups = [],
  showPassword,
  onSelectProfile,
  onEmailChange,
  onTermChange,
  onPasswordChange,
  onToggleShowPassword,
}) => {
  const showQuickProfiles = isDemoModeEnabled() && DEMO_LOGIN_PROFILES.length > 0;
  const showStudentTermSelect = !(
    isDemoModeEnabled() &&
    DEMO_LOGIN_PROFILES.some((profile) => profile.iconKey !== 'student' && profile.email === email)
  );
  const termOptions =
    availableClassGroups.length === 0
      ? selectedTermInModal ? [selectedTermInModal] : []
      : selectedTermInModal && !availableClassGroups.includes(selectedTermInModal)
        ? [selectedTermInModal, ...availableClassGroups]
        : availableClassGroups;

  return (
    <>
      {/* Atalhos Rápidos de Perfil (apenas em desenvolvimento) */}
      {showQuickProfiles && (
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Preenchimento Rápido (Seed UNIFIO):
          </span>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_LOGIN_PROFILES.map((profile) => {
              const ProfileIcon = PROFILE_ICONS[profile.iconKey];
              const isSelected = email === profile.email;
              return (
                <button
                  key={profile.email}
                  type="button"
                  onClick={() => onSelectProfile(profile.email, profile.password)}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                    isSelected
                      ? profile.activeClassName
                      : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <ProfileIcon className={profile.iconClassName} aria-hidden="true" />
                  <span>{profile.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="admin-login-email" className="block text-xs font-semibold text-slate-300">
          E-mail Institucional
        </label>
        <input
          id="admin-login-email" name="email" type="email" inputMode="email"
          autoComplete="email" autoCorrect="off" autoCapitalize="off" spellCheck={false} required
          value={email} onChange={(e) => onEmailChange(e.target.value)}
          className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
        />
      </div>

      {showStudentTermSelect && (
        <div className="space-y-1.5">
          <label htmlFor="student-term-select" className="block text-xs font-semibold text-slate-300">
            Minha Turma (Engenharia de Software)
          </label>
          <select
            id="student-term-select" name="studentTerm"
            value={selectedTermInModal} onChange={(e) => onTermChange(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
          >
            {termOptions.map((term) => (
              <option key={term} value={term}>
                {term} — Engenharia de Software
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="admin-login-password" className="block text-xs font-semibold text-slate-300">
          Senha
        </label>
        <div className="relative">
          <input
            id="admin-login-password" name="password"
            type={showPassword ? 'text' : 'password'} autoComplete="current-password" required
            value={password} onChange={(e) => onPasswordChange(e.target.value)}
            className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-3.5 pr-11 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
          <button
            type="button" onClick={onToggleShowPassword}
            aria-pressed={showPassword} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white rounded-lg"
          >
            {showPassword ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </>
  );
};
