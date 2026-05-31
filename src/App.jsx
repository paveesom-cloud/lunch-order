import React, { useEffect, useMemo, useState } from "react";
import { Plus, Minus, ShoppingCart, CheckCircle2, Copy, Store, Languages } from "lucide-react";
import { motion } from "framer-motion";

const API_URL = "https://script.google.com/macros/s/AKfycbxwQhD3zXerdvJOzH1HCDdAgYX2x6Wep9at8hL-U0tq3QBSdwrAPu8mUFo_i3SDeOteRw/exec";
const fallbackImage = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80";

const defaultEmployees = ["ส้ม", "Wang", "Chen", "Li", "Amy", "Raya", "สายฝน", "อื่น ๆ"]; 
const categories = ["ทั้งหมด", "ข้าว", "เส้น", "เครื่องดื่ม", "ผลไม้"];
const menuTypes = ["ทั้งหมด", "ตามสั่ง", "เมนูของร้าน", "ผลไม้"];
const sizes = ["ธรรมดา", "พิเศษ"];

export default function App() {
  const [menu, setMenu] = useState([]);
  const [stores, setStores] = useState(["ทั้งหมด"]);
  const [employees, setEmployees] = useState(defaultEmployees);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState({});

  const [language, setLanguage] = useState("TH");
  const [selectedStore, setSelectedStore] = useState("ทั้งหมด");
  const [selectedCategory, setSelectedCategory] = useState("ทั้งหมด");
  const [selectedMenuType, setSelectedMenuType] = useState("ทั้งหมด");
  const [search, setSearch] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customCustomerName, setCustomCustomerName] = useState("");
  const [newEmployeeName, setNewEmployeeName] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [newMenu, setNewMenu] = useState({
    store: "",
    nameTh: "",
    nameZh: "",
    normalPrice: "",
    specialPrice: "",
    category: "ข้าว",
    menuType: "ตามสั่ง",
    imageUrl: "",
  });

  const finalCustomerName = customerName === "อื่น ๆ" ? customCustomerName.trim() : customerName.trim();

  useEffect(() => {
    loadStores();
    loadEmployees();
    loadMenu();
  }, []);

  const loadStores = async () => {
    try {
      const res = await fetch(`${API_URL}?action=getStores`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setStores(["ทั้งหมด", ...data.map((s) => s.storeName)]);
      }
    } catch (err) {
      console.error(err);
      setMessage("โหลดรายชื่อร้านค้าไม่สำเร็จ");
    }
  };

  const loadEmployees = async () => {
    try {
      const res = await fetch(`${API_URL}?action=getEmployees`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setEmployees([...data.map((e) => e.name), "อื่น ๆ"]);
      }
    } catch (err) {
      console.error(err);
      setMessage("โหลดรายชื่อผู้สั่งไม่สำเร็จ");
    }
  };

  const loadMenu = async () => {
    try {
      setLoading(true);
      setMessage("กำลังโหลดเมนูจาก Google Sheet...");
      const res = await fetch(`${API_URL}?action=getMenu`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setMenu(data);
        setMessage("โหลดข้อมูลจาก Google Sheet แล้ว");
      }
    } catch (err) {
      console.error(err);
      setMessage("โหลดเมนูไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  const displayName = (item) => language === "ZH" ? item.nameZh || item.nameTh : item.nameTh;

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      const keyword = search.toLowerCase();
      const matchStore = selectedStore === "ทั้งหมด" || item.store === selectedStore;
      const matchCategory = selectedCategory === "ทั้งหมด" || item.category === selectedCategory;
      const matchType = selectedMenuType === "ทั้งหมด" || item.menuType === selectedMenuType;
      const matchSearch =
        item.nameTh?.toLowerCase().includes(keyword) ||
        item.nameZh?.toLowerCase().includes(keyword) ||
        item.store?.toLowerCase().includes(keyword);
      return matchStore && matchCategory && matchType && matchSearch;
    });
  }, [menu, selectedStore, selectedCategory, selectedMenuType, search]);

  const cartItems = useMemo(() => {
    return Object.entries(cart)
      .map(([key, qty]) => {
        const [id, size] = key.split("__");
        const item = menu.find((m) => String(m.id) === String(id));
        if (!item) return null;
        const price = size === "พิเศษ" ? Number(item.specialPrice) : Number(item.normalPrice);
        return { ...item, cartKey: key, size, qty, price, subtotal: price * qty };
      })
      .filter(Boolean);
  }, [cart, menu]);

  const cartTotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  const totalAll = orders.reduce((sum, order) => sum + order.total, 0);
  const paidTotal = orders.filter((o) => o.isPaid).reduce((sum, order) => sum + order.total, 0);
  const unpaidTotal = totalAll - paidTotal;

  const addToCart = (item, size) => {
    const key = `${item.id}__${size}`;
    setCart((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  };

  const decreaseCart = (key) => {
    setCart((prev) => {
      const next = { ...prev };
      if ((next[key] || 0) <= 1) delete next[key];
      else next[key] -= 1;
      return next;
    });
  };

  const addEmployee = async () => {
    const name = newEmployeeName.trim();
    if (!name) return;

    try {
      setMessage("กำลังเพิ่มชื่อผู้สั่ง...");
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "addEmployee", name }),
      });
      const data = await res.json();
      if (data.ok) {
        setNewEmployeeName("");
        await loadEmployees();
        setMessage("เพิ่มชื่อผู้สั่งแล้ว");
      }
    } catch (err) {
      console.error(err);
      setMessage("เพิ่มชื่อผู้สั่งไม่สำเร็จ");
    }
  };

  const addMenu = async () => {
    if (!newMenu.store || !newMenu.nameTh || !newMenu.normalPrice) {
      alert("กรุณาใส่ ร้าน / เมนูไทย / ราคาธรรมดา");
      return;
    }

    try {
      setMessage("กำลังเพิ่มเมนู...");
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
          action: "addMenu",
          store: newMenu.store,
          nameTh: newMenu.nameTh,
          nameZh: newMenu.nameZh,
          normalPrice: Number(newMenu.normalPrice),
          specialPrice: Number(newMenu.specialPrice || newMenu.normalPrice),
          category: newMenu.category,
          menuType: newMenu.menuType,
          imageUrl: newMenu.imageUrl,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setNewMenu({
          store: "",
          nameTh: "",
          nameZh: "",
          normalPrice: "",
          specialPrice: "",
          category: "ข้าว",
          menuType: "ตามสั่ง",
          imageUrl: "",
        });
        await loadMenu();
        setMessage("เพิ่มเมนูลง Google Sheet แล้ว");
      } else {
        setMessage(data.message || "เพิ่มเมนูไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
      setMessage("เพิ่มเมนูไม่สำเร็จ");
    }
  };

  const deleteMenu = async (menuId) => {
    if (!confirm("ต้องการลบ/ปิดเมนูนี้ใช่ไหม?")) return;

    try {
      setMessage("กำลังปิดเมนู...");
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "deleteMenu", menuId }),
      });
      const data = await res.json();
      if (data.ok) {
        await loadMenu();
        setMessage("ปิดเมนูแล้ว");
      }
    } catch (err) {
      console.error(err);
      setMessage("ปิดเมนูไม่สำเร็จ");
    }
  };

  const submitOrder = async () => {
    if (!finalCustomerName || cartItems.length === 0) return;

    const localOrder = {
      id: Date.now(),
      customerName: finalCustomerName,
      items: cartItems,
      total: cartTotal,
      note: orderNote,
      isPaid: false,
      paidAt: "",
      time: new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }),
    };

    try {
      setMessage("กำลังบันทึกออเดอร์...");
      const res = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({
          action: "addOrder",
          customerName: finalCustomerName,
          note: orderNote,
          total: cartTotal,
          items: cartItems,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        localOrder.id = data.orderId;
        setMessage("บันทึกออเดอร์ลง Google Sheet แล้ว");
      }
    } catch (err) {
      console.error(err);
      setMessage("บันทึกลง Google Sheet ไม่สำเร็จ แต่แสดงบนหน้าจอไว้ก่อน");
    }

    setOrders((prev) => [localOrder, ...prev]);
    setCart({});
    setCustomerName("");
    setCustomCustomerName("");
    setOrderNote("");
  };

  const togglePaid = async (orderId) => {
    const order = orders.find((o) => o.id === orderId);
    const nextPaid = !order?.isPaid;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, isPaid: nextPaid, paidAt: nextPaid ? new Date().toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) : "" }
          : o
      )
    );

    try {
      await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "updatePayment", orderId, isPaid: nextPaid }),
      });
      setMessage("อัปเดตสถานะชำระเงินแล้ว");
    } catch (err) {
      console.error(err);
      setMessage("อัปเดตสถานะใน Google Sheet ไม่สำเร็จ");
    }
  };

  const summaryByItem = useMemo(() => {
    const map = {};
    orders.forEach((order) => {
      order.items.forEach((item) => {
        const key = `${item.store}__${item.nameTh}__${item.size}`;
        if (!map[key]) {
          map[key] = {
            store: item.store,
            nameTh: item.nameTh,
            nameZh: item.nameZh,
            size: item.size,
            imageUrl: item.imageUrl,
            qty: 0,
            total: 0,
            customers: [],
          };
        }
        map[key].qty += item.qty;
        map[key].total += item.subtotal;
        map[key].customers.push({ name: order.customerName, qty: item.qty, amount: item.subtotal, isPaid: order.isPaid });
      });
    });
    return Object.values(map).sort((a, b) => a.store.localeCompare(b.store, "th"));
  }, [orders]);

  const summaryText = useMemo(() => {
    const group = {};
    summaryByItem.forEach((item) => {
      if (!group[item.store]) group[item.store] = [];
      group[item.store].push(item);
    });

    return Object.entries(group)
      .map(([store, items]) => {
        const lines = items.map((item) => `${item.nameTh} (${item.size}) ${item.qty} กล่อง`);
        const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
        return [store, ...lines, `รวม ${totalQty} กล่อง`].join("\n");
      })
      .join("\n\n");
  }, [summaryByItem]);

  const copySummary = async () => {
    if (!summaryText) return;
    await navigator.clipboard.writeText(summaryText);
    alert("คัดลอกสรุปแล้ว เอาไปวางใน Line ได้เลย");
  };

  return (
    <div className="min-h-screen bg-orange-50 p-4 md:p-8 text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-3xl shadow-sm p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">แอปสั่งอาหารกลางวัน</h1>
            <p className="text-slate-500 mt-1">เมนูจาก Google Sheet + รายชื่อร้านจาก Sheet Stores</p>
            {message && <p className="text-orange-600 font-semibold text-sm mt-2">{message}</p>}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-900 text-white rounded-2xl p-4"><p className="text-xs">ยอดรวม</p><p className="text-2xl font-bold">฿{totalAll}</p></div>
            <div className="bg-green-600 text-white rounded-2xl p-4"><p className="text-xs">ชำระแล้ว</p><p className="text-2xl font-bold">฿{paidTotal}</p></div>
            <div className="bg-red-500 text-white rounded-2xl p-4"><p className="text-xs">ค้างชำระ</p><p className="text-2xl font-bold">฿{unpaidTotal}</p></div>
          </div>
        </header>

        <section className="bg-white rounded-3xl shadow-sm p-5 flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="flex items-center gap-2 font-bold"><Languages className="w-5 h-5 text-orange-600" /> ภาษา</div>
          <div className="grid grid-cols-2 gap-2 w-full md:w-auto">
            <button onClick={() => setLanguage("TH")} className={`px-5 py-3 rounded-2xl font-bold ${language === "TH" ? "bg-orange-500 text-white" : "bg-slate-100"}`}>ไทย</button>
            <button onClick={() => setLanguage("ZH")} className={`px-5 py-3 rounded-2xl font-bold ${language === "ZH" ? "bg-orange-500 text-white" : "bg-slate-100"}`}>中文</button>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <main className="lg:col-span-2 space-y-5">
            <section className="bg-white rounded-3xl shadow-sm p-5 space-y-4">
              <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
                <h2 className="text-xl font-bold">เมนูอาหาร {loading ? "(กำลังโหลด...)" : ""}</h2>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาเมนู..." className="px-4 py-3 rounded-2xl border border-slate-200 w-full md:w-72" />
              </div>

              <Filter title="ร้านอาหาร" items={stores} value={selectedStore} onChange={setSelectedStore} />
              <Filter title="ประเภทเมนู" items={menuTypes} value={selectedMenuType} onChange={setSelectedMenuType} />
              <Filter title="หมวดอาหาร" items={categories} value={selectedCategory} onChange={setSelectedCategory} />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredMenu.map((item) => (
                  <motion.div key={item.id} layout className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
                    <img src={item.imageUrl || fallbackImage} alt={item.nameTh} className="w-full h-40 object-cover" onError={(e) => (e.currentTarget.src = fallbackImage)} />
                    <div className="p-4 space-y-3">
                      <div>
                        <div className="flex flex-wrap gap-2 items-center">
                          <h3 className="font-bold text-lg">{displayName(item)}</h3>
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">{item.store}</span>
                          <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded-full">{item.menuType}</span>
                        </div>
                        <p className="text-sm text-slate-500">{language === "TH" ? item.nameZh : item.nameTh}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {sizes.map((size) => {
                          const price = size === "พิเศษ" ? item.specialPrice : item.normalPrice;
                          return <button key={size} onClick={() => addToCart(item, size)} className="bg-orange-500 hover:bg-orange-600 text-white rounded-2xl py-3 font-bold flex justify-center gap-2"><Plus className="w-5 h-5" /> {size} ฿{price}</button>;
                        })}
                      </div>
                      <button onClick={() => deleteMenu(item.id)} className="mt-3 w-full bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl py-2 font-bold text-sm">
                        ปิด/ลบเมนูนี้
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-3xl shadow-sm p-5 space-y-4">
              <h2 className="text-xl font-bold">Admin: เพิ่มเมนูใหม่</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                <select value={newMenu.store} onChange={(e) => setNewMenu({ ...newMenu, store: e.target.value })} className="px-4 py-3 rounded-2xl border border-slate-200 bg-white">
                  <option value="">เลือกร้าน</option>
                  {stores.filter((s) => s !== "ทั้งหมด").map((s) => <option key={s}>{s}</option>)}
                </select>
                <input value={newMenu.nameTh} onChange={(e) => setNewMenu({ ...newMenu, nameTh: e.target.value })} placeholder="เมนูไทย" className="px-4 py-3 rounded-2xl border border-slate-200" />
                <input value={newMenu.nameZh} onChange={(e) => setNewMenu({ ...newMenu, nameZh: e.target.value })} placeholder="เมนูจีน" className="px-4 py-3 rounded-2xl border border-slate-200" />
                <select value={newMenu.menuType} onChange={(e) => setNewMenu({ ...newMenu, menuType: e.target.value })} className="px-4 py-3 rounded-2xl border border-slate-200 bg-white">
                  <option>ตามสั่ง</option>
                  <option>เมนูของร้าน</option>
                  <option>ผลไม้</option>
                </select>
                <input value={newMenu.normalPrice} onChange={(e) => setNewMenu({ ...newMenu, normalPrice: e.target.value })} placeholder="ราคาธรรมดา" type="number" className="px-4 py-3 rounded-2xl border border-slate-200" />
                <input value={newMenu.specialPrice} onChange={(e) => setNewMenu({ ...newMenu, specialPrice: e.target.value })} placeholder="ราคาพิเศษ" type="number" className="px-4 py-3 rounded-2xl border border-slate-200" />
                <select value={newMenu.category} onChange={(e) => setNewMenu({ ...newMenu, category: e.target.value })} className="px-4 py-3 rounded-2xl border border-slate-200 bg-white">
                  <option>ข้าว</option>
                  <option>เส้น</option>
                  <option>เครื่องดื่ม</option>
                  <option>ผลไม้</option>
                </select>
                <input value={newMenu.imageUrl} onChange={(e) => setNewMenu({ ...newMenu, imageUrl: e.target.value })} placeholder="URL รูปภาพ" className="px-4 py-3 rounded-2xl border border-slate-200" />
              </div>
              <button onClick={addMenu} className="w-full md:w-auto bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold">บันทึกเมนูใหม่</button>
            </section>
          </main>

          <aside className="space-y-5">
            <section className="bg-white rounded-3xl shadow-sm p-5 sticky top-5">
              <h2 className="text-xl font-bold flex gap-2 items-center mb-4"><ShoppingCart className="w-6 h-6 text-orange-600" /> ตะกร้า</h2>
              <div className="space-y-3 mb-4">
                <div className="bg-slate-50 rounded-2xl p-3 space-y-2">
                  <p className="font-bold text-sm">เพิ่มชื่อผู้สั่ง</p>
                  <div className="flex gap-2">
                    <input value={newEmployeeName} onChange={(e) => setNewEmployeeName(e.target.value)} placeholder="ชื่อใหม่ เช่น Zhang" className="flex-1 px-3 py-2 rounded-xl border border-slate-200" />
                    <button onClick={addEmployee} className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold">เพิ่ม</button>
                  </div>
                </div>
                <select value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-white">
                  <option value="">เลือกชื่อคนสั่ง</option>
                  {employees.map((name) => <option key={name}>{name}</option>)}
                </select>
                {customerName === "อื่น ๆ" && <input value={customCustomerName} onChange={(e) => setCustomCustomerName(e.target.value)} placeholder="พิมพ์ชื่อ" className="w-full px-4 py-3 rounded-2xl border border-slate-200" />}
                <input value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="หมายเหตุ เช่น ไม่เผ็ด" className="w-full px-4 py-3 rounded-2xl border border-slate-200" />
              </div>

              {cartItems.length === 0 ? <div className="bg-slate-50 text-slate-400 text-center rounded-2xl py-8">ยังไม่มีรายการ</div> : (
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div key={item.cartKey} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <p className="font-bold">{displayName(item)}</p>
                        <p className="text-sm text-slate-500">{item.size} · ฿{item.price} × {item.qty}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => decreaseCart(item.cartKey)} className="p-2 rounded-full bg-slate-100"><Minus className="w-4 h-4" /></button>
                        <span className="font-bold w-6 text-center">{item.qty}</span>
                        <button onClick={() => addToCart(item, item.size)} className="p-2 rounded-full bg-orange-100"><Plus className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between font-bold text-xl mt-5"><span>รวม</span><span className="text-orange-600">฿{cartTotal}</span></div>
              <button onClick={submitOrder} disabled={!finalCustomerName || cartItems.length === 0} className="mt-4 w-full bg-orange-500 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-2xl py-4 font-bold">ส่งออเดอร์</button>
            </section>
          </aside>
        </div>

        <section className="bg-white rounded-3xl shadow-sm p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h2 className="text-xl font-bold flex gap-2 items-center"><Store className="w-6 h-6 text-orange-600" /> สรุปให้ร้านอาหาร</h2>
            <button onClick={copySummary} className="bg-slate-900 text-white px-4 py-3 rounded-2xl font-bold flex justify-center gap-2"><Copy className="w-5 h-5" /> คัดลอกส่ง Line</button>
          </div>

          {summaryByItem.length === 0 ? <div className="bg-slate-50 text-slate-400 text-center rounded-2xl py-8">ยังไม่มีออเดอร์</div> : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {summaryByItem.map((item) => (
                <div key={`${item.store}-${item.nameTh}-${item.size}`} className="bg-slate-50 rounded-2xl p-4 space-y-3">
                  <div className="flex justify-between gap-3">
                    <div><p className="font-bold">{item.nameTh}</p><p className="text-sm text-slate-500">{item.store} · {item.size}</p></div>
                    <div className="text-right"><p className="font-bold text-lg">{item.qty} กล่อง</p><p className="text-sm text-slate-500">฿{item.total}</p></div>
                  </div>
                  <div className="bg-white rounded-xl p-3 space-y-1 text-sm">
                    {item.customers.map((c, i) => <div key={i} className="flex justify-between"><span className={c.isPaid ? "text-green-700" : "text-red-600"}>{c.isPaid ? "✓" : "ค้าง"} {c.name} × {c.qty}</span><span>฿{c.amount}</span></div>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-3xl shadow-sm p-5 space-y-4">
          <h2 className="text-xl font-bold flex gap-2 items-center"><CheckCircle2 className="w-6 h-6 text-green-600" /> เก็บเงินรายคน</h2>
          {orders.length === 0 ? <div className="bg-slate-50 text-slate-400 text-center rounded-2xl py-8">ยังไม่มีรายการเก็บเงิน</div> : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {orders.map((order) => (
                <div key={order.id} className={`rounded-2xl p-4 border ${order.isPaid ? "bg-green-50 border-green-200" : "bg-red-50 border-red-100"}`}>
                  <div className="flex justify-between gap-3"><div><p className="font-bold text-lg">{order.customerName}</p><p className="text-sm text-slate-500">{order.time}</p></div><p className="font-bold text-xl">฿{order.total}</p></div>
                  <div className="mt-3 text-sm space-y-1">{order.items.map((item) => <div key={item.cartKey} className="flex justify-between"><span>{item.nameTh} ({item.size}) × {item.qty}</span><span>฿{item.subtotal}</span></div>)}</div>
                  {order.note && <p className="mt-3 bg-white rounded-xl p-2 text-sm">หมายเหตุ: {order.note}</p>}
                  <button onClick={() => togglePaid(order.id)} className={`mt-4 w-full rounded-2xl py-3 font-bold ${order.isPaid ? "bg-slate-200 text-slate-700" : "bg-green-600 text-white"}`}>{order.isPaid ? "เปลี่ยนเป็นยังไม่ชำระ" : "ชำระแล้ว"}</button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Filter({ title, items, value, onChange }) {
  return (
    <div>
      <p className="text-sm font-semibold text-slate-500 mb-2">{title}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {items.map((item) => (
          <button key={item} onClick={() => onChange(item)} className={`px-4 py-2 rounded-full whitespace-nowrap ${value === item ? "bg-orange-500 text-white" : "bg-slate-100 hover:bg-slate-200"}`}>{item}</button>
        ))}
      </div>
    </div>
  );
}
