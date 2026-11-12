import React, { useState } from 'react';
import { AcademicCatalogResponse } from '../../types/api';

interface AcademicCatalogFormsProps {
  catalog: AcademicCatalogResponse | undefined;
  onCreateProfessor: (name: string, email: string) => Promise<boolean>;
  onCreateSubject: (code: string, name: string) => Promise<boolean>;
  onCreateLesson: (subjectId: string, professorId: string, classGroupId: string) => Promise<boolean>;
}

export const AcademicCatalogForms: React.FC<AcademicCatalogFormsProps> = ({
  catalog,
  onCreateProfessor,
  onCreateSubject,
  onCreateLesson,
}) => {
  const [profName, setProfName] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjName, setSubjName] = useState('');
  const [lessonSubjectId, setLessonSubjectId] = useState('');
  const [lessonProfessorId, setLessonProfessorId] = useState('');
  const [lessonClassGroupId, setLessonClassGroupId] = useState('');

  const handleSubmitProfessor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await onCreateProfessor(profName, profEmail)) {
      setProfName('');
      setProfEmail('');
    }
  };

  const handleSubmitSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await onCreateSubject(subjCode, subjName)) {
      setSubjCode('');
      setSubjName('');
    }
  };

  const handleSubmitLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateLesson(lessonSubjectId, lessonProfessorId, lessonClassGroupId);
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmitProfessor} method="POST" className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
        <h4 className="text-sm font-extrabold text-slate-900">Cadastrar Docente</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="prof-name-input" className="block text-xs font-bold text-slate-700 mb-1">Nome Completo</label>
            <input
              id="prof-name-input"
              name="name"
              type="text"
              required
              placeholder="Prof. Nome Sobrenome"
              value={profName}
              onChange={(e) => setProfName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label htmlFor="prof-email-input" className="block text-xs font-bold text-slate-700 mb-1">E-mail Institucional</label>
            <input
              id="prof-email-input"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="docente@unifio.edu.br"
              value={profEmail}
              onChange={(e) => setProfEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
          Adicionar Docente
        </button>
      </form>

      <form onSubmit={handleSubmitSubject} method="POST" className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
        <h4 className="text-sm font-extrabold text-slate-900">Cadastrar Disciplina</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label htmlFor="subj-code-input" className="block text-xs font-bold text-slate-700 mb-1">Código</label>
            <input
              id="subj-code-input"
              name="code"
              type="text"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              required
              placeholder="ES-BD2"
              value={subjCode}
              onChange={(e) => setSubjCode(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="subj-name-input" className="block text-xs font-bold text-slate-700 mb-1">Nome da Disciplina</label>
            <input
              id="subj-name-input"
              name="name"
              type="text"
              required
              placeholder="Banco de Dados II"
              value={subjName}
              onChange={(e) => setSubjName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
          Adicionar Disciplina
        </button>
      </form>

      <form onSubmit={handleSubmitLesson} method="POST" className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3">
        <h4 className="text-sm font-extrabold text-slate-900">Vincular Aula (Disciplina + Professor + Turma)</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label htmlFor="lesson-cg-select" className="block text-xs font-bold text-slate-700 mb-1">Turma</label>
            <select
              id="lesson-cg-select"
              name="classGroupId"
              value={lessonClassGroupId}
              onChange={(e) => setLessonClassGroupId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              {catalog?.classGroups.map((cg) => <option key={cg.id} value={cg.id}>{cg.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lesson-subj-select" className="block text-xs font-bold text-slate-700 mb-1">Disciplina</label>
            <select
              id="lesson-subj-select"
              name="subjectId"
              value={lessonSubjectId}
              onChange={(e) => setLessonSubjectId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              {catalog?.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="lesson-prof-select" className="block text-xs font-bold text-slate-700 mb-1">Professor</label>
            <select
              id="lesson-prof-select"
              name="professorId"
              value={lessonProfessorId}
              onChange={(e) => setLessonProfessorId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              {catalog?.professors.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">
          Criar Vínculo de Aula
        </button>
      </form>
    </div>
  );
};
