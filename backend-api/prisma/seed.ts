import { PlaceCategory, PrismaClient } from '@prisma/client';
import { readFileSync } from 'fs';
import { join } from 'path';

const prisma = new PrismaClient();

// const places = [
//   // Vũng Tàu
//   { name: 'Bãi Sau', description: 'Bãi biển nổi tiếng với bờ cát dài và bình minh đẹp.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.3340, lng: 107.0844, address: 'Thùy Vân, Phường Thắng Tam, Vũng Tàu', city: 'Vũng Tàu', tags: ['bien', 'binh-minh', 'tam-bien'] },
//   { name: 'Ngọn Hải Đăng Vũng Tàu', description: 'Điểm ngắm toàn cảnh thành phố và biển trên núi Nhỏ.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.3277, lng: 107.0798, address: 'Núi Nhỏ, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['check-in', 'view', 'hoang-hon'] },
//   { name: 'Tượng Chúa Kitô Vua', description: 'Công trình biểu tượng trên núi Nhỏ với góc nhìn rộng.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.3262, lng: 107.0783, address: 'Núi Nhỏ, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['van-hoa', 'check-in', 'view'] },
//   { name: 'Bạch Dinh', description: 'Dinh thự cổ mang giá trị lịch sử và kiến trúc.', category: PlaceCategory.ATTRACTION, priceRange: 20000, lat: 10.3433, lng: 107.0747, address: '10 Trần Phú, Phường 1, Vũng Tàu', city: 'Vũng Tàu', tags: ['lich-su', 'kien-truc', 'check-in'] },
//   { name: 'Bánh Khọt Gốc Vú Sữa', description: 'Quán bánh khọt lâu đời nổi tiếng tại Vũng Tàu.', category: PlaceCategory.RESTAURANT, priceRange: 120000, lat: 10.3426, lng: 107.0856, address: '14 Nguyễn Trường Tộ, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['am-thuc-dia-phuong', 'hai-san', 'budget'] },
//   { name: 'Chợ Xóm Lưới', description: 'Khu chợ hải sản tươi sống có thể mua và chế biến tại chỗ.', category: PlaceCategory.RESTAURANT, priceRange: 250000, lat: 10.3398, lng: 107.0818, address: 'Nguyễn Công Trứ, Phường 1, Vũng Tàu', city: 'Vũng Tàu', tags: ['hai-san', 'cho', 'am-thuc'] },
//   { name: 'Lẩu Cá Đuối Hoàng Minh', description: 'Địa chỉ quen thuộc cho món lẩu cá đuối đậm vị.', category: PlaceCategory.RESTAURANT, priceRange: 220000, lat: 10.3450, lng: 107.0880, address: '44 Trương Công Định, Phường 3, Vũng Tàu', city: 'Vũng Tàu', tags: ['lau', 'hai-san', 'am-thuc-dia-phuong'] },
//   { name: 'The Coffee House Vũng Tàu', description: 'Quán cà phê hiện đại phù hợp nghỉ chân và làm việc.', category: PlaceCategory.CAFE, priceRange: 70000, lat: 10.3449, lng: 107.0845, address: '93 Hoàng Hoa Thám, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['ca-phe', 'lam-viec', 'chill'] },
//   { name: 'Lightroom Coffee Studio', description: 'Quán cà phê có không gian mở và góc nhìn thư giãn.', category: PlaceCategory.CAFE, priceRange: 90000, lat: 10.3496, lng: 107.0735, address: '2/23 Hải Đăng, Phường 2, Vũng Tàu', city: 'Vũng Tàu', tags: ['ca-phe', 'view-bien', 'check-in'] },

