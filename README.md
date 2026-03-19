# Aslı & Yarkın — Düğün RSVP Sistemi

## Kurulum Adımları (15 dakika, teknik bilgi gerekmez)

---

### ADIM 1 — JSONBin hesabı aç (veritabanı)

1. https://jsonbin.io adresine git
2. "Sign Up" ile ücretsiz hesap aç (Google ile giriş yapabilirsin)
3. Giriş yaptıktan sonra sol menüden **"Bins"** → **"Create a Bin"** tıkla
4. İçine şunu yapıştır ve "Create" tıkla:
   ```json
   {"guests":[],"floor":null,"template":null}
   ```
5. Bin oluştuktan sonra URL'de gözüken **BIN ID**'yi bir yere not et
   (örnek: `64a1b2c3d4e5f6a7b8c9d0e1`)
6. Sağ üstten profil → **"API Keys"** → **"+ ADD API KEY"** → isim ver → oluştur
   Çıkan **Master Key**'i bir yere not et (bir daha göremezsin!)

---

### ADIM 2 — Vercel hesabı aç

1. https://vercel.com adresine git
2. "Sign Up" → **"Continue with GitHub"** (yoksa GitHub da aç, ücretsiz)
3. GitHub'a giriş yap, Vercel'e izin ver

---

### ADIM 3 — Kodu GitHub'a yükle

1. https://github.com adresine git
2. Sağ üstten **"+"** → **"New repository"**
3. İsim: `asli-yarkin-dugun` → **"Create repository"**
4. Çıkan sayfada **"uploading an existing file"** linkine tıkla
5. Bu klasördeki **TÜM dosyaları** sürükleyip bırak (klasör yapısını koru)
6. **"Commit changes"** tıkla

---

### ADIM 4 — Vercel'e bağla

1. Vercel'e dön → **"Add New Project"**
2. GitHub repo'nu seç (`asli-yarkin-dugun`)
3. **"Import"** tıkla
4. **"Environment Variables"** bölümünü aç ve şunları ekle:

   | İsim | Değer |
   |------|-------|
   | `JSONBIN_BIN_ID` | (1. adımda not ettiğin Bin ID) |
   | `JSONBIN_API_KEY` | (1. adımda not ettiğin Master Key) |

5. **"Deploy"** tıkla → 2 dakika bekle

---

### ADIM 5 — Bitti! 🎉

Vercel sana bir link verecek, örneğin:
`https://asli-yarkin-dugun.vercel.app`

- **Bu link** = yönetici paneli (şifre: `dugun2025`)
- **Davetliye gönderilen link** = `https://asli-yarkin-dugun.vercel.app/?davet=xxxxx`

Aslı ile paylaşmak için linki ve şifreyi WhatsApp'tan atman yeterli!

---

### Sorun mu çıktı?

Herhangi bir adımda takılırsan ekran görüntüsü at, hallederiz.
