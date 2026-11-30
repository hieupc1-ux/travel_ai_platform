// Builds prisma/place-images.json from a reviewed place → Wikimedia Commons file mapping.
//  - reads license + author from Commons (extmetadata); rejects anything not freely licensed
//  - requests the 960px thumbnail (a standard Wikimedia size) and verifies each URL really serves an image
//  - with --apply, writes imageUrl / imageCredit to the matching Place rows (updates only, no inserts)
//  - with --save, downloads the thumbnails to scripts/.img-check/ for visual review
import fs from 'fs';
import path from 'path';
import prisma from '../src/prisma';

const UA = { 'User-Agent': 'AITravelGo-image-tool/1.0 (local dev)' };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Reviewed mapping: only places whose Vietnamese Wikipedia article is the place itself.
const MAP: Record<string, string> = {
  // Vũng Tàu
  'Bạch Dinh': 'White_Palace_Vung_Tau_from_Flycam.jpg',
  'Bạch Dinh (Villa Blanche)': 'White_Palace_Vung_Tau_from_Flycam.jpg',
  'Bãi Sau': 'Bãi_sau,_Vũng_Tàu,_02_2014.JPG',
  'Bãi Trước': 'Đường_ven_biển_Vũng_Tàu.jpg',
  'Hòn Bà': 'Vung_Tau_Hon_Ba.JPG',
  'Mũi Nghinh Phong': 'Mũi_Nghinh_Phong.JPG',
  'Ngọn Hải Đăng Vũng Tàu': 'Hải_đăng_Vũng_Tàu.JPG',
  'Thích Ca Phật Đài': 'Buddha_in_Vung_Tau.JPG',
  'Tượng Chúa Kitô Vua': 'Statue_of_Jesus_in_Vungtau.jpg',
  // Phan Thiết
  'Bãi Đá Ông Địa': 'Bãi_đá_ông_Địa_(40686).jpg',
  'Bàu Trắng': 'Bàu_Trắng_(28680306740).jpg',
  'Bàu Trắng (Bàu Sen)': 'Bàu_Trắng_(28680306740).jpg',
  'Đồi Cát Bay Mũi Né': 'Vietnam,_Mui_Ne_sand_dune.jpg',
  'Đồi Cát Bay (Đồi Cát Đỏ Mũi Né)': 'Vietnam,_Mui_Ne_sand_dune.jpg',
  'Hải Đăng Kê Gà': 'Hải_đăng_Kê_Gà_(nhìn_từ_xa).jpg',
  'Làng Chài Mũi Né': 'Mũi_Né_Fishing_Village.jpg',
  'Suối Tiên Mũi Né': 'Fairy_Stream_(Mui_Ne).jpg',
  'Tháp Po Sah Inu': 'Tháp_Po_Sah_Inu,_Phan_Thiết,_Bình_Thuận.JPG',
  'Tháp Po Sah Inư': 'Tháp_Po_Sah_Inu,_Phan_Thiết,_Bình_Thuận.JPG',
  'Trường Dục Thanh': 'Trường_Dục_Thanh.jpg',
  // Đà Lạt
  'Chùa Linh Phước (Chùa Ve Chai)': 'Linh_Phuoc_Pagoda_01.jpg',
  'Dinh III Bảo Đại': "Bao_Dai's_Summer_Palace_00.jpg",
  'Ga Đà Lạt': 'Da_Lat_train_station_37.jpg',
  'Hồ Xuân Hương': 'Xuan_Huong_Lake_08.jpg',
  'Khu du lịch Langbiang': 'Đỉnh_Langbiang.JPG',
  'Khu du lịch Thác Datanla': 'Thác_Datanla.jpg',
  'Quảng Trường Lâm Viên': 'Lâm_Viên_Đà_Lạt.JPG',
  'Thiền Viện Trúc Lâm': 'Zen_Monastery_Truc_Lam_Da_Lat.JPG',
  'Thung Lũng Tình Yêu': 'TLTY2.jpg',
};

const FREE = /^(CC[ -]BY|CC0|Public domain|PD|GFDL|Attribution)/i;