//   // Đà Lạt
//   { name: 'Hồ Xuân Hương', description: 'Biểu tượng trung tâm thành phố, thích hợp tản bộ và đạp xe.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 11.9405, lng: 108.4420, address: 'Quanh hồ Xuân Hương, Đà Lạt', city: 'Đà Lạt', tags: ['ho', 'di-bo', 'binh-minh'] },
//   { name: 'Chợ Đêm Đà Lạt', description: 'Khu chợ đêm nổi tiếng với đặc sản và đồ len.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 11.9403, lng: 108.4382, address: 'Nguyễn Thị Minh Khai, Phường 1, Đà Lạt', city: 'Đà Lạt', tags: ['cho-dem', 'an-vat', 'mua-sam'] },
//   { name: 'Thung Lũng Tình Yêu', description: 'Khu thắng cảnh nhiều đồi thông, hồ nước và hoạt động ngoài trời.', category: PlaceCategory.ATTRACTION, priceRange: 250000, lat: 11.9978, lng: 108.4546, address: '5-7 Mai Anh Đào, Phường 8, Đà Lạt', city: 'Đà Lạt', tags: ['thien-nhien', 'check-in', 'gia-dinh'] },
//   { name: 'Ga Đà Lạt', description: 'Nhà ga cổ mang kiến trúc Art Deco và nhiều góc chụp ảnh.', category: PlaceCategory.ATTRACTION, priceRange: 5000, lat: 11.9471, lng: 108.4598, address: 'Quang Trung, Phường 10, Đà Lạt', city: 'Đà Lạt', tags: ['kien-truc', 'lich-su', 'check-in'] },
//   { name: 'Tiệm Cà Phê Túi Mơ To', description: 'Quán cà phê sân vườn với view đồi núi và không gian hoài niệm.', category: PlaceCategory.CAFE, priceRange: 85000, lat: 11.9558, lng: 108.4197, address: 'Hẻm 31 Sào Nam, Phường 11, Đà Lạt', city: 'Đà Lạt', tags: ['ca-phe', 'chill', 'view'] },
//   { name: 'Still Cafe', description: 'Không gian cà phê tối giản, yên tĩnh và nhiều góc ảnh đẹp.', category: PlaceCategory.CAFE, priceRange: 75000, lat: 11.9416, lng: 108.4315, address: '59 Nguyễn Trãi, Phường 9, Đà Lạt', city: 'Đà Lạt', tags: ['ca-phe', 'toi-gian', 'check-in'] },
//   { name: 'Lẩu Gà Lá É Tao Ngộ', description: 'Quán đặc sản nổi tiếng với lẩu gà lá é nóng hổi.', category: PlaceCategory.RESTAURANT, priceRange: 250000, lat: 11.9334, lng: 108.4451, address: '5 Đường 3/4, Phường 3, Đà Lạt', city: 'Đà Lạt', tags: ['lau', 'dac-san', 'bua-toi'] },
//   { name: 'Bánh Căn Lệ', description: 'Quán bánh căn địa phương được yêu thích vào buổi sáng.', category: PlaceCategory.RESTAURANT, priceRange: 80000, lat: 11.9426, lng: 108.4336, address: '27/44 Yersin, Phường 10, Đà Lạt', city: 'Đà Lạt', tags: ['an-sang', 'am-thuc-dia-phuong', 'budget'] },

//   // Phan Thiết
//   { name: 'Đồi Cát Bay Mũi Né', description: 'Đồi cát nổi tiếng với địa hình thay đổi và trải nghiệm trượt cát.', category: PlaceCategory.ATTRACTION, priceRange: 10000, lat: 10.9467, lng: 108.2871, address: 'Huỳnh Tấn Phát, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['doi-cat', 'binh-minh', 'check-in'] },
//   { name: 'Bàu Trắng', description: 'Hồ nước ngọt giữa đồi cát, nổi bật trên cung đường ven biển.', category: PlaceCategory.ATTRACTION, priceRange: 150000, lat: 11.0687, lng: 108.4243, address: 'Hòa Thắng, Bắc Bình, Bình Thuận', city: 'Phan Thiết', tags: ['thien-nhien', 'doi-cat', 'road-trip'] },
//   { name: 'Suối Tiên Mũi Né', description: 'Dòng suối màu cam len qua các vách cát tự nhiên.', category: PlaceCategory.ATTRACTION, priceRange: 15000, lat: 10.9512, lng: 108.2691, address: 'Huỳnh Thúc Kháng, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['thien-nhien', 'di-bo', 'check-in'] },
//   { name: 'Làng Chài Mũi Né', description: 'Làng chài ven biển nhộn nhịp với thuyền và hải sản tươi.', category: PlaceCategory.ATTRACTION, priceRange: 0, lat: 10.9412, lng: 108.2948, address: 'Huỳnh Thúc Kháng, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['lang-chai', 'binh-minh', 'hai-san'] },
//   { name: 'Tháp Po Sah Inu', description: 'Cụm tháp Chăm cổ mang giá trị lịch sử và văn hóa đặc sắc.', category: PlaceCategory.ATTRACTION, priceRange: 15000, lat: 10.9384, lng: 108.1196, address: 'Đồi Bà Nài, Phú Hài, Phan Thiết', city: 'Phan Thiết', tags: ['van-hoa-cham', 'lich-su', 'kien-truc'] },
//   { name: 'Lẩu Thả Seahorse', description: 'Nhà hàng phục vụ món lẩu thả và hải sản địa phương.', category: PlaceCategory.RESTAURANT, priceRange: 350000, lat: 10.9538, lng: 108.2451, address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['hai-san', 'lau', 'dac-san'] },
//   { name: 'Bánh Canh Chả Cá Bà Lý', description: 'Quán địa phương nổi tiếng với bánh canh chả cá.', category: PlaceCategory.RESTAURANT, priceRange: 80000, lat: 10.9302, lng: 108.1021, address: 'Trần Hưng Đạo, Phan Thiết', city: 'Phan Thiết', tags: ['am-thuc-dia-phuong', 'an-sang', 'budget'] },
//   { name: 'The Happy Cafe', description: 'Quán cà phê thư giãn ở Mũi Né, phù hợp nghỉ chân sau khi đi biển.', category: PlaceCategory.CAFE, priceRange: 80000, lat: 10.9573, lng: 108.2384, address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['ca-phe', 'chill', 'lam-viec'] },
//   { name: 'Santorini Coffee & Bakery', description: 'Quán cà phê và bánh phong cách ven biển, nhiều góc chụp ảnh.', category: PlaceCategory.CAFE, priceRange: 120000, lat: 10.9549, lng: 108.2424, address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết', city: 'Phan Thiết', tags: ['ca-phe', 'banh-ngot', 'check-in'] },
// ];

