
exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Telegram не налаштований" })
    };
  }

  try {
    const order = JSON.parse(event.body || "{}");

    const name = String(order.name || "").trim();
    const phone = String(order.phone || "").trim();
    const city = String(order.city || "").trim();
    const branch = String(order.branch || "").trim();
    const delivery = String(order.deliveryMethod || "").trim();
    const comment = String(order.comment || "").trim();
    const items = Array.isArray(order.items) ? order.items : [];

    if (!name || !phone || !city || !branch || items.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Заповніть усі обов'язкові поля" })
      };
    }

    const safe = (value) =>
      String(value).replace(/[&<>]/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;"
      }[char]));

    const productLines = items.map((item) => {
      const title = safe(item.name || "Товар");
      const qty = Number(item.quantity) || 1;
      const price = Number(item.price) || 0;
      return `• ${title} — ${qty} шт. × ${price} грн`;
    });

    const total = items.reduce((sum, item) =>
      sum + (Number(item.price) || 0) * (Number(item.quantity) || 1), 0
    );

    const message = [
      "🛍 <b>НОВЕ ЗАМОВЛЕННЯ VseMarket</b>",
      "",
      `<b>Ім'я:</b> ${safe(name)}`,
      `<b>Телефон:</b> ${safe(phone)}`,
      `<b>Доставка:</b> ${safe(delivery)}`,
      `<b>Місто:</b> ${safe(city)}`,
      `<b>Відділення:</b> ${safe(branch)}`,
      "",
      "<b>Товари:</b>",
      ...productLines,
      "",
      `<b>Разом: ${total} грн</b>`,
      "<b>Оплата:</b> при отриманні",
      comment ? `<b>Коментар:</b> ${safe(comment)}` : ""
    ].filter(Boolean).join("\n");

    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML"
        })
      }
    );

    const result = await response.json();

    if (!result.ok) {
      throw new Error("Telegram не прийняв повідомлення");
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true })
    };

  } catch (error) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "Не вдалося надіслати замовлення" })
    };
  }
};

