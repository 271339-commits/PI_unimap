export const OFFICIAL_CLASS_GROUPS = [
  '2º Termo A',
  '2º Termo B',
  '2º Termo C',
  '4º Termo A',
  '4º Termo B',
  '4º Termo C',
  '6º Termo A',
  '6º Termo B',
  '8º Termo',
] as const;

export const STUDENT_DEMO_EMAIL = 'aluno.es@unifio.edu.br';
export const DEFAULT_DEMO_PASSWORD = 'Unifio@2026';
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

export const DEMO_LOGIN_PROFILES: readonly DemoLoginProfile[] = [
  {
    email: STUDENT_DEMO_EMAIL,
    password: DEFAULT_DEMO_PASSWORD,
    label: 'Aluno ES',
    iconKey: 'student',
    iconClassName: 'w-4 h-4 text-sky-400',
    activeClassName: 'border-sky-500 bg-sky-500/15 text-sky-300',
  },
  {
    email: 'carlos.mendes@unifio.edu.br',
    password: DEFAULT_DEMO_PASSWORD,
    label: 'Professor',
    iconKey: 'professor',
    iconClassName: 'w-4 h-4 text-emerald-400',
    activeClassName: 'border-emerald-500 bg-emerald-500/15 text-emerald-300',
  },
  {
    email: 'coord.es@unifio.edu.br',
    password: DEFAULT_DEMO_PASSWORD,
    label: 'Coordenação',
    iconKey: 'admin',
    iconClassName: 'w-4 h-4 text-amber-400',
    activeClassName: 'border-amber-500 bg-amber-500/15 text-amber-300',
  },
];
