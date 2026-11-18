import { describe, expect, it } from 'vitest';
import * as MapSubmodule from '../../../constants/map';
import * as MapConfigBarrel from '../../../constants/mapConfig';
import * as SpatialDefinitions from '../../../constants/spatialDefinitions';
import * as ServicesBarrel from '../../../services/api';
import * as AuthApi from '../../../services/authApi';
import * as CatalogCrudApi from '../../../services/catalogCrudApi';
import * as HttpClient from '../../../services/httpClient';
import * as OccupancyAgendaApi from '../../../services/occupancyAgendaApi';
import * as OperationsApi from '../../../services/operationsApi';
import type * as AgendaTypes from '../../../types/agenda';
import type * as ApiTypesBarrel from '../../../types/api';
import type * as AuthTypes from '../../../types/auth';
import type * as CatalogTypes from '../../../types/catalog';
import type * as OccupancyTypes from '../../../types/occupancy';
import type * as OperationsTypes from '../../../types/operations';
import { AGENDA_WEEKDAYS, groupAgendaItemsBySlot } from '../../agenda/agendaConstants';
import {
  filterDestinationCandidates,
  filterOriginSchedules,
  pickDefaultDestinationCandidate,
  pickDefaultOriginEnvironment,
} from '../operationsHelpers';

type AssertEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

function makeEnv(code: string, overrides: Partial<ApiTypesBarrel.EvaluatedEnvironmentDTO> = {}): ApiTypesBarrel.EvaluatedEnvironmentDTO {
  return {
    id: `env-${code}`,
    code,
    name: `Sala ${code}`,
    type: 'CLASSROOM',
    capacity: 40,
    isActive: true,
    block: { id: 'blk-2', code: '2', name: 'Bloco 2 - Central 02' },
    floor: { id: 'flr-2-0', level: 0, name: 'Térreo (Central 02)' },
    mapPosition: null,
    status: 'FREE',
    precedenceLevel: 6,
    currentOccupation: null,
    activeChange: null,
    activeImpediment: null,
    nextScheduledOccupation: null,
    ...overrides,
  };
}

function makeAgendaItem(id: string, envCode: string, startTime: string, endTime: string, subjectCode: string): ApiTypesBarrel.AgendaItemDTO {
  return {
    id,
    dayOfWeek: 1,
    dayOfWeekLabel: 'Segunda-feira',
    startTime,
    endTime,
    timeSlotLabel: `${startTime} - ${endTime}`,
    isHappeningNow: false,
    operationalStatus: 'NORMAL',
    plannedEnvironment: { id: `env-${envCode}`, code: envCode, name: `Sala ${envCode}`, blockCode: envCode[0], floorLevel: 0 },
    effectiveEnvironment: { code: envCode, name: `Sala ${envCode}` },
    lesson: {
      id: `lsn-${id}`,
      subject: { id: `sub-${subjectCode}`, code: subjectCode, name: subjectCode },
      professor: { id: 'prof-1', name: 'Rafael Abrantes Silveira', email: null },
      classGroup: { id: 'cg-6a', name: '6º Termo A', semester: 6, shift: 'NOTURNO', courseName: 'Engenharia de Software' },
    },
    activeChange: null,
  };
}

