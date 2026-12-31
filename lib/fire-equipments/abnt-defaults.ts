export interface ChecklistItemTemplate {
  id: string;
  grupo: string;
  titulo: string;
  obrigatorio: boolean;
}

export interface RegraAbntDefault {
  tipo: string;
  nome: string;
  norma_abnt: string;
  inspecao_meses: number | null;
  recarga_meses: number | null;
  teste_hidrostatico_meses: number | null;
  antecedencia_dias: number;
  checklist_template: ChecklistItemTemplate[];
}

export const REGRAS_ABNT_PADRAO: RegraAbntDefault[] = [
  {
    tipo: "extintor",
    nome: "Extintor de Incêndio",
    norma_abnt: "ABNT NBR 12962",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: 60,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "ext-loc-1", grupo: "Localização e sinalização", titulo: "Acesso ao extintor desobstruído", obrigatorio: true },
      { id: "ext-loc-2", grupo: "Localização e sinalização", titulo: "Sinalização visual de parede/piso visível e íntegra", obrigatorio: true },
      { id: "ext-loc-3", grupo: "Localização e sinalização", titulo: "Suporte ou abrigo fixado na altura regulamentar", obrigatorio: true },
      { id: "ext-lac-1", grupo: "Lacre e pressão", titulo: "Lacre de segurança intacto", obrigatorio: true },
      { id: "ext-lac-2", grupo: "Lacre e pressão", titulo: "Pino de travamento presente e sem violação", obrigatorio: true },
      { id: "ext-lac-3", grupo: "Lacre e pressão", titulo: "Manômetro indicando faixa verde (pressão normal)", obrigatorio: false },
      { id: "ext-man-1", grupo: "Mangueira e difusor", titulo: "Mangueira sem rachaduras ou ressecamento", obrigatorio: false },
      { id: "ext-man-2", grupo: "Mangueira e difusor", titulo: "Mangueira sem obstruções", obrigatorio: false },
      { id: "ext-man-3", grupo: "Mangueira e difusor", titulo: "Difusor ou bico sem rachaduras", obrigatorio: true },
      { id: "ext-man-4", grupo: "Mangueira e difusor", titulo: "Difusor ou bico desobstruído", obrigatorio: true },
      { id: "ext-cil-1", grupo: "Cilindro e identificação", titulo: "Cilindro sem corrosão ou ferrugem", obrigatorio: true },
      { id: "ext-cil-2", grupo: "Cilindro e identificação", titulo: "Cilindro sem amassados ou danos mecânicos", obrigatorio: true },
      { id: "ext-cil-3", grupo: "Cilindro e identificação", titulo: "Cilindro sem sinais de vazamento", obrigatorio: true },
      { id: "ext-cil-4", grupo: "Cilindro e identificação", titulo: "Alça de transporte e gatilho sem deformação", obrigatorio: true },
      { id: "ext-id-1", grupo: "Etiquetas e selos", titulo: "Quadro de instruções legível", obrigatorio: true },
      { id: "ext-id-2", grupo: "Etiquetas e selos", titulo: "Anel de identificação de manutenção presente e legível", obrigatorio: true },
      { id: "ext-id-3", grupo: "Etiquetas e selos", titulo: "Selo do INMETRO íntegro e legível", obrigatorio: true },
      { id: "ext-id-4", grupo: "Etiquetas e selos", titulo: "Etiqueta de validade da recarga dentro do prazo", obrigatorio: true },
      { id: "ext-id-5", grupo: "Etiquetas e selos", titulo: "Teste hidrostático dentro da validade (5 anos)", obrigatorio: true },
    ],
  },
  {
    tipo: "mangueira",
    nome: "Mangueira de Incêndio",
    norma_abnt: "ABNT NBR 12779",
    inspecao_meses: 6,
    recarga_meses: null,
    teste_hidrostatico_meses: 12,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "mng-abr-1", grupo: "Abrigo e acondicionamento", titulo: "Abrigo limpo e seco", obrigatorio: true },
      { id: "mng-abr-2", grupo: "Abrigo e acondicionamento", titulo: "Porta do abrigo abrindo livremente", obrigatorio: true },
      { id: "mng-abr-3", grupo: "Abrigo e acondicionamento", titulo: "Mangueira aduchada corretamente (sem dobras acentuadas)", obrigatorio: true },
      { id: "mng-tec-1", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de cortes ou perfurações", obrigatorio: true },
      { id: "mng-tec-2", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de desgaste por abrasão", obrigatorio: true },
      { id: "mng-tec-3", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de manchas de mofo ou umidade", obrigatorio: true },
      { id: "mng-tec-4", grupo: "Tecido e corpo da mangueira", titulo: "Ausência de ressecamento ou queimaduras", obrigatorio: true },
      { id: "mng-eng-1", grupo: "Uniões e engates (Storz)", titulo: "Uniões Storz sem deformação ou trincas", obrigatorio: true },
      { id: "mng-eng-2", grupo: "Uniões e engates (Storz)", titulo: "Anéis de vedação de borracha íntegros", obrigatorio: true },
      { id: "mng-eng-3", grupo: "Uniões e engates (Storz)", titulo: "Chave Storz presente no abrigo", obrigatorio: false },
      { id: "mng-eng-4", grupo: "Uniões e engates (Storz)", titulo: "Esguicho presente e com movimento livre", obrigatorio: false },
      { id: "mng-ens-1", grupo: "Identificação e ensaio", titulo: "Identificação do comprimento e tipo legível", obrigatorio: true },
      { id: "mng-ens-2", grupo: "Identificação e ensaio", titulo: "Ensaio hidrostático anual dentro da validade", obrigatorio: true },
    ],
  },
  {
    tipo: "hidrante",
    nome: "Sistema de Hidrantes e Bombas",
    norma_abnt: "ABNT NBR 13714",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "hid-val-1", grupo: "Hidrante e registro", titulo: "Acesso ao hidrante desobstruído", obrigatorio: true },
      { id: "hid-val-2", grupo: "Hidrante e registro", titulo: "Registro de globo sem vazamentos", obrigatorio: true },
      { id: "hid-val-3", grupo: "Hidrante e registro", titulo: "Volante do registro íntegro e operante", obrigatorio: true },
      { id: "hid-val-4", grupo: "Hidrante e registro", titulo: "Tampão com corrente presente", obrigatorio: false },
      { id: "hid-bom-1", grupo: "Casa de bombas", titulo: "Painel elétrico energizado sem alarmes de falha", obrigatorio: true },
      { id: "hid-bom-2", grupo: "Casa de bombas", titulo: "Chave seletora em modo Automático", obrigatorio: true },
      { id: "hid-bom-3", grupo: "Casa de bombas", titulo: "Teste de partida da bomba principal realizado com sucesso", obrigatorio: true },
      { id: "hid-bom-4", grupo: "Casa de bombas", titulo: "Bomba jockey mantendo pressão da linha", obrigatorio: false },
      { id: "hid-bom-5", grupo: "Casa de bombas", titulo: "Manômetro da tubulação operante", obrigatorio: true },
      { id: "hid-bom-6", grupo: "Casa de bombas", titulo: "Ausência de vazamentos em selos e conexões", obrigatorio: true },
    ],
  },
  {
    tipo: "alarme",
    nome: "Alarme e Detecção de Incêndio",
    norma_abnt: "ABNT NBR 17240",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "alm-cen-1", grupo: "Central de alarme", titulo: "Central energizada pela rede elétrica", obrigatorio: true },
      { id: "alm-cen-2", grupo: "Central de alarme", titulo: "Baterias auxiliares carregadas e sem oxidação", obrigatorio: true },
      { id: "alm-cen-3", grupo: "Central de alarme", titulo: "Painel sem indicação de falha ou zona desabilitada", obrigatorio: true },
      { id: "alm-dis-1", grupo: "Acionadores e detectores", titulo: "Acionadores manuais desobstruídos e sinalizados", obrigatorio: true },
      { id: "alm-dis-2", grupo: "Acionadores e detectores", titulo: "Vidros/elementos de acionamento íntegros", obrigatorio: true },
      { id: "alm-dis-3", grupo: "Acionadores e detectores", titulo: "Detectores de fumaça/temperatura limpos e sem obstrução", obrigatorio: false },
      { id: "alm-sir-1", grupo: "Sinalização sonora e visual", titulo: "Sirenes audíveis em toda a área protegida", obrigatorio: true },
      { id: "alm-sir-2", grupo: "Sinalização sonora e visual", titulo: "Sinalizadores visuais (strobo) operantes", obrigatorio: false },
    ],
  },
  {
    tipo: "iluminacao",
    nome: "Iluminação de Emergência",
    norma_abnt: "ABNT NBR 10898",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "ilu-fis-1", grupo: "Fixação e estado físico", titulo: "Luminária firmemente fixada", obrigatorio: true },
      { id: "ilu-fis-2", grupo: "Fixação e estado físico", titulo: "Difusor limpo e sem trincas", obrigatorio: true },
      { id: "ilu-fis-3", grupo: "Fixação e estado físico", titulo: "LED indicador de carga aceso na tomada", obrigatorio: true },
      { id: "ilu-aut-1", grupo: "Teste de autonomia", titulo: "Acendimento automático ao desligar energia", obrigatorio: true },
      { id: "ilu-aut-2", grupo: "Teste de autonomia", titulo: "Autonomia mínima de 1 hora comprovada", obrigatorio: true },
      { id: "ilu-aut-3", grupo: "Teste de autonomia", titulo: "Sinalização de rota de fuga (SAÍDA) legível", obrigatorio: false },
    ],
  },
  {
    tipo: "sprinkler",
    nome: "Sistema de Sprinklers",
    norma_abnt: "ABNT NBR 10897",
    inspecao_meses: 1,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "spk-bic-1", grupo: "Bicos e tubulação", titulo: "Bicos livres de pintura ou recobrimento", obrigatorio: true },
      { id: "spk-bic-2", grupo: "Bicos e tubulação", titulo: "Bicos sem corrosão ou incrustações", obrigatorio: true },
      { id: "spk-bic-3", grupo: "Bicos e tubulação", titulo: "Distância mínima livre abaixo dos defletores respeitada", obrigatorio: true },
      { id: "spk-vga-1", grupo: "Válvula de Governo e Alarme (VGA)", titulo: "Válvula principal travada na posição aberta", obrigatorio: true },
      { id: "spk-vga-2", grupo: "Válvula de Governo e Alarme (VGA)", titulo: "Manômetros da VGA com leitura normal", obrigatorio: true },
      { id: "spk-vga-3", grupo: "Válvula de Governo e Alarme (VGA)", titulo: "Gongo hidráulico/alarme de fluxo desobstruído", obrigatorio: false },
    ],
  },
  {
    tipo: "porta_corta_fogo",
    nome: "Porta Corta-Fogo (PCF)",
    norma_abnt: "ABNT NBR 11742",
    inspecao_meses: 1,
    recarga_meses: 6,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "pcf-id-1", grupo: "Identificação e sinalização", titulo: "Placa de identificação metálica ABNT NBR 11742 presente e legível", obrigatorio: true },
      { id: "pcf-id-2", grupo: "Identificação e sinalização", titulo: "Sinalização 'PORTA CORTA-FOGO — MANTENHA FECHADA' visível", obrigatorio: true },
      { id: "pcf-id-3", grupo: "Identificação e sinalização", titulo: "Vão e rota de fuga completamente desobstruídos", obrigatorio: true },
      { id: "pcf-fol-1", grupo: "Folha, batente e vedações", titulo: "Folha da porta sem empenamentos ou amassados", obrigatorio: true },
      { id: "pcf-fol-2", grupo: "Folha, batente e vedações", titulo: "Folha da porta sem sinais de corrosão ou perfurações", obrigatorio: true },
      { id: "pcf-fol-3", grupo: "Folha, batente e vedações", titulo: "Batente (marco) firmemente chumbado sem folgas", obrigatorio: true },
      { id: "pcf-fol-4", grupo: "Folha, batente e vedações", titulo: "Folga entre folha e piso dentro do limite normativo (máx. 10 mm)", obrigatorio: true },
      { id: "pcf-fol-5", grupo: "Folha, batente e vedações", titulo: "Fita intumescente / vedação contra fumaça íntegra", obrigatorio: false },
      { id: "pcf-fec-1", grupo: "Fechamento, molas e dobradiças", titulo: "Porta fecha sozinha completamente a partir de qualquer ângulo", obrigatorio: true },
      { id: "pcf-fec-2", grupo: "Fechamento, molas e dobradiças", titulo: "Ausência de calços, cunhas ou travas mantendo a porta aberta", obrigatorio: true },
      { id: "pcf-fec-3", grupo: "Fechamento, molas e dobradiças", titulo: "Dobradiças com mola sem folgas e lubrificadas", obrigatorio: true },
      { id: "pcf-fec-4", grupo: "Fechamento, molas e dobradiças", titulo: "Mola aérea sem vazamento de óleo e regulada", obrigatorio: false },
      { id: "pcf-fec-5", grupo: "Fechamento, molas e dobradiças", titulo: "Selecionador de fechamento operante (porta de folha dupla)", obrigatorio: false },
      { id: "pcf-ant-1", grupo: "Fechadura e barra antipânico", titulo: "Trinco encaixando suavemente no batente sem travar", obrigatorio: true },
      { id: "pcf-ant-2", grupo: "Fechadura e barra antipânico", titulo: "Maçanetas firmes e operantes em ambos os lados", obrigatorio: false },
      { id: "pcf-ant-3", grupo: "Fechadura e barra antipânico", titulo: "Barra antipânico (NBR 11785) destravando sem esforço excessivo", obrigatorio: false },
      { id: "pcf-ant-4", grupo: "Fechadura e barra antipânico", titulo: "Ausência de cadeados, correntes ou trancas externas", obrigatorio: true },
    ],
  },
  {
    tipo: "spda",
    nome: "SPDA / Para-raios",
    norma_abnt: "ABNT NBR 5419",
    inspecao_meses: 6,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "spda-doc-1", grupo: "Documentação técnica", titulo: "Projeto as-built e análise de risco (NBR 5419-2) disponíveis", obrigatorio: false },
      { id: "spda-doc-2", grupo: "Documentação técnica", titulo: "Último relatório de inspeção e ART dentro da validade", obrigatorio: true },
      { id: "spda-cap-1", grupo: "Subsistema de captação", titulo: "Mastros e captores Franklin firmes e sem corrosão", obrigatorio: false },
      { id: "spda-cap-2", grupo: "Subsistema de captação", titulo: "Malha de captação íntegra e sem rompimentos", obrigatorio: false },
      { id: "spda-cap-3", grupo: "Subsistema de captação", titulo: "Conectores e grampos de captação apertados e sem oxidação", obrigatorio: true },
      { id: "spda-cap-4", grupo: "Subsistema de captação", titulo: "Estruturas metálicas na cobertura equipotencializadas ao captor", obrigatorio: true },
      { id: "spda-des-1", grupo: "Subsistema de descidas", titulo: "Condutores de descida contínuos e sem emendas irregulares", obrigatorio: true },
      { id: "spda-des-2", grupo: "Subsistema de descidas", titulo: "Fixadores e isoladores das descidas íntegros", obrigatorio: true },
      { id: "spda-des-3", grupo: "Subsistema de descidas", titulo: "Proteção mecânica (eletroduto PVC 3 m) na base das descidas", obrigatorio: false },
      { id: "spda-des-4", grupo: "Subsistema de descidas", titulo: "Ensaio de continuidade elétrica aprovado (≤ 0,2 Ω)", obrigatorio: true },
      { id: "spda-ate-1", grupo: "Aterramento, BEP e DPS", titulo: "Caixas de inspeção de aterramento acessíveis e desobstruídas", obrigatorio: true },
      { id: "spda-ate-2", grupo: "Aterramento, BEP e DPS", titulo: "Conexões nas hastes de aterramento sem corrosão severa", obrigatorio: true },
      { id: "spda-ate-3", grupo: "Aterramento, BEP e DPS", titulo: "Barramento de Equipotencialização Principal (BEP) íntegro", obrigatorio: true },
      { id: "spda-ate-4", grupo: "Aterramento, BEP e DPS", titulo: "Dispositivos de Proteção contra Surtos (DPS) com sinalização normal (verde)", obrigatorio: false },
    ],
  },
  {
    tipo: "outro",
    nome: "Outro Equipamento de Incêndio",
    norma_abnt: "ABNT / Instrução Técnica CBM",
    inspecao_meses: 6,
    recarga_meses: 12,
    teste_hidrostatico_meses: null,
    antecedencia_dias: 30,
    checklist_template: [
      { id: "out-1", grupo: "Condições gerais", titulo: "Equipamento instalado e acessível", obrigatorio: true },
      { id: "out-2", grupo: "Condições gerais", titulo: "Integridade física sem danos aparentes", obrigatorio: true },
      { id: "out-3", grupo: "Condições gerais", titulo: "Sinalização visível", obrigatorio: false },
      { id: "out-4", grupo: "Condições gerais", titulo: "Teste funcional aprovado", obrigatorio: false },
    ],
  },
];

