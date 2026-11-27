import profileService from '../src/services/profile.service';

async function expectReject(name: string, fn: () => Promise<unknown>, status: number) {
  try {
    await fn();
    console.log(`FAIL  ${name}: accepted`);
    process.exitCode = 1;
  } catch (e: any) {
    const ok = e.status === status;
    console.log(`${ok ? 'PASS ' : 'FAIL '} ${name}: ${e.status} ${e.message}`);
    if (!ok) process.exitCode = 1;
  }
}

const U = '00000000-0000-0000-0000-000000000000';
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(8)]);

(async () => {
  await expectReject('bad travel_style', () => profileService.updatePreferences(U, { travel_style: 'HACK' }), 400);
  await expectReject('bad budget', () => profileService.updatePreferences(U, { preferred_budget: 'RICH' }), 400);
  await expectReject('bad transport', () => profileService.updatePreferences(U, { preferred_transport: 'ROCKET' }), 400);
  await expectReject('bad interest', () => profileService.updatePreferences(U, { interests: ['BEACH', 'FAKE'] }), 400);
  await expectReject('interests not array', () => profileService.updatePreferences(U, { interests: 'BEACH' }), 400);
  await expectReject('bad region', () => profileService.updatePreferences(U, { preferred_regions: ['MARS'] }), 400);
  await expectReject('duration 0', () => profileService.updatePreferences(U, { preferred_trip_duration: 0 }), 400);
  await expectReject('duration 1.5', () => profileService.updatePreferences(U, { preferred_trip_duration: 1.5 }), 400);
  await expectReject('duration 999', () => profileService.updatePreferences(U, { preferred_trip_duration: 999 }), 400);
  await expectReject('empty prefs', () => profileService.updatePreferences(U, {}), 400);
  await expectReject('blank name', () => profileService.updateProfile(U, { full_name: '   ' }), 400);
  await expectReject('bad phone', () => profileService.updateProfile(U, { phone: 'abc' }), 400);
  await expectReject('bio too long', () => profileService.updateProfile(U, { bio: 'x'.repeat(501) }), 400);
  await expectReject('bad avatar_url', () => profileService.updateProfile(U, { avatar_url: 'javascript:alert(1)' }), 400);
  await expectReject('avatar not buffer', () => profileService.uploadAvatar(U, {}), 415);
  await expectReject('avatar >2MB', () => profileService.uploadAvatar(U, Buffer.alloc(2 * 1024 * 1024 + 1)), 413);
  await expectReject('avatar fake image (text)', () => profileService.uploadAvatar(U, Buffer.from('<html>not an image</html>')), 400);
  void png; // a valid PNG would proceed to the database, which is not available here
  process.exit(process.exitCode ?? 0);
})();