describe('operationsHelpers, agendaConstants e Barrels de Compatibilidade (CA-01 / CA-02 / CA-03)', () => {
  it('operationsHelpers seleciona defaults (208 -> 709 -> primeiro; 210 FREE -> FREE -> primeiro) e filtra origens/destinos', () => {
    const env102 = makeEnv('102', { status: 'FREE' });
    const env709 = makeEnv('709', { status: 'OCCUPIED' });
    const env208 = makeEnv('208', { status: 'OCCUPIED' });
    const env210Free = makeEnv('210', { status: 'FREE' });
    const env210Busy = makeEnv('210', { status: 'OCCUPIED' });
    const envInactive = makeEnv('714', { isActive: false });

    expect(pickDefaultOriginEnvironment([env102, env709, env208])?.code).toBe('208');
    expect(pickDefaultOriginEnvironment([env102, env709])?.code).toBe('709');
    expect(pickDefaultOriginEnvironment([env102])?.code).toBe('102');
    expect(pickDefaultOriginEnvironment([])).toBeUndefined();

    expect(pickDefaultDestinationCandidate([env709, env102, env210Free])?.code).toBe('210');
    expect(pickDefaultDestinationCandidate([env709, env210Busy, env102])?.code).toBe('102');
    expect(pickDefaultDestinationCandidate([env709, env210Busy])?.code).toBe('709');
    expect(pickDefaultDestinationCandidate([])).toBeUndefined();

    const dests = filterDestinationCandidates([env208, env210Free, envInactive], 'env-208');
    expect(dests.map((d) => d.code)).toEqual(['210']);

    const items = [makeAgendaItem('sch-1', '208', '19:15', '20:55', 'ES-VVS'), makeAgendaItem('sch-2', '725', '19:15', '20:55', 'ES-CCS')];
    expect(filterOriginSchedules(items, '')).toEqual([]);
    expect(filterOriginSchedules(items, 'env-208').map((s) => s.id)).toEqual(['sch-1']);
  });

  it('agendaConstants expõe AGENDA_WEEKDAYS (1..5) e agrupa itens em ordem por faixa horária', () => {
    expect(AGENDA_WEEKDAYS.map((d) => d.value)).toEqual([1, 2, 3, 4, 5]);
    expect(AGENDA_WEEKDAYS[0].label).toBe('Segunda-feira');
    expect(AGENDA_WEEKDAYS[4].label).toBe('Sexta-feira');
    expect(groupAgendaItemsBySlot([])).toEqual([]);

    const sch1 = makeAgendaItem('sch-1', '208', '19:15', '20:55', 'ES-VVS');
    const sch2 = makeAgendaItem('sch-2', '725', '19:15', '20:55', 'ES-CCS');
    const sch3 = makeAgendaItem('sch-3', '102', '21:10', '22:50', 'ES-TG');

    expect(groupAgendaItemsBySlot([sch1, sch3, sch2])).toEqual([
      ['19:15 - 20:55', [sch1, sch2]],
      ['21:10 - 22:50', [sch3]],
    ]);
  });

  it('preserva todas as reexportações dos barrels types/api.ts, services/api.ts e constants/mapConfig.ts', () => {
    const typeChecks: [
      AssertEqual<ApiTypesBarrel.AuthUser, AuthTypes.AuthUser>,
      AssertEqual<ApiTypesBarrel.Role, AuthTypes.Role>,
      AssertEqual<ApiTypesBarrel.EvaluatedEnvironmentDTO, OccupancyTypes.EvaluatedEnvironmentDTO>,
      AssertEqual<ApiTypesBarrel.AgendaItemDTO, AgendaTypes.AgendaItemDTO>,
      AssertEqual<ApiTypesBarrel.AgendaResponse, AgendaTypes.AgendaResponse>,
      AssertEqual<ApiTypesBarrel.ActiveOperationsResponse, OperationsTypes.ActiveOperationsResponse>,
      AssertEqual<ApiTypesBarrel.AuditLogItem, OperationsTypes.AuditLogItem>,
      AssertEqual<ApiTypesBarrel.BlockItem, CatalogTypes.BlockItem>,
      AssertEqual<ApiTypesBarrel.AcademicCatalogResponse, CatalogTypes.AcademicCatalogResponse>
    ] = [true, true, true, true, true, true, true, true, true];
    expect(typeChecks.every(Boolean)).toBe(true);

    expect(ServicesBarrel.apiClient).toBe(HttpClient.apiClient);
    expect(ServicesBarrel.extractApiErrorMessage).toBe(HttpClient.extractApiErrorMessage);
    expect(ServicesBarrel.getStoredToken).toBe(HttpClient.getStoredToken);
    expect(ServicesBarrel.setStoredToken).toBe(HttpClient.setStoredToken);
    expect(ServicesBarrel.loginRequest).toBe(AuthApi.loginRequest);
    expect(ServicesBarrel.fetchMeRequest).toBe(AuthApi.fetchMeRequest);
    expect(ServicesBarrel.fetchEnvironmentsOccupancy).toBe(OccupancyAgendaApi.fetchEnvironmentsOccupancy);
    expect(ServicesBarrel.fetchSchedulesAgenda).toBe(OccupancyAgendaApi.fetchSchedulesAgenda);
    expect(ServicesBarrel.fetchActiveOperations).toBe(OperationsApi.fetchActiveOperations);
    expect(ServicesBarrel.registerOperationalChange).toBe(OperationsApi.registerOperationalChange);
    expect(ServicesBarrel.releaseImpedimentRequest).toBe(OperationsApi.releaseImpedimentRequest);
    expect(ServicesBarrel.revokeOperationRequest).toBe(OperationsApi.revokeOperationRequest);
    expect(ServicesBarrel.fetchAuditHistory).toBe(CatalogCrudApi.fetchAuditHistory);
    expect(ServicesBarrel.fetchBlocksCatalog).toBe(CatalogCrudApi.fetchBlocksCatalog);
    expect(ServicesBarrel.fetchAcademicCatalog).toBe(CatalogCrudApi.fetchAcademicCatalog);
    expect(ServicesBarrel.createProfessorRequest).toBe(CatalogCrudApi.createProfessorRequest);
    expect(ServicesBarrel.createSubjectRequest).toBe(CatalogCrudApi.createSubjectRequest);
    expect(ServicesBarrel.createClassGroupRequest).toBe(CatalogCrudApi.createClassGroupRequest);
    expect(ServicesBarrel.createLessonRequest).toBe(CatalogCrudApi.createLessonRequest);
    expect(ServicesBarrel.createOfficialScheduleRequest).toBe(CatalogCrudApi.createOfficialScheduleRequest);
    expect(ServicesBarrel.deactivateOfficialScheduleRequest).toBe(CatalogCrudApi.deactivateOfficialScheduleRequest);
    expect(ServicesBarrel.createEnvironmentRequest).toBe(CatalogCrudApi.createEnvironmentRequest);
    expect(ServicesBarrel.toggleEnvironmentActiveRequest).toBe(CatalogCrudApi.toggleEnvironmentActiveRequest);

    expect(MapConfigBarrel.FILTER_CHIPS).toBe(MapSubmodule.FILTER_CHIPS);
    expect(MapConfigBarrel.SIMULATION_PRESETS).toBe(MapSubmodule.SIMULATION_PRESETS);
    expect(MapConfigBarrel.MAP_LEGEND_ITEMS).toBe(MapSubmodule.MAP_LEGEND_ITEMS);
    expect(MapConfigBarrel.STATUS_RING_COLORS).toBe(MapSubmodule.STATUS_RING_COLORS);
    expect(MapConfigBarrel.MAP_CAMERA_CONFIG).toBe(MapSubmodule.MAP_CAMERA_CONFIG);
    expect(MapConfigBarrel.CAMPUS_TREES).toBe(MapSubmodule.CAMPUS_TREES);
    expect(MapConfigBarrel.RING_ROAD_ARROWS).toBe(MapSubmodule.RING_ROAD_ARROWS);
    expect(MapConfigBarrel.PEDESTRIAN_WALKWAYS).toBe(MapSubmodule.PEDESTRIAN_WALKWAYS);
    expect(MapConfigBarrel.SECONDARY_ROADS).toBe(MapSubmodule.SECONDARY_ROADS);
    expect(MapConfigBarrel.BLOCO_4_ANNEXES).toBe(MapSubmodule.BLOCO_4_ANNEXES);
    expect(MapConfigBarrel.NORTHWEST_ANNEXES).toBe(MapSubmodule.NORTHWEST_ANNEXES);
    expect(MapConfigBarrel.getBlockAnchorMeta).toBe(MapSubmodule.getBlockAnchorMeta);
    expect(MapConfigBarrel.CENTRAL_BLOCKS_SVG).toBe(MapSubmodule.CENTRAL_BLOCKS_SVG);
    expect(MapConfigBarrel.PERIPHERAL_BLOCKS_SVG).toBe(MapSubmodule.PERIPHERAL_BLOCKS_SVG);
    expect(MapConfigBarrel.CAMPUS_BLOCKS_CONFIG).toBe(MapSubmodule.CAMPUS_BLOCKS_CONFIG);
    expect(MapConfigBarrel.RAW_SPATIAL_DEFINITIONS).toBe(SpatialDefinitions.RAW_SPATIAL_DEFINITIONS);
    expect(MapConfigBarrel.buildSpatialNodes).toBe(SpatialDefinitions.buildSpatialNodes);
    expect(MapConfigBarrel.toWorldCoords).toBe(SpatialDefinitions.toWorldCoords);
  });
});
