import { describe, expect, test } from 'vitest';
import { AJUSTES, PASSOS, SENSIVEL, preparar, simular, type Estacao } from '../src/conforto';
import { TARIFA, consumo, gerais, horarioDe, mesDe, precoDoKwh, type Entrada } from '../src/energia';
import { derivar } from '../src/geometria';
import { limparMontagem } from '../src/modelo/validacao';
import { plantaIncluida } from '../src/plantas';
import { itensDoEstilo } from './exemplo';

const planta = plantaIncluida('apartamento-com-sacada');
const itens = itensDoEstilo('industrial');
const casa = preparar(derivar(planta), itens);
const x = (usos: Record<string, number> = {}): Entrada => ({
  planta,
  zonas: casa.Z,
  itens,
  usos,
  frio: (comodo, horario, ajuste, est) => {
    const r = simular(casa, est, { ...AJUSTES, ajuste, horario, ar: [{ comodo, btu: 12000 }] });
    return (r.carga.reduce((s, w) => s + w, 0) * 24) / PASSOS / SENSIVEL / 1000;
  },
});
const kwh = (id: string, usos = {}, est: Estacao = 'verao') => consumo(x(usos), est).find((l) => l.id === id)!.kwh;

describe('conta de luz', () => {
  test('a tarifa com impostos bate com a das contas de 2026', () => {
    expect(TARIFA).toBeCloseTo(1.26, 2);
    expect(precoDoKwh(gerais({ bandeira: 1 })) - TARIFA).toBeCloseTo(0.024, 3);
  });
  test('ar só nos cômodos que aceitam, e ventilador também na sala', () => {
    const L = consumo(x(), 'verao');
    const chaves = (id: string) => L.find((l) => l.id === id)!.campos.map((c) => c.chave);
    expect(chaves('ar').sort()).toEqual(['ar.q2.verao', 'ar.suite.verao', 'graus']);
    expect(chaves('vento')).toContain('vento.sala.verao');
  });
  test('mais horas de ar ou ar mais frio gastam mais, e zero horas não gasta', () => {
    const zero = { 'ar.q2.verao': 0, 'ar.suite.verao': 0 };
    expect(kwh('ar', zero)).toBe(0);
    const oito = kwh('ar', { ...zero, 'ar.suite.verao': 8 });
    expect(oito).toBeGreaterThan(5);
    expect(kwh('ar', { ...zero, 'ar.suite.verao': 24 })).toBeGreaterThan(oito);
    expect(kwh('ar', { ...zero, 'ar.suite.verao': 8, graus: 21 })).toBeGreaterThan(oito);
  });
  test('o que é da estação não muda as outras', () => {
    const usos = { 'vento.sala.verao': 10 };
    expect(kwh('vento', usos)).toBeCloseTo(36);
    expect(kwh('vento', usos, 'primavera')).toBeCloseTo(14.4);
  });
  test('chuveiro: potência, minutos e posição da água', () => {
    expect(kwh('banho', {}, 'inverno')).toBeCloseTo((5.5 * 30) / 6);
    expect(kwh('banho', { 'agua.verao': 0 })).toBe(0);
  });
  test('o total é a soma das linhas mais a taxa de iluminação', () => {
    const m = mesDe(x({ iluminacao: 20 }), 'inverno');
    expect(m.reais).toBeCloseTo(m.linhas.reduce((s, l) => s + l.kwh, 0) * TARIFA + 20);
  });
  test('o horário passa da meia-noite', () => {
    expect(horarioDe(22, 8)).toEqual([22, 6]);
    expect(horarioDe(22, 24)).toEqual([0, 24]);
  });
  test('o que foi informado sobrevive à leitura, e o que não é número sai', () => {
    expect(limparMontagem({ conta: { banho: 12, tv: 'x', roupa: -1 } }).conta).toEqual({ banho: 12 });
    expect(limparMontagem({}).conta).toBeUndefined();
  });
});
