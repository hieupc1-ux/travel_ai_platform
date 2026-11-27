import { getSafeRedirect, isValidEmail, passwordProblem, passwordStrength } from '../src/lib/authForm';

let failed = 0;
function eq(name: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  got=${JSON.stringify(actual)} want=${JSON.stringify(expected)}`}`);
}

// Email
eq('email valid', isValidEmail('a@b.vn'), true);
eq('email no @', isValidEmail('abc.com'), false);
eq('email no tld', isValidEmail('a@b'), false);
eq('email with space', isValidEmail('a b@c.com'), false);

// Password policy
eq('pw too short', passwordProblem('abc123'), 'Mật khẩu cần tối thiểu 8 ký tự');
eq('pw letters only', passwordProblem('abcdefgh'), 'Mật khẩu cần có cả chữ cái và chữ số');
eq('pw digits only', passwordProblem('12345678'), 'Mật khẩu cần có cả chữ cái và chữ số');
eq('pw ok', passwordProblem('abcd1234'), null);
eq('strength empty', passwordStrength(''), 0);
eq('strength weak', passwordStrength('abc'), 1);
eq('strength strong', passwordStrength('Abcdef12!x'), 4);

// Open-redirect protection
eq('redirect relative ok', getSafeRedirect('/dashboard/plan'), '/dashboard/plan');
eq('redirect keeps query', getSafeRedirect('/dashboard/profile?tab=preferences'), '/dashboard/profile?tab=preferences');
eq('redirect null -> fallback', getSafeRedirect(null), '/dashboard');
eq('redirect absolute url blocked', getSafeRedirect('https://evil.com'), '/dashboard');
eq('redirect protocol-relative blocked', getSafeRedirect('//evil.com'), '/dashboard');
eq('redirect backslash blocked', getSafeRedirect('/\\evil.com'), '/dashboard');
eq('redirect javascript blocked', getSafeRedirect('javascript:alert(1)'), '/dashboard');
eq('redirect control chars blocked', getSafeRedirect('/a\nb'), '/dashboard');
eq('redirect loop to /login blocked', getSafeRedirect('/login'), '/dashboard');

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
