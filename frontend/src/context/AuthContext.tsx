import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { AuthUser } from '../types/api';
import {
  fetchMeRequest,
  getStoredToken,
  setStoredToken,
} from '../services/api';
import { LoginModalDialog } from '../components/auth/LoginModalDialog';
import { DEFAULT_STUDENT_CLASS_GROUP } from '../components/auth/loginModalPresets';

export { OFFICIAL_CLASS_GROUPS } from '../components/auth/loginModalPresets';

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
  const [studentClassGroup, setStudentClassGroupState] = useState<string>(
    () => localStorage.getItem(STUDENT_TERM_STORAGE_KEY) || DEFAULT_STUDENT_CLASS_GROUP
  );
  const [openResetNonce, setOpenResetNonce] = useState(0);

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
    setOpenResetNonce((prev) => prev + 1);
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

  const handleLoginSuccess = (
    result: { token: string; user: AuthUser },
    selectedTerm: string
  ) => {
    setStoredToken(result.token);
    setUser(result.user);
    if (result.user.role === 'STUDENT') {
      setStudentClassGroup(selectedTerm);
    }
    closeLoginModal();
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

      <LoginModalDialog
        dialogRef={dialogRef}
        openResetNonce={openResetNonce}
        initialStudentTerm={studentClassGroup}
        onRequestClose={closeLoginModal}
        onLoginSuccess={handleLoginSuccess}
      />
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
