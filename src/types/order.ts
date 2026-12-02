export type ShippingStatus = 'Chờ xác nhận' | 'Đang giao' | 'Hoàn tất' | 'Đã hủy';

export const SHIPPING_STATUSES: ShippingStatus[] = [
  'Chờ xác nhận',
  'Đang giao',
  'Hoàn tất',
  'Đã hủy',
];

export interface Product {
  id: string;
  name: string;
  weight: string;
  price: number;
  description: string;
  badge: string;
  highlights: string[];
  image: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  weight: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderRecord {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  normalized_phone: string;
  address: string;
  note: string;
  items: OrderItem[];
  total_amount: number;
  shipping_status: ShippingStatus;
  created_at: string;
  updated_at: string;
}
