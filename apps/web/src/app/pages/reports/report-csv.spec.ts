import { toCsv } from './report-csv';

describe('toCsv', () => {
  it('joins cells with commas and rows with CRLF', () => {
    expect(toCsv([['Course', 'Enrolled'], ['Algebra', 12]])).toBe('Course,Enrolled\r\nAlgebra,12');
  });

  it('quotes cells with commas, quotes or line breaks', () => {
    expect(toCsv([['Intro, part 1', 'Say "hi"', 'a\nb']])).toBe('"Intro, part 1","Say ""hi""","a\nb"');
  });

  it('defuses text a spreadsheet would run as a formula', () => {
    expect(toCsv([['=HYPERLINK("x")', '+1', '-2', '@SUM(A1)']])).toBe(
      `"'=HYPERLINK(""x"")",'+1,'-2,'@SUM(A1)`
    );
  });

  it('leaves negative numbers alone', () => {
    expect(toCsv([[-5]])).toBe('-5');
  });
});
