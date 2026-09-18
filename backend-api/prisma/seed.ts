import { PlaceCategory, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const places = [
  // Vũng Tàu
  { name: 'Bãi Sau', description: 'Bãi biển nổi tiếng với bờ cát dài và bình minh đẹp.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.3340, lng: 107.0844, address: 'Thùy Vân, Phường Thắng Tam, Vũng Tàu', city: 'Vũng Tàu', tags: ['bien', 'binh-minh', 'tam-bien'] },
  { name: 'Ngọn Hải Đăng Vũng Tàu', description: 'Điểm ngắm toàn cảnh thành phố và biển trên núi Nhỏ.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.3277, lng: 107.0798, address: 'Núi Nhỏ, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['check-in', 'view', 'hoang-hon'] },
  { name: 'Tượng Chúa Kitô Vua', description: 'Công trình biểu tượng trên núi Nhỏ với góc nhìn rộng.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.3262, lng: 107.0783, address: 'Núi Nhỏ, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['van-hoa', 'check-in', 'view'] },
  { name: 'Bạch Dinh', description: 'Dinh thự cổ mang giá trị lịch sử và kiến trúc.', category: PlaceCategory.ATTRACTION, priceRange: 20000, lat: 10.3433, lng: 107.0747, address: '10 Trần Phú, Phường 1, Vũng Tàu', city: 'Vũng Tàu', tags: ['lich-su', 'kien-truc', 'check-in'] },
  { name: 'Bánh Khọt Gốc Vú Sữa', description: 'Quán bánh khọt lâu đời nổi tiếng tại Vũng Tàu.', category: PlaceCategory.RESTAURANT, priceRange: 120000, lat: 10.3426, lng: 107.0856, address: '14 Nguyễn Trường Tộ, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['am-thuc-dia-phuong', 'hai-san', 'budget'] },
  { name: 'Chợ Xóm Lưới', description: 'Khu chợ hải sản tươi sống có thể mua và chế biến tại chỗ.', category: PlaceCategory.RESTAURANT, priceRange: 250000, lat: 10.3398, lng: 107.0818, address: 'Nguyễn Công Trứ, Phường 1, Vũng Tàu', city: 'Vũng Tàu', tags: ['hai-san', 'cho', 'am-thuc'] },
  { name: 'Lẩu Cá Đuối Hoàng Minh', description: 'Địa chỉ quen thuộc cho món lẩu cá đuối đậm vị.', category: PlaceCategory.RESTAURANT, priceRange: 220000, lat: 10.3450, lng: 107.0880, address: '44 Trương Công Định, Phường 3, Vũng Tàu', city: 'Vũng Tàu', tags: ['lau', 'hai-san', 'am-thuc-dia-phuong'] },
  { name: 'The Coffee House Vũng Tàu', description: 'Quán cà phê hiện đại phù hợp nghỉ chân và làm việc.', category: PlaceCategory.CAFE, priceRange: 70000, lat: 10.3449, lng: 107.0845, address: '93 Hoàng Hoa Thám, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['ca-phe', 'lam-viec', 'chill'] },
  { name: 'Lightroom Coffee Studio', description: 'Quán cà phê có không gian mở và góc nhìn thư giãn.', category: PlaceCategory.CAFE, priceRange: 90000, lat: 10.3496, lng: 107.0735, address: '2/23 Hải Đăng, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['ca-phe', 'view-bien', 'check-in'] },

  // Đà Lạt
  { name: 'Hồ Xuân Hương', description: 'Biểu tượng trung tâm thành phố, thích hợp tản bộ và đạp xe.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 11.9405, lng: 108.4420, address: 'Quanh hồ Xuân Hương, Đà Lạt', city: 'Đà Lạt', tags: ['ho', 'di-bo', 'binh-minh'] },
  { name: 'Chợ Đêm Đà Lạt', description: 'Khu chợ đêm nổi tiếng với đặc sản và đồ len.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 11.9403, lng: 108.4382, address: 'Nguyễn Thị Minh Khai, Phường 1, Đà Lạt', city: 'Đà Lạt', tags: ['cho-dem', 'an-vat', 'mua-sam'] },
  { name: 'Thung Lũng Tình Yêu', description: 'Khu thắng cảnh nhiều đồi thông, hồ nước và hoạt động ngoài trời.', category: PlaceCategory.ATTRACTION, priceRange: 250000, lat: 11.9978, lng: 108.4546, address: '5-7 Mai Anh Đào, Phường 8, Đà Lạt', city: 'Đà Lạt', tags: ['thien-nhien', 'check-in', 'gia-dinh'] },
  { name: 'Ga Đà Lạt', description: 'Nhà ga cổ mang kiến trúc Art Deco và nhiều góc chụp ảnh.', category: PlaceCategory.ATTRACTION, priceRange: 5000, lat: 11.9471, lng: 108.4598, address: 'Quang Trung, Phường 10, Đà Lạt', city: 'Đà Lạt', tags: ['kien-truc', 'lich-su', 'check-in'] },
  { name: 'Tiệm Cà Phê Túi Mơ To', description: 'Quán cà phê sân vườn với view đồi núi và không gian hoài niệm.', category: PlaceCategory.CAFE, priceRange: 85000, lat: 11.9558, lng: 108.4197, address: 'Hẻm 31 Sào Nam, Phường 11, Đà Lạt', city: 'Đà Lạt', tags: ['ca-phe', 'chill', 'view'] },
  { name: 'Still Cafe', description: 'Không gian cà phê tối giản, yên tĩnh và nhiều góc ảnh đẹp.', category: PlaceCategory.CAFE, priceRange: 75000, lat: 11.9416, lng: 108.4315, address: '59 Nguyễn Trãi, Phường 9, Đà Lạt', city: 'Đà Lạt', tags: ['ca-phe', 'toi-gian', 'check-in'] },
  { name: 'Lẩu Gà Lá É Tao Ngộ', description: 'Quán đặc sản nổi tiếng với lẩu gà lá é nóng hổi.', category: PlaceCategory.RESTAURANT, priceRange: 250000, lat: 11.9334, lng: 108.4451, address: '5 Đường 3/4, Phường 3, Đà Lạt', city: 'Đà Lạt', tags: ['lau', 'dac-san', 'bua-toi'] },
  { name: 'Bánh Căn Lệ', description: 'Quán bánh căn địa phương được yêu thích vào buổi sáng.', category: PlaceCategory.RESTAURANT, priceRange: 80000, lat: 11.9426, lng: 108.4336, address: '27/44 Yersin, Phường 10, Đà Lạt', city: 'Đà Lạt', tags: ['an-sang', 'am-thuc-dia-phuong', 'budget'] },

  // Phan Thiết
  { name: 'Đồi Cát Bay Mũi Né', description: 'Đồi cát nổi tiếng với địa hình thay đổi và trải nghiệm trượt cát.', category: PlaceCategory.ATTRACTION, priceRange: 10000, lat: 10.9467, lng: 108.2871, address: 'Huỳnh Tấn Phát, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['doi-cat', 'binh-minh', 'check-in'] },
  { name: 'Bàu Trắng', description: 'Hồ nước ngọt giữa đồi cát, nổi bật trên cung đường ven biển.', category: PlaceCategory.ATTRACTION, priceRange: 150000, lat: 11.0687, lng: 108.4243, address: 'Hòa Thắng, Bắc Bình, Bình Thuận', city: 'Phan Thiết', tags: ['thien-nhien', 'doi-cat', 'road-trip'] },
  { name: 'Suối Tiên Mũi Né', description: 'Dòng suối màu cam len qua các vách cát tự nhiên.', category: PlaceCategory.ATTRACTION, priceRange: 15000, lat: 10.9512, lng: 108.2691, address: 'Huỳnh Thúc Kháng, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['thien-nhien', 'di-bo', 'check-in'] },
  { name: 'Làng Chài Mũi Né', description: 'Làng chài ven biển nhộn nhịp với thuyền và hải sản tươi.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.9412, lng: 108.2948, address: 'Huỳnh Thúc Kháng, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['lang-chai', 'binh-minh', 'hai-san'] },
  { name: 'Tháp Po Sah Inu', description: 'Cụm tháp Chăm cổ mang giá trị lịch sử và văn hóa đặc sắc.', category: PlaceCategory.ATTRACTION, priceRange: 15000, lat: 10.9384, lng: 108.1196, address: 'Đồi Bà Nài, Phú Hài, Phan Thiết', city: 'Phan Thiết', tags: ['van-hoa-cham', 'lich-su', 'kien-truc'] },
  { name: 'Lẩu Thả Seahorse', description: 'Nhà hàng phục vụ món lẩu thả và hải sản địa phương.', category: PlaceCategory.RESTAURANT, priceRange: 350000, lat: 10.9538, lng: 108.2451, address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['hai-san', 'lau', 'dac-san'] },
  { name: 'Bánh Canh Chả Cá Bà Lý', description: 'Quán địa phương nổi tiếng với bánh canh chả cá.', category: PlaceCategory.RESTAURANT, priceRange: 80000, lat: 10.9302, lng: 108.1021, address: 'Trần Hưng Đạo, Phan Thiết', city: 'Phan Thiết', tags: ['am-thuc-dia-phuong', 'an-sang', 'budget'] },
  { name: 'The Happy Cafe', description: 'Quán cà phê thư giãn ở Mũi Né, phù hợp nghỉ chân sau khi đi biển.', category: PlaceCategory.CAFE, priceRange: 80000, lat: 10.9573, lng: 108.2384, address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['ca-phe', 'chill', 'lam-viec'] },
  { name: 'Santorini Coffee & Bakery', description: 'Quán cà phê và bánh phong cách ven biển, nhiều góc chụp ảnh.', category: PlaceCategory.CAFE, priceRange: 120000, lat: 10.9549, lng: 108.2424, address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['ca-phe', 'banh-ngot', 'check-in'] },
];

async function main() {
  let created = 0;
  let updated = 0;

  await prisma.$transaction(async (transaction) => {
    for (const place of places) {
      const existing = await transaction.place.findFirst({
        where: { name: place.name, city: place.city },
        select: { id: true },
      });

      if (existing) {
        await transaction.place.update({
          where: { id: existing.id },
          data: place,
        });
        updated += 1;
      } else {
        await transaction.place.create({ data: place });
        created += 1;
      }
    }
  });

  console.log(`Đã seed ${places.length} địa điểm (${created} mới, ${updated} cập nhật).`);
}

main()
  .catch((error) => {
    console.error('Lỗi khi seed dữ liệu Place:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
