// Which Indian script a text contains, for the advocate's "write names in English letters"
// banner. → [] for English letters only, else names such as ['Devanagari'].
const SCRIPTS = [
  ['Devanagari', /\p{Script=Devanagari}/u],
  ['Telugu', /\p{Script=Telugu}/u],
  ['Kannada', /\p{Script=Kannada}/u],
  ['Bengali', /\p{Script=Bengali}/u],
  ['Tamil', /\p{Script=Tamil}/u],
  ['Malayalam', /\p{Script=Malayalam}/u],
  ['Gujarati', /\p{Script=Gujarati}/u],
  ['Gurmukhi', /\p{Script=Gurmukhi}/u],
  ['Odia', /\p{Script=Oriya}/u],
  ['Arabic', /\p{Script=Arabic}/u],
  ['Ol Chiki', /\p{Script=Ol_Chiki}/u],
  ['Meetei Mayek', /\p{Script=Meetei_Mayek}/u],
];
export const indianScripts = (text) => SCRIPTS.filter(([, re]) => re.test(String(text ?? ''))).map(([name]) => name);
