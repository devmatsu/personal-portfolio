// Each character is stored one code point up and only decoded when called, so the bundler can't fold the parts back
// into the plain address in the shipped JavaScript (ADR 0005).
const user = 'spesjhp/nbubhbxb';
const domain = 'hnbjm/dpn';
const decode = (text: string): string => String.fromCharCode(...Array.from(text, (char) => char.charCodeAt(0) - 1));
export const email = (): string => [user, domain].map(decode).join('@');
