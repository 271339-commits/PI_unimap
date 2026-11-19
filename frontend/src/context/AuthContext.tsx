import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AuthUser } from '../types/api';
import { fetchAcademicCatalog, fetchMeRequest, getStoredToken, setStoredToken } from '../services/api';
import { LoginModalDialog } from '../components/auth/LoginModalDialog';
import { DEFAULT_STUDENT_CLASS_GROUP } from '../components/auth/loginModalPresets';

interface AuthContextValue {
  user: AuthUser | null;
  isAdmin: boolean;
  isStudent: boolean;
  isProfessor: boolean;
  isLoading: boolean;
  studentClassGroup: string;
  availableClassGroups: string[];
  setStudentClassGroup: (termName: string) => void;
  openLoginModal: () => void;
  closeLoginModal: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STUDENT_TERM_STORAGE_KEY = 'unifio_student_class_group';

function readStoredTerm(): string | null {
  return typeof localStorage !== 'undefined' ? localStorage.getItem(STUDENT_TERM_STORAGE_KEY) : null;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasSavedChoice, setHasSavedChoice] = useState<boolean>(() => Boolean(readStoredTerm()));
  const [studentClassGroup, setStudentClassGroupState] = useState<string>(
    () => readStoredTerm() || DEFAULT_STUDENT_CLASS_GROUP
  );
  const [openResetNonce, setOpenResetNonce] = useState(0);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const { data: academicCatalog } = useQuery({
    queryKey: ['academic-catalog'],
    queryFn: fetchAcademicCatalog,
    staleTime: 60_000,
  });

  const availableClassGroups = useMemo(() => {
    const names = (academicCatalog?.classGroups ?? []).map((cg) => cg.name.trim()).filter(Boolean);
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  }, [academicCatalog]);

  const effectiveStudentClassGroup = useMemo(() => {
    if (hasSavedChoice || availableClassGroups.length === 0) return studentClassGroup;
    if (availableClassGroups.includes(studentClassGroup)) return studentClassGroup;
    return availableClassGroups.includes(DEFAULT_STUDENT_CLASS_GROUP)
      ? DEFAULT_STUDENT_CLASS_GROUP
      : availableClassGroups[0];
  }, [availableClassGroups, hasSavedChoice, studentClassGroup]);

  useEffect(() => {
    if (!hasSavedChoice && effectiveStudentClassGroup !== studentClassGroup) {
      setStudentClassGroupState(effectiveStudentClassGroup);
    }
  }, [hasSavedChoice, effectiveStudentClassGroup, studentClassGroup]);

  const setStudentClassGroup = (termName: string) => {
    setHasSavedChoice(true);
    setStudentClassGroupState(termName);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STUDENT_TERM_STORAGE_KEY, termName);
    }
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
    if (dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  };

  const closeLoginModal = () => {
    if (dialogRef.current && dialogRef.current.open) dialogRef.current.close();
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const handleLoginSuccess = (result: { token: string; user: AuthUser }, selectedTerm: string) => {
    setStoredToken(result.token);
    setUser(result.user);
    if (result.user.role === 'STUDENT' && selectedTerm) {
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
        studentClassGroup: effectiveStudentClassGroup,
        availableClassGroups,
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
        initialStudentTerm={effectiveStudentClassGroup}
        availableClassGroups={availableClassGroups}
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