export function nomeParaTipo(tipo: string): string {
  return REGRAS_ABNT_PADRAO.find((r) => r.tipo === tipo)?.nome ?? tipo;
}

export function regraPadraoParaTipo(tipo: string): RegraAbntDefault {
  return (
    REGRAS_ABNT_PADRAO.find((r) => r.tipo === tipo) ??
    REGRAS_ABNT_PADRAO[REGRAS_ABNT_PADRAO.length - 1]!
  );
}

export function adicionarMeses(dataIso: string, meses: number | null | undefined): string | null {
  if (!dataIso || !meses || meses <= 0) return null;
  const parts = dataIso.split("-").map(Number);
  if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return null;
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1 + meses, parts[2]));
  return dt.toISOString().slice(0, 10);
}

export type StatusVencimento = "vencido" | "a_vencer" | "em_dia" | "sem_data";

export function calcularStatusEquipamento(eq: {
  proxima_inspecao_em?: string | null;
  proxima_recarga_em?: string | null;
  proximo_teste_hidrostatico_em?: string | null;
  antecedencia_dias?: number | null;
}): {
  status_vencimento: StatusVencimento;
  proximo_vencimento: string | null;
  servicos_pendentes: string[];
} {
  const hoje = new Date();
  hoje.setUTCHours(0, 0, 0, 0);
  const antDias = eq.antecedencia_dias ?? 30;
  const limite = new Date(hoje.getTime() + antDias * 86_400_000);

  const marcos: Array<{ nome: string; data: string | null | undefined }> = [
    { nome: "Inspeção", data: eq.proxima_inspecao_em },
    { nome: "Recarga / Manutenção", data: eq.proxima_recarga_em },
    { nome: "Teste hidrostático", data: eq.proximo_teste_hidrostatico_em },
  ];

  let menorData: string | null = null;
  let temVencido = false;
  let temAVencer = false;
  const servicosPendentes: string[] = [];

  for (const m of marcos) {
    if (!m.data) continue;
    if (!menorData || m.data < menorData) menorData = m.data;
    const dt = new Date(`${m.data}T00:00:00Z`);
    if (dt < hoje) {
      temVencido = true;
      servicosPendentes.push(`${m.nome} (vencida em ${m.data})`);
    } else if (dt <= limite) {
      temAVencer = true;
      servicosPendentes.push(`${m.nome} (vence em ${m.data})`);
    }
  }

  if (!menorData) {
    return { status_vencimento: "sem_data", proximo_vencimento: null, servicos_pendentes: [] };
  }
  if (temVencido) {
    return { status_vencimento: "vencido", proximo_vencimento: menorData, servicos_pendentes: servicosPendentes };
  }
  if (temAVencer) {
    return { status_vencimento: "a_vencer", proximo_vencimento: menorData, servicos_pendentes: servicosPendentes };
  }
  return { status_vencimento: "em_dia", proximo_vencimento: menorData, servicos_pendentes: [] };
}

