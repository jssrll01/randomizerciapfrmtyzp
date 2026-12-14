// Language-ready text. Add a dictionary to DICTS and call setLanguage to switch.
const en = {
  'home.title': 'Randomizer', 'home.subtitle': 'Fair picks, every time.',
  'picker.title': 'Pick', 'picker.subtitle': 'Choose a list and let chance decide.',
  'lists.title': 'Lists', 'lists.subtitle': 'Create, import and manage your lists.',
  'history.title': 'History', 'history.subtitle': 'Every pick, with simple stats.',
  'settings.title': 'Settings', 'settings.subtitle': 'Appearance, picking and your data.',
  'about.title': 'About', 'about.subtitle': 'How Randomizer works.'
};
const DICTS = { en };
let lang = 'en';
export function setLanguage(code) { if (DICTS[code]) lang = code; }
export function t(key, vars) {
  let s = (DICTS[lang] && DICTS[lang][key]) || en[key] || key;
  if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}
