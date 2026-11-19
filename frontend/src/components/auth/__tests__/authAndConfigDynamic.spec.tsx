import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../../context/AuthContext';
import type { AcademicCatalogResponse, ScheduleConfigResponse } from '../../../types/api';
import { DEFAULT_SIMULATION_PRESETS, parseSimulationPresets } from '../../../constants/mapConfig';
import { mergeScheduleSlotOptions, UNIFIO_SCHEDULE_SLOT_OPTIONS } from '../../history-crud/historyCrudConstants';
import { AcademicCrudTab } from '../../history-crud/AcademicCrudTab';
import {
  OfficialScheduleAllocationForm, resolveSyncedScheduleSlot, validateCustomScheduleRange,
} from '../../history-crud/OfficialScheduleAllocationForm';
import { useHistoryAndCrud } from '../../history-crud/useHistoryAndCrud';
import { MapFilterBar } from '../../map/MapFilterBar';
import { MapFloatingHeader } from '../../map/MapFloatingHeader';
import { MapTimeSimulatorPopover } from '../../map/MapTimeSimulatorPopover';
import { useMapSearchAndGuide } from '../../map/useMapSearchAndGuide';
import { OperationsRestrictedGuard } from '../../operations/OperationsRestrictedGuard';
import { HistoryAndCrudPage } from '../../../pages/HistoryAndCrudPage';
import { LoginCredentialsFields } from '../LoginCredentialsFields';
import { DEMO_LOGIN_PROFILES, getInitialDemoCredentials, isDemoModeEnabled } from '../loginModalPresets';

const noop = vi.fn();

function makeCatalog(classNames: string[]): AcademicCatalogResponse {
  const course = { id: 'crs-es', code: 'ES', name: 'Engenharia de Software' };
  return {
    courses: [{ ...course, isActive: true }], professors: [], subjects: [], lessons: [],
    classGroups: classNames.map((name, idx) => ({
      id: `cg-${idx}`, name, semester: idx + 1, shift: 'NOTURNO', year: 2026, courseId: course.id, course,
    })),
  };
}

const AuthProbeWithFilterBar: React.FC<{ dynamicBlockFilterKeys?: string[] }> = ({ dynamicBlockFilterKeys }) => {
  const { studentClassGroup, availableClassGroups, setStudentClassGroup } = useAuth();
  return (
    <div data-student-term={studentClassGroup} data-class-groups={availableClassGroups.join('|')}>
      <MapFilterBar
        studentClassGroup={studentClassGroup} onSelectStudentTerm={setStudentClassGroup}
        activeFilter="all" onSelectFilter={noop} dynamicBlockFilterKeys={dynamicBlockFilterKeys}
      />
    </div>
  );
};

const ConfigIntegrationProbe: React.FC = () => {
  const mapGuide = useMapSearchAndGuide({ simulatedAt: undefined, searchTerm: '', studentClassGroup: '6º Termo A', selectedRoomCode: null });
  const crud = useHistoryAndCrud(true);
  return (
    <div>
      <MapFloatingHeader
        socketConnected searchTerm="" onChangeSearchTerm={noop} searchDropdownResults={[]} activeFilter="all"
        onSelectFilter={noop} onResetAndRecenter={noop} onSelectRoomAndFocus={noop} onSelectStudentTerm={noop}
        simulatedAt={undefined} setSimulatedAt={noop} isFetching={false} activeOverlay={null} setActiveOverlay={noop}
        simulationPresets={mapGuide.simulationPresets} dynamicBlockFilterKeys={mapGuide.dynamicBlockFilterKeys}
      />
      <MapTimeSimulatorPopover
        evaluatedDayOfWeekLabel="Quarta" evaluatedFormattedBR="18/11 08:00" isFetching={false} simulatedAt={undefined}
        simDate="2026-11-18" simTime="08:00" simulationPresets={mapGuide.simulationPresets} onChangeSimDate={noop}
        onChangeSimTime={noop} onResetToRealtime={noop} onApplyPresetTime={noop} onClose={noop}
      />
      <AcademicCrudTab
        catalog={crud.catalog} allEnvironments={crud.allEnvironments} scheduleSlotOptions={crud.scheduleSlotOptions}
        onCreateSchedule={crud.createSchedule} onCreateProfessor={crud.createProfessor} onCreateSubject={crud.createSubject} onCreateLesson={crud.createLesson}
      />
    </div>
  );
};

