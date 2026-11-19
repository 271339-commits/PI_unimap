import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import appSource from '../../../App.tsx?raw';
import mapPageSource from '../../../pages/MapPage.tsx?raw';
import overlayDialogSource from '../../AppOverlayDialog.tsx?raw';
import roomDetailsCardSource from '../MapRoomDetailsCard.tsx?raw';
import { buildSpatialNodes } from '../../../constants/spatial/buildSpatialNodes';
import type { EvaluatedEnvironmentDTO } from '../../../types/api';
import { AppOverlayDialog } from '../../AppOverlayDialog';
import { MapFilterBar } from '../MapFilterBar';
import { MapFloatingHeader } from '../MapFloatingHeader';
import { MapRoomDetailsCard } from '../MapRoomDetailsCard';
import { MapStatusLegend } from '../MapStatusLegend';
import { MapStudentGuideCard } from '../MapStudentGuideCard';
import { MapZoomControls } from '../MapZoomControls';
import type { StudentSmartGuideInfo } from '../useMapSearchAndGuide';

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({
    user: null, isAdmin: false, isStudent: true, isProfessor: false, isLoading: false,
    studentClassGroup: '6º Termo A',
    availableClassGroups: ['2º Termo A', '4º Termo A', '6º Termo A', '8º Termo'],
    setStudentClassGroup: vi.fn(),
    openLoginModal: vi.fn(), closeLoginModal: vi.fn(), logout: vi.fn(),
  }),
}));
vi.mock('../../../pages/AgendaPage', () => ({ AgendaPage: () => <div data-mock="agenda" /> }));
vi.mock('../../../pages/OperationsAdminPage', () => ({ OperationsAdminPage: () => <div data-mock="ops" /> }));
vi.mock('../../../pages/HistoryAndCrudPage', () => ({ HistoryAndCrudPage: () => <div data-mock="history" /> }));

function makeEnv210TransferredFrom208(): EvaluatedEnvironmentDTO {
  return {
    id: 'env-210', code: '210', name: 'Sala de Aula 210 | Central 02', type: 'CLASSROOM',
    capacity: 50, isActive: true, status: 'OCCUPIED', precedenceLevel: 4,
    block: { id: 'blk-2', code: '2', name: 'Bloco 2 - Central 02' },
    floor: { id: 'flr-2-0', level: 0, name: 'Térreo (Central 02)' },
    mapPosition: {
      originX: 1240, originY: 455, rotationDeg: 12, localX: 28, localY: 36,
      routeWaypoints: [[1465, 1170], [1362, 1030], [1245, 875], [1150, 730], [1205, 595]],
      shortLabel: '210', blockFilterKey: 'Bloco 2', walkTime: '~3 min', sector: 'Central 02 • Térreo',
    },
    currentOccupation: {
      scheduleId: 'sch-208', lessonId: 'lsn-vvs', subjectCode: 'ES-VVS',
      subjectName: 'Verificação e Validação de Software', professorId: 'prof-rafael',
      professorName: 'Rafael Abrantes Silveira', classGroupId: 'cg-6a', classGroupName: '6º Termo A',
      courseName: 'Engenharia de Software', semester: 6, shift: 'NOTURNO', dayOfWeek: 3,
      startTime: '19:15', endTime: '20:55', originEnvironmentCode: '208', originEnvironmentName: 'Sala 208',
      currentEnvironmentCode: '210', currentEnvironmentName: 'Sala 210', isTransferred: true,
    },
    activeChange: {
      id: 'chg-208', scheduleId: 'sch-208', type: 'ROOM_TRANSFER', direction: 'INCOMING_TRANSFER',
      reason: 'Manutenção no projetor', originEnvironmentCode: '208', originEnvironmentName: 'Sala 208',
      destinationEnvironmentCode: '210', destinationEnvironmentName: 'Sala 210',
      subjectName: 'Verificação e Validação de Software', professorName: 'Rafael Abrantes Silveira',
      classGroupName: '6º Termo A', startTime: '19:15', endTime: '20:55',
      startsAt: '2026-11-18T19:00:00-03:00', endsAt: '2026-11-18T23:00:00-03:00',
    },
    activeImpediment: null, nextScheduledOccupation: null,
  };
}

