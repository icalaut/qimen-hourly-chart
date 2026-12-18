const source = readFile('src/main.js');
const declaration = (name) => {
  const match = source.match(new RegExp(`^const ${name} = .*;$`, 'm'));
  if (!match) throw new Error(`Missing ${name}`);
  return match[0];
};
const palaces = source.slice(0, source.indexOf('const DOOR_ELEMENTS'));
const translations = source.slice(source.indexOf('const TRADITIONAL_TO_SIMPLIFIED'), source.indexOf('const LAYER_ENGINE_URL'));
const simplify = source.slice(source.indexOf('function simplify('), source.indexOf('function convertStaticInterface('));
const markerFunction = source.slice(source.indexOf('function getPalaceMarkers('), source.indexOf('function findNatalLifePalaceIndex('));
const createHarness = new Function(`
  ${palaces}
  ${translations}
  ${simplify}
  ${['STEM_TOMB_PALACES', 'DOOR_TOMB_PALACES', 'DOOR_TOMB_BRANCHES', 'PALACE_NAMES', 'VOID_BRANCH_PALACES'].map(declaration).join('\n')}
  const DAY_STEM_AUSPICIOUS_MARKERS = {}, CYCLE_BRANCHES = [];
  const getBaziDayPillar = () => '';
  const getVoidBranches = () => [];
  const getChartYima = () => ({});
  const window = {};
  ${markerFunction}
  return { PALACES, getPalaceMarkers, window };
`);
const { PALACES, getPalaceMarkers, window } = createHarness();
const cases = [
  ['休門', 4, '辰'], ['生門', 4, '辰'], ['死門', 4, '辰'],
  ['傷門', 2, '未'], ['杜門', 2, '未'], ['景門', 6, '戌'],
  ['驚門', 8, '丑'], ['開門', 8, '丑'],
];
let checks = 0;
function assert(condition, message) {
  checks++;
  if (!condition) throw new Error(message);
}
for (const type of ['命盘', '年盘', '月盘', '日盘', '时盘']) {
  for (const [door, tomb, branch] of cases) {
    for (let index = 0; index < PALACES.length; index++) {
      const doors = Array(PALACES.length).fill('');
      doors[index] = door;
      const markers = getPalaceMarkers({ 盤型: type, 天門: doors })[index];
      const found = markers.filter((marker) => marker.text === '門入墓');
      const expected = Number(PALACES[index].number) === tomb;
      assert(found.length === Number(expected), `${type} ${door} in ${PALACES[index].name}`);
      if (expected) {
        assert(found[0].title.includes(branch) && found[0].type.includes('door-tomb'),
          `${type} ${door} tomb detail`);
      }
    }
  }
}
const doors = Array(PALACES.length).fill('');
const stems = Array(PALACES.length).fill('');
doors[0] = '休門';
stems[0] = '辛';
window.Qimen = { detectPatterns: () => [{ 宮: '巽宮', 格: '門入墓' }] };
const combined = getPalaceMarkers({ 盤型: '时盘', 天門: doors, 天盤: stems })[0];
assert(combined.filter((marker) => marker.text === '門入墓').length === 1, 'duplicate marker suppressed');
assert(combined.some((marker) => marker.text === '天盤辛入墓'), 'stem tomb remains visible in marker data');
print(`${checks} door-tomb checks passed`);
