import type { EntryDto } from '@/services/entries-service';

function toMonthIndex(competencia: string) {
  const match = competencia.trim().match(/^(\d{4})-(0[1-9]|1[0-2])/);
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
}

/** Desloca `competencia` pela distância em meses entre `from` e `to`. Retorna yyyy-MM. */
export function shiftCompetencia(competencia: string, from: string, to: string) {
  const base = toMonthIndex(competencia);
  const start = toMonthIndex(from);
  const end = toMonthIndex(to);
  if (base === null || start === null || end === null) return competencia.slice(0, 7);
  const index = base + end - start;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/**
 * Retorna os outros lançamentos criados na mesma replicação.
 *
 * Lançamentos antigos não têm `replicacaoId`. Para eles, usa a ordem de gravação: a replicação
 * grava os meses em sequência crescente, com pessoa, grupo, valor e observação iguais.
 * `entries` deve estar na ordem devolvida pela API.
 */
export function findReplicas(entry: EntryDto, entries: EntryDto[]): EntryDto[] {
  if (entry.replicacaoId) {
    return entries.filter(e => e.id !== entry.id && e.replicacaoId === entry.replicacaoId);
  }

  const list = entries.filter(e => e.personId === entry.personId);
  const index = list.findIndex(e => e.id === entry.id);
  if (index < 0) return [];

  const isSequence = (previous: EntryDto, next: EntryDto) =>
    !previous.replicacaoId &&
    !next.replicacaoId &&
    previous.grupo === next.grupo &&
    previous.valor === next.valor &&
    (previous.observacao ?? '') === (next.observacao ?? '') &&
    previous.competencia < next.competencia;

  let start = index;
  while (start > 0 && isSequence(list[start - 1], list[start])) start -= 1;
  let end = index;
  while (end < list.length - 1 && isSequence(list[end], list[end + 1])) end += 1;

  return list.slice(start, end + 1).filter(e => e.id !== entry.id);
}