export interface EspecificacaoSubtipo {
  nome: string;
  usaCapacidade: boolean;
  labelCapacidade?: string;
  capacidades: string[];
  usaCapacidadeExtintora?: boolean;
  capacidadesExtintorasPorCarga?: Record<string, string[]>;
}

export interface OpcoesTipoEquipamento {
  usaSeloInmetro: boolean;
  labelSubtipo: string;
  /** Quando true e nenhum subtipo escolhido ainda, exibe o campo capacidade desabilitado com placeholder */
  sempreUsaCapacidade: boolean;
  labelCapacidadePadrao: string;
  usaCapacidadeExtintora: boolean;
  subtipos: EspecificacaoSubtipo[];
  datas: {
    inspecao: string | null;
    recarga: string | null;
    teste: string | null;
  };
}

function extintorSubtipo(
  nome: string,
  capacidadesExtintorasPorCarga: Record<string, string[]>,
): EspecificacaoSubtipo {
  return {
    nome,
    usaCapacidade: true,
    labelCapacidade: "Carga Nominal",
    capacidades: Object.keys(capacidadesExtintorasPorCarga),
    usaCapacidadeExtintora: true,
    capacidadesExtintorasPorCarga,
  };
}

const MANGUEIRA_CAP_40_E_65 = [
  '40 mm (1.1/2") · 15 m',
  '40 mm (1.1/2") · 20 m',
  '40 mm (1.1/2") · 25 m',
  '40 mm (1.1/2") · 30 m',
  '65 mm (2.1/2") · 15 m',
  '65 mm (2.1/2") · 20 m',
  '65 mm (2.1/2") · 25 m',
  '65 mm (2.1/2") · 30 m',
];

