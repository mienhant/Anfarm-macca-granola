import { Product } from '@/types/order';

/**
 * DANH SÁCH SẢN PHẨM CỦA CỬA HÀNG
 * Bạn có thể dễ dàng chỉnh sửa tên, trọng lượng, hoặc đơn giá (VNĐ) tại đây.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'macca-kbang-500g',
    name: 'Hạt Macca Kbang',
    weight: 'Hộp 500g',
    price: 135000, // <-- Chỉnh giá Hạt Macca tại đây (VNĐ)
    description:
      'Hạt Macca tuyển chọn từ vùng cao nguyên Kbang (Gia Lai), sấy nứt vỏ tự nhiên giúp giữ trọn vị béo bùi, thơm giòn và giàu Omega-3.',
    badge: 'Đặc sản Tây Nguyên',
    highlights: ['100% hạt mới mỗi tuần', 'Không chất bảo quản', 'Tặng kèm dụng cụ tách vỏ'],
    image: '/images/macca-kbang.jpg',
  },
  {
    id: 'granola-sieu-hat-500g',
    name: 'Granola Siêu Hạt',
    weight: 'Hộp 500g',
    price: 155000, // <-- Chỉnh giá Granola tại đây (VNĐ)
    description:
      'Ngũ cốc yến mạch nướng giòn mật ong rừng kết hợp hạt điều, hạnh nhân, óc chó, hạt bí xanh và macca, ít ngọt tự nhiên tốt cho vóc dáng.',
    badge: 'Bán chạy nhất',
    highlights: ['80% hạt dinh dưỡng cao cấp', 'Không đường tinh luyện', 'Ăn liền tiện lợi mỗi sáng'],
    image: '/images/granola-sieu-hat.jpg',
  },
];
