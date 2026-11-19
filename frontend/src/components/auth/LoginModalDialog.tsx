import React, { useEffect, useId, useState } from 'react';
import { AlertCircle, LogIn, ShieldCheck, X } from 'lucide-react';
import { extractApiErrorMessage, loginRequest } from '../../services/api';
import type { AuthUser } from '../../types/api';
import { LoginCredentialsFields } from './LoginCredentialsFields';
import { getInitialDemoCredentials } from './loginModalPresets';

interface LoginModalDialogProps {
  dialogRef: React.RefObject<HTMLDialogElement>;
  openResetNonce: number;
  initialStudentTerm: string;
  availableClassGroups?: string[];
  onRequestClose: () => void;
  onLoginSuccess: (result: { token: string; user: AuthUser }, selectedTerm: string) => void;
}

export const LoginModalDialog: React.FC<LoginModalDialogProps> = ({
  dialogRef,
  openResetNonce,
  initialStudentTerm,
  availableClassGroups = [],
  onRequestClose,
  onLoginSuccess,
}) => {
  const [email, setEmail] = useState(() => getInitialDemoCredentials().email);
  const [password, setPassword] = useState(() => getInitialDemoCredentials().password);
  const [selectedTermInModal, setSelectedTermInModal] = useState(initialStudentTerm);
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setSelectedTermInModal(initialStudentTerm);
  }, [initialStudentTerm]);

  useEffect(() => {
    if (openResetNonce > 0) {
      setLoginError(null);
    }
  }, [openResetNonce]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = dialog.open && isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && dialog.open && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [dialogRef]);

  const handleClose = () => {
    setLoginError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsSubmitting(true);

    try {
      const result = await loginRequest(email, password);
      onLoginSuccess(result, selectedTermInModal);
    } catch (err) {
      setLoginError(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      className="w-full max-w-md rounded-2xl bg-slate-900 text-slate-100 p-0 shadow-2xl border border-slate-700/80 overflow-hidden"
    >
      <div className="bg-slate-950 px-6 py-4 text-white flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-sky-500/15 text-sky-400 border border-sky-500/30">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={titleId} className="text-base font-bold">Portal Acadêmico UNIFIO</h2>
            <p className="text-xs text-slate-400">
              Engenharia de Software • Aluno, Docente ou Coordenação
            </p>
          </div>
        </div>
        <button
          type="button" onClick={onRequestClose}
          aria-label="Fechar janela de autenticação"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleLoginSubmit} method="POST" className="p-6 space-y-4">
        {loginError && (
          <div
            role="alert" aria-live="assertive"
            className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/30 p-3.5 text-xs text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" aria-hidden="true" />
            <span>{loginError}</span>
          </div>
        )}

        <LoginCredentialsFields
          email={email}
          password={password}
          selectedTermInModal={selectedTermInModal}
          availableClassGroups={availableClassGroups}
          showPassword={showPassword}
          onSelectProfile={(profileEmail, profilePassword) => {
            setEmail(profileEmail);
            setPassword(profilePassword);
          }}
          onEmailChange={(value) => {
            setEmail(value);
            if (loginError) setLoginError(null);
          }}
          onTermChange={setSelectedTermInModal}
          onPasswordChange={(value) => {
            setPassword(value);
            if (loginError) setLoginError(null);
          }}
          onToggleShowPassword={() => setShowPassword((prev) => !prev)}
        />

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button" onClick={onRequestClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="submit" disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-60 transition-colors"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            {isSubmitting ? 'Autenticando...' : 'Entrar no Sistema'}
          </button>
        </div>
      </form>
    </dialog>
  );
};
