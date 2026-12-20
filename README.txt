VseMarket — пакет для Netlify + Telegram

Файли:
- index.html — сайт та форма оформлення замовлення
- netlify/functions/create-order.js — серверна функція для надсилання замовлень у Telegram
- netlify.toml — налаштування Netlify

ВАЖЛИВО: цей пакет містить демонстраційні 2 товари з попередньої версії сайту. Він НЕ імпортує автоматично 1000 товарів з OTD і сам по собі не створює базу замовлень.

У Netlify мають бути збережені Environment variables:
TELEGRAM_BOT_TOKEN
TELEGRAM_CHAT_ID
Не додавайте ці значення до файлів сайту або GitHub.

Для розгортання через GitHub під’єднайте цей репозиторій до Netlify та залиште publish directory = . ; functions directory = netlify/functions. Після першого deploy зробіть тестове замовлення та перевірте Telegram.
