import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';

interface Pattern {
  regexp: string;
  [field: string]: string | number;
}

const { problemMatcher } = JSON.parse(
  fs.readFileSync(new URL('../matchers.json', import.meta.url), 'utf8'),
) as { problemMatcher: { owner: string; pattern: Pattern[] }[] };

function match(line: string) {
  for (const { owner, pattern } of problemMatcher) {
    const { regexp, ...fields } = pattern[0];
    const groups = new RegExp(regexp).exec(line);
    if (groups) {
      return Object.fromEntries([
        ['owner', owner],
        ...Object.entries(fields).map(([name, i]) => [name, groups[Number(i)]]),
      ]);
    }
  }
  return undefined;
}

test('matches compiler errors', () => {
  const expected = {
    owner: 'blood',
    code: 'type_mismatch',
    message: 'expected `u64`, found `str` (app.greet)',
    file: 'src/main.blood',
    line: '4',
    column: '5',
  };
  const error =
    '[check] rejected type_mismatch: expected `u64`, found `str` (app.greet) at src/main.blood:4:5';
  assert.deepEqual(match(error), expected);
  assert.deepEqual(match(`${error} (expr 0)`), expected);
  assert.deepEqual(match(`refused app.greet: ${error} (expr 0)`), expected);
});

test('matches failed tests', () => {
  assert.deepEqual(
    match(
      '  fail cases=1: blood failure: assert failed in app:app.adds#030f9b92748d (main.blood:5)',
    ),
    {
      owner: 'blood-test',
      message: 'assert failed in app:app.adds#030f9b92748d',
      file: 'main.blood',
      line: '5',
    },
  );
});

test('ignores other output', () => {
  assert.equal(match(' --> main.blood:4:5'), undefined);
  assert.equal(match('error: 4 definition(s) refused'), undefined);
});
