export const DEFAULT_STUDENT_CLASS_GROUP = '6º Termo A';

export type DemoProfileIconKey = 'student' | 'professor' | 'admin';

export interface DemoLoginProfile {
  email: string;
  password: string;
  label: string;
  iconKey: DemoProfileIconKey;
  iconClassName: string;
  activeClassName: string;
}

export function isDemoModeEnabled(): boolean {
  return Boolean(import.meta.env.DEV);
}

export const DEMO_LOGIN_PROFILES: readonly DemoLoginProfile[] = import.meta.env.DEV
  ? [
      {
        email: 'aluno.es@unifio.edu.br',
        password: 'Unifio@2026',
        label: 'Aluno ES',
        iconKey: 'student',
        iconClassName: 'w-4 h-4 text-sky-400',
        activeClassName: 'border-sky-500 bg-sky-500/15 text-sky-300',
      },
      {
        email: 'carlos.mendes@unifio.edu.br',
        password: 'Unifio@2026',
        label: 'Professor',
        iconKey: 'professor',
        iconClassName: 'w-4 h-4 text-emerald-400',
        activeClassName: 'border-emerald-500 bg-emerald-500/15 text-emerald-300',
      },
      {
        email: 'coord.es@unifio.edu.br',
        password: 'Unifio@2026',
        label: 'Coordenação',
        iconKey: 'admin',
        iconClassName: 'w-4 h-4 text-amber-400',
        activeClassName: 'border-amber-500 bg-amber-500/15 text-amber-300',
      },
    ]
  : [];

export function getInitialDemoCredentials(): {
  email: string;
  password: string;
} {
  if (!import.meta.env.DEV) {
    return { email: '', password: '' };
  }
  return {
    email: 'aluno.es@unifio.edu.br',
    password: 'Unifio@2026',
  };
}