const places = [
  {
    name: 'Bãi Sau',
    description: 'Bãi biển trung tâm với bờ cát dài, sóng êm, thích hợp tắm biển và dạo bình minh.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3340,
    lng: 107.0844,
    address: 'Đường Thùy Vân, Phường Thắng Tam, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['bien', 'tam-bien', 'binh-minh', 'mien-phi']
  },
  {
    name: 'Bãi Trước',
    description: 'Vịnh biển êm đềm nhiều cây xanh, điểm ngắm hoàng hôn và dạo mát lý tưởng.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3444,
    lng: 107.0708,
    address: 'Đường Quang Trung, Phường 1, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['cong-vien', 'bien', 'hoang-hon', 'mien-phi']
  },
  {
    name: 'Mũi Nghinh Phong',
    description: 'Mũi đất vươn ra biển đón gió bốn mùa với cổng trời và tầm nhìn ôm trọn biển khơi.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3204,
    lng: 107.0827,
    address: 'Số 1 Hạ Long, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['check-in', 'view-bien', 'gio', 'cong-troi', 'mien-phi']
  },
  {
    name: 'Ngọn Hải Đăng Vũng Tàu',
    description: 'Ngọn hải đăng cổ kính trên đỉnh Núi Nhỏ ngắm toàn cảnh trung tâm thành phố.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3277,
    lng: 107.0798,
    address: 'Đỉnh Núi Nhỏ, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['lich-su', 'view-dep', 'ngam-canh', 'mien-phi']
  },
  {
    name: 'Tượng Chúa Kitô Vua',
    description: 'Bức tượng biểu tượng cao 32m trên đỉnh Núi Nhỏ với cầu thang xoắn ốc bên trong.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3262,
    lng: 107.0783,
    address: 'Núi Nhỏ, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['tam-linh', 'leo-nui', 'view-toan-canh', 'mien-phi']
  },
  {
    name: 'Bạch Dinh (Villa Blanche)',
    description: 'Dinh thự mang kiến trúc Pháp cổ kính bên sườn Núi Lớn, lưu giữ nhiều cổ vật giá trị.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 20000,
    lat: 10.3433,
    lng: 107.0747,
    address: '10 Trần Phú, Phường 1, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['lich-su', 'kien-truc-phap', 'di-tich', 'tiet-kiem']
  },
  {
    name: 'Đồi Con Heo',
    description: 'Điểm ngắm cảnh hoang sơ trên Núi Nhỏ nhìn thẳng ra dải bờ biển Bãi Sau.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3347,
    lng: 107.0811,
    address: 'Hẻm 222 Phan Chu Trinh, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['check-in', 'hoang-so', 'phuot', 'mien-phi']
  },
  {
    name: 'Bảo tàng Vũ khí Cổ Robert Taylor',
    description: 'Bảo tàng tư nhân trưng bày hàng ngàn vũ khí và quân phục qua các thời kỳ lịch sử.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 100000,
    lat: 10.3541,
    lng: 107.0712,
    address: '98 Trần Hưng Đạo, Phường 1, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['bao-tang', 'van-hoa', 'lich-su', 'trai-nghiem']
  },
  {
    name: 'Khu du lịch Hồ Mây Park',
    description: 'Khu vui chơi giải trí trên đỉnh Núi Lớn kết hợp cáp treo ngắm vịnh biển.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 400000,
    lat: 10.3601,
    lng: 107.0718,
    address: '1A Trần Phú, Phường 1, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['cap-treo', 'cong-vien-giai-tri', 'gia-dinh', 'vui-choi']
  },
  {
    name: 'Hòn Bà',
    description: 'Hòn đảo nhỏ ven biển có con đường đá ẩn hiện dưới đáy nước vào ngày rằm và mùng một.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3208,
    lng: 107.0863,
    address: 'Ven bờ Bãi Sau, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['kham-pha', 'tam-linh', 'thien-nhien', 'mien-phi']
  },
  {
    name: 'Bến thuyền Marina Vũng Tàu',
    description: 'Bến thuyền buồm rực rỡ sắc màu bên vịnh sông Dinh, phù hợp tham quan chụp ảnh.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 30000,
    lat: 10.3846,
    lng: 107.1192,
    address: 'Đường số 1, KCN Đông Xuyên, Phường Rạch Dừa, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['thuyen-buom', 'check-in', 'song-nuoc']
  },
  {
    name: 'Thích Ca Phật Đài',
    description: 'Quần thể chùa thanh tịnh gắn liền với truyền tích cuộc đời Đức Phật trên Núi Lớn.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.3702,
    lng: 107.0772,
    address: '608 Trần Phú, Phường 5, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['tam-linh', 'thanh-tinh', 'chua-chien', 'mien-phi']
  },

  // --- RESTAURANT ---
  {
    name: 'Bánh Khọt Gốc Vú Sữa',
    description: 'Quán bánh khọt tôm mực truyền thống lâu đời trên bếp than hồng rực rỡ.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 120000,
    lat: 10.3426,
    lng: 107.0856,
    address: '14 Nguyễn Trường Tộ, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['dac-san', 'an-sang', 'am-thuc-dia-phuong', 'budget']
  },
  {
    name: 'Lẩu Cá Đuối Hoàng Minh',
    description: 'Món lẩu măng chua cá đuối tươi ngọt, chuẩn vị ẩm thực biển Vũng Tàu.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 220000,
    lat: 10.3450,
    lng: 107.0880,
    address: '44 Trương Công Định, Phường 3, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['lau', 'hai-san', 'bua-toi', 'dong-nguoi']
  },
  {
    name: 'Chợ Đêm Vũng Tàu (Chợ hải sản)',
    description: 'Thiên đường thưởng thức các món ốc, tôm, ghẹ tươi nướng mỡ hành tại chỗ.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 200000,
    lat: 10.3371,
    lng: 107.0872,
    address: 'Sau lưng khách sạn Imperial, Thắng Tam, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['hai-san', 'an-vat', 'cho-dem', 'nhau']
  },
  {
    name: 'Gành Hào 1',
    description: 'Nhà hàng hải sản cao cấp nằm ven vách đá nhìn thẳng ra biển hoàng hôn.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 500000,
    lat: 10.3421,
    lng: 107.0699,
    address: '03 Trần Phú, Phường 5, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['sang-trong', 'view-bien', 'hai-san-tuoi', 'cao-cap']
  },
  {
    name: 'Quán Ốc Tự Nhiên 2',
    description: 'Quán ốc bình dân sát biển với thực đơn hàng chục món ốc chế biến đậm đà.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 150000,
    lat: 10.3547,
    lng: 107.0704,
    address: '34 Trần Phú, Phường 1, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['oc', 'hai-san', 'view-bien', 'tiet-kiem']
  },
  {
    name: 'Bánh Mì Xíu Mại Hàng Quyên',
    description: 'Món ăn sáng quen thuộc với chén xíu mại đậm đà ăn kèm bánh mì nóng giòn.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 40000,
    lat: 10.3468,
    lng: 107.0815,
    address: '31 Tú Xương, Phường 4, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['an-sang', 'binh-dan', 'banh-mi', 'budget']
  },
  {
    name: 'Cơm Niêu Hoa Sữa',
    description: 'Cơm niêu gia đình mang hương vị cơm nhà ấm cúng cùng cá kho tộ, canh cua.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 160000,
    lat: 10.3475,
    lng: 107.0883,
    address: '569/19A Nguyễn An Ninh, Phường 9, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['com-nieu', 'gia-dinh', 'am-thuc-viet']
  },

  // --- CAFE ---
  {
    name: 'Soho Coffee Vũng Tàu',
    description: 'Quán cà phê view biển tone trắng thời thượng, địa điểm ngắm hoàng hôn nổi tiếng.',
    category: PlaceCategory.CAFE,
    priceRange: 75000,
    lat: 10.3361,
    lng: 107.0732,
    address: '66 Hạ Long, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['view-bien', 'check-in', 'hoang-hon', 'chill']
  },
  {
    name: 'Lightroom Coffee Studio',
    description: 'Quán cà phê bậc thang lưng chừng Núi Nhỏ ôm trọn tầm nhìn ra Bãi Trước.',
    category: PlaceCategory.CAFE,
    priceRange: 85000,
    lat: 10.3496,
    lng: 107.0735,
    address: '2/23 Hải Đăng, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['lung-chung-nui', 'view-bien', 'yen-tinh']
  },
  {
    name: 'Gazebo Beach Front Lounge & Cafe',
    description: 'Không gian cà phê và lounge phong cách Địa Trung Hải nhìn ra bờ biển Bãi Trước.',
    category: PlaceCategory.CAFE,
    priceRange: 110000,
    lat: 10.3418,
    lng: 107.0721,
    address: '90 Hạ Long, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['dia-trung-hai', 'sang-trong', 'am-nhac', 'chill']
  },
  {
    name: 'The Coffee House Vũng Tàu',
    description: 'Không gian máy lạnh hiện đại, nhiều bàn dài thích hợp ngồi làm việc hoặc đọc sách.',
    category: PlaceCategory.CAFE,
    priceRange: 65000,
    lat: 10.3449,
    lng: 107.0845,
    address: '93 Hoàng Hoa Thám, Phường 2, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['lam-viec', 'may-lanh', 'hien-dai', 'an-toan']
  },
  {
    name: 'Beach Stop Lounge & Cafe',
    description: 'Quán cà phê cầu gỗ sát mép sóng biển mang lại cảm giác lênh đênh trên mặt nước.',
    category: PlaceCategory.CAFE,
    priceRange: 95000,
    lat: 10.3621,
    lng: 107.0691,
    address: '17 Trần Phú, Phường 5, Vũng Tàu',
    city: 'Vũng Tàu',
    tags: ['cau-go', 'song-bien', 'song-ao', 'hoang-hon']
  },

  // ==========================================
  // 2. ĐÀ LẠT
  // ==========================================
  // --- ATTRACTION ---
  {
    name: 'Hồ Xuân Hương',
    description: 'Trái tim của xứ ngàn hoa, bao bọc bởi hàng thông xanh, thích hợp đạp vịt và tản bộ.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 11.9405,
    lng: 108.4420,
    address: 'Trung tâm thành phố, Phường 1, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['ho-nuoc', 'di-bo', 'lang-man', 'trung-tam', 'mien-phi']
  },
  {
    name: 'Quảng Trường Lâm Viên',
    description: 'Công trình kiến trúc nụ hoa Atiso và đóa hoa Dã Quỳ khổng lồ bằng kính màu.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 11.9362,
    lng: 108.4455,
    address: 'Đường Trần Quốc Toản, Phường 1, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['check-in', 'bieu-tuong', 'quang-truong', 'mien-phi']
  },
  {
    name: 'Ga Đà Lạt',
    description: 'Nhà ga xe lửa cổ mang phong cách kiến trúc Art Deco phương Tây kết hợp mái nhà rông.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 5000,
    lat: 11.9471,
    lng: 108.4598,
    address: 'Quang Trung, Phường 10, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['lich-su', 'kien-truc-co', 'song-ao', 'tiet-kiem']
  },
  {
    name: 'Thiền Viện Trúc Lâm',
    description: 'Ngôi thiền viện thanh tịnh trên núi Phụng Hoàng, nhìn xuống làn nước xanh Hồ Tuyền Lâm.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 11.9045,
    lng: 108.4357,
    address: 'Đường Trúc Lâm Yên Tử, Phường 3, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['tam-linh', 'thanh-tinh', 'ho-nuoc', 'canh-quan', 'mien-phi']
  },
  {
    name: 'Khu du lịch Thác Datanla',
    description: 'Thác nước hùng vĩ trong rừng nguyên sinh nổi tiếng với hệ thống máng trượt xuyên rừng.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 200000,
    lat: 11.9023,
    lng: 108.4489,
    address: 'Quốc lộ 20 Đèo Prenn, Phường 3, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['thac-nuoc', 'cam-giac-manh', 'mang-truot', 'trai-nghiem']
  },
  {
    name: 'Đồi Chè Cầu Đất',
    description: 'Nông trường chè xanh ngát bạt ngàn ở độ cao 1650m, điểm săn mây bình minh nổi tiếng.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 11.8542,
    lng: 108.5583,
    address: 'Thôn Cầu Đất, Xã Xuân Trường, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['san-may', 'thien-nhien', 'binh-minh', 'doi-che', 'mien-phi']
  },
  {
    name: 'Dinh III Bảo Đại',
    description: 'Dinh thự sinh hoạt và làm việc mùa hè của vị hoàng đế cuối cùng triều Nguyễn.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 40000,
    lat: 11.9304,
    lng: 108.4298,
    address: '01 Triệu Việt Vương, Phường 4, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['lich-su', 'dinh-thu', 'hoang-gia']
  },
  {
    name: 'Khu du lịch Langbiang',
    description: 'Đỉnh núi biểu tượng của Đà Lạt, thích hợp đi xe jeep địa hình ngắm trọn thung lũng.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 150000,
    lat: 12.0464,
    lng: 108.4402,
    address: 'Thị trấn Lạc Dương, Huyện Lạc Dương, Lâm Đồng',
    city: 'Đà Lạt',
    tags: ['nui-cao', 'xe-jeep', 'kham-pha', 'da-ngoai']
  },
  {
    name: 'Chùa Linh Phước (Chùa Ve Chai)',
    description: 'Ngôi chùa độc đáo giữ nhiều kỷ lục, khảm từ hàng triệu mảnh sành sứ và ve chai.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 11.9443,
    lng: 108.4988,
    address: '120 Tự Phước, Trại Mát, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['tam-linh', 'kien-truc-doc-dao', 've-chai', 'mien-phi']
  },
  {
    name: 'Nông trại Cún Puppy Farm',
    description: 'Trang trại nuôi dưỡng nhiều giống cún thân thiện kết hợp đồi hoa và vườn dâu công nghệ cao.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 100000,
    lat: 11.9567,
    lng: 108.3962,
    address: 'Đường Cam Ly, Phường 7, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['thu-cung', 'vuon-dau', 'gia-dinh', 'check-in']
  },
  {
    name: 'Chợ Đêm Đà Lạt (Chợ Âm Phủ)',
    description: 'Tụ điểm ẩm thực đường phố tấp nập với bánh tráng nướng, sữa đậu nành, dâu lắc.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 11.9403,
    lng: 108.4382,
    address: 'Nguyễn Thị Minh Khai, Phường 1, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['cho-dem', 'am-thuc-duong-pho', 'mua-sam', 'mien-phi']
  },

  // --- RESTAURANT ---
  {
    name: 'Lẩu Gà Lá É Tao Ngộ',
    description: 'Món lẩu trứ danh với vị ngọt từ thịt gà hòa cùng vị cay nồng the mát của lá é.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 250000,
    lat: 11.9334,
    lng: 108.4451,
    address: 'Số 5 Đường 3/4, Phường 3, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['lau', 'dac-san', 'bua-toi', 'am-cung']
  },
  {
    name: 'Lẩu Bò Ba Toa Quán Gỗ',
    description: 'Quán lẩu bò lâu đời trong hẻm gỗ với nồi lẩu bò đầy đặn, nước dùng đậm đà.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 250000,
    lat: 11.9410,
    lng: 108.4287,
    address: '1/29 Hoàng Diệu, Phường 5, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['lau-bo', 'dac-san', 'quan-go', 'dong-duc']
  },
  {
    name: 'Bánh Căn Lệ',
    description: 'Quán bánh căn nóng giòn trứng cút lòng đào chấm nước mắm xíu mại mỡ hành.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 80000,
    lat: 11.9426,
    lng: 108.4336,
    address: '27/44 Yersin, Phường 10, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['an-sang', 'banh-can', 'binh-dan', 'budget']
  },
  {
    name: 'Quán Nem Nướng Bà Hùng',
    description: 'Món nem nướng thịt thơm phức cuộn rau sống chấm nước sốt tương đậu đặc sánh.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 90000,
    lat: 11.9482,
    lng: 108.4412,
    address: '328 Phan Đình Phùng, Phường 2, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['nem-nuong', 'an-trua', 'am-thuc-dia-phuong']
  },
  {
    name: 'Bánh Ướt Lòng Gà Trang',
    description: 'Sự kết hợp độc đáo giữa bánh ướt dẻo mềm cùng lòng heo, gà xé và nước mắm chua ngọt.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 60000,
    lat: 11.9458,
    lng: 108.4365,
    address: '15F Tăng Bạt Hổ, Phường 1, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['an-sang', 'banh-uot', 'dac-san', 'tiet-kiem']
  },
  {
    name: 'Quán Ốc Nhồi Thịt 33',
    description: 'Món ốc bươu nhồi thịt thơm phức mùi sả hấp trong thố đất giữ nhiệt tuyệt hảo.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 180000,
    lat: 11.9431,
    lng: 108.4309,
    address: '33 Hai Bà Trưng, Phường 6, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['oc-nhoi-thit', 'bua-toi', 'am-cung']
  },
  {
    name: 'Bánh Mì Xíu Mại Ri 79',
    description: 'Hàng bánh mì xíu mại chấm nước dùng béo ngậy đượm ớt cay thích hợp sáng sớm lạnh.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 35000,
    lat: 11.9450,
    lng: 108.4389,
    address: 'Số 1 Thông Thiên Học, Phường 2, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['an-sang', 'gia-re', 'binh-dan', 'budget']
  },

  // --- CAFE ---
  {
    name: 'Tiệm Cà Phê Túi Mơ To',
    description: 'Quán cà phê nhà gỗ lợp tôn cũ giữa đồi cúc họa mi và view thung lũng nhà lồng lung linh.',
    category: PlaceCategory.CAFE,
    priceRange: 85000,
    lat: 11.9558,
    lng: 108.4197,
    address: 'Hẻm 31 Sào Nam, Phường 11, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['cuc-hoa-mi', 'view-thung-lung', 'hoai-niem', 'chill']
  },
  {
    name: 'Cheo Veooo Cafe',
    description: 'Quán cà phê mộc mạc ẩn mình trong tán cây đồi lộng gió, đón trọn ráng chiều hoàng hôn.',
    category: PlaceCategory.CAFE,
    priceRange: 75000,
    lat: 11.9389,
    lng: 108.4612,
    address: '116 Hùng Vương, Hẻm Dã Chiến, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['hoang-hon', 'yen-tinh', 'moc-mac', 'ngam-canh']
  },
  {
    name: 'Lululola Coffee+',
    description: 'Tổ hợp quán cà phê ngắm cảnh thung lũng kết hợp sân khấu ca nhạc acoustic ngoài trời.',
    category: PlaceCategory.CAFE,
    priceRange: 120000,
    lat: 11.9213,
    lng: 108.4485,
    address: 'Đầu đèo Prenn, Đường 3/4, Phường 3, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['acoustic', 'view-thung-lung', 'nhac-song', 'hoang-hon']
  },
  {
    name: 'Kong Cafe',
    description: 'Không gian gỗ mộc hoài cổ, chốn tụ họp mộc mạc của giới văn nghệ sĩ và người yêu mèo.',
    category: PlaceCategory.CAFE,
    priceRange: 50000,
    lat: 11.9312,
    lng: 108.4590,
    address: 'Đồi Dã Chiến, Phường 11, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['rap-indie', 'go-moc', 'nuoi-meo', 'binh-yen']
  },
  {
    name: 'Still Cafe',
    description: 'Khu phức hợp cà phê và tiệm bánh nhỏ mang phong cách hoài niệm kiểu Nhật Bản.',
    category: PlaceCategory.CAFE,
    priceRange: 75000,
    lat: 11.9416,
    lng: 108.4315,
    address: '59 Nguyễn Trãi, Phường 9, Đà Lạt',
    city: 'Đà Lạt',
    tags: ['phong-cach-nhat', 'check-in', 'vintage', 'banh-ngot']
  },

  // ==========================================
  // 3. PHAN THIẾT (MŨI NÉ / BÌNH THUẬN)
  // ==========================================
  // --- ATTRACTION ---
  {
    name: 'Đồi Cát Bay (Đồi Cát Đỏ Mũi Né)',
    description: 'Đồi cát đổi màu kỳ ảo theo hướng gió, nổi tiếng với trò trượt cát và dừa ba nhát.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 10000,
    lat: 10.9467,
    lng: 108.2871,
    address: 'Đường Huỳnh Tấn Phát, Mũi Né, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['doi-cat', 'truot-cat', 'binh-minh', 'kham-pha']
  },
  {
    name: 'Bàu Trắng (Bàu Sen)',
    description: 'Tiểu sa mạc Sahara của Việt Nam với hồ sen ngọt ngào giữa đồi cát trắng và xe jeep vượt địa hình.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 150000,
    lat: 11.0687,
    lng: 108.4243,
    address: 'Xã Hòa Thắng, Huyện Bắc Bình, Bình Thuận',
    city: 'Phan Thiết',
    tags: ['xe-jeep', 'sa-mac-cat', 'ho-sen', 'trai-nghiem']
  },
  {
    name: 'Suối Tiên Mũi Né',
    description: 'Dòng suối cạn mát rượi len lỏi giữa thung lũng nhũ cát đỏ cam tạo tác tự nhiên.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 15000,
    lat: 10.9512,
    lng: 108.2691,
    address: '40 Huỳnh Thúc Kháng, Mũi Né, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['di-bo-loi-suoi', 'dia-chat', 'canh-dep', 'tiet-kiem']
  },
  {
    name: 'Làng Chài Mũi Né',
    description: 'Vịnh biển tấp nập thuyền thúng neo đậu, nhộn nhịp cảnh mua bán hải sản lúc sớm mai.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.9412,
    lng: 108.2948,
    address: 'Đường Huỳnh Thúc Kháng, Mũi Né, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['lang-chai', 'binh-minh', 'thuyen-thung', 'hai-san-tuoi', 'mien-phi']
  },
  {
    name: 'Tháp Po Sah Inư',
    description: 'Quần thể tháp Chăm cổ kính thế kỷ thứ 8 thờ thần Shiva trên đồi Bà Nài.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 15000,
    lat: 10.9384,
    lng: 108.1196,
    address: 'Đồi Bà Nài, Phường Phú Hài, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['van-hoa-cham', 'lich-su', 'khao-co', 'kien-truc']
  },
  {
    name: 'Hải Đăng Kê Gà',
    description: 'Ngọn hải đăng bằng đá cổ nhất Việt Nam sừng sững trên mũi đảo đá hoa cương.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 50000,
    lat: 10.6974,
    lng: 107.9942,
    address: 'Xã Tân Thành, Huyện Hàm Thuận Nam, Bình Thuận',
    city: 'Phan Thiết',
    tags: ['hai-dang-co', 'dao-da', 'canh-quan', 'bien']
  },
  {
    name: 'Bãi Đá Ông Địa',
    description: 'Bờ kè đá chắn sóng vươn dài ra đại dương, nơi lý tưởng hóng gió biển và chụp ảnh.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.9519,
    lng: 108.1882,
    address: 'Đường Nguyễn Đình Chiểu, Hàm Tiến, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['bo-ke-bien', 'hoang-hon', 'song-bien', 'mien-phi']
  },
  {
    name: 'Lâu Đài Rượu Vang RD',
    description: 'Lâu đài kiến trúc thời Trung Cổ châu Âu chứa hầm ủ rượu vang nhập khẩu Napa Valley.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 120000,
    lat: 10.9452,
    lng: 108.1691,
    address: 'Khu nghỉ dưỡng Sea Links City, Phú Hài, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['ruou-vang', 'kien-truc-chau-au', 'tham-quan', 'sang-trong']
  },
  {
    name: 'Bảo tàng Nước Mắm Làng Chài Xưa',
    description: 'Không gian tương tác sống động tái hiện lịch sử hơn 300 năm làng nghề nước mắm Phan Thiết.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 100000,
    lat: 10.9421,
    lng: 108.1480,
    address: '360 Nguyễn Thông, Phú Hài, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['bao-tang', 'lang-nghe-truyen-thong', 'am-thuc', 'van-hoa']
  },
  {
    name: 'Trường Dục Thanh',
    description: 'Khu di tích lịch sử nơi thầy giáo Nguyễn Tất Thành từng dừng chân dạy học năm 1910.',
    category: PlaceCategory.ATTRACTION,
    priceRange: 0,
    lat: 10.9279,
    lng: 108.0988,
    address: '39 Trưng Nhị, Phường Đức Nghĩa, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['lich-su', 'di-tich-quoc-gia', 'giao-duc', 'mien-phi']
  },

  // --- RESTAURANT ---
  {
    name: 'Nhà Hàng Cây Bàng',
    description: 'Nhà hàng hải sản truyền thống kỳ cựu ở Mũi Né với view sát bờ kè sóng vỗ.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 350000,
    lat: 10.9498,
    lng: 108.1842,
    address: '02 – 04 Nguyễn Đình Chiểu, Hàm Tiến, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['hai-san', 'lau-tha', 'view-bien', 'gia-dinh']
  },
  {
    name: 'Bờ Kè Mr. Crab Mũi Né',
    description: 'Dãy nhà hàng bờ kè thưởng thức tôm hùm, cua huỳnh đế, hàu nướng mỡ hành giá hợp lý.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 300000,
    lat: 10.9572,
    lng: 108.2145,
    address: '112 Nguyễn Đình Chiểu, Hàm Tiến, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['hai-san-bo-ke', 'an-toi', 'gio-bien', 'nhau']
  },
  {
    name: 'Lẩu Thả Seahorse Bistro',
    description: 'Nhà hàng phục vụ món lẩu thả trứ danh bài trí hoa sen với cá mai tươi và nước lèo béo thơm.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 400000,
    lat: 10.9538,
    lng: 108.2451,
    address: 'Km 11 Nguyễn Đình Chiểu, Hàm Tiến, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['lau-tha', 'dac-san', 'cao-cap', 'am-thuc-phan-thiet']
  },
  {
    name: 'Bánh Canh Chả Cá Bà Lý',
    description: 'Tô bánh canh chả cá hấp và chiên dai giòn, nước lèo xương ngọt thanh đậm vị biển.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 45000,
    lat: 10.9302,
    lng: 108.1021,
    address: '566 Trần Hưng Đạo, Lạc Đạo, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['an-sang', 'banh-canh', 'dac-san-dia-phuong', 'budget']
  },
  {
    name: 'Chả Lụi Hàm Tân Cô Ba',
    description: 'Món ăn vặt đặc trưng xứ biển với chả lụi giòn rụm nướng than hồng cuốn bánh tráng rau sống.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 50000,
    lat: 10.9345,
    lng: 108.1065,
    address: 'Đường Trần Hưng Đạo, Phường Phú Thủy, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['an-vat', 'cha-lui', 'binh-dan', 'budget']
  },
  {
    name: 'Bánh Xèo Cây Phượng',
    description: 'Bánh xèo vỏ giòn rụm đúc bằng khuôn đất nung truyền thống với nhân tôm mực tươi.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 60000,
    lat: 10.9287,
    lng: 108.0955,
    address: '49 Tuyên Quang, Bình Hưng, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['banh-xeo', 'dac-san', 'an-chieu', 'tiet-kiem']
  },
  {
    name: 'Răng Mực Loan Phan Thiết',
    description: 'Đặc sản răng mực chiên bơ tỏi, xiên nướng sa tế độc lạ cho buổi tụ tập đêm.',
    category: PlaceCategory.RESTAURANT,
    priceRange: 70000,
    lat: 10.9328,
    lng: 108.1012,
    address: '202 Võ Thị Sáu, Hưng Long, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['rang-muc', 'an-vat', 'hai-san', 'binh-dan']
  },

  // --- CAFE ---
  {
    name: 'Hanna Beach Mũi Né',
    description: 'Tổ hợp quán cà phê bãi biển, nông trại cừu và bar phong cách Âu – Mỹ sát bờ biển.',
    category: PlaceCategory.CAFE,
    priceRange: 130000,
    lat: 10.9501,
    lng: 108.2045,
    address: '68 Huỳnh Thúc Kháng, Hàm Tiến, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['beach-bar', 'song-ao', 'nong-trai', 'hoang-hon']
  },
  {
    name: 'Chameleon Beach Bar Dance & Dine',
    description: 'Quán cà phê và bia bãi biển phong cách nhiệt đới dưới bóng râm rặng dừa xanh ngát.',
    category: PlaceCategory.CAFE,
    priceRange: 100000,
    lat: 10.9560,
    lng: 108.2215,
    address: '138 Nguyễn Đình Chiểu, Hàm Tiến, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['beach-bar', 'mon-thai', 'view-bien', 'chill']
  },
  {
    name: 'Santorini Coffee & Bakery',
    description: 'Tone màu xanh trắng Địa Trung Hải nổi bật, điểm dừng chân thư giãn dùng trà và bánh.',
    category: PlaceCategory.CAFE,
    priceRange: 90000,
    lat: 10.9549,
    lng: 108.2424,
    address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['dia-trung-hai', 'banh-ngot', 'song-ao']
  },
  {
    name: 'The Happy Cafe Mũi Né',
    description: 'Không gian yên tĩnh nhiều cây xanh, phù hợp làm việc hoặc đọc sách nghỉ ngơi sau buổi tắm biển.',
    category: PlaceCategory.CAFE,
    priceRange: 60000,
    lat: 10.9573,
    lng: 108.2384,
    address: 'Nguyễn Đình Chiểu, Mũi Né, Phan Thiết',
    city: 'Phan Thiết',
    tags: ['ca-phe', 'yen-tinh', 'lam-viec', 'budget']
  }
];


async function main() {
  let created = 0;
  let updated = 0;

  // Reviewed photo URLs (see scripts/apply-place-images.ts). Re-seeding keeps images in place.
  let images: Record<string, { url: string; credit: string }> = {};
  try {
    images = JSON.parse(readFileSync(join(__dirname, 'place-images.json'), 'utf8'));
  } catch {
    // no image map yet — places simply have no photo
  }

  await prisma.$transaction(async (transaction) => {
    for (const place of places) {
      const image = images[place.name];
      const data = image ? { ...place, imageUrl: image.url, imageCredit: image.credit } : place;
      const existing = await transaction.place.findFirst({
        where: { name: place.name, city: place.city },
        select: { id: true },
      });

      if (existing) {
        await transaction.place.update({
          where: { id: existing.id },
          data,
        });
        updated += 1;
      } else {
        await transaction.place.create({ data });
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
