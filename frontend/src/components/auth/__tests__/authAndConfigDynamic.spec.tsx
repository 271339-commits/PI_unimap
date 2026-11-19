import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../../context/AuthContext';
import type { AcademicCatalogResponse } from '../../../types/api';
import { MapFilterBar } from '../../map/MapFilterBar';
import { OperationsRestrictedGuard } from '../../operations/OperationsRestrictedGuard';
import { HistoryAndCrudPage } from '../../../pages/HistoryAndCrudPage';
import { LoginCredentialsFields } from '../LoginCredentialsFields';
import { DEMO_LOGIN_PROFILES, getInitialDemoCredentials, isDemoModeEnabled } from '../loginModalPresets';

function makeCatalog(classNames: string[]): AcademicCatalogResponse {
  const course = { id: 'crs-es', code: 'ES', name: 'Engenharia de Software' };
  return {
    courses: [{ ...course, isActive: true }],
    professors: [],
    subjects: [],
    lessons: [],
    classGroups: classNames.map((name, idx) => ({
      id: `cg-${idx}`, name, semester: idx + 1, shift: 'NOTURNO', year: 2026, courseId: course.id, course,
    })),
  };
}

const AuthProbeWithFilterBar: React.FC<{ dynamicBlockFilterKeys?: string[] }> = ({ dynamicBlockFilterKeys }) => {
  const { studentClassGroup, availableClassGroups, setStudentClassGroup } = useAuth();
  return (
    <div data-probe="auth">
      <span data-student-term={studentClassGroup} />
      <span data-class-groups={availableClassGroups.join('|')} />
      <MapFilterBar
        studentClassGroup={studentClassGroup}
        onSelectStudentTerm={setStudentClassGroup}
        activeFilter="all"
        onSelectFilter={vi.fn()}
        dynamicBlockFilterKeys={dynamicBlockFilterKeys}
      />
    </div>
  );
};

function renderLoginFieldsForEmail(email: string): string {
  return renderToStaticMarkup(
    <LoginCredentialsFields
      email={email} password="secret" selectedTermInModal="4º Termo A"
      availableClassGroups={['2º Termo A', '4º Termo A']} showPassword={false}
      onSelectProfile={vi.fn()} onEmailChange={vi.fn()} onTermChange={vi.fn()}
      onPasswordChange={vi.fn()} onToggleShowPassword={vi.fn()}
    />
  );
}

describe('authAndConfigDynamic — Turmas da API, Credenciais DEV-only e MapFilterBar (CA-04)', () => {
  it('renderiza AuthProvider no Node sem localStorage e popula turmas únicas ordenadas do catálogo', () => {
    expect(typeof localStorage).toBe('undefined');
    const queryClient = new QueryClient();
    queryClient.setQueryData(['academic-catalog'], makeCatalog(['9º Termo B', '1º Termo A', '9º Termo B', '3º Termo A']));

    const html = renderToStaticMarkup(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthProbeWithFilterBar />
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(html).toContain('data-class-groups="1º Termo A|3º Termo A|9º Termo B"');
    expect(html).toContain('data-student-term="1º Termo A"');
    expect(html).toMatch(/<option[^>]*value="1º Termo A"[^>]*selected="">1º Termo A<\/option>/);
    expect(html).toContain('3º Termo A — Engenharia de Software');
    expect(html).toContain('9º Termo B — Engenharia de Software');
  });

  it('preserva studentClassGroup durante carregamento e renderiza chips extras de dynamicBlockFilterKeys sem duplicar FILTER_CHIPS', () => {
    const emptyClient = new QueryClient();
    const html = renderToStaticMarkup(
      <QueryClientProvider client={emptyClient}>
        <AuthProvider>
          <AuthProbeWithFilterBar dynamicBlockFilterKeys={['Bloco 1', 'Bloco 8', 'Convivência', 'Bloco 8', '']} />
        </AuthProvider>
      </QueryClientProvider>
    );

    expect(html).toMatch(/<option[^>]*value="6º Termo A"[^>]*selected="">6º Termo A<\/option>/);
    expect(html).toContain('Bloco 8</button>');
    expect(html).toContain('Convivência</button>');
    expect(html.match(/>Bloco 1<\/button>/g)?.length).toBe(1);
    expect(html.match(/>Bloco 8<\/button>/g)?.length).toBe(1);
    expect(html).toContain('aria-pressed="false"');
    expect(html.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(15);
  });

  it('guardas administrativas omitem e-mail de coordenação e LoginCredentialsFields oculta select para docente/admin em DEV', () => {
    expect(isDemoModeEnabled()).toBe(true);
    expect(DEMO_LOGIN_PROFILES).toHaveLength(3);
    expect(getInitialDemoCredentials().email).toBe('aluno.es@unifio.edu.br');

    const guardHtml = renderToStaticMarkup(<OperationsRestrictedGuard onOpenLoginModal={vi.fn()} />);
    expect(guardHtml).toContain('Autenticar como Administrador (Coordenação)');
    expect(guardHtml).not.toContain('coord.es@unifio.edu.br');

    const historyHtml = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <HistoryAndCrudPage />
        </AuthProvider>
      </QueryClientProvider>
    );
    expect(historyHtml).toContain('Autenticar como Administrador (Coordenação)');
    expect(historyHtml).not.toContain('coord.es@unifio.edu.br');

    const studentFieldsHtml = renderLoginFieldsForEmail(DEMO_LOGIN_PROFILES[0].email);
    expect(studentFieldsHtml).toContain('Preenchimento Rápido');
    expect(studentFieldsHtml).toContain('id="student-term-select"');
    expect(renderLoginFieldsForEmail(DEMO_LOGIN_PROFILES[1].email)).not.toContain('id="student-term-select"');
  });

  it('bloqueia credenciais e atalhos demo quando import.meta.env.DEV for false', async () => {
    vi.stubEnv('DEV', false);
    vi.resetModules();
    try {
      const { renderToStaticMarkup: renderFresh } = await import('react-dom/server');
      const presets = await import('../loginModalPresets');
      const { LoginModalDialog } = await import('../LoginModalDialog');

      expect(presets.isDemoModeEnabled()).toBe(false);
      expect(presets.DEMO_LOGIN_PROFILES).toEqual([]);
      expect(presets.getInitialDemoCredentials()).toEqual({ email: '', password: '' });

      const modalHtml = renderFresh(
        <LoginModalDialog
          dialogRef={{ current: null }} openResetNonce={0} initialStudentTerm="2º Termo A"
          availableClassGroups={['2º Termo A', '8º Termo']} onRequestClose={vi.fn()} onLoginSuccess={vi.fn()}
        />
      );

      expect(modalHtml).not.toContain('Preenchimento Rápido');
      expect(modalHtml).not.toContain('Unifio@2026');
      expect(modalHtml).not.toContain('aluno.es@unifio.edu.br');
      expect(modalHtml).not.toContain('carlos.mendes@unifio.edu.br');
      expect(modalHtml).not.toContain('coord.es@unifio.edu.br');
      expect(modalHtml).toContain('id="student-term-select"');
      expect(modalHtml).toContain('2º Termo A — Engenharia de Software');
      expect(modalHtml).toContain('8º Termo — Engenharia de Software');
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
