const json = (statusCode, data) => ({
  statusCode,
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify(data),
});

const clean = (value, max = 500) => String(value ?? "").trim().slice(0, max);

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return json(405, { ok: false, error: "Method not allowed" });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return json(500, { ok: false, error: "Сервер не налаштований: перевірте Telegram keys у Netlify." });
  }

  let order;
  try { order = JSON.parse(event.body || "{}"); }
  catch { return json(400, { ok: false, error: "Некоректні дані замовлення." }); }

  const c = order.customer || {};
  const name = clean(c.name, 100);
  const phone = clean(c.phone, 40);
  const delivery = clean(c.delivery, 40);
  const city = clean(c.city, 100);
  const branch = clean(c.branch, 100);
  const comment = clean(c.comment, 500);
  const items = Array.isArray(order.items) ? order.items.slice(0, 30) : [];

  if (!name || !phone || !city || !branch || items.length === 0) {
    return json(400, { ok: false, error: "Заповніть усі обов’язкові поля та додайте товар." });
  }

  const safe = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const lines = items.map((item) => {
    const title = safe(clean(item.name, 160));
    const price = Number(item.price);
    const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    if (!Number.isFinite(price) || price < 0) throw new Error("Некоректна ціна товару");
    return `• ${title} — ${price.toLocaleString("uk-UA")} грн × ${qty} = ${(price * qty).toLocaleString("uk-UA")} грн`;
  });
  const total = items.reduce((sum, item) => sum + Number(item.price) * Math.max(1, Math.min(99, Number(item.quantity) || 1)), 0);
  if (!Number.isFinite(total) || total > 10000000) return json(400, { ok: false, error: "Некоректна сума замовлення." });

  const message = [
    "🛍 <b>НОВЕ ЗАМОВЛЕННЯ — VseMarket</b>",
    "",
    `<b>Покупець:</b> ${safe(name)}`,
    `<b>Телефон:</b> ${safe(phone)}`,
    `<b>Доставка:</b> ${safe(delivery)}`,
    `<b>Місто:</b> ${safe(city)}`,
    `<b>Відділення/поштомат:</b> ${safe(branch)}`,
    "",
    "<b>Товари:</b>",
    ...lines,
    "",
    `<b>Разом:</b> ${total.toLocaleString("uk-UA")} грн`,
    `<b>Оплата:</b> накладений платіж`,
    comment ? `<b>Коментар:</b> ${safe(comment)}` : "",
  ].filter(Boolean).join("\n");

  try {
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "HTML", disable_web_page_preview: true }),
    });
    const result = await resp.json();
    if (!resp.ok || !result.ok) {
      console.error("Telegram sendMessage failed", result);
      return json(502, { ok: false, error: "Telegram не прийняв повідомлення. Перевірте токен і Chat ID у Netlify." });
    }
    return json(200, { ok: true });
  } catch (error) {
    console.error("Order notification error", error);
    return json(502, { ok: false, error: "Не вдалося зв’язатися з Telegram. Спробуйте пізніше." });
  }
};
