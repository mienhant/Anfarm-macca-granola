'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Leaf,
  Lock,
  LogOut,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
} from '@/lib/supabase';
import { formatDateTimeVN, formatVND, normalizePhone } from '@/lib/format';
import { OrderRecord, SHIPPING_STATUSES, ShippingStatus } from '@/types/order';

const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || '123456';
const SESSION_STORAGE_KEY = 'anfarm_admin_unlocked';

const STATUS_STYLES: Record<
  ShippingStatus,
  { badge: string; dot: string; select: string }
> = {
  'Chờ xác nhận': {
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    dot: 'bg-amber-500',
    select: 'bg-amber-50 text-amber-900 border-amber-300 focus:ring-amber-200',
  },
  'Đang giao': {
    badge: 'bg-sky-100 text-sky-800 border-sky-300',
    dot: 'bg-sky-500',
    select: 'bg-sky-50 text-sky-900 border-sky-300 focus:ring-sky-200',
  },
  'Hoàn tất': {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-500',
    select: 'bg-emerald-50 text-emerald-900 border-emerald-300 focus:ring-emerald-200',
  },
  'Đã hủy': {
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    dot: 'bg-rose-500',
    select: 'bg-rose-50 text-rose-900 border-rose-300 focus:ring-rose-200',
  },
};

interface PurchaseMetrics {
  orderRankById: Record<string, number>;
  totalValidByPhone: Record<string, number>;
}

function computePurchaseMetrics(orders: OrderRecord[]): PurchaseMetrics {
  const validOrdersChronological = [...orders]
    .filter((order) => order.shipping_status !== 'Đã hủy')
    .sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

  const totalValidByPhone: Record<string, number> = {};
  const orderRankById: Record<string, number> = {};

  for (const order of validOrdersChronological) {
    const phoneKey = order.normalized_phone || normalizePhone(order.phone);
    if (!phoneKey) continue;
    const nextRank = (totalValidByPhone[phoneKey] ?? 0) + 1;
    totalValidByPhone[phoneKey] = nextRank;
    orderRankById[order.id] = nextRank;
  }

  return { orderRankById, totalValidByPhone };
}