describe('mapHudAccessibility — HUD Mobile-First, Alvos 44px, Abas e 100dvh (CA-01, CA-05, CA-06)', () => {
  const env210 = makeEnv210TransferredFrom208();
  const node210 = buildSpatialNodes([env210]).find((n) => n.code === '210')!;
  const studentGuide: StudentSmartGuideInfo = {
    mode: 'HAPPENING_NOW', environment: env210, subjectName: 'Verificação e Validação de Software',
    professorName: 'Rafael Abrantes Silveira', startTime: '19:15', endTime: '20:55',
    isTransferred: true, originRoomCode: '208',
  };

  it('MapStatusLegend e MapZoomControls respeitam alvos >= 44px e ocultação com sala selecionada', () => {
    const legendDefault = renderToStaticMarkup(<MapStatusLegend hasSelectedRoom={false} />);
    expect(legendDefault).toContain('lg:flex');
    expect(legendDefault).toContain('lg:hidden');
    expect(legendDefault).toContain('min-h-[44px] min-w-[44px]');
    expect(legendDefault).toContain('aria-expanded="false"');
    expect(renderToStaticMarkup(<MapStatusLegend hasSelectedRoom={true} />)).toContain('hidden md:block lg:hidden');

    const zoomVisible = renderToStaticMarkup(
      <MapZoomControls hasSelectedRoom={false} onZoomIn={vi.fn()} onZoomOut={vi.fn()} onRecenter={vi.fn()} />
    );
    expect(zoomVisible.match(/w-11 h-11/g)?.length).toBe(3);
    expect(zoomVisible).not.toContain('hidden md:flex');
    const zoomHidden = renderToStaticMarkup(
      <MapZoomControls hasSelectedRoom={true} onZoomIn={vi.fn()} onZoomOut={vi.fn()} onRecenter={vi.fn()} />
    );
    expect(zoomHidden).toContain('hidden md:flex');
  });

  it('MapStudentGuideCard posiciona sem colisão com cabeçalho e oculta no mobile quando há sala ativa', () => {
    const guideProps = {
      studentSmartGuide: studentGuide, studentClassGroup: '6º Termo A',
      onFocusRoom: vi.fn(), onTraceRouteToRoom: vi.fn(),
    };
    const htmlVisible = renderToStaticMarkup(<MapStudentGuideCard {...guideProps} hasSelectedRoom={false} />);
    expect(htmlVisible).toContain('top-48 sm:top-[9.25rem]');
    expect(htmlVisible).not.toContain('md:top-28');
    expect(htmlVisible).not.toContain('hidden md:block');
    expect(htmlVisible.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(3);
    expect(htmlVisible).toContain('Verificação e Validação de Software');
    expect(htmlVisible).toContain('208');
    expect(htmlVisible).toContain('210');

    const htmlHidden = renderToStaticMarkup(<MapStudentGuideCard {...guideProps} hasSelectedRoom={true} />);
    expect(htmlHidden).toContain('hidden md:block');
  });

  it('MapFloatingHeader e MapFilterBar mantêm botão UNIFIO, busca min-w-0 e alvos >= 44px', () => {
    const headerHtml = renderToStaticMarkup(
      <MapFloatingHeader
        socketConnected={true} searchTerm="210" onChangeSearchTerm={vi.fn()}
        searchDropdownResults={[node210]} activeFilter="all" onSelectFilter={vi.fn()}
        onResetAndRecenter={vi.fn()} onSelectRoomAndFocus={vi.fn()} onSelectStudentTerm={vi.fn()}
        simulatedAt={undefined} setSimulatedAt={vi.fn()} isFetching={false}
        activeOverlay={null} setActiveOverlay={vi.fn()}
      />
    );
    expect(headerHtml).toContain('aria-label="Centralizar Mapa UNIFIO"');
    expect(headerHtml).toContain('flex-wrap sm:flex-nowrap');
    expect(headerHtml).toContain('relative flex-1 min-w-0 flex items-center');
    expect(headerHtml).toContain('aria-label="Limpar busca"');
    expect(headerHtml.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(10);

    const filterHtml = renderToStaticMarkup(
      <MapFilterBar
        studentClassGroup="6º Termo A" onSelectStudentTerm={vi.fn()}
        activeFilter="all" onSelectFilter={vi.fn()}
      />
    );
    expect(filterHtml).toContain('6º Termo A');
    expect(filterHtml.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(10);
  });

  it('MapRoomDetailsCard (nó real 208 -> 210 ES-VVS) usa Bottom Sheet em dvh, mapPosition da API e alvos >= 44px', () => {
    expect(node210.sector).toBe('Central 02 • Térreo');
    expect(node210.walkTime).toBe('~3 min');
    const baseProps = {
      selectedNode: node210, isAdmin: false, releasingId: null, releaseFeedback: null,
      onClose: vi.fn(), onFocusRoom: vi.fn(), onTraceRoute: vi.fn(), onClearRoute: vi.fn(),
      onNavigateToOperation: vi.fn(), onReleaseImpediment: vi.fn(),
    };
    const defaultHtml = renderToStaticMarkup(<MapRoomDetailsCard {...baseProps} activeRouteTargetCode={null} />);
    expect(defaultHtml).toContain('inset-x-0 bottom-0');
    expect(defaultHtml).toContain('max-h-[46dvh]');
    expect(defaultHtml).toContain('md:max-h-[78dvh]');
    expect(defaultHtml).not.toMatch(/\bh-screen\b|\b\d+vh\b/);
    expect(defaultHtml).toContain('Central 02 • Térreo');
    expect(defaultHtml).toContain('Verificação e Validação de Software');
    expect(defaultHtml).toContain('Ver Sala de Origem (208)');
    expect(defaultHtml.match(/min-h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(6);

    const routeHtml = renderToStaticMarkup(<MapRoomDetailsCard {...baseProps} activeRouteTargetCode="210" />);
    expect(routeHtml).toContain('max-h-[28dvh]');
    expect(routeHtml).toContain('id="route-info-box"');
    expect(routeHtml).toContain('~3 min');
    expect(routeHtml).toContain('id="btn-clear-route"');
  });

  it('AppOverlayDialog exibe as 3 abas no mobile sem hidden md:flex e botão Voltar ao Mapa sem corte', () => {
    const overlayHtml = renderToStaticMarkup(
      <AppOverlayDialog
        activeOverlay="AGENDA" simulatedAt={undefined} preselectedOpEnvId={undefined}
        preselectedOpSchedId={undefined} onSelectOverlay={vi.fn()} onClose={vi.fn()}
        onInspectRoomInMap={vi.fn()}
      />
    );
    expect(overlayHtml).toContain('max-h-[92dvh] sm:max-h-[90dvh]');
    expect(overlayHtml).toContain('flex-wrap md:flex-nowrap');
    expect(overlayHtml).toContain('role="tablist"');
    expect(overlayHtml).not.toContain('hidden md:flex');
    expect(overlayHtml).toContain('Agenda');
    expect(overlayHtml).toContain('Operações');
    expect(overlayHtml).toContain('Histórico &amp; CRUD');
    expect(overlayHtml).toContain('w-full sm:w-auto');
    expect(overlayHtml).toContain('Voltar ao Mapa');
    expect(overlayHtml.match(/min-h-\[44px\]/g)?.length).toBe(4);
  });

  it('auditoria estática via ?raw confirma 100dvh/dvh e ausência de h-screen ou vh nos 4 alvos', () => {
    expect(appSource).toContain('100dvh');
    expect(mapPageSource).toContain('100dvh');
    expect(overlayDialogSource).toContain('dvh');
    expect(roomDetailsCardSource).toContain('dvh');
    for (const src of [appSource, mapPageSource, overlayDialogSource, roomDetailsCardSource]) {
      expect(src).not.toMatch(/\bh-screen\b/);
      expect(src).not.toMatch(/\b\d+vh\b/);
    }
  });
});
