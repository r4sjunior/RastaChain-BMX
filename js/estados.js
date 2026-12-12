// As 27 fases: 26 estados + Distrito Federal. Tudo que muda de um estado para o outro mora aqui.
//   pontos: 4 monumentos/referências → [modelo em monumentos.js, nome, lugar, base ('agua' | 'monte' | ''), argumentos]
//   mata:   tipos de árvore (props.js) · piso: desenho da pista · curva: traçado (b = dobra, seed, m = espelhado)
//   prato:  comida típica [nome, forma, cores] · gruta: [nome, lugar, rocha, brilho, enfeite] · som: faixa da playlist (musicas.js)

// paletas de terreno: [terra, terra escura, pista, pista clara, mato, mato escuro, rocha, rocha escura, capim cobrindo (0–1)]
const P = {
  amazonia: [0x6b4a30, 0x4a3524, 0xb98552, 0xcf9f6c, 0x3f6b30, 0x274a24, 0x7f7c6e, 0x57564c, 0.85],
  cerrado: [0xa5502a, 0x7c3a20, 0xd58b52, 0xe6a870, 0x8a8a42, 0x66682f, 0xa58b70, 0x78604c, 0.5],
  caatinga: [0xb98a5c, 0x94683f, 0xdcb27c, 0xebc894, 0x8f8a4e, 0x6e6a3a, 0xc08a5e, 0x935f3e, 0.25],
  litoral: [0xd9bd8c, 0xbd9a68, 0xe9d3a4, 0xf4e4bf, 0x6b8a3c, 0x4c6c30, 0xa89a86, 0x7c6f62, 0.45],
  dunas: [0xf0e6d2, 0xdccdb2, 0xe2c793, 0xeed9ad, 0x7f9048, 0x61733a, 0xcbbfa8, 0xa89a82, 0.08],
  jalapao: [0xd98a44, 0xb86c30, 0xeab06c, 0xf4c68a, 0xb39a44, 0x8a7a34, 0xb4683c, 0x864a2c, 0.35],
  serra: [0x5f5236, 0x443b28, 0xa98860, 0xc2a27a, 0x4f7c36, 0x345a2a, 0x8d8b84, 0x62615c, 0.95],
  pampa: [0x7a5f3c, 0x59452c, 0xb9925f, 0xcfae7c, 0x7f9a44, 0x5e7a34, 0x8f877a, 0x67615a, 0.95],
  minas: [0x9a4a2c, 0x6f3320, 0xc98a5c, 0xdaa47a, 0x5c8038, 0x3e5c2a, 0x8a8078, 0x5f5852, 0.7],
  pantanal: [0x7d6038, 0x5a4428, 0xc09a62, 0xd6b480, 0x6f9040, 0x4d6e30, 0x9a8f7c, 0x70675a, 0.85],
};
const A = { mar: 0x1f9fae, verde: 0x2f8f7c, rio: 0x6e6a44, negro: 0x2a2a22, azul: 0x1560c0, lagoa: 0x2c6468, turquesa: 0x38c8c8 }; // águas

export const REGIOES = { N: 'Norte', NE: 'Nordeste', CO: 'Centro-Oeste', SE: 'Sudeste', S: 'Sul', BSB: 'Capital do Brasil' };

