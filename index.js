const TelegramBot = require("node-telegram-bot-api");
const axios = require("axios");

// ================== KONFIGURASI ==================
const TELEGRAM_BOT_TOKEN = "8013256747:AAF-spzLpUNdl6lKlNi9AKg7k2OxZYw6Z-k";
const UNSPLASH_ACCESS_KEY = "JueARRZO7f389h5nmt-wLqKvDAVjteUIVoUWqrCPObA";

// USERNAME GRUP (WAJIB JOIN)
const REQUIRED_GROUP = "@ddosrevv";

// Daftar Admin
const ADMIN_IDS = [8086581937];

const UNSPLASH_API_URL = "https://api.unsplash.com/search/photos";

// ================== INIT BOT ==================
const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });

// ================== CEK ADMIN ==================
function isAdmin(userId) {
  return ADMIN_IDS.includes(userId);
}

// ================== CEK JOIN GRUP ==================
async function isUserJoined(userId) {
  try {
    const member = await bot.getChatMember(REQUIRED_GROUP, userId);

    if (
      member.status === "member" ||
      member.status === "administrator" ||
      member.status === "creator"
    ) {
      return true;
    }
    return false;
  } catch (error) {
    return false;
  }
}

// ================== COMMAND START ==================
bot.onText(/\/start/, async (msg) => {
  const userId = msg.from.id;

  if (!(await isUserJoined(userId))) {
    return bot.sendMessage(
      msg.chat.id,
      `⚠️ Untuk menggunakan bot ini kamu wajib join grup terlebih dahulu:\nhttps://t.me/${REQUIRED_GROUP.replace("@","")}`
    );
  }

  bot.sendMessage(
    msg.chat.id,
    "Halo! 👋 Saya bot pencari foto Unsplash. Kirimkan kata kunci foto yang ingin kamu cari, misalnya 'kucing lucu' atau 'pemandangan gunung'."
  );
});

// ================== HELP ==================
bot.onText(/\/help/, async (msg) => {
  const userId = msg.from.id;

  if (!(await isUserJoined(userId))) {
    return bot.sendMessage(
      msg.chat.id,
      `⚠️ Kamu harus join grup dulu:\nhttps://t.me/${REQUIRED_GROUP.replace("@","")}`
    );
  }

  bot.sendMessage(
    msg.chat.id,
    "Untuk mencari foto, cukup ketikkan kata kunci yang kamu inginkan. Contoh: 'bunga mawar', 'sunset di pantai'.\nSaya akan mencoba mencarikan 3 foto terbaik untukmu."
  );
});

// ================== SEARCH FOTO ==================
bot.on("message", async (msg) => {
  if (!msg.text) return;
  if (msg.text.startsWith("/")) return;

  const userId = msg.from.id;

  if (!(await isUserJoined(userId))) {
    return bot.sendMessage(
      msg.chat.id,
      `⚠️ Kamu harus join grup dulu:\nhttps://t.me/${REQUIRED_GROUP.replace("@","")}`
    );
  }

  const query = msg.text;

  try {
    const response = await axios.get(UNSPLASH_API_URL, {
      params: {
        query: query,
        client_id: UNSPLASH_ACCESS_KEY,
        per_page: 3,
      },
    });

    const data = response.data;

    if (data.results && data.results.length > 0) {
      const media = data.results
        .filter((photo) => photo.urls?.regular)
        .map((photo) => ({
          type: "photo",
          media: photo.urls.regular,
        }));

      if (media.length > 0) {
        await bot.sendMediaGroup(msg.chat.id, media);
        await bot.sendMessage(
          msg.chat.id,
          `Ini dia 3 foto terbaik untuk '${query}' dari Unsplash.`
        );
      } else {
        bot.sendMessage(
          msg.chat.id,
          `Maaf, tidak ada foto yang ditemukan untuk '${query}'.`
        );
      }
    } else {
      bot.sendMessage(
        msg.chat.id,
        `Maaf, tidak ada foto yang ditemukan untuk '${query}'.`
      );
    }
  } catch (error) {
    bot.sendMessage(
      msg.chat.id,
      "Maaf, terjadi kesalahan saat mengambil foto."
    );
  }
});

// ================== MENU ADMIN ==================
bot.onText(/\/admin/, async (msg) => {
  const userId = msg.from.id;

  if (!isAdmin(userId)) {
    return bot.sendMessage(
      msg.chat.id,
      "Maaf, kamu tidak memiliki akses ke menu ini."
    );
  }

  const keyboard = {
    reply_markup: {
      inline_keyboard: [
        [{ text: "Info Pengguna", callback_data: "admin_info_pengguna" }],
        [{ text: "Log Bot", callback_data: "admin_log_bot" }],
        [{ text: "Broadcast Pesan", callback_data: "admin_broadcast" }],
      ],
    },
  };

  bot.sendMessage(msg.chat.id, "Selamat datang di menu Admin:", keyboard);
});

// ================== CALLBACK ==================
bot.on("callback_query", async (query) => {
  const userId = query.from.id;

  if (!isAdmin(userId)) {
    return bot.editMessageText(
      "Maaf, kamu tidak memiliki akses ke fungsi ini.",
      {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
      }
    );
  }

  if (query.data === "admin_info_pengguna") {
    const botInfo = await bot.getMe();

    const responseText =
      `*Info Bot:*\n` +
      `ID: \`${botInfo.id}\`\n` +
      `Nama: \`${botInfo.first_name}\`\n` +
      `Username: @${botInfo.username}\n\n` +
      `*Info Admin (Anda):*\n` +
      `ID Anda: \`${userId}\`\n` +
      `Username Anda: @${query.from.username}`;

    bot.editMessageText(responseText, {
      chat_id: query.message.chat.id,
      message_id: query.message.message_id,
      parse_mode: "Markdown",
    });
  }

  if (query.data === "admin_log_bot") {
    bot.editMessageText(
      "Fungsi melihat log belum diimplementasikan sepenuhnya.",
      {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
      }
    );
  }

  if (query.data === "admin_broadcast") {
    bot.editMessageText(
      "Fitur broadcast belum diimplementasikan.",
      {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
      }
    );
  }
});

console.log("Bot sedang berjalan...");