# Hatır masaüstü programı: .exe ve .dmg nasıl üretilir

Bilgisayarınıza hiçbir şey kurmanız gerekmez; derlemeyi GitHub yapar.

1. github.com'da yeni bir depo açın: adı `hatir-masaustu`, **Private** seçili.
2. Bu klasörün içindeki her şeyi (gizli `.github` klasörü dahil) depoya yükleyin.
3. Deponun **Actions** sekmesine girin, soldan **Derle (Windows ve Mac)** seçin, **Run workflow** düğmesine basın.
4. 10–15 dakika sonra çalışma yeşil olunca deponun sağındaki **Releases** bölümünden (Hatır derleme N) indirin:
   - `Hatir-Windows` → `Hatir-Kurulum-2.0.0.exe`
   - `Hatir-Mac` → Intel ve Apple çipli Mac için iki `.dmg`

Yeni sürüm: `www/index.html` dosyasını değiştirip `package.json` içindeki `version` numarasını artırın, sonra 3. adımı tekrarlayın.

Notlar
- Program imzasız olduğu için Windows ilk açılışta "Windows bilgisayarınızı korudu" diyebilir: **Ek bilgi → Yine de çalıştır**. Mac'te: dosyaya sağ tıklayıp **Aç**.
- Veriler her gün otomatik olarak Belgeler / Hatır Yedekleri klasörüne yedeklenir (son 30 gün).
- Hatır Vet ya da Hatır Sigorta kullananların Belgeler klasöründeki eski yedekleri ilk açılışta bulunur ve "verimi taşı" ile aktarılır.
