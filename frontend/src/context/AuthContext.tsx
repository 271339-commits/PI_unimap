import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  LogIn,
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  AlertCircle,
  GraduationCap,
  UserCheck,
} from 'lucide-react';
import { AuthUser } from '../types/api';
import {
  extractApiErrorMessage,
  fetchMeRequest,
  getStoredToken,
  loginRequest,
  setStoredToken,
} from '../services/api';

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

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  isStudent: boolean;
  isProfessor: boolean;
  isLoading: boolean;
  studentClassGroup: string;
  setStudentClassGroup: (termName: string) => void;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const STUDENT_TERM_STORAGE_KEY = 'unifio_student_class_group';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [email, setEmail] = useState('aluno.es@unifio.edu.br');
  const [password, setPassword] = useState('Unifio@2026');
  const [selectedTermInModal, setSelectedTermInModal] = useState<string>(
    () => localStorage.getItem(STUDENT_TERM_STORAGE_KEY) || '6º Termo A'
  );
  const [studentClassGroup, setStudentClassGroupState] = useState<string>(
    () => localStorage.getItem(STUDENT_TERM_STORAGE_KEY) || '6º Termo A'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const setStudentClassGroup = (termName: string) => {
    setStudentClassGroupState(termName);
    localStorage.setItem(STUDENT_TERM_STORAGE_KEY, termName);
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetchMeRequest()
      .then((me) => setUser(me))
      .catch(() => {
        setStoredToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const openLoginModal = () => {
    setLoginError(null);
    if (dialogRef.current && !dialogRef.current.open) {
      dialogRef.current.showModal();
    }
  };

  const closeLoginModal = () => {
    if (dialogRef.current && dialogRef.current.open) {
      dialogRef.current.close();
    }
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmitting(true);

    try {
      const result = await loginRequest(email, password);
      setStoredToken(result.token);
      setUser(result.user);
      if (result.user.role === 'STUDENT') {
        setStudentClassGroup(selectedTermInModal);
      }
      closeLoginModal();
    } catch (err) {
      setLoginError(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin: user?.role === 'ADMIN',
        isStudent: user?.role === 'STUDENT',
        isProfessor: user?.role === 'PROFESSOR',
        isLoading,
        studentClassGroup,
        setStudentClassGroup,
        openLoginModal,
        closeLoginModal,
        logout,
      }}
    >
      {children}

      {/* Modal Nativo <dialog> de Login Dark Mode */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
        className="w-full max-w-md rounded-2xl bg-slate-900 text-slate-100 p-0 shadow-2xl border border-slate-700/80 overflow-hidden"
      >
        <div className="bg-slate-950 px-6 py-4 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold">Portal Acadêmico UNIFIO</h2>
              <p className="text-xs text-slate-400">
                Engenharia de Software • Aluno, Docente ou Coordenação
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeLoginModal}
            aria-label="Fechar janela de autenticação"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleLoginSubmit} method="POST" className="p-6 space-y-4">
          {loginError && (
            <div
              role="alert"
              aria-live="assertive"
              className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 text-xs text-red-300"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" aria-hidden="true" />
              <span>{loginError}</span>
            </div>
          )}

          {/* Atalhos Rápidos de Perfil */}
          <div className="space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Preenchimento Rápido (Seed UNIFIO):
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('aluno.es@unifio.edu.br');
                  setPassword('Unifio@2026');
                }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                  email === 'aluno.es@unifio.edu.br'
                    ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <GraduationCap className="w-4 h-4 text-sky-400" aria-hidden="true" />
                <span>Aluno ES</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail('carlos.mendes@unifio.edu.br');
                  setPassword('Unifio@2026');
                }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                  email === 'carlos.mendes@unifio.edu.br'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <UserCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                <span>Professor</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEmail('coord.es@unifio.edu.br');
                  setPassword('Unifio@2026');
                }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-bold transition-all ${
                  email === 'coord.es@unifio.edu.br'
                    ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Coordenação</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-login-email" className="block text-xs font-semibold text-slate-300">
              E-mail Institucional
            </label>
            <input
              id="admin-login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (loginError) setLoginError(null);
              }}
              className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
            />
          </div>

          {email === 'aluno.es@unifio.edu.br' && (
            <div className="space-y-1.5">
              <label
                htmlFor="student-term-select"
                className="block text-xs font-semibold text-slate-300"
              >
                Minha Turma (Engenharia de Software)
              </label>
              <select
                id="student-term-select"
                name="studentTerm"
                value={selectedTermInModal}
                onChange={(e) => setSelectedTermInModal(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              >
                {OFFICIAL_CLASS_GROUPS.map((term) => (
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
                id="admin-login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (loginError) setLoginError(null);
                }}
                className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-3.5 pr-11 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white rounded-lg"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={closeLoginModal}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-60 transition-colors"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {isSubmitting ? 'Autenticando...' : 'Entrar no Sistema'}
            </button>
          </div>
        </form>
      </dialog>
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return ctx;
}
