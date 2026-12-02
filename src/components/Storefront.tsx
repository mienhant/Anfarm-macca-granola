'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Leaf,
  MapPin,
  Minus,
  PackageCheck,
  Phone,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
  FileText,
  ClipboardList,
  AlertCircle,
} from 'lucide-react';
import { PRODUCTS } from '@/config/products';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
} from '@/lib/supabase';
import {
  formatVND,
  generateOrderCode,
  isValidVietnamesePhone,
  normalizePhone,
} from '@/lib/format';
import { OrderItem, OrderRecord } from '@/types/order';

interface FormState {
  customerName: string;
  phone: string;
  address: string;
  note: string;
}

const INITIAL_FORM: FormState = {
  customerName: '',
  phone: '',
  address: '',
  note: '',
};

export default function Storefront() {
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(PRODUCTS.map((p) => [p.id, 0]))
  );
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  const selectedItems: OrderItem[] = useMemo(() => {
    return PRODUCTS.map((product) => {
      const qty = quantities[product.id] ?? 0;
      return {
        productId: product.id,
        name: `${product.name} (${product.weight})`,
        weight: product.weight,
        unitPrice: product.price,
        quantity: qty,
        lineTotal: qty * product.price,
      };
    }).filter((item) => item.quantity > 0);
  }, [quantities]);

  const totalQuantity = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const totalAmount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [selectedItems]
  );

  const updateQuantity = (productId: string, nextQty: number) => {
    const clamped = Math.max(0, Math.min(99, Number.isNaN(nextQty) ? 0 : nextQty));
    setQuantities((prev) => ({ ...prev, [productId]: clamped }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleFieldChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (selectedItems.length === 0) {
      setErrorMessage('Vui lòng chọn ít nhất 1 sản phẩm trước khi đặt hàng.');
      return;
    }

    const trimmedPhone = form.phone.trim();
    if (!trimmedPhone) {
      setErrorMessage('Vui lòng nhập số điện thoại để shop liên hệ giao hàng.');
      return;
    }

    if (!isValidVietnamesePhone(trimmedPhone)) {
      setErrorMessage(
        'Số điện thoại chưa đúng định dạng (ví dụ hợp lệ: 0912345678).'
      );
      return;
    }

    const trimmedAddress = form.address.trim();
    if (!trimmedAddress) {
      setErrorMessage('Vui lòng nhập địa chỉ giao hàng.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage(
        'Chưa cấu hình kết nối Supabase. Vui lòng kiểm tra biến môi trường NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const orderPayload = {
        order_code: generateOrderCode(),
        customer_name: form.customerName.trim() || 'Khách hàng',
        phone: trimmedPhone,
        normalized_phone: normalizePhone(trimmedPhone),
        address: trimmedAddress,
        note: form.note.trim(),
        items: selectedItems,
        total_amount: totalAmount,
        shipping_status: 'Chờ xác nhận' as const,
      };

      const { data, error } = await supabase
        .from('orders')
        .insert(orderPayload)
        .select()
        .single();

      if (error) {
        throw error;
      }

      setCompletedOrder(data as OrderRecord);
      setQuantities(Object.fromEntries(PRODUCTS.map((p) => [p.id, 0])));
      setForm(INITIAL_FORM);
    } catch (err: unknown) {
      setErrorMessage(formatSupabaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetSuccess = () => {
    setCompletedOrder(null);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-50 text-nut-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-cream-300/80 bg-cream-50/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-100 text-sage-700 ring-1 ring-sage-200">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-serif text-lg font-bold tracking-tight text-nut-800 sm:text-xl">
                Anfarm
              </span>
              <span className="block text-xs text-nut-500">
                Hạt Macca &amp; Granola Tự Nhiên
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-medium text-sage-700 sm:inline-flex">
              <Sparkles className="h-3.5 w-3.5" />
              Rang sấy mới mỗi tuần
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cream-300 bg-white px-3.5 py-2 text-xs font-semibold text-nut-700 shadow-sm transition hover:border-nut-300 hover:bg-cream-100 sm:text-sm"
            >
              <ClipboardList className="h-4 w-4 text-nut-500" />
              Quản lý đơn
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        {/* Hero Section */}
        <section className="relative mb-8 overflow-hidden rounded-3xl border border-cream-300 bg-gradient-to-br from-cream-100 via-cream-50 to-sage-50 p-6 shadow-sm sm:p-9">
          <div className="relative z-10 max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-sage-200 bg-white/80 px-3.5 py-1 text-xs font-semibold text-sage-700">
              <Leaf className="h-3.5 w-3.5 text-sage-600" />
              Nông sản sạch Tây Nguyên • Dinh dưỡng lành mạnh
            </div>
            <h1 className="font-serif text-2xl font-bold leading-snug text-nut-900 sm:text-4xl">
              Hạt Macca Kbang &amp; Granola Siêu Hạt
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-nut-700 sm:text-base">
              Hương vị tự nhiên, giòn bùi nguyên bản, đóng hộp 500g tiện lợi cho cả gia đình.
              Chọn số lượng sản phẩm bên dưới và đặt hàng nhanh chóng chỉ trong 30 giây.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-nut-700 sm:gap-5 sm:text-sm">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-sage-600" />
                100% không chất bảo quản
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-sage-600" />
                Giao hàng toàn quốc
              </span>
              <span className="inline-flex items-center gap-1.5">
                <PackageCheck className="h-4 w-4 text-sage-600" />
                Kiểm tra hàng trước khi thanh toán
              </span>
            </div>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-sage-200/40 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 right-24 h-44 w-44 rounded-full bg-nut-300/20 blur-2xl"
          />
        </section>

        {/* Order Success View */}
        {completedOrder ? (
          <section className="mx-auto max-w-2xl rounded-3xl border border-sage-200 bg-white p-6 shadow-md sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-100 text-sage-600 ring-4 ring-sage-50">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-4 font-serif text-2xl font-bold text-nut-900">
                Đặt hàng thành công!
              </h2>
              <p className="mt-1.5 text-sm text-nut-700">
                Cảm ơn bạn đã tin chọn <span className="font-semibold">Anfarm</span>. Shop sẽ
                sớm liên hệ xác nhận và gửi hàng đến bạn.
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-cream-100 px-4 py-1.5 text-sm font-semibold text-nut-800 ring-1 ring-cream-300">
                Mã đơn hàng: <span className="text-sage-700">{completedOrder.order_code}</span>
              </div>
            </div>

            <div className="mt-6 space-y-4 rounded-2xl border border-cream-300 bg-cream-50/70 p-5 text-sm">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <span className="text-xs text-nut-500">Khách hàng</span>
                  <p className="font-semibold text-nut-900">{completedOrder.customer_name}</p>
                </div>
                <div>
                  <span className="text-xs text-nut-500">Số điện thoại</span>
                  <p className="font-semibold text-nut-900">{completedOrder.phone}</p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-xs text-nut-500">Địa chỉ giao hàng</span>
                  <p className="font-medium text-nut-900">{completedOrder.address}</p>
                </div>
                {completedOrder.note ? (
                  <div className="sm:col-span-2">
                    <span className="text-xs text-nut-500">Ghi chú</span>
                    <p className="italic text-nut-700">{completedOrder.note}</p>
                  </div>
                ) : null}
              </div>

              <div className="border-t border-cream-300 pt-4">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-nut-500">
                  Chi tiết sản phẩm đã đặt
                </h3>
                <ul className="space-y-2">
                  {completedOrder.items.map((item) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-3 text-nut-800"
                    >
                      <div>
                        <span className="font-medium">{item.name}</span>
                        <span className="ml-2 text-xs text-nut-500">
                          ({formatVND(item.unitPrice)} × {item.quantity})
                        </span>
                      </div>
                      <span className="font-semibold text-nut-900">
                        {formatVND(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between border-t border-cream-300 pt-3">
                <span className="text-base font-bold text-nut-900">Tổng thanh toán</span>
                <span className="text-xl font-bold text-nut-700">
                  {formatVND(completedOrder.total_amount)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={handleResetSuccess}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-nut-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-nut-800"
              >
                <ShoppingBag className="h-4 w-4" />
                Đặt đơn hàng mới
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-cream-300 bg-white px-5 py-3 text-sm font-semibold text-nut-700 transition hover:bg-cream-100"
              >
                Xem trên trang quản lý
              </Link>
            </div>
          </section>
        ) : (
          /* Two-column Storefront Grid */
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Product List Column */}
            <section className="space-y-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-nut-900 sm:text-2xl">
                  Chọn sản phẩm
                </h2>
                <span className="text-xs font-medium text-nut-500 sm:text-sm">
                  {PRODUCTS.length} sản phẩm đang bán
                </span>
              </div>

              <div className="space-y-5">
                {PRODUCTS.map((product) => {
                  const qty = quantities[product.id] ?? 0;
                  const lineTotal = qty * product.price;
                  const isSelected = qty > 0;

                  return (
                    <article
                      key={product.id}
                      className={`group overflow-hidden rounded-3xl border bg-white p-4 shadow-sm transition-all sm:p-5 ${
                        isSelected
                          ? 'border-sage-400 ring-2 ring-sage-200/70'
                          : 'border-cream-300 hover:border-nut-300'
                      }`}
                    >
                      <div className="flex flex-col gap-5 sm:flex-row">
                        {/* Product Image */}
                        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-cream-100 sm:h-48 sm:w-48">
                          <img
                            src={product.image}
                            alt={`${product.name} (${product.weight})`}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-nut-800 shadow-sm backdrop-blur-sm">
                            {product.badge}
                          </span>
                        </div>

                        {/* Product Info & Quantity Controls */}
                        <div className="flex flex-1 flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h3 className="font-serif text-lg font-bold text-nut-900 sm:text-xl">
                                  {product.name}
                                </h3>
                                <span className="inline-block rounded-md bg-cream-100 px-2 py-0.5 text-xs font-medium text-nut-700">
                                  {product.weight}
                                </span>
                              </div>
                              <div className="text-right">
                                <span className="block text-[11px] text-nut-500">Đơn giá</span>
                                <span className="text-lg font-bold text-nut-700 sm:text-xl">
                                  {formatVND(product.price)}
                                </span>
                              </div>
                            </div>

                            <p className="mt-2.5 text-sm leading-relaxed text-nut-700">
                              {product.description}
                            </p>

                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {product.highlights.map((tag) => (
                                <span
                                  key={tag}
                                  className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2.5 py-0.5 text-[11px] font-medium text-sage-700 ring-1 ring-sage-200/70"
                                >
                                  <Leaf className="h-2.5 w-2.5" />
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Quantity Stepper & Line Total */}
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-cream-200 pt-4">
                            <div className="flex items-center gap-2">
                              <span className="mr-1 text-xs font-semibold text-nut-700">
                                Số lượng:
                              </span>
                              <div className="inline-flex items-center rounded-xl border border-cream-300 bg-cream-50 p-1">
                                <button
                                  type="button"
                                  aria-label={`Giảm số lượng ${product.name}`}
                                  onClick={() => updateQuantity(product.id, qty - 1)}
                                  disabled={qty === 0}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-nut-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-35"
                                >
                                  <Minus className="h-4 w-4" />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={99}
                                  aria-label={`Số lượng ${product.name}`}
                                  value={qty}
                                  onChange={(e) =>
                                    updateQuantity(product.id, parseInt(e.target.value, 10))
                                  }
                                  className="w-11 bg-transparent text-center text-sm font-bold text-nut-900 focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />
                                <button
                                  type="button"
                                  aria-label={`Tăng số lượng ${product.name}`}
                                  onClick={() => updateQuantity(product.id, qty + 1)}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-nut-700 text-white transition hover:bg-nut-800"
                                >
                                  <Plus className="h-4 w-4" />
                                </button>
                              </div>
                            </div>

                            <div className="text-right">
                              <span className="block text-[11px] text-nut-500">
                                Thành tiền món này
                              </span>
                              <span
                                className={`text-base font-bold ${
                                  isSelected ? 'text-sage-700' : 'text-nut-300'
                                }`}
                              >
                                {formatVND(lineTotal)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Checkout Summary & Customer Info Form */}
            <aside className="lg:sticky lg:top-24 lg:col-span-5">
              <div className="rounded-3xl border border-cream-300 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between border-b border-cream-200 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-nut-100 text-nut-700">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg font-bold text-nut-900">
                        Thông tin đặt hàng
                      </h2>
                      <p className="text-xs text-nut-500">
                        {totalQuantity > 0
                          ? `Đã chọn ${totalQuantity} hộp sản phẩm`
                          : 'Chưa có sản phẩm nào được chọn'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Order Cart Breakdown */}
                <div className="mt-4 rounded-2xl bg-cream-50 p-4 ring-1 ring-cream-200">
                  {selectedItems.length === 0 ? (
                    <p className="text-center text-xs text-nut-500">
                      Hãy bấm dấu <span className="font-bold text-nut-700">+</span> ở sản phẩm
                      bên cạnh để thêm vào đơn hàng.
                    </p>
                  ) : (
                    <div className="space-y-2.5 text-sm">
                      {selectedItems.map((item) => (
                        <div
                          key={item.productId}
                          className="flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-nut-900">{item.name}</p>
                            <p className="text-xs text-nut-500">
                              {formatVND(item.unitPrice)} × {item.quantity}
                            </p>
                          </div>
                          <span className="shrink-0 font-semibold text-nut-900">
                            {formatVND(item.lineTotal)}
                          </span>
                        </div>
                      ))}

                      <div className="flex items-center justify-between border-t border-cream-300 pt-2.5">
                        <span className="font-bold text-nut-900">Tổng tiền đơn hàng</span>
                        <span className="text-xl font-bold text-nut-700">
                          {formatVND(totalAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Customer Form */}
                <form onSubmit={handleSubmitOrder} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="customerName"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-nut-800"
                    >
                      <User className="h-3.5 w-3.5 text-nut-500" />
                      Tên khách hàng
                    </label>
                    <input
                      id="customerName"
                      type="text"
                      value={form.customerName}
                      onChange={(e) => handleFieldChange('customerName', e.target.value)}
                      placeholder="Ví dụ: Chị Minh Anh"
                      className="w-full rounded-xl border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-nut-900 placeholder:text-nut-300 focus:border-sage-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage-200"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="phone"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-nut-800"
                    >
                      <Phone className="h-3.5 w-3.5 text-nut-500" />
                      Số điện thoại <span className="text-rose-600">*</span>
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      required
                      value={form.phone}
                      onChange={(e) => handleFieldChange('phone', e.target.value)}
                      placeholder="Ví dụ: 0912 345 678"
                      className="w-full rounded-xl border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-nut-900 placeholder:text-nut-300 focus:border-sage-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage-200"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="address"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-nut-800"
                    >
                      <MapPin className="h-3.5 w-3.5 text-nut-500" />
                      Địa chỉ giao hàng <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      id="address"
                      required
                      rows={2}
                      value={form.address}
                      onChange={(e) => handleFieldChange('address', e.target.value)}
                      placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                      className="w-full resize-none rounded-xl border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-nut-900 placeholder:text-nut-300 focus:border-sage-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage-200"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="note"
                      className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-nut-800"
                    >
                      <FileText className="h-3.5 w-3.5 text-nut-500" />
                      Ghi chú
                    </label>
                    <input
                      id="note"
                      type="text"
                      value={form.note}
                      onChange={(e) => handleFieldChange('note', e.target.value)}
                      placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                      className="w-full rounded-xl border border-cream-300 bg-cream-50/50 px-3.5 py-2.5 text-sm text-nut-900 placeholder:text-nut-300 focus:border-sage-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sage-200"
                    />
                  </div>

                  {errorMessage ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-nut-700 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-nut-900/10 transition hover:bg-nut-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {isSubmitting
                      ? 'Đang gửi đơn hàng...'
                      : totalAmount > 0
                        ? `Đặt hàng • ${formatVND(totalAmount)}`
                        : 'Đặt hàng'}
                  </button>
                </form>
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-cream-300/70 bg-cream-100/60 py-5 text-center text-xs text-nut-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Anfarm — Hạt Macca Kbang &amp; Granola Siêu Hạt.</p>
          <p>Hương vị tự nhiên • Giao hàng tận tâm</p>
        </div>
      </footer>
    </div>
  );
}
