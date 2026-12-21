// Cloudflare Worker: SVS Hotel POS (Flat Root + D1)
// Powered by NEXORA TECHNOLOGIES

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });

async function handleApi(request, env, url) {
  if (request.method === "OPTIONS") {
    return json({ ok: true });
  }

  const path = url.pathname.replace(/^\/api\/?/, "");

  if (!env.DB) {
    return json({ ok: false, error: "D1 binding 'DB' not configured." }, 503);
  }

  try {
    // 1. Bootstrap / Sync full state for a date
    if (path === "state" && request.method === "GET") {
      const today = url.searchParams.get("date") || new Date().toLocaleDateString("en-IN");
      const menuRes = await env.DB.prepare("SELECT * FROM menu_items ORDER BY id ASC").all();
      const dayRes = await env.DB.prepare("SELECT * FROM days WHERE business_date = ?").bind(today).first();
      const billsRes = await env.DB.prepare("SELECT * FROM bills WHERE business_date = ? ORDER BY id DESC").bind(today).all();
      const expRes = await env.DB.prepare("SELECT * FROM expenses WHERE business_date = ? ORDER BY id DESC").bind(today).all();
      const billsList = (billsRes.results || []).map((b) => ({
        token: b.token_no,
        time: b.bill_time,
        mode: b.pay_mode,
        items: JSON.parse(b.items_json || "[]"),
        total: b.total,
        date: b.business_date,
      }));
      return json({
        ok: true,
        cloud: true,
        menu: (menuRes.results || []).map((m) => ({
          id: m.id, cat: m.cat, en: m.en, ta: m.ta, price: m.price,
          isWeight: !!m.is_weight, top: !!m.is_top, stock: m.stock, img: m.img,
        })),
        day: dayRes ? {
          isOpen: !!dayRes.is_open,
          date: dayRes.business_date,
          openCash: dayRes.open_cash || 0,
          cashSales: dayRes.cash_sales || 0,
          upiSales: dayRes.upi_sales || 0,
          actualCash: dayRes.actual_cash,
          diffCash: dayRes.diff_cash,
          expenses: (expRes.results || []).map((e) => ({ note: e.note, amt: e.amount, time: e.exp_time })),
          bills: billsList,
          token: billsList.length > 0 ? Math.max(...billsList.map((x) => x.token)) + 1 : 1,
        } : (billsList.length > 0 ? {
          isOpen: true,
          date: today,
          openCash: 0,
          cashSales: billsList.filter((x) => x.mode === "CASH").reduce((s, x) => s + x.total, 0),
          upiSales: billsList.filter((x) => x.mode === "UPI").reduce((s, x) => s + x.total, 0),
          expenses: (expRes.results || []).map((e) => ({ note: e.note, amt: e.amount, time: e.exp_time })),
          bills: billsList,
          token: Math.max(...billsList.map((x) => x.token)) + 1,
        } : null),
      });
    }

    // 1b. Fetch available dates & older bills history
    if (path === "history/dates" && request.method === "GET") {
      const res = await env.DB.prepare(
        "SELECT DISTINCT business_date FROM bills UNION SELECT DISTINCT business_date FROM days ORDER BY business_date DESC LIMIT 90"
      ).all();
      return json({ ok: true, dates: (res.results || []).map((r) => r.business_date).filter(Boolean) });
    }

    if (path === "bills" && request.method === "GET") {
      const targetDate = url.searchParams.get("date");
      let billsRes;
      if (targetDate && targetDate !== "ALL") {
        billsRes = await env.DB.prepare(
          "SELECT * FROM bills WHERE business_date = ? ORDER BY id DESC"
        ).bind(targetDate).all();
      } else {
        billsRes = await env.DB.prepare(
          "SELECT * FROM bills ORDER BY id DESC LIMIT 200"
        ).all();
      }
      return json({
        ok: true,
        bills: (billsRes.results || []).map((b) => ({
          id: b.id,
          date: b.business_date,
          token: b.token_no,
          time: b.bill_time,
          mode: b.pay_mode,
          items: JSON.parse(b.items_json || "[]"),
          total: b.total,
          createdBy: b.created_by,
        })),
      });
    }

    // 2. Seed Menu (runs once if D1 table is empty)
    if (path === "menu/seed" && request.method === "POST") {
      const { items } = await request.json();
      const count = await env.DB.prepare("SELECT COUNT(*) as c FROM menu_items").first();
      if ((count?.c || 0) === 0 && Array.isArray(items)) {
        const stmt = env.DB.prepare(
          "INSERT INTO menu_items (cat, en, ta, price, is_weight, is_top, stock, img) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );
        await env.DB.batch(items.map((i) => stmt.bind(
          i.cat, i.en, i.ta, i.price, i.isWeight ? 1 : 0, i.top ? 1 : 0, i.stock || 50, i.img || ""
        )));
      }
      return json({ ok: true });
    }

    // 3. Add Menu Item
    if (path === "menu" && request.method === "POST") {
      const i = await request.json();
      const res = await env.DB.prepare(
        "INSERT INTO menu_items (cat, en, ta, price, is_weight, is_top, stock, img) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(i.cat, i.en, i.ta || i.en, i.price, i.isWeight ? 1 : 0, i.top ? 1 : 0, i.stock || 30, i.img || "").run();
      return json({ ok: true, id: res.meta?.last_row_id });
    }

    // 4. Update Menu Item (price, name, stock)
    if (path.startsWith("menu/") && request.method === "PUT") {
      const id = Number(path.split("/")[1]);
      const data = await request.json();
      await env.DB.prepare(
        "UPDATE menu_items SET en = COALESCE(?, en), ta = COALESCE(?, ta), price = COALESCE(?, price), stock = COALESCE(?, stock), updated_at = datetime('now') WHERE id = ?"
      ).bind(data.en ?? null, data.ta ?? null, data.price ?? null, data.stock ?? null, id).run();
      return json({ ok: true });
    }

    // 5. Delete Menu Item
    if (path.startsWith("menu/") && request.method === "DELETE") {
      const id = Number(path.split("/")[1]);
      await env.DB.prepare("DELETE FROM menu_items WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }

    // 6. Save Bill
    if (path === "bill" && request.method === "POST") {
      const { date, bill, createdBy } = await request.json();
      const stmts = [
        env.DB.prepare(
          "INSERT INTO bills (business_date, token_no, bill_time, pay_mode, items_json, total, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)"
        ).bind(date, bill.token, bill.time, bill.mode, JSON.stringify(bill.items), bill.total, createdBy || "cashier"),
        env.DB.prepare(
          "INSERT INTO days (business_date, is_open, open_cash, cash_sales, upi_sales) VALUES (?, 1, 0, ?, ?) ON CONFLICT(business_date) DO UPDATE SET cash_sales = cash_sales + ?, upi_sales = upi_sales + ?"
        ).bind(
          date,
          bill.mode === "CASH" ? bill.total : 0,
          bill.mode === "UPI" ? bill.total : 0,
          bill.mode === "CASH" ? bill.total : 0,
          bill.mode === "UPI" ? bill.total : 0
        ),
      ];
      for (const ci of bill.items) {
        if (!ci.grams) {
          stmts.push(env.DB.prepare("UPDATE menu_items SET stock = MAX(0, stock - ?) WHERE id = ?").bind(ci.qty, ci.id));
        }
      }
      await env.DB.batch(stmts);
      return json({ ok: true });
    }

    // 7. Open Day
    if (path === "day/open" && request.method === "POST") {
      const { date, openCash } = await request.json();
      await env.DB.prepare(
        "INSERT INTO days (business_date, is_open, open_cash, cash_sales, upi_sales) VALUES (?, 1, ?, 0, 0) ON CONFLICT(business_date) DO UPDATE SET is_open = 1, open_cash = ?"
      ).bind(date, openCash, openCash).run();
      return json({ ok: true });
    }

    // 8. Close Day
    if (path === "day/close" && request.method === "POST") {
      const { date, actualCash, diffCash } = await request.json();
      await env.DB.prepare(
        "UPDATE days SET is_open = 0, actual_cash = ?, diff_cash = ?, closed_at = datetime('now') WHERE business_date = ?"
      ).bind(actualCash, diffCash, date).run();
      return json({ ok: true });
    }

    // 9. Add Expense
    if (path === "expense" && request.method === "POST") {
      const { date, note, amt, time } = await request.json();
      await env.DB.prepare(
        "INSERT INTO expenses (business_date, note, amount, exp_time) VALUES (?, ?, ?, ?)"
      ).bind(date, note, amt, time).run();
      return json({ ok: true });
    }

    return json({ ok: false, error: "Route not found" }, 404);
  } catch (err) {
    return json({ ok: false, error: err.message || "D1 error" }, 500);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return handleApi(request, env, url);
    }
    return env.ASSETS.fetch(request);
  },
};