export const ESTADOS = [
  // ---------------- NORTE ----------------
  { uf: 'AC', cod: 12, nome: 'Acre', art: 'ao', reg: 'N', lema: 'Terra dos seringueiros e dos geoglifos', pal: P.amazonia, piso: 'terra', agua: A.rio, mata: ['castanheira', 'castanheira', 'arvore', 'palmeira'], nivel: 2, curva: { b: 0.352, seed: 312 }, som: 10,
    pontos: [['passarela', 'Passarela Joaquim Macedo', 'Rio Branco', 'agua'], ['seringueira', 'Seringal de Chico Mendes', 'Xapuri'], ['geoglifo', 'Geoglifos do Acre', 'Vale do Acre'], ['palacio', 'Palácio Rio Branco', 'Rio Branco', '', [0xf2efe6, 0xe9e4d4]]],
    prato: ['Baixaria', 'prato', [0xe8c860, 0x7a3a20, 0x5aa03c]], gruta: ['TOCA DA ONÇA', 'Serra do Divisor', 0x8a7f6a, 0x6aa030, 'raiz'] },
  { uf: 'AP', cod: 16, nome: 'Amapá', art: 'ao', reg: 'N', lema: 'O meio do mundo, na linha do Equador', pal: P.amazonia, piso: 'terra', agua: A.rio, mata: ['castanheira', 'acai', 'acai', 'arvore'], nivel: 2, curva: { b: 0.368, seed: 16, m: 1 }, som: 19,
    pontos: [['forte', 'Fortaleza de São José', 'Macapá', '', [0xb59a7c]], ['marcoZero', 'Marco Zero do Equador', 'Macapá'], ['tambores', 'Marabaixo', 'Comunidades quilombolas', '', [0xe0262b, 0xf4f0e4]], ['barco', 'Orla do Rio Amazonas', 'Macapá', 'agua']],
    prato: ['Camarão no bafo', 'prato', [0xe86a3c, 0xf09a60, 0x5aa03c]], gruta: ['GRUTA DA CABA', 'Mazagão', 0x8f7a62, 0xe06a20, 'urna'] },
  { uf: 'AM', cod: 13, nome: 'Amazonas', art: 'ao', reg: 'N', lema: 'Floresta, rio e boi-bumbá', pal: P.amazonia, piso: 'terra', agua: A.negro, mata: ['castanheira', 'castanheira', 'arvore', 'acai'], nivel: 2, curva: { b: 0.388, seed: 13 }, som: 18,
    pontos: [['teatroAmazonas', 'Teatro Amazonas', 'Manaus'], ['boisParintins', 'Garantido e Caprichoso', 'Parintins'], ['vitoriaRegia', 'Vitórias-régias', 'Rio Negro', 'agua'], ['barco', 'Encontro das Águas', 'Manaus', 'agua']],
    prato: ['Tambaqui na brasa', 'peixe', [0x7a5230, 0xc98a4c, 0x5aa03c]], gruta: ['CAVERNA DO MAROAGA', 'Presidente Figueiredo', 0x9a7f5c, 0x3aa060, 'raiz'] },
  { uf: 'PA', cod: 15, nome: 'Pará', art: 'ao', reg: 'N', lema: 'Círio, carimbó e Ver-o-Peso', pal: P.amazonia, piso: 'pedra', agua: A.verde, mata: ['acai', 'acai', 'castanheira', 'mangueira'], nivel: 3, curva: { b: 0.348, seed: 15, m: 1 }, som: 9,
    pontos: [['verOPeso', 'Mercado Ver-o-Peso', 'Belém'], ['igreja', 'Basílica de Nazaré · Círio', 'Belém', '', [0xf0e6cc, 0xb0533a, 'reta']], ['bufalo', 'Búfalos do Marajó', 'Ilha do Marajó'], ['tambores', 'Carimbó', 'Marapanim', '', [0xffc61a, 0xe0262b]]],
    prato: ['Açaí', 'cuia', [0x4a2a1c, 0x3a1030, 0xf0e8d0]], gruta: ['GRUTAS DE MONTE ALEGRE', 'Monte Alegre', 0xb08a5c, 0xe07a2a, 'pintura'] },
  { uf: 'RO', cod: 11, nome: 'Rondônia', art: 'a', reg: 'N', lema: 'Nos trilhos da Madeira-Mamoré', pal: P.amazonia, piso: 'madeira', agua: A.rio, mata: ['castanheira', 'arvore', 'arvore', 'palmeira'], nivel: 2, curva: { b: 0.356, seed: 611 }, som: 16,
    pontos: [['locomotiva', 'Estrada de Ferro Madeira-Mamoré', 'Porto Velho', '', [0x1c1c20, 0xa8301e]], ['tresCaixas', "Três Caixas d'Água", 'Porto Velho'], ['forte', 'Real Forte Príncipe da Beira', 'Costa Marques', '', [0x8a5a40]], ['barco', 'Rio Madeira', 'Porto Velho', 'agua']],
    prato: ['Caldeirada de tambaqui', 'panela', [0x6a3a24, 0xe0a040, 0x5aa03c]], gruta: ['PALEOTOCA DA PREGUIÇA-GIGANTE', 'Ponta do Abunã', 0x8f6a4a, 0xd05a20, 'raiz'] },
  { uf: 'RR', cod: 14, nome: 'Roraima', art: 'a', reg: 'N', lema: 'O mundo perdido no topo do Brasil', pal: P.cerrado, piso: 'terra', agua: A.lagoa, mata: ['buriti', 'buriti', 'torta', 'arvore'], nivel: 3, curva: { b: 0.308, seed: 214, m: 1 }, som: 8,
    pontos: [['tepui', 'Monte Roraima', 'Uiramutã'], ['garimpeiro', 'Monumento ao Garimpeiro', 'Boa Vista'], ['pedraPintada', 'Pedra Pintada', 'Pacaraima', '', [0xa8a29a, 0xa83a24]], ['maloca', 'Maloca indígena', 'Raposa Serra do Sol']],
    prato: ['Damorida', 'panela', [0x3a2a22, 0xc8582c, 0x5aa03c]], gruta: ['VALE DOS CRISTAIS', 'Monte Roraima', 0x9a8f94, 0xd86ac0, 'cristal'] },
  { uf: 'TO', cod: 17, nome: 'Tocantins', art: 'ao', reg: 'N', lema: 'Dunas, fervedouros e capim dourado', pal: P.jalapao, piso: 'areia', agua: A.turquesa, relevo: 'dunas', mata: ['buriti', 'torta', 'torta', 'palmeira'], nivel: 3, curva: { b: 0.448, seed: 217 }, som: 17,
    pontos: [['capimDourado', 'Capim dourado', 'Mumbuca, Jalapão'], ['fervedouro', 'Fervedouros do Jalapão', 'Mateiros', 'agua'], ['dunaLaranja', 'Dunas do Jalapão', 'Mateiros'], ['cachoeira', 'Cachoeira da Velha', 'Jalapão', '', [2, 0xa8683c, 4]]],
    prato: ['Chambari', 'panela', [0x5a3626, 0xa8562c, 0x5aa03c]], gruta: ['CÂNION SUSSUAPARA', 'Ponte Alta do Tocantins', 0xb0683c, 0x5aa040, 'raiz'] },

  // ---------------- NORDESTE ----------------
  { uf: 'AL', cod: 27, nome: 'Alagoas', art: 'a', reg: 'NE', lema: 'O Caribe brasileiro', pal: P.litoral, piso: 'areia', agua: A.turquesa, mata: ['coqueiro', 'coqueiro', 'coqueiro', 'arvore'], nivel: 1, curva: { b: 0.368, seed: 27 }, som: 12,
    pontos: [['jangada', 'Piscinas naturais', 'Maragogi', 'agua', [0xe0262b]], ['chapeuGuerreiro', 'Guerreiro alagoano', 'Maceió'], ['farol', 'Farol da Ponta Verde', 'Maceió', 'agua', [0xf4f0e4, 0xd8302a]], ['casario', 'Centro histórico', 'Penedo', '', [[0xf2c14e, 0x6fb1c9, 0xe98a6c, 0xf3ead4]]]],
    prato: ['Sururu ao coco', 'cuia', [0x5a3a20, 0xf0e0b8, 0x2a2a34]], gruta: ['GRUTA DO TALHADO', 'Cânions do São Francisco', 0xc07a4c, 0x2aa0a0, 'agua'] },
  { uf: 'BA', cod: 29, nome: 'Bahia', art: 'à', reg: 'NE', lema: 'Axé, dendê e berimbau', pal: P.litoral, piso: 'pedra', agua: A.mar, mata: ['coqueiro', 'coqueiro', 'arvore', 'mandacaru'], nivel: 3, curva: { b: 0.388, seed: 29, m: 1 }, som: 18,
    pontos: [['elevadorLacerda', 'Elevador Lacerda', 'Salvador'], ['casario', 'Pelourinho', 'Salvador', '', [[0x4fb0c6, 0xf2b33d, 0xe4615a, 0x7bbf6a, 0xd98cc0]]], ['farol', 'Farol da Barra', 'Salvador', 'agua', [0xf4f0e4, 0x20242c]], ['capoeira', 'Berimbau e capoeira', 'Recôncavo'], ['trio', 'Trio elétrico', 'Carnaval de Salvador']],
    prato: ['Acarajé', 'bola', [0xb0602a, 0xe8a040, 0xe86a4c]], gruta: ['POÇO ENCANTADO', 'Chapada Diamantina', 0x9a8a74, 0x2a70ff, 'agua'] },
  { uf: 'CE', cod: 23, nome: 'Ceará', art: 'ao', reg: 'NE', lema: 'Jangada, forró e vento bom', pal: P.dunas, piso: 'areia', agua: A.mar, relevo: 'dunas', mata: ['coqueiro', 'coqueiro', 'mandacaru', 'carnauba'], nivel: 2, curva: { b: 0.374, seed: 123 }, som: 4,
    pontos: [['pedraFurada', 'Pedra Furada', 'Jericoacoara', 'agua', [0xb07a4e]], ['padreCicero', 'Padre Cícero', 'Juazeiro do Norte', 'monte'], ['jangada', 'Jangadas', 'Canoa Quebrada', 'agua', [0xf4f0e4]], ['sanfona', 'Forró pé de serra', 'Sertão do Cariri']],
    prato: ['Baião de dois', 'panela', [0x4a3426, 0xf0e4c4, 0x8a3a24]], gruta: ['GRUTA DE UBAJARA', 'Ubajara', 0xb0a088, 0xe08a30, 'estalactite'] },
  { uf: 'MA', cod: 21, nome: 'Maranhão', art: 'ao', reg: 'NE', lema: 'Lençóis, bumba meu boi e a capital do reggae', pal: P.dunas, piso: 'areia', agua: A.turquesa, relevo: 'dunas', mata: ['palmeira', 'buriti', 'coqueiro'], nivel: 2, curva: { b: 0.418, seed: 21, m: 1 }, som: 1,
    pontos: [['radiola', 'Radiola de reggae', 'São Luís, capital nacional do reggae'], ['lagoaLencois', 'Lençóis Maranhenses', 'Barreirinhas', 'agua'], ['boi', 'Bumba meu boi', 'São Luís', '', [0x1a1418, 0xe0262b]], ['casario', 'Casarões de azulejo', 'São Luís', '', [[0xe8f0f4, 0xdbe8f0, 0xf4efe0], 'azulejo']]],
    prato: ['Arroz de cuxá', 'prato', [0xf4ecd8, 0x4a7030, 0xe86a3c]], gruta: ['CÂNION DA PEDRA CAÍDA', 'Chapada das Mesas', 0xb06a44, 0x40a060, 'agua'] },
  { uf: 'PB', cod: 25, nome: 'Paraíba', art: 'à', reg: 'NE', lema: 'Onde o sol nasce primeiro', pal: P.caatinga, piso: 'terra', agua: A.mar, festa: 1, mata: ['mandacaru', 'mandacaru', 'seca', 'coqueiro'], nivel: 3, curva: { b: 0.348, seed: 25 }, som: 11,
    pontos: [['saoJoao', 'Maior São João do Mundo', 'Campina Grande'], ['dino', 'Vale dos Dinossauros', 'Sousa'], ['farolCaboBranco', 'Farol do Cabo Branco', 'João Pessoa', 'monte'], ['pedraPintada', 'Pedra do Ingá', 'Ingá', '', [0x8a7462, 0xd8c4a4]], ['paiMateus', 'Lajedo de Pai Mateus', 'Cabaceiras']],
    prato: ['Rubacão', 'panela', [0x4a3426, 0xc87a50, 0xf0e4c4]], gruta: ['PEDRA DA BOCA', 'Araruna', 0xb08660, 0xe06a30, 'pintura'] },
  { uf: 'PE', cod: 26, nome: 'Pernambuco', art: 'a', reg: 'NE', lema: 'Frevo, maracatu e mangue', pal: P.litoral, piso: 'pedra', agua: A.mar, festa: 1, mata: ['coqueiro', 'coqueiro', 'arvore', 'mandacaru'], nivel: 4, curva: { b: 0.446, seed: 626, m: 1 }, som: 2,
    pontos: [['sombrinhas', 'Frevo', 'Recife'], ['galo', 'Galo da Madrugada', 'Recife'], ['bonecos', 'Bonecos gigantes', 'Olinda'], ['doisIrmaos', 'Morro Dois Irmãos', 'Fernando de Noronha', 'agua'], ['caranguejo', 'Manguebeat', 'Recife', '', [0xd0502c]]],
    prato: ['Bolo de rolo', 'rolo', [0xe8c890, 0xa83028, 0xf4e0b8]], gruta: ['VALE DO CATIMBAU', 'Buíque', 0xc08050, 0xf08a30, 'pintura'] },
  { uf: 'PI', cod: 22, nome: 'Piauí', art: 'ao', reg: 'NE', lema: 'Berço do homem americano', pal: P.caatinga, piso: 'terra', agua: A.verde, mata: ['mandacaru', 'seca', 'carnauba', 'carnauba'], nivel: 3, curva: { b: 0.362, seed: 522 }, som: 14,
    pontos: [['pedraFurada', 'Pedra Furada', 'Serra da Capivara', '', [0xc4683c]], ['pedraPintada', 'Pinturas rupestres', 'Serra da Capivara', '', [0xc89468, 0x9a2c1c]], ['ponteEstaiada', 'Ponte Estaiada', 'Teresina', 'agua', [0xf0eee6, 'mirante']], ['barco', 'Delta do Parnaíba', 'Parnaíba', 'agua']],
    prato: ['Cajuína', 'garrafa', [0xe8b040, 0xf4d890, 0x3a6a30]], gruta: ['TOCA DO BOQUEIRÃO', 'Serra da Capivara', 0xc07a50, 0xe0581c, 'pintura'] },
  { uf: 'RN', cod: 24, nome: 'Rio Grande do Norte', art: 'ao', reg: 'NE', lema: 'Com emoção ou sem emoção?', pal: P.dunas, piso: 'areia', agua: A.mar, relevo: 'dunas', mata: ['coqueiro', 'coqueiro', 'mandacaru'], nivel: 3, curva: { b: 0.378, seed: 24, m: 1 }, som: 20,
    pontos: [['dromedario', 'Dunas de Genipabu', 'Extremoz'], ['morroCareca', 'Morro do Careca', 'Natal'], ['forte', 'Forte dos Reis Magos', 'Natal', 'agua', [0xf0ebdc]], ['cajueiro', 'Maior cajueiro do mundo', 'Pirangi do Norte'], ['buggy', 'Passeio de buggy', 'Genipabu']],
    prato: ['Ginga com tapioca', 'prato', [0xf8f4ea, 0xc89048, 0xd8b070]], gruta: ['CASA DE PEDRA', 'Martins', 0xc0b49c, 0xe0a040, 'estalactite'] },
  { uf: 'SE', cod: 28, nome: 'Sergipe', art: 'a', reg: 'NE', lema: 'Pequeno no mapa, gigante no São Francisco', pal: P.litoral, piso: 'calcada', agua: A.verde, festa: 1, mata: ['coqueiro', 'coqueiro', 'mandacaru', 'arvore'], nivel: 1, curva: { b: 0.394, seed: 128 }, som: 15,
    pontos: [['arcosAtalaia', 'Arcos da Orla de Atalaia', 'Aracaju'], ['caranguejo', 'Passarela do Caranguejo', 'Aracaju', '', [0xb8402c]], ['canion', 'Cânion do Xingó', 'Canindé de São Francisco', 'agua'], ['igreja', 'Praça São Francisco', 'São Cristóvão', '', [0xf4f0e2, 0x8a6a44, 'reta']]],
    prato: ['Amendoim cozido', 'cuia', [0x8a6a44, 0xb07a50, 0xc8986c]], gruta: ['CÂNION DO XINGÓ', 'Canindé de São Francisco', 0xc88a58, 0x2a9a8a, 'agua'] },

  // ---------------- CENTRO-OESTE ----------------
  { uf: 'DF', cod: 53, nome: 'Distrito Federal', art: 'ao', reg: 'CO', lema: 'As curvas de Niemeyer', pal: P.cerrado, piso: 'asfalto', agua: A.lagoa, mata: ['ipe', 'ipe', 'torta', 'torta'], nivel: 3, curva: { b: 0.444, seed: 153 }, som: 5,
    pontos: [['catedral', 'Catedral Metropolitana', 'Brasília'], ['congresso', 'Congresso Nacional', 'Brasília'], ['ponteJK', 'Ponte JK', 'Lago Paranoá', 'agua'], ['torreTV', 'Torre de TV', 'Brasília']],
    prato: ['Pastel da rodoviária', 'pastel', [0xe0a850, 0xf0c470, 0xc88a3c]], gruta: ['GRUTA RIO DO SAL', 'Brazlândia', 0xc8b8a0, 0xe0b040, 'estalactite'] },
  { uf: 'GO', cod: 52, nome: 'Goiás', art: 'a', reg: 'CO', lema: 'Cavalhadas, pequi e chapada', pal: P.cerrado, piso: 'pedra', agua: A.verde, mata: ['torta', 'torta', 'ipe', 'buriti'], nivel: 3, curva: { b: 0.358, seed: 52, m: 1 }, som: 16,
    pontos: [['mascarado', 'Cavalhadas', 'Pirenópolis'], ['cachoeira', 'Chapada dos Veadeiros', 'Alto Paraíso', '', [2, 0x8a7a6c, 5]], ['tresRacas', 'Monumento às Três Raças', 'Goiânia'], ['casario', 'Casa de Cora Coralina', 'Cidade de Goiás', '', [[0xf6f2e8, 0xf4eee0, 0xf8f4ea], 'colonial']], ['pequi', 'Pequi', 'Cerrado goiano']],
    prato: ['Empadão goiano', 'bolo', [0xe0a850, 0xc8883c, 0xf0d090]], gruta: ['TERRA RONCA', 'São Domingos', 0xb8a488, 0xe08030, 'estalactite'] },
  { uf: 'MT', cod: 51, nome: 'Mato Grosso', art: 'ao', reg: 'CO', lema: 'Onde o Pantanal encontra a Chapada', pal: P.cerrado, piso: 'terra', agua: A.lagoa, mata: ['torta', 'ipe', 'buriti', 'arvore'], nivel: 4, curva: { b: 0.442, seed: 351 }, som: 13,
    pontos: [['cachoeira', 'Véu de Noiva', 'Chapada dos Guimarães', '', [1, 0xb8623c, 7]], ['tuiuiu', 'Tuiuiú', 'Pantanal', 'agua'], ['violaCocho', 'Viola de cocho e siriri', 'Cuiabá'], ['jacare', 'Transpantaneira', 'Poconé', 'agua']],
    prato: ['Bolo de arroz cuiabano', 'bola', [0xe0b060, 0xf0cc88, 0xc88a3c]], gruta: ['CAVERNA AROE JARI', 'Chapada dos Guimarães', 0xb87850, 0x2a80d0, 'agua'] },
  { uf: 'MS', cod: 50, nome: 'Mato Grosso do Sul', art: 'ao', reg: 'CO', lema: 'Águas de Bonito e bichos do Pantanal', pal: P.pantanal, piso: 'terra', agua: A.azul, mata: ['ipeRoxo', 'arvore', 'buriti', 'torta'], nivel: 3, curva: { b: 0.328, seed: 50, m: 1 }, som: 7,
    pontos: [['lagoAzul', 'Gruta do Lago Azul', 'Bonito', 'agua'], ['arara', 'Arara-azul', 'Pantanal'], ['onca', 'Onça-pintada', 'Pantanal'], ['locomotiva', 'Trem do Pantanal', 'Campo Grande a Corumbá', '', [0x1f5c3a, 0xffc61a]]],
    prato: ['Sopa paraguaia', 'bolo', [0xf0c860, 0xd89a3c, 0xf8e4a0]], gruta: ['GRUTA DO LAGO AZUL', 'Bonito', 0xa8a090, 0x1a60ff, 'agua'] },

  // ---------------- SUDESTE ----------------
  { uf: 'ES', cod: 32, nome: 'Espírito Santo', art: 'ao', reg: 'SE', lema: 'Da Pedra Azul ao mar', pal: P.serra, piso: 'asfalto', agua: A.mar, mata: ['arvore', 'arvore', 'coqueiro', 'cafe'], nivel: 3, curva: { b: 0.316, seed: 432 }, som: 12,
    pontos: [['convento', 'Convento da Penha', 'Vila Velha', 'monte'], ['ponteConcreto', 'Terceira Ponte', 'Vitória', 'agua'], ['pedraAzul', 'Pedra Azul', 'Domingos Martins'], ['panela', 'Panela de barro de Goiabeiras', 'Vitória']],
    prato: ['Moqueca capixaba', 'panela', [0x1e1a1a, 0xe8742c, 0x5aa03c]], gruta: ['GRUTA DO LIMOEIRO', 'Castelo', 0xb4aa98, 0xe0a050, 'estalactite'] },
  { uf: 'MG', cod: 31, nome: 'Minas Gerais', art: 'a', reg: 'SE', lema: 'Trem bão, uai', pal: P.minas, piso: 'pedra', agua: A.lagoa, mata: ['arvore', 'ipe', 'cafe', 'torta'], nivel: 3, curva: { b: 0.428, seed: 31, m: 1 }, som: 6,
    pontos: [['igreja', 'Igreja de São Francisco', 'Ouro Preto', '', [0xf6f0e2, 0xc89a4c, 'redonda']], ['pampulha', 'Igrejinha da Pampulha', 'Belo Horizonte', 'agua'], ['locomotiva', 'Maria Fumaça', 'São João del-Rei a Tiradentes', '', [0x1a1a1e, 0xb8302a]], ['profetas', 'Profetas de Aleijadinho', 'Congonhas']],
    prato: ['Pão de queijo', 'bola', [0xe8c070, 0xf4dca0, 0xd8a850]], gruta: ['GRUTA DE MAQUINÉ', 'Cordisburgo', 0xd0c0a4, 0xe8b860, 'estalactite'] },
  { uf: 'RJ', cod: 33, nome: 'Rio de Janeiro', art: 'ao', reg: 'SE', lema: 'Cidade Maravilhosa, continua lindo', pal: P.serra, piso: 'calcadao', agua: A.mar, mata: ['arvore', 'imperial', 'imperial', 'coqueiro'], nivel: 4, curva: { b: 0.436, seed: 633 }, som: 3,
    pontos: [['cristo', 'Cristo Redentor', 'Corcovado', 'monte'], ['paoDeAcucar', 'Pão de Açúcar e Bondinho', 'Urca', 'agua'], ['arcosLapa', 'Arcos da Lapa e bonde', 'Lapa'], ['favela', 'Morro de casas coloridas', 'Santa Marta', 'monte'], ['maracana', 'Maracanã', 'Rio de Janeiro']],
    prato: ['Mate com biscoito de polvilho', 'copo', [0xc88a3c, 0xf4e8c8, 0xe8c870]], gruta: ['GRUTA PAULO E VIRGÍNIA', 'Floresta da Tijuca', 0x8f8a80, 0x40a050, 'raiz'] },
  { uf: 'SP', cod: 35, nome: 'São Paulo', art: 'a', reg: 'SE', lema: 'A cidade que não dorme', pal: P.serra, piso: 'asfalto', agua: A.lagoa, mata: ['arvore', 'cafe', 'ipe', 'imperial'], nivel: 5, curva: { b: 0.46, seed: 735, m: 1 }, som: 5,
    pontos: [['masp', 'MASP e Avenida Paulista', 'São Paulo'], ['ponteEstaiada', 'Ponte Estaiada', 'São Paulo', 'agua', [0xd8d4c8, 'x']], ['predios', 'Farol Santander e centro', 'São Paulo'], ['bandeiras', 'Monumento às Bandeiras', 'Ibirapuera'], ['grafite', 'Beco do Batman', 'Vila Madalena']],
    prato: ['Pastel de feira', 'pastel', [0xe8b458, 0xf4cc7c, 0xd09040]], gruta: ['CAVERNA DO DIABO', 'Eldorado', 0xc0b094, 0xe04a20, 'estalactite'] },

  // ---------------- SUL ----------------
  { uf: 'PR', cod: 41, nome: 'Paraná', art: 'ao', reg: 'S', lema: 'Cataratas, araucárias e capivaras', pal: P.serra, piso: 'asfalto', agua: A.verde, mata: ['araucaria', 'araucaria', 'araucaria', 'arvore'], nivel: 4, curva: { b: 0.432, seed: 541 }, som: 10,
    pontos: [['cachoeira', 'Cataratas do Iguaçu', 'Foz do Iguaçu', '', [7, 0x5c4a3a, 4.2]], ['estufa', 'Jardim Botânico', 'Curitiba'], ['olho', 'Museu Oscar Niemeyer', 'Curitiba', 'agua'], ['capivara', 'Capivaras do Parque Barigui', 'Curitiba']],
    prato: ['Barreado', 'panela', [0x6a3a28, 0x8a3a20, 0xf0d890]], gruta: ['GRUTA DE BACAETAVA', 'Colombo', 0xb8b0a0, 0xd0a050, 'estalactite'] },
  { uf: 'SC', cod: 42, nome: 'Santa Catarina', art: 'a', reg: 'S', lema: 'Serra, surfe e Oktoberfest', pal: P.serra, piso: 'asfalto', agua: A.mar, mata: ['araucaria', 'araucaria', 'arvore', 'coqueiro'], nivel: 4, curva: { b: 0.412, seed: 542, m: 1 }, som: 17,
    pontos: [['hercilioLuz', 'Ponte Hercílio Luz', 'Florianópolis', 'agua'], ['enxaimel', 'Vila Germânica · Oktoberfest', 'Blumenau'], ['surfe', 'Praia da Joaquina', 'Florianópolis', 'agua'], ['farol', 'Farol de Santa Marta', 'Laguna', 'monte', [0xf4f0e4, 0xd8302a]]],
    prato: ['Cuca', 'bolo', [0xe8c890, 0xb06a80, 0xf4e4c0]], gruta: ['GRUTAS DE BOTUVERÁ', 'Botuverá', 0xd4c8b0, 0xe8c070, 'estalactite'] },
  { uf: 'RS', cod: 43, nome: 'Rio Grande do Sul', art: 'ao', reg: 'S', lema: 'Bah, tchê! Chimarrão na mão', pal: P.pampa, piso: 'pedra', agua: A.lagoa, mata: ['araucaria', 'arvore', 'parreira', 'parreira'], nivel: 4, curva: { b: 0.406, seed: 443 }, som: 19,
    pontos: [['missoes', 'Ruínas de São Miguel', 'São Miguel das Missões'], ['cuia', 'Chimarrão', 'Todo o Rio Grande'], ['lacador', 'O Laçador', 'Porto Alegre'], ['enxaimel', 'Serra Gaúcha', 'Gramado', '', ['hortensia']], ['canion', 'Cânion Itaimbezinho', 'Cambará do Sul', 'agua', ['verde']]],
    prato: ['Churrasco', 'espeto', [0x7a3420, 0xa84c2c, 0xc8c8cc]], gruta: ['PEDRA DO SEGREDO', 'Caçapava do Sul', 0xb07a58, 0xe06a30, 'raiz'] },
];