const SPRINKLER_CAP_FATOR_K = [
  "K80 (5,6) · 68°C (Bulbo Vermelho)",
  "K80 (5,6) · 79°C (Bulbo Amarelo)",
  "K80 (5,6) · 93°C (Bulbo Verde)",
  "K80 (5,6) · 141°C (Bulbo Azul)",
  "K115 (8,0) · 68°C (Bulbo Vermelho)",
  "K115 (8,0) · 79°C (Bulbo Amarelo)",
  "K115 (8,0) · 93°C (Bulbo Verde)",
  "K160 (11,2) · 68°C (Bulbo Vermelho)",
  "K160 (11,2) · 93°C (Bulbo Verde)",
  "K200 (14,0) · 68°C (Bulbo Vermelho)",
];

const PCF_FOLHAS = [
  "Folha simples (90 cm)",
  "Folha simples (100 cm)",
  "Folha simples (110 cm)",
  "Folha simples (120 cm)",
  "Folha dupla (180 cm)",
  "Folha dupla (200 cm)",
];

const SPDA_NIVEIS = [
  "Nível I (NP I)",
  "Nível II (NP II)",
  "Nível III (NP III)",
  "Nível IV (NP IV)",
];

export const OPCOES_POR_TIPO: Record<string, OpcoesTipoEquipamento> = {
  extintor: {
    usaSeloInmetro: true,
    labelSubtipo: "Agente Extintor",
    sempreUsaCapacidade: true,
    labelCapacidadePadrao: "Carga Nominal",
    usaCapacidadeExtintora: true,
    subtipos: [
      extintorSubtipo("Pó Químico Seco ABC (Fosfato Monoamônico)", {
        "1 kg (Portátil)": ["1-A:5-B:C", "1-A:10-B:C"],
        "2 kg (Portátil)": ["1-A:10-B:C", "2-A:10-B:C"],
        "4 kg (Portátil)": ["2-A:20-B:C", "3-A:20-B:C"],
        "6 kg (Portátil)": ["3-A:40-B:C", "4-A:40-B:C", "2-A:20-B:C"],
        "8 kg (Portátil)": ["4-A:40-B:C", "6-A:40-B:C"],
        "9 kg (Portátil)": ["4-A:40-B:C", "6-A:40-B:C"],
        "12 kg (Portátil)": ["6-A:40-B:C", "6-A:80-B:C", "10-A:80-B:C"],
        "20 kg (Sobre rodas)": ["6-A:40-B:C", "10-A:80-B:C"],
        "25 kg (Sobre rodas)": ["10-A:80-B:C", "20-A:80-B:C"],
        "30 kg (Sobre rodas)": ["10-A:80-B:C", "20-A:80-B:C"],
        "50 kg (Sobre rodas)": ["10-A:80-B:C", "20-A:80-B:C", "30-A:80-B:C"],
        "70 kg (Sobre rodas)": ["20-A:80-B:C", "30-A:80-B:C", "40-A:80-B:C"],
        "100 kg (Sobre rodas)": ["20-A:80-B:C", "40-A:80-B:C"],
      }),
      extintorSubtipo("Pó Químico Seco BC (Bicarbonato de Sódio/Potássio)", {
        "1 kg (Portátil)": ["5-B:C"],
        "2 kg (Portátil)": ["10-B:C"],
        "4 kg (Portátil)": ["20-B:C"],
        "6 kg (Portátil)": ["20-B:C", "30-B:C", "40-B:C"],
        "8 kg (Portátil)": ["30-B:C", "40-B:C"],
        "9 kg (Portátil)": ["40-B:C"],
        "12 kg (Portátil)": ["40-B:C", "80-B:C"],
        "20 kg (Sobre rodas)": ["40-B:C", "80-B:C"],
        "25 kg (Sobre rodas)": ["40-B:C", "80-B:C"],
        "30 kg (Sobre rodas)": ["80-B:C"],
        "50 kg (Sobre rodas)": ["80-B:C"],
        "70 kg (Sobre rodas)": ["80-B:C"],
        "100 kg (Sobre rodas)": ["80-B:C"],
      }),
      extintorSubtipo("Água Pressurizada (AP — Classe A)", {
        "10 L (Portátil)": ["2-A"],
        "50 L (Sobre rodas)": ["10-A"],
        "75 L (Sobre rodas)": ["10-A"],
      }),
      extintorSubtipo("Dióxido de Carbono (CO₂ — Classes B, C)", {
        "2 kg (Portátil)": ["2-B:C"],
        "4 kg (Portátil)": ["5-B:C"],
        "6 kg (Portátil)": ["5-B:C", "10-B:C"],
        "10 kg (Sobre rodas)": ["10-B:C"],
        "25 kg (Sobre rodas)": ["10-B:C", "20-B:C"],
        "50 kg (Sobre rodas)": ["10-B:C", "20-B:C"],
      }),
      extintorSubtipo("Espuma Mecânica (AFFF — Classes A, B)", {
        "9 L (Portátil)": ["2-A:10-B"],
        "10 L (Portátil)": ["2-A:10-B", "2-A:20-B"],
        "50 L (Sobre rodas)": ["10-A:40-B", "20-A:40-B"],
      }),
      extintorSubtipo("Agente Limpo / Halogenado (HFC-227ea / FE-36)", {
        "1 kg (Portátil)": ["2-B:C"],
        "2 kg (Portátil)": ["5-B:C"],
        "4 kg (Portátil)": ["10-B:C"],
        "6 kg (Portátil)": ["1-A:10-B:C"],
        "8 kg (Portátil)": ["2-A:20-B:C"],
      }),
      extintorSubtipo("Classe K (Acetato de Potássio — Cozinhas)", {
        "6 L (Portátil)": ["1-A:K", "K"],
        "10 L (Portátil)": ["2-A:K", "K"],
        "50 L (Sobre rodas)": ["K"],
      }),
      extintorSubtipo("Classe D (Metais Pirofóricos)", {
        "9 kg (Portátil)": ["D"],
        "20 kg (Sobre rodas)": ["D"],
        "50 kg (Sobre rodas)": ["D"],
      }),
    ],
    datas: {
      inspecao: "Inspeção (mensal)",
      recarga: "Recarga (Nível 2 — anual)",
      teste: "Teste Hidrostático (Nível 3 — 5 anos)",
    },
  },
  mangueira: {
    usaSeloInmetro: true,
    labelSubtipo: "Tipo de Mangueira (NBR 11861)",
    sempreUsaCapacidade: true,
    labelCapacidadePadrao: "Diâmetro / Comprimento",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "Tipo 1 (Edifícios Residenciais — 10 kgf/cm²)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro / Comprimento",
        capacidades: [
          '40 mm (1.1/2") · 15 m',
          '40 mm (1.1/2") · 20 m',
          '40 mm (1.1/2") · 25 m',
          '40 mm (1.1/2") · 30 m',
        ],
      },
      {
        nome: "Tipo 2 (Comercial / Industrial / Bombeiros — 14 kgf/cm²)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro / Comprimento",
        capacidades: MANGUEIRA_CAP_40_E_65,
      },
      {
        nome: "Tipo 3 (Naval / Industrial / Bombeiros — 15 kgf/cm²)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro / Comprimento",
        capacidades: MANGUEIRA_CAP_40_E_65,
      },
      {
        nome: "Tipo 4 (Industrial — Alta Abrasão — 14 kgf/cm²)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro / Comprimento",
        capacidades: MANGUEIRA_CAP_40_E_65,
      },
      {
        nome: "Tipo 5 (Industrial — Química / Superfícies Quentes — 14 kgf/cm²)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro / Comprimento",
        capacidades: MANGUEIRA_CAP_40_E_65,
      },
    ],
    datas: {
      inspecao: "Inspeção (semestral)",
      recarga: null,
      teste: "Ensaio Hidrostático (anual)",
    },
  },
  hidrante: {
    usaSeloInmetro: false,
    labelSubtipo: "Componente do Sistema",
    sempreUsaCapacidade: false,
    labelCapacidadePadrao: "Bitola / Potência",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "Mangotinho (Sistema Tipo 1 — Semirrígida)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro / Comprimento",
        capacidades: [
          '25 mm (1") · 15 m',
          '25 mm (1") · 20 m',
          '25 mm (1") · 25 m',
          '25 mm (1") · 30 m',
        ],
      },
      {
        nome: "Hidrante de Parede / Abrigo",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro Nominal",
        capacidades: ['40 mm (1.1/2")', '65 mm (2.1/2")'],
      },
      {
        nome: "Hidrante de Coluna",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro Nominal",
        capacidades: ['65 mm (2.1/2")', '100 mm (4")'],
      },
      {
        nome: "Hidrante de Recalque",
        usaCapacidade: true,
        labelCapacidade: "Saída / Diâmetro",
        capacidades: ['65 mm (2.1/2") · Simples', '65 mm (2.1/2") · Duplo'],
      },
      {
        nome: "Bomba Principal (Elétrica)",
        usaCapacidade: true,
        labelCapacidade: "Potência Nominal",
        capacidades: [
          "3 CV",
          "5 CV",
          "7,5 CV",
          "10 CV",
          "15 CV",
          "20 CV",
          "25 CV",
          "30 CV",
          "40 CV",
          "50 CV",
        ],
      },
      {
        nome: "Bomba Principal / Reserva (Diesel)",
        usaCapacidade: true,
        labelCapacidade: "Potência Nominal",
        capacidades: [
          "10 CV",
          "15 CV",
          "20 CV",
          "25 CV",
          "30 CV",
          "40 CV",
          "50 CV",
          "75 CV",
          "100 CV",
        ],
      },
      {
        nome: "Bomba de Pressurização (Jockey)",
        usaCapacidade: true,
        labelCapacidade: "Potência Nominal",
        capacidades: ["0,5 CV", "0,75 CV", "1 CV", "1,5 CV", "2 CV", "3 CV"],
      },
    ],
    datas: {
      inspecao: "Inspeção (mensal)",
      recarga: "Manutenção Preventiva (anual)",
      teste: null,
    },
  },
  alarme: {
    usaSeloInmetro: false,
    labelSubtipo: "Dispositivo / Central",
    sempreUsaCapacidade: false,
    labelCapacidadePadrao: "Capacidade",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "Central de Alarme Convencional",
        usaCapacidade: true,
        labelCapacidade: "Nº de Zonas",
        capacidades: [
          "2 zonas",
          "4 zonas",
          "8 zonas",
          "12 zonas",
          "16 zonas",
          "24 zonas",
          "32 zonas",
        ],
      },
      {
        nome: "Central de Alarme Endereçável",
        usaCapacidade: true,
        labelCapacidade: "Nº de Laços",
        capacidades: ["1 laço", "2 laços", "4 laços", "8 laços"],
      },
      { nome: "Acionador Manual (Botoeira)", usaCapacidade: false, capacidades: [] },
      { nome: "Detector Óptico de Fumaça", usaCapacidade: false, capacidades: [] },
      { nome: "Detector Térmico / Termovelocimétrico", usaCapacidade: false, capacidades: [] },
      {
        nome: "Detector Multicritério (Fumaça + Temperatura)",
        usaCapacidade: false,
        capacidades: [],
      },
      { nome: "Avisador Sonoro (Sirene)", usaCapacidade: false, capacidades: [] },
      { nome: "Avisador Audiovisual (Sirene + Strobo)", usaCapacidade: false, capacidades: [] },
      { nome: "Módulo Isolador / Relé / Zona", usaCapacidade: false, capacidades: [] },
    ],
    datas: {
      inspecao: "Inspeção (mensal)",
      recarga: "Manutenção Preventiva (anual)",
      teste: null,
    },
  },
  iluminacao: {
    usaSeloInmetro: false,
    labelSubtipo: "Tipo de Equipamento",
    sempreUsaCapacidade: false,
    labelCapacidadePadrao: "Fluxo / Autonomia",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "Bloco Autônomo / Luminária de Aclaramento LED",
        usaCapacidade: true,
        labelCapacidade: "Fluxo / Autonomia",
        capacidades: [
          "100 lm · 1h",
          "200 lm · 1h",
          "400 lm · 2h",
          "600 lm · 2h",
          "1200 lm · 2h",
          "2000 lm · 2h",
          "3000 lm · 2h",
        ],
      },
      {
        nome: "Luminária de Balizamento (SAÍDA)",
        usaCapacidade: true,
        labelCapacidade: "Autonomia Nominal",
        capacidades: ["Autonomia 1h", "Autonomia 2h", "Autonomia 3h"],
      },
      {
        nome: "Central de Iluminação (Banco de Baterias)",
        usaCapacidade: true,
        labelCapacidade: "Tensão / Capacidade",
        capacidades: [
          "12 V · 7 Ah",
          "12 V · 18 Ah",
          "12 V · 45 Ah",
          "24 V · 18 Ah",
          "24 V · 45 Ah",
          "24 V · 100 Ah",
        ],
      },
      {
        nome: "Grupo Motogerador de Emergência",
        usaCapacidade: true,
        labelCapacidade: "Potência Nominal",
        capacidades: [
          "15 kVA",
          "30 kVA",
          "50 kVA",
          "75 kVA",
          "100 kVA",
          "150 kVA",
          "250 kVA",
        ],
      },
    ],
    datas: {
      inspecao: "Inspeção Visual / Funcional (mensal)",
      recarga: "Teste de Autonomia / Manutenção (anual)",
      teste: null,
    },
  },
  sprinkler: {
    usaSeloInmetro: false,
    labelSubtipo: "Componente / Tipo de Bico",
    sempreUsaCapacidade: false,
    labelCapacidadePadrao: "Fator K / Temperatura",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "Bico Pendente (Pendent)",
        usaCapacidade: true,
        labelCapacidade: "Fator K / Temperatura (Bulbo)",
        capacidades: SPRINKLER_CAP_FATOR_K,
      },
      {
        nome: "Bico Em Pé (Upright)",
        usaCapacidade: true,
        labelCapacidade: "Fator K / Temperatura (Bulbo)",
        capacidades: SPRINKLER_CAP_FATOR_K,
      },
      {
        nome: "Bico Lateral (Sidewall)",
        usaCapacidade: true,
        labelCapacidade: "Fator K / Temperatura (Bulbo)",
        capacidades: SPRINKLER_CAP_FATOR_K,
      },
      {
        nome: "Bico Oculto (Concealed)",
        usaCapacidade: true,
        labelCapacidade: "Fator K / Temperatura (Bulbo)",
        capacidades: SPRINKLER_CAP_FATOR_K,
      },
      {
        nome: "Válvula de Governo e Alarme (VGA)",
        usaCapacidade: true,
        labelCapacidade: "Diâmetro Nominal (DN)",
        capacidades: ['DN 80 (3")', 'DN 100 (4")', 'DN 150 (6")', 'DN 200 (8")'],
      },
      {
        nome: "Chave de Fluxo / Pressostato",
        usaCapacidade: false,
        capacidades: [],
      },
    ],
    datas: {
      inspecao: "Inspeção Visual / VGA (mensal)",
      recarga: "Manutenção Preventiva (anual)",
      teste: null,
    },
  },
  porta_corta_fogo: {
    usaSeloInmetro: false,
    labelSubtipo: "Classe de Resistência (NBR 11742)",
    sempreUsaCapacidade: true,
    labelCapacidadePadrao: "Folha / Vão Nominal",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "P-30 (Resistência 30 min)",
        usaCapacidade: true,
        labelCapacidade: "Folha / Vão Nominal",
        capacidades: PCF_FOLHAS,
      },
      {
        nome: "P-60 (Resistência 60 min)",
        usaCapacidade: true,
        labelCapacidade: "Folha / Vão Nominal",
        capacidades: PCF_FOLHAS,
      },
      {
        nome: "P-90 (Resistência 90 min)",
        usaCapacidade: true,
        labelCapacidade: "Folha / Vão Nominal",
        capacidades: PCF_FOLHAS,
      },
      {
        nome: "P-120 (Resistência 120 min)",
        usaCapacidade: true,
        labelCapacidade: "Folha / Vão Nominal",
        capacidades: PCF_FOLHAS,
      },
    ],
    datas: {
      inspecao: "Inspeção Visual (mensal)",
      recarga: "Manutenção Preventiva (semestral)",
      teste: null,
    },
  },
  spda: {
    usaSeloInmetro: false,
    labelSubtipo: "Subsistema / Método (NBR 5419)",
    sempreUsaCapacidade: true,
    labelCapacidadePadrao: "Nível de Proteção (NP)",
    usaCapacidadeExtintora: false,
    subtipos: [
      {
        nome: "Captação Franklin (Mastro)",
        usaCapacidade: true,
        labelCapacidade: "Nível de Proteção (NP)",
        capacidades: SPDA_NIVEIS,
      },
      {
        nome: "Gaiola de Faraday (Malha)",
        usaCapacidade: true,
        labelCapacidade: "Nível de Proteção (NP)",
        capacidades: SPDA_NIVEIS,
      },
      {
        nome: "Método Eletrogeométrico (Esfera Rolante)",
        usaCapacidade: true,
        labelCapacidade: "Nível de Proteção (NP)",
        capacidades: SPDA_NIVEIS,
      },
      {
        nome: "SPDA Estrutural (Armadura da Edificação)",
        usaCapacidade: true,
        labelCapacidade: "Nível de Proteção (NP)",
        capacidades: SPDA_NIVEIS,
      },
      {
        nome: "Subsistema de Aterramento / BEP",
        usaCapacidade: true,
        labelCapacidade: "Nível de Proteção (NP)",
        capacidades: SPDA_NIVEIS,
      },
      {
        nome: "Quadro de Proteção contra Surtos (DPS)",
        usaCapacidade: true,
        labelCapacidade: "Nível de Proteção (NP)",
        capacidades: SPDA_NIVEIS,
      },
    ],
    datas: {
      inspecao: "Inspeção Visual (semestral)",
      recarga: "Inspeção Periódica / Laudo (anual)",
      teste: null,
    },
  },
  outro: {
    usaSeloInmetro: false,
    labelSubtipo: "Subtipo / Descrição",
    sempreUsaCapacidade: false,
    labelCapacidadePadrao: "Especificação",
    usaCapacidadeExtintora: false,
    subtipos: [],
    datas: {
      inspecao: "Inspeção",
      recarga: "Manutenção",
      teste: null,
    },
  },
};

export function opcoesParaTipo(tipo: string): OpcoesTipoEquipamento {
  return OPCOES_POR_TIPO[tipo] ?? OPCOES_POR_TIPO.outro!;
}

export function especificacaoDoSubtipo(
  tipo: string,
  subtipo: string,
): EspecificacaoSubtipo | null {
  if (!subtipo) return null;
  return opcoesParaTipo(tipo).subtipos.find((s) => s.nome === subtipo) ?? null;
}

export function capacidadesExtintorasPara(
  tipo: string,
  subtipo: string,
  cargaNominal: string,
): string[] {
  const spec = especificacaoDoSubtipo(tipo, subtipo);
  if (!spec?.usaCapacidadeExtintora || !spec.capacidadesExtintorasPorCarga) {
    return [];
  }
  const exata = cargaNominal
    ? spec.capacidadesExtintorasPorCarga[cargaNominal]
    : undefined;
  if (exata && exata.length > 0) return exata;
  return Array.from(
    new Set(Object.values(spec.capacidadesExtintorasPorCarga).flat()),
  );
}
