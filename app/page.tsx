"use client";

import Image from "next/image";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatMoney } from "@/lib/orders";
import { appSwal } from "@/lib/swal";

type Food = {
  id: number;
  name: string;
  price: number;
  imageUrl: string | null;
  categoryId: number;
  categoryName: string;
};

type Category = {
  id: number;
  name: string;
};

export default function CustomerMenuPage() {
  const router = useRouter();

  // State เก็บรายการอาหารและหมวดหมู่ที่ดึงมาจาก API
  const [foods, setFoods] = useState<Food[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  // State สำหรับตะกร้าสินค้า { foodId: quantity }
  const [cart, setCart] = useState<Record<number, number>>({});
  const [customerName, setCustomerName] = useState("");

  // State เช็คสถานะการโหลดและส่งข้อมูล
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // State สำหรับเปิด-ปิด Modal ตะกร้าบนมือถือ
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  // ดึงข้อมูลอาหารและหมวดหมู่เมื่อโหลดหน้าเพจผ่าน useEffect ตามที่อาจารย์สอน
  useEffect(() => {
    let isCancelled = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const [foodsRes, categoriesRes] = await Promise.all([
          fetch("/api/foods", { signal: controller.signal }),
          fetch("/api/categories", { signal: controller.signal }),
        ]);

        if (!foodsRes.ok) {
          const errData = await foodsRes.json().catch(() => ({}));
          throw new Error(errData.message || "ไม่สามารถดึงข้อมูลอาหารได้");
        }
        if (!categoriesRes.ok) {
          const errData = await categoriesRes.json().catch(() => ({}));
          throw new Error(errData.message || "ไม่สามารถดึงข้อมูลหมวดหมู่ได้");
        }

        const foodsData: Food[] = await foodsRes.json();
        const categoriesData: Category[] = await categoriesRes.json();

        if (!isCancelled) {
          setFoods(foodsData);
          setCategories(categoriesData);
        }
      } catch (err: unknown) {
        if (!isCancelled) {
          if (err instanceof Error) {
            if (err.name === "AbortError") {
              setError("การเชื่อมต่อฐานข้อมูลใช้เวลานานเกินไป กรุณากดปุ่มลองใหม่อีกครั้ง");
            } else {
              setError(`เกิดข้อผิดพลาดในการโหลดข้อมูล: ${err.message}`);
            }
          } else {
            setError("เกิดข้อผิดพลาดในการโหลดข้อมูล");
          }
        }
      } finally {
        clearTimeout(timeoutId);
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, [retryCount]);

  // ฟังก์ชันเพิ่มจำนวนในตะกร้า
  function addToCart(foodId: number) {
    setCart((prev) => ({
      ...prev,
      [foodId]: Math.min(99, (prev[foodId] ?? 0) + 1),
    }));
  }

  // ฟังก์ชันลดจำนวนในตะกร้า
  function decreaseQuantity(foodId: number) {
    setCart((prev) => {
      const current = prev[foodId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[foodId];
        return next;
      }
      return { ...prev, [foodId]: current - 1 };
    });
  }

  // ฟังก์ชันลบรายการออกจากตะกร้า
  function removeFromCart(foodId: number) {
    setCart((prev) => {
      const next = { ...prev };
      delete next[foodId];
      return next;
    });
  }

  // คำนวณรายการที่เลือกและยอดรวม
  const selectedFoods = foods.filter((food) => (cart[food.id] ?? 0) > 0);
  const totalItemCount = selectedFoods.reduce((sum, food) => sum + (cart[food.id] ?? 0), 0);
  const totalPrice = selectedFoods.reduce(
    (sum, food) => sum + food.price * (cart[food.id] ?? 0),
    0
  );

  // กรองอาหารตามหมวดหมู่ที่เลือก
  const filteredFoods = selectedCategory === null
    ? foods
    : foods.filter((f) => f.categoryId === selectedCategory);

  // ฟังก์ชันส่งคำสั่งซื้อผ่าน API POST /api/orders
  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();

    if (!customerName.trim()) {
      await appSwal.fire({
        icon: "warning",
        title: "กรุณากรอกชื่อ",
        text: "กรุณากรอกชื่อลูกค้าสำหรับเรียกรับอาหาร",
      });
      return;
    }

    if (selectedFoods.length === 0) {
      await appSwal.fire({
        icon: "warning",
        title: "ตะกร้ายังว่างอยู่",
        text: "กรุณาเลือกรายการอาหารลงในตะกร้าก่อนยืนยันคำสั่งซื้อ",
      });
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        customerName: customerName.trim(),
        items: selectedFoods.map((f) => ({
          foodId: f.id,
          quantity: cart[f.id],
        })),
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "เกิดข้อผิดพลาดในการสั่งอาหาร");
      }

      // บันทึกหมายเลขออเดอร์ล่าสุดไว้ใน localStorage เพื่อให้ดูย้อนหลังได้ง่าย
      try {
        const existingHistory = JSON.parse(localStorage.getItem("my_order_history") || "[]");
        existingHistory.unshift({
          orderId: data.orderId,
          customerName: customerName.trim(),
          createdAt: new Date().toISOString(),
          total: totalPrice,
        });
        localStorage.setItem("my_order_history", JSON.stringify(existingHistory.slice(0, 10)));
      } catch {
        // ignore localStorage error
      }

      await appSwal.fire({
        icon: "success",
        title: "สั่งอาหารสำเร็จ!",
        html: `<p class="text-stone-600">หมายเลขออเดอร์ของคุณคือ <strong class="text-red-800 text-lg">#${Number(data.orderId)}</strong></p><p class="text-xs text-stone-500 mt-1">กรุณารอสักครู่เพื่อติดตามสถานะอาหาร</p>`,
        confirmButtonText: "ติดตามสถานะออเดอร์",
      });

      // ล้างตะกร้าและนำทางไปยังหน้าติดตามสถานะ
      setCart({});
      setCustomerName("");
      setIsMobileCartOpen(false);
      router.push(`/track/${data.orderId}`);
    } catch (err) {
      await appSwal.fire({
        icon: "error",
        title: "สั่งอาหารไม่สำเร็จ",
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSubmitting(false);
    }
  }

  // รูปภาพอาหารพร้อม fallback icon
  function renderFoodImage(food: Food) {
    const src = food.imageUrl || `/images/${food.name.replace(/\s+/g, "")}.png`;
    return (
      <div className="relative w-full aspect-16/10 bg-red-50 flex items-center justify-center overflow-hidden">
        {food.imageUrl ? (
          <Image
            src={src}
            alt={food.name}
            fill
            unoptimized
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.currentTarget as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <span className="text-4xl select-none">🍽️</span>
        )}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-stone-600">
        <div className="w-10 h-10 border-4 border-red-700 border-t-transparent rounded-full animate-spin"></div>
        <p className="font-semibold text-base">กำลังโหลดเมนูอาหาร...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center max-w-lg mx-auto my-12">
        <p className="font-bold text-lg mb-2">เกิดข้อผิดพลาด</p>
        <p className="text-sm mb-4">{error}</p>
        <button
          onClick={() => setRetryCount((c) => c + 1)}
          className="cursor-pointer bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-5 rounded-xl transition"
        >
          ลองใหม่อีกครั้ง
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-r from-red-900 via-red-700 to-red-700 text-white p-6 sm:p-10 shadow-lg">
        <div className="max-w-xl space-y-2">
          <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold tracking-wide uppercase">
            สั่งออนไลน์ · รับที่ร้านสะดวกทันใจ
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight font-semibold">
            ครัวตามสั่ง
          </h1>
          <p className="text-gray-200 text-sm sm:text-base leading-relaxed">
            เลือกเมนูจานโปรด สั่งง่ายไม่ต้องยืนรอคิวนาน พร้อมติดตามสถานะได้ทันที
          </p>
        </div>

        {/* Quick Cart Summary Badge */}
        {totalItemCount > 0 && (
          <div className="mt-4 sm:mt-0 sm:absolute sm:right-8 sm:bottom-8 bg-white text-stone-900 rounded-2xl px-5 py-3 shadow-md flex items-center gap-3">
            <span className="text-2xl">🛒</span>
            <div>
              <p className="text-xs text-stone-500 font-semibold">ในตะกร้าของคุณ</p>
              <p className="text-base font-bold text-red-800">
                {totalItemCount} รายการ · {formatMoney(totalPrice)}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Main Grid: Menu list on left (2/3) + Sticky Cart on right (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left Side: Category Filters & Food Cards */}
        <div className="lg:col-span-2 space-y-6">
          {/* Category Tabs */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-extrabold text-stone-800">หมวดหมู่อาหาร</h2>
              <span className="text-xs text-stone-500">พบ {filteredFoods.length} รายการ</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className={`cursor-pointer px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  selectedCategory === null
                    ? "bg-red-800 text-white shadow-md shadow-red-600/20"
                    : "bg-white text-stone-700 hover:bg-stone-100 border border-stone-200"
                }`}
              >
                ทั้งหมด ({foods.length})
              </button>
              {categories.map((cat) => {
                const count = foods.filter((f) => f.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`cursor-pointer px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                      selectedCategory === cat.id
                        ? "bg-red-800 text-white shadow-md shadow-red-600/20"
                        : "bg-white text-stone-700 hover:bg-stone-100 border border-stone-200"
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Food Cards Grid */}
          {filteredFoods.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-stone-200 text-stone-500">
              <span className="text-4xl block mb-2">🍽️</span>
              <p className="font-semibold">ไม่มีรายการอาหารในหมวดนี้</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {filteredFoods.map((food) => {
                const quantityInCart = cart[food.id] ?? 0;
                return (
                  <div
                    key={food.id}
                    className="group bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                  >
                    <div>
                      {renderFoodImage(food)}
                      <div className="p-4 space-y-1.5">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-stone-100 text-stone-600 rounded-md">
                          {food.categoryName}
                        </span>
                        <h3 className="font-bold text-base text-stone-900 group-hover:text-red-800 transition-colors">
                          {food.name}
                        </h3>
                        <p className="text-lg font-extrabold text-red-800">
                          {formatMoney(food.price)}
                        </p>
                      </div>
                    </div>

                    {/* Action Button: Directly on card with immediate feedback! */}
                    <div className="p-4 pt-0">
                      {quantityInCart > 0 ? (
                        <div className="flex items-center justify-between bg-red-50 border border-red-200 rounded-xl p-1">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(food.id)}
                            className="cursor-pointer w-9 h-9 flex items-center justify-center rounded-lg bg-white text-red-800 font-bold shadow-xs hover:bg-red-100 transition active:scale-95"
                            aria-label={`ลดจำนวน ${food.name}`}
                          >
                            −
                          </button>
                          <span className="font-black text-red-800 text-base px-2">
                            {quantityInCart} ในตะกร้า
                          </span>
                          <button
                            type="button"
                            onClick={() => addToCart(food.id)}
                            className="cursor-pointer w-9 h-9 flex items-center justify-center rounded-lg bg-red-800 text-white font-bold shadow-xs hover:bg-red-700 transition active:scale-95"
                            aria-label={`เพิ่มจำนวน ${food.name}`}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(food.id)}
                          className="cursor-pointer w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-stone-900 hover:bg-red-800 text-white transition-colors flex items-center justify-center gap-2 active:scale-98"
                        >
                          <span>+</span>
                          <span>เพิ่มลงตะกร้า</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Side: Sticky Shopping Cart (Desktop) */}
        <aside className="hidden lg:block lg:sticky lg:top-20 bg-white rounded-3xl border border-stone-200 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-stone-100">
            <h2 className="text-xl font-extrabold text-stone-900 flex items-center gap-2">
              <span>🛒</span>
              <span>ตะกร้าของคุณ</span>
            </h2>
            <span className="text-xs font-bold px-2.5 py-1 bg-red-100 text-red-800 rounded-full border border-red-200">
              {totalItemCount} รายการ
            </span>
          </div>

          {selectedFoods.length === 0 ? (
            <div className="py-12 text-center text-stone-400 space-y-2">
              <span className="text-4xl block">🧺</span>
              <p className="text-sm font-semibold text-stone-500">ตะกร้ายังว่างอยู่</p>
              <p className="text-xs">กดปุ่ม &quot;+ เพิ่มลงตะกร้า&quot; ที่เมนูอาหารเพื่อสั่งอาหาร</p>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} className="mt-4 space-y-5">
              {/* Selected Items List */}
              <div className="max-h-72 overflow-y-auto space-y-3 pr-1 divide-y divide-stone-100">
                {selectedFoods.map((food) => {
                  const qty = cart[food.id] ?? 0;
                  return (
                    <div key={food.id} className="pt-3 first:pt-0 flex items-center justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-stone-900 truncate">{food.name}</p>
                        <p className="text-xs text-stone-500">
                          {formatMoney(food.price)} × {qty} = <span className="font-semibold text-stone-800">{formatMoney(food.price * qty)}</span>
                        </p>
                      </div>

                      {/* Stepper & Delete */}
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center border border-stone-200 rounded-lg overflow-hidden bg-stone-50">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(food.id)}
                            className="cursor-pointer w-7 h-7 flex items-center justify-center text-stone-700 hover:bg-stone-200 text-sm font-bold"
                          >
                            −
                          </button>
                          <span className="w-7 text-center text-xs font-bold">{qty}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(food.id)}
                            className="cursor-pointer w-7 h-7 flex items-center justify-center text-stone-700 hover:bg-stone-200 text-sm font-bold"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(food.id)}
                          className="cursor-pointer text-stone-400 hover:text-red-600 p-1 text-sm transition"
                          title="ลบรายการนี้"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Price Calculation */}
              <div className="pt-4 border-t border-stone-200 space-y-1.5 text-sm">
                <div className="flex justify-between font-extrabold text-lg text-stone-900 pt-2 border-t border-stone-100">
                  <span>ยอดรวมทั้งสิ้น</span>
                  <span className="text-red-800">{formatMoney(totalPrice)}</span>
                </div>
              </div>

              {/* Customer Name Input */}
              <div className="space-y-1.5">
                <label htmlFor="customerName" className="block text-xs font-bold text-stone-700">
                  ชื่อสำหรับเรียกรับอาหาร <span className="text-red-500">*</span>
                </label>
                <input
                  id="customerName"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="เช่น พี่ต้น โต๊ะ 3, คุณก้อง"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 focus:outline-none focus:ring-2 focus:ring-stone-700 focus:border-stone-500 text-sm font-medium"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer disabled:cursor-not-allowed w-full py-3.5 px-4 rounded-xl font-bold text-white bg-red-800 hover:bg-red-700 transition shadow-md shadow-red-800/30 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>กำลังส่งคำสั่งซื้อ...</span>
                  </>
                ) : (
                  <>
                    <span>ยืนยันคำสั่งซื้อ</span>
                  </>
                )}
              </button>
            </form>
          )}
        </aside>
      </div>

      {/* Floating Bottom Cart Bar for Mobile View */}
      {totalItemCount > 0 && (
        <div className="lg:hidden fixed bottom-4 inset-x-4 z-40">
          <div className="bg-stone-900 text-white rounded-2xl p-4 shadow-xl flex items-center justify-between border border-stone-800">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-red-500 flex items-center justify-center text-lg font-bold">
                {totalItemCount}
              </span>
              <div>
                <p className="text-xs text-stone-400 font-semibold">ยอดรวมอาหาร</p>
                <p className="text-base font-extrabold text-white">{formatMoney(totalPrice)}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileCartOpen(true)}
              className="cursor-pointer py-2.5 px-5 bg-red-800 hover:bg-red-700 text-white font-extrabold text-sm rounded-xl transition shadow-md"
            >
              ดูตะกร้า / สั่งซื้อ
            </button>
          </div>
        </div>
      )}

      {/* Mobile Cart Modal Drawer */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">
            {/* Modal Header */}
            <div className="p-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
              <h2 className="text-lg font-extrabold text-stone-900 flex items-center gap-2">
                <span>🛒</span>
                <span>ตะกร้าสินค้า ({totalItemCount} รายการ)</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsMobileCartOpen(false)}
                className="cursor-pointer w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center font-bold text-stone-600 hover:bg-stone-300"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="divide-y divide-stone-100">
                {selectedFoods.map((food) => {
                  const qty = cart[food.id] ?? 0;
                  return (
                    <div key={food.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-stone-900 text-sm">{food.name}</p>
                        <p className="text-xs text-red-700 font-semibold">
                          {formatMoney(food.price)} × {qty} = {formatMoney(food.price * qty)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center border border-stone-200 rounded-lg bg-stone-50">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(food.id)}
                            className="cursor-pointer w-8 h-8 flex items-center justify-center font-bold text-stone-700"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-sm font-bold">{qty}</span>
                          <button
                            type="button"
                            onClick={() => addToCart(food.id)}
                            className="cursor-pointer w-8 h-8 flex items-center justify-center font-bold text-stone-700"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(food.id)}
                          className="cursor-pointer text-stone-400 hover:text-red-500 p-1"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-stone-200 flex justify-between font-black text-lg">
                <span>ยอดรวม</span>
                <span className="text-red-700">{formatMoney(totalPrice)}</span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-stone-700">ชื่อลูกค้าสำหรับเรียกรับอาหาร *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="กรอกชื่อของคุณ"
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm font-medium"
                />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="cursor-pointer disabled:cursor-not-allowed w-full py-3.5 bg-red-800 hover:bg-red-700 text-white font-extrabold rounded-xl shadow-lg transition"
              >
                {submitting ? "กำลังส่งคำสั่งซื้อ..." : `ยืนยันสั่งซื้อ (${formatMoney(totalPrice)})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