async function commonsInfo(files: string[]) {
  const out = new Map<string, { url: string; license: string; artist: string; page: string }>();
  for (let i = 0; i < files.length; i += 20) {
    const batch = files.slice(i, i + 20);
    const params = new URLSearchParams({
      action: 'query', format: 'json', origin: '*', prop: 'imageinfo', iiprop: 'url|extmetadata|mime',
      iiurlwidth: '960', titles: batch.map((f) => `File:${f.replace(/_/g, ' ')}`).join('|'),
    });
    let json: any;
    for (let a = 0; a < 6; a++) {
      const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, { headers: UA });
      if (res.status === 429) { await sleep(5000 * (a + 1)); continue; }
      json = await res.json();
      break;
    }
    for (const page of Object.values<any>(json?.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const meta = info.extmetadata ?? {};
      const strip = (s?: string) => (s ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      out.set(String(page.title).replace(/^File:/, '').replace(/ /g, '_'), {
        url: info.thumburl || info.url,
        license: strip(meta.LicenseShortName?.value),
        artist: strip(meta.Artist?.value),
        page: info.descriptionurl,
      });
    }
    await sleep(1500);
  }
  return out;
}

async function verify(url: string, save?: string) {
  for (let a = 0; a < 5; a++) {
    const res = await fetch(url, { headers: UA });
    if (res.status === 429) { await sleep(4000 * (a + 1)); continue; }
    const type = res.headers.get('content-type') ?? '';
    if (!res.ok || !type.startsWith('image/')) return { ok: false, detail: `${res.status} ${type}` };
    const buf = Buffer.from(await res.arrayBuffer());
    if (save) fs.writeFileSync(save, buf);
    return { ok: true, detail: `${res.status} ${type} ${Math.round(buf.length / 1024)}KB` };
  }
  return { ok: false, detail: 'rate limited' };
}

(async () => {
  const apply = process.argv.includes('--apply');
  const save = process.argv.includes('--save');
  if (save) fs.mkdirSync('scripts/.img-check', { recursive: true });

  const files = [...new Set(Object.values(MAP))];
  const info = await commonsInfo(files);

  const verified = new Map<string, { url: string; credit: string; ok: boolean }>();
  for (const f of files) {
    const i = info.get(f);
    if (!i) { console.log(`MISSING on Commons: ${f}`); continue; }
    if (!FREE.test(i.license)) { console.log(`REJECT license "${i.license}": ${f}`); continue; }
    const v = await verify(i.url, save ? path.join('scripts/.img-check', f.replace(/[^\w.-]/g, '_')) : undefined);
    const artist = i.artist.length > 50 ? `${i.artist.slice(0, 47)}...` : i.artist;
    const credit = `${artist || 'Wikimedia Commons'} · ${i.license}`;
    console.log(`${v.ok ? 'OK  ' : 'FAIL'} ${f} | ${i.license} | ${artist} | ${v.detail}`);
    verified.set(f, { url: i.url, credit, ok: v.ok });
    await sleep(1200);
  }

  const result: Record<string, { url: string; credit: string; source: string }> = {};
  for (const [place, file] of Object.entries(MAP)) {
    const v = verified.get(file);
    if (v?.ok) result[place] = { url: v.url, credit: v.credit, source: info.get(file)!.page };
  }
  fs.writeFileSync('prisma/place-images.json', JSON.stringify(result, null, 2));
  console.log(`\nVerified mappings: ${Object.keys(result).length}/${Object.keys(MAP).length}`);

  if (apply) {
    let rows = 0;
    for (const [name, v] of Object.entries(result)) {
      // Raw SQL so this works even if the generated Prisma Client has not been refreshed yet.
      const count = await prisma.$executeRaw`UPDATE "Place" SET image_url = ${v.url}, image_credit = ${v.credit} WHERE name = ${name}`;
      rows += count;
      if (count === 0) console.log(`No Place row named "${name}"`);
    }
    console.log(`Updated ${rows} Place rows.`);
  }
  await prisma.$disconnect();
})();