export default function AdminDashboard() {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<'Tất cả' | ShippingStatus>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_STORAGE_KEY) === 'true') {
        setIsUnlocked(true);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadError(
        'Chưa cấu hình biến môi trường NEXT_PUBLIC_SUPABASE_URL hoặc NEXT_PUBLIC_SUPABASE_ANON_KEY.'
      );
      return;
    }

    setIsLoading(true);
    setLoadError(null);

    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders((data as OrderRecord[]) ?? []);
    } catch (err: unknown) {
      setLoadError(formatSupabaseError(err));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isUnlocked) {
      fetchOrders();
    }
  }, [isUnlocked, fetchOrders]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASSWORD) {
      setIsUnlocked(true);
      setAuthError(null);
      setPasswordInput('');
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, 'true');
      } catch {
        // Ignore storage errors
      }
    } else {
      setAuthError('Mật khẩu chưa chính xác. Vui lòng thử lại.');
    }
  };

  const handleLogout = () => {
    setIsUnlocked(false);
    setOrders([]);
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleStatusChange = async (
    orderId: string,
    nextStatus: ShippingStatus
  ) => {
    if (!supabase) return;

    const previousOrders = orders;
    setUpdatingOrderId(orderId);
    setLoadError(null);

    // Optimistic update
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, shipping_status: nextStatus } : order
      )
    );

    try {
      const { error } = await supabase
        .from('orders')
        .update({ shipping_status: nextStatus })
        .eq('id', orderId);

      if (error) throw error;
    } catch (err: unknown) {
      setOrders(previousOrders);
      setLoadError(formatSupabaseError(err));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const purchaseMetrics = useMemo(() => computePurchaseMetrics(orders), [orders]);

  const statusCounts = useMemo(() => {
    const counts: Record<'Tất cả' | ShippingStatus, number> = {
      'Tất cả': orders.length,
      'Chờ xác nhận': 0,
      'Đang giao': 0,
      'Hoàn tất': 0,
      'Đã hủy': 0,
    };
    for (const order of orders) {
      if (order.shipping_status in counts) {
        counts[order.shipping_status] += 1;
      }
    }
    return counts;
  }, [orders]);

  const completedRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.shipping_status === 'Hoàn tất')
        .reduce((sum, o) => sum + o.total_amount, 0),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const trimmedQuery = searchQuery.trim().toLowerCase();
    const normalizedQueryPhone = normalizePhone(trimmedQuery);

    return orders.filter((order) => {
      if (statusFilter !== 'Tất cả' && order.shipping_status !== statusFilter) {
        return false;
      }

      if (!trimmedQuery) return true;

      const nameMatch = order.customer_name.toLowerCase().includes(trimmedQuery);
      const codeMatch = order.order_code.toLowerCase().includes(trimmedQuery);
      const rawPhoneMatch = order.phone.toLowerCase().includes(trimmedQuery);
      const normPhoneMatch =
        normalizedQueryPhone.length > 0 &&
        (order.normalized_phone || normalizePhone(order.phone)).includes(
          normalizedQueryPhone
        );

      return nameMatch || codeMatch || rawPhoneMatch || normPhoneMatch;
    });
  }, [orders, statusFilter, searchQuery]);

  if (!isUnlocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream-50 px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-cream-300 bg-white p-7 shadow-md sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-sage-700 ring-1 ring-sage-200">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-bold text-nut-900">
              Quản lý đơn hàng Anfarm
            </h1>
            <p className="mt-1.5 text-sm text-nut-500">
              Nhập mật khẩu chủ shop để xem và xử lý đơn hàng.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold text-nut-800"
              >
                Mật khẩu truy cập
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Nhập mật khẩu (mặc định: 123456)"
                  className="w-full rounded-xl border border-cream-300 bg-cream-50/50 py-2.5 pl-3.5 pr-10 text-sm text-nut-900 placeholder:text-nut-300 focus:border-sage-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage-200"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-nut-500 hover:bg-cream-100"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {authError ? (
              <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {authError}
              </p>
            ) : null}

            <button
              type="submit"
              className="w-full rounded-xl bg-nut-700 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-nut-800"
            >
              Đăng nhập trang quản lý
            </button>
          </form>

          <div className="mt-6 border-t border-cream-200 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-nut-700 hover:text-nut-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại trang đặt hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 text-nut-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-cream-300/80 bg-cream-50/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-100 text-sage-700 ring-1 ring-sage-200">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-serif text-lg font-bold text-nut-900 sm:text-xl">
                Quản lý đơn hàng Anfarm
              </h1>
              <p className="text-xs text-nut-500">
                Theo dõi đơn mới, đếm lượt khách quen &amp; cập nhật giao hàng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={fetchOrders}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold text-nut-700 shadow-sm transition hover:bg-cream-100 disabled:opacity-60 sm:text-sm"
            >
              <RefreshCw
                className={`h-4 w-4 ${isLoading ? 'animate-spin text-sage-600' : ''}`}
              />
              Làm mới
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-white px-3 py-2 text-xs font-semibold text-nut-700 shadow-sm transition hover:bg-cream-100 sm:text-sm"
            >
              <ShoppingBag className="h-4 w-4 text-sage-600" />
              Trang bán hàng
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-nut-100 px-3 py-2 text-xs font-semibold text-nut-800 transition hover:bg-nut-300/40 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* KPI Cards */}
        <section className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-cream-300 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-nut-500">
              <span>Tổng đơn hàng</span>
              <Package className="h-4 w-4 text-nut-500" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-nut-900">
              {statusCounts['Tất cả']}
            </p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-amber-800">
              <span>Chờ xác nhận</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-amber-900">
              {statusCounts['Chờ xác nhận']}
            </p>
          </div>

          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-sky-800">
              <span>Đang giao</span>
              <Truck className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold text-sky-900">
              {statusCounts['Đang giao']}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-emerald-800">
              <span>Doanh thu hoàn tất</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-serif text-xl font-bold text-emerald-900 sm:text-2xl">
              {formatVND(completedRevenue)}
            </p>
          </div>
        </section>

        {/* Filter Bar & Search */}
        <section className="mb-5 flex flex-col gap-3 rounded-2xl border border-cream-300 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {(['Tất cả', ...SHIPPING_STATUSES] as const).map((status) => {
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-nut-700 bg-nut-700 text-white shadow-sm'
                      : 'border-cream-300 bg-cream-50 text-nut-700 hover:bg-cream-100'
                  }`}
                >
                  {status !== 'Tất cả' ? (
                    <span
                      className={`h-2 w-2 rounded-full ${
                        active ? 'bg-white' : STATUS_STYLES[status].dot
                      }`}
                    />
                  ) : null}
                  <span>{status}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-cream-200 text-nut-800'
                    }`}
                  >
                    {statusCounts[status]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-nut-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên khách hàng, SĐT hoặc mã đơn..."
              className="w-full rounded-xl border border-cream-300 bg-cream-50/50 py-2 pl-9 pr-8 text-sm text-nut-900 placeholder:text-nut-300 focus:border-sage-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage-200"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-nut-400 hover:text-nut-700"
              >
                <XCircle className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </section>

        {/* Error Alert */}
        {loadError ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{loadError}</span>
          </div>
        ) : null}

        {/* Orders Table */}
        <section className="overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1140px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-cream-300 bg-cream-100/80 text-xs font-bold uppercase tracking-wider text-nut-700">
                  <th className="px-4 py-3.5">Mã đơn</th>
                  <th className="px-4 py-3.5">Ngày đặt</th>
                  <th className="px-4 py-3.5">Tên khách hàng</th>
                  <th className="px-4 py-3.5">Số điện thoại</th>
                  <th className="px-4 py-3.5">Địa chỉ</th>
                  <th className="px-4 py-3.5">Chi tiết sản phẩm &amp; số lượng</th>
                  <th className="px-4 py-3.5 text-right">Đơn giá</th>
                  <th className="px-4 py-3.5 text-right">Thành tiền</th>
                  <th className="px-4 py-3.5">Tình trạng ship</th>
                  <th className="px-4 py-3.5">Số lượt mua</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {isLoading && orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-12 text-center text-sm text-nut-500"
                    >
                      Đang tải danh sách đơn hàng...
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-12 text-center text-sm text-nut-500"
                    >
                      {orders.length === 0
                        ? 'Chưa có đơn hàng nào trên hệ thống.'
                        : 'Không tìm thấy đơn hàng nào phù hợp với bộ lọc hiện tại.'}
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => {
                    const phoneKey =
                      order.normalized_phone || normalizePhone(order.phone);
                    const totalValidOrders =
                      purchaseMetrics.totalValidByPhone[phoneKey] ?? 0;
                    const nthPurchase = purchaseMetrics.orderRankById[order.id];
                    const statusStyle =
                      STATUS_STYLES[order.shipping_status] ??
                      STATUS_STYLES['Chờ xác nhận'];
                    const items = Array.isArray(order.items) ? order.items : [];

                    return (
                      <tr
                        key={order.id}
                        className="align-top transition hover:bg-cream-50/70"
                      >
                        {/* Mã đơn */}
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-bold text-nut-800">
                          {order.order_code}
                        </td>

                        {/* Ngày đặt */}
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-nut-700">
                          {formatDateTimeVN(order.created_at)}
                        </td>

                        {/* Tên khách hàng + Ghi chú */}
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-nut-900">
                            {order.customer_name || 'Khách hàng'}
                          </p>
                          {order.note ? (
                            <p className="mt-1 max-w-[180px] rounded-lg bg-cream-100 px-2 py-1 text-[11px] italic text-nut-700">
                              Ghi chú: {order.note}
                            </p>
                          ) : null}
                        </td>

                        {/* Số điện thoại */}
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium text-nut-900">
                          {order.phone}
                        </td>

                        {/* Địa chỉ */}
                        <td className="max-w-[210px] px-4 py-3.5 text-xs leading-relaxed text-nut-700">
                          {order.address}
                        </td>

                        {/* Chi tiết sản phẩm & số lượng */}
                        <td className="px-4 py-3.5">
                          <ul className="space-y-1.5">
                            {items.map((item, idx) => (
                              <li
                                key={`${order.id}-name-${idx}`}
                                className="whitespace-nowrap text-xs font-medium text-nut-900"
                              >
                                {item.name}{' '}
                                <span className="ml-1 inline-block rounded bg-cream-200 px-1.5 py-0.5 text-[11px] font-bold text-nut-800">
                                  × {item.quantity}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </td>

                        {/* Đơn giá */}
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <ul className="space-y-1.5">
                            {items.map((item, idx) => (
                              <li
                                key={`${order.id}-price-${idx}`}
                                className="text-xs text-nut-700"
                              >
                                {formatVND(item.unitPrice)}
                              </li>
                            ))}
                          </ul>
                        </td>

                        {/* Thành tiền */}
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          {items.length > 1 ? (
                            <ul className="mb-1.5 space-y-1 border-b border-cream-200 pb-1">
                              {items.map((item, idx) => (
                                <li
                                  key={`${order.id}-line-${idx}`}
                                  className="text-xs text-nut-500"
                                >
                                  {formatVND(item.lineTotal)}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          <span className="text-sm font-bold text-nut-900">
                            {formatVND(order.total_amount)}
                          </span>
                        </td>

                        {/* Tình trạng ship */}
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <select
                            aria-label={`Tình trạng ship đơn ${order.order_code}`}
                            value={order.shipping_status}
                            disabled={updatingOrderId === order.id}
                            onChange={(e) =>
                              handleStatusChange(
                                order.id,
                                e.target.value as ShippingStatus
                              )
                            }
                            className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus:ring-2 disabled:opacity-60 ${statusStyle.select}`}
                          >
                            {SHIPPING_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Số lượt mua */}
                        <td className="whitespace-nowrap px-4 py-3.5">
                          {order.shipping_status === 'Đã hủy' ? (
                            <div>
                              <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 ring-1 ring-rose-200">
                                Đơn đã hủy
                              </span>
                              {totalValidOrders > 0 ? (
                                <span className="mt-1 block text-[11px] text-nut-500">
                                  Đã đặt {totalValidOrders} đơn hợp lệ
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <div>
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${
                                  totalValidOrders >= 2
                                    ? 'bg-sage-100 text-sage-700 ring-sage-200'
                                    : 'bg-cream-100 text-nut-800 ring-cream-300'
                                }`}
                              >
                                Lần mua thứ {nthPurchase ?? 1}
                              </span>
                              <span className="mt-1 block text-[11px] text-nut-500">
                                Tổng: {totalValidOrders} đơn trên hệ thống
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