function renderLoginFieldsForEmail(email: string): string {
  return renderToStaticMarkup(
    <LoginCredentialsFields
      email={email} password="secret" selectedTermInModal="4º Termo A" showPassword={false}
      availableClassGroups={['2º Termo A', '4º Termo A']} onSelectProfile={noop} onEmailChange={noop}
      onTermChange={noop} onPasswordChange={noop} onToggleShowPassword={noop}
    />
  );
}

describe('authAndConfigDynamic — Turmas da API, Credenciais DEV-only, Presets e Slots (CA-04, CA-05)', () => {
  it('renderiza AuthProvider no Node sem localStorage e popula turmas únicas ordenadas do catálogo', () => {
    expect(typeof localStorage).toBe('undefined');
    const queryClient = new QueryClient();
    queryClient.setQueryData(['academic-catalog'], makeCatalog(['9º Termo B', '1º Termo A', '9º Termo B', '3º Termo A']));
    const html = renderToStaticMarkup(<QueryClientProvider client={queryClient}><AuthProvider><AuthProbeWithFilterBar /></AuthProvider></QueryClientProvider>);
    expect(html).toContain('data-class-groups="1º Termo A|3º Termo A|9º Termo B"');
    expect(html).toContain('data-student-term="1º Termo A"');
    expect(html).toMatch(/<option[^>]*value="1º Termo A"[^>]*selected="">1º Termo A<\/option>/);
    expect(html).toContain('3º Termo A — Engenharia de Software');
    expect(html).toContain('9º Termo B — Engenharia de Software');
  });

  it('preserva studentClassGroup durante carregamento e renderiza chips extras de dynamicBlockFilterKeys sem duplicar FILTER_CHIPS', () => {
    const html = renderToStaticMarkup(
      <QueryClientProvider client={new QueryClient()}><AuthProvider><AuthProbeWithFilterBar dynamicBlockFilterKeys={['Bloco 1', 'Bloco 8', 'Convivência', 'Bloco 8', '']} /></AuthProvider></QueryClientProvider>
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
    const guardHtml = renderToStaticMarkup(<OperationsRestrictedGuard onOpenLoginModal={noop} />);
    expect(guardHtml).toContain('Autenticar como Administrador (Coordenação)');
    expect(guardHtml).not.toContain('coord.es@unifio.edu.br');
    const historyHtml = renderToStaticMarkup(<QueryClientProvider client={new QueryClient()}><AuthProvider><HistoryAndCrudPage /></AuthProvider></QueryClientProvider>);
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
      const modalHtml = renderFresh(<LoginModalDialog dialogRef={{ current: null }} openResetNonce={0} initialStudentTerm="2º Termo A" availableClassGroups={['2º Termo A', '8º Termo']} onRequestClose={noop} onLoginSuccess={noop} />);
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

  it('parseSimulationPresets, mergeScheduleSlotOptions e validadores/sincronização de horário customizado', () => {
    expect(parseSimulationPresets(undefined)).toEqual(DEFAULT_SIMULATION_PRESETS);
    expect(parseSimulationPresets('{invalid')).toEqual(DEFAULT_SIMULATION_PRESETS);
    expect(parseSimulationPresets('[{"time":"08:00","label":"Manhã 1 (08:00)","hasPlayIcon":true}]')).toEqual([{ time: '08:00', label: 'Manhã 1 (08:00)', hasPlayIcon: true }]);
    expect(mergeScheduleSlotOptions(undefined)).toEqual(UNIFIO_SCHEDULE_SLOT_OPTIONS);
    const morning = mergeScheduleSlotOptions([{ value: '07:30-09:10', label: '1º Matutino (07:30 às 09:10)' }, { value: '07:30-09:10', label: 'Dup' }, { value: '12:00-10:00', label: 'Inv' }]);
    expect(morning).toEqual([{ value: '07:30-09:10', label: '1º Matutino (07:30 às 09:10)' }]);
    expect(resolveSyncedScheduleSlot('19:15-20:55', morning)).toBe('07:30-09:10');
    expect(resolveSyncedScheduleSlot('CUSTOM', morning)).toBe('CUSTOM');
    expect(validateCustomScheduleRange('', '09:00')).toBeTruthy();
    expect(validateCustomScheduleRange('10:00', '09:00')).toBeTruthy();
    expect(validateCustomScheduleRange('08:00', '09:40')).toBeNull();
    vi.stubEnv('VITE_SIMULATION_PRESETS_JSON', '[{"time":"14:00","label":"Tarde (14:00)","hasPlayIcon":false}]');
    vi.stubEnv('VITE_SCHEDULE_SLOTS_JSON', '[{"value":"13:30-15:10","label":"Vespertino 1"}]');
    try {
      expect(parseSimulationPresets()).toEqual([{ time: '14:00', label: 'Tarde (14:00)', hasPlayIcon: false }]);
      expect(mergeScheduleSlotOptions(undefined)).toEqual([{ value: '13:30-15:10', label: 'Vespertino 1' }]);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it('propaga /schedules/config, dynamicBlockFilterKeys, presets e slots dinâmicos/CUSTOM em SSR via QueryClient', () => {
    const qc = new QueryClient();
    const config: ScheduleConfigResponse = {
      timezone: 'America/Sao_Paulo', timeSlots: [{ value: '07:30-09:10', label: '1º Matutino (07:30 às 09:10)' }],
      simulationPresets: [{ time: '08:00', label: '1º Matutino (08:00)', hasPlayIcon: true }],
      shiftTransitions: {}, activeDaysOfWeek: [1, 2, 3, 4, 5],
    };
    qc.setQueryData(['schedule-config'], config);
    qc.setQueryData(['occupancy', undefined], {
      evaluatedAt: { iso: '2026-11-18T08:00:00-03:00', formattedBR: '18/11 08:00', timeHHmm: '08:00', dayOfWeek: 3, dayOfWeekLabel: 'Quarta-feira' },
      summary: { total: 1, free: 1, occupied: 0, blocked: 0, unusable: 0, inactive: 0 },
      environments: [{ id: 'env-801', code: '801', name: 'Sala 801', type: 'CLASSROOM', capacity: 40, isActive: true, block: { id: 'blk-8', code: '8', name: 'Bloco 8' }, floor: { id: 'flr-8-0', level: 0, name: 'Térreo' }, mapPosition: null, status: 'FREE', precedenceLevel: 6, currentOccupation: null, activeChange: null, activeImpediment: null, nextScheduledOccupation: null }],
    });
    const html = renderToStaticMarkup(<QueryClientProvider client={qc}><AuthProvider><ConfigIntegrationProbe /></AuthProvider></QueryClientProvider>);
    expect(html).toContain('Bloco 8</button>');
    expect(html).toContain('1º Matutino (08:00)');
    expect(html).toMatch(/min-h-\[44px\][^"]*">.*1º Matutino \(08:00\)/);
    expect(html).toMatch(/<option value="07:30-09:10"[^>]*selected="">1º Matutino \(07:30 às 09:10\)<\/option>/);
    expect(html).toContain('<option value="CUSTOM">Horário Personalizado (HH:mm - HH:mm)</option>');
    const customHtml = renderToStaticMarkup(<OfficialScheduleAllocationForm catalog={undefined} allEnvironments={[]} initialSlot="CUSTOM" onCreateSchedule={noop} />);
    expect(customHtml).toContain('id="sched-custom-start"');
    expect(customHtml).toContain('id="sched-custom-end"');
    expect(customHtml).toContain('type="time"');
  });
});