// mapa extra: a capital, fora da conta dos 27
export const BRASILIA = { uf: 'BSB', cod: 0, nome: 'Brasília', art: 'a', reg: 'BSB', lema: 'O avião que pousou no cerrado', pal: P.cerrado, piso: 'asfalto', agua: A.lagoa, mata: ['ipe', 'ipeRoxo', 'torta', 'imperial'], nivel: 4, curva: { b: 0.398, seed: 1860, m: 1 }, som: 11,
  pontos: [['congresso', 'Congresso Nacional', 'Praça dos Três Poderes'], ['alvorada', 'Palácio da Alvorada', 'Beira do Paranoá', 'agua'], ['candangos', 'Os Candangos', 'Praça dos Três Poderes'], ['museuNacional', 'Museu Nacional', 'Esplanada dos Ministérios'], ['memorialJK', 'Memorial JK', 'Eixo Monumental']],
  prato: ['Fatia de pizza', 'pizza', [0xe0a850, 0xffd860, 0xc83a28]], gruta: ['BURACO DO TATU', 'Eixão, Plano Piloto', 0xa8a49c, 0x2a60ff, ''] };
export const FASES = ESTADOS.flatMap((e) => (e.uf === 'DF' ? [e, BRASILIA] : [e]));
export const porUF = (uf) => FASES.find((e) => e.uf === uf) || null;
