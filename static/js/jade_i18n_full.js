/* ============================================================================
 * JADE_CAIRO_PANELS v107 — Complete 3-Language (AR / EN / TR) Lexicon & Engine
 * Supports translating every static/dynamic sentence, compound technical phrase,
 * morphological Arabic word, proper name, digit, punctuation, and single letter
 * across the entire application with 100% lossless AR <-> EN <-> TR switching.
 * ============================================================================ */
(function () {
  "use strict";

          var EXACT_RAW = {"حرارة القاطع (°C)":["Breaker Temperature (°C)","Şalter Sıcaklığı (°C)"],"مقاومة الأرضي (Ω)":["Earth Resistance (Ω)","Topraklama Direnci (Ω)"],"تيار L1 (A)":["L1 Current (A)","L1 Akımı (A)"],"تيار L2 (A)":["L2 Current (A)","L2 Akımı (A)"],"تيار L3 (A)":["L3 Current (A)","L3 Akımı (A)"],"الجهد المقاس (V)":["Measured Voltage (V)","Ölçülen Gerilim (V)"],"حالة ربط المسامير والبسبارات":["Bolts & Busbars Tightness Status","Cıvata ve Bara Sıkılık Durumu"],"ملاحظات الفحص":["Inspection Notes","Kontrol Notları"],"صورة الفحص (اختياري)":["Inspection Photo (Optional)","Kontrol Fotoğrafı (İsteğe Bağlı)"],"📷 إرفاق صورة":["📷 Attach Photo","📷 Fotoğraf Ekle"],"📷 اختيار صورة":["📷 Choose Photo","📷 Fotoğraf Seç"],"📷 تغيير الصورة":["📷 Change Photo","📷 Fotoğrafı Değiştir"],"بالأسفل لالتقاط أو إرفاق صورة مع ملاحظتها.":["below to capture or attach a photo with a note.","düğmesine dokunarak notuyla birlikte fotoğraf çekin veya ekleyin."],"رقم المحول (1-6)":["Transformer No. (1-6)","Trafo No. (1-6)"],"كابل التغذية ومساره":["Feeder Cable & Route","Besleme Kablosu ve Güzergahı"],"بيانات وصور بئر الأرضي (Earthing)":["Earthing Pit Data & Photos","Topraklama Kuyusu Verileri ve Fotoğrafları"],"رقم / موقع بئر الأرضي":["Earthing Pit Code / Location","Topraklama Kuyusu No / Konumu"],"قيمة المقاومة (Ω)":["Resistance Value (Ω)","Direnç Değeri (Ω)"],"وصف وملاحظات التأريض":["Earthing Description & Notes","Topraklama Açıklaması ve Notları"],"📷 صورة البئر 1":["📷 Pit Photo 1","📷 Kuyu Fotoğrafı 1"],"📷 صورة البئر 2":["📷 Pit Photo 2","📷 Kuyu Fotoğrafı 2"],"صورة 1":["Photo 1","Fotoğraf 1"],"صورة 2":["Photo 2","Fotoğraf 2"],"عنوان الصورة / المخطط *":["Photo / Diagram Title *","Fotoğraf / Şema Başlığı *"],"الوصف (اختياري — قابل للتعديل في أي وقت)":["Description (Optional — Editable anytime)","Açıklama (İsteğe Bağlı — İstediğiniz zaman düzenlenebilir)"],"ملف الصورة / المخطط *":["Photo / Diagram File *","Fotoğraf / Şema Dosyası *"],"صورة مرفقة (اختياري)":["Attached Photo (Optional)","Ekli Fotoğraf (İsteğe Bağlı)"],"التفاصيل والملاحظات *":["Details & Notes *","Detaylar ve Notlar *"],"لم يتم تحديد اللوحة":["No panel selected","Pano seçilmedi"],"تعذر حفظ السجل:":["Failed to save record:","Kayıt kaydedilemedi:"],"تعذر حفظ التعديلات:":["Failed to save changes:","Değişiklikler kaydedilemedi:"],"حدث خطأ أثناء الحفظ":["An error occurred while saving","Kaydetme sırasında hata oluştu"],"حدث خطأ غير متوقع أثناء الحفظ":["An unexpected error occurred while saving","Kaydetme sırasında beklenmeyen hata oluştu"],"حدث خطأ غير متوقع":["An unexpected error occurred","Beklenmeyen bir hata oluştu"],"اكتب نوع اللوحة...":["Enter panel type...","Pano tipini yazın..."],"اكتب نوع اللوحة يدوياً...":["Enter panel type manually...","Pano tipini manuel yazın..."],"اكتب اسم الموقع أو المبنى...":["Enter location or building name...","Konum veya bina adını yazın..."],"اكتب اسم الموقع يدوياً...":["Enter location manually...","Konum adını manuel yazın..."],"اكتب اسم القسم يدوياً...":["Enter department manually...","Bölüm adını manuel yazın..."],"اكتب أو اختر الموقع...":["Type or select location...","Konum yazın veya seçin..."],"اكتب الدور...":["Enter floor...","Kat yazın..."],"اكتب القسم...":["Enter department...","Bölüm yazın..."],"400 / 230 فولت":["400 / 230 Volt","400 / 230 Volt"],"630 أمبير":["630 Ampere","630 Amper"],"يرجى ملء الاسم والموقع والدور والقسم":["Please fill in Name, Location, Floor, and Department","Lütfen Ad, Konum, Kat ve Bölüm alanlarını doldurun"],"يرجى كتابة نوع اللوحة المخصص":["Please enter the custom panel type","Lütfen özel pano tipini yazın"],"مثال: درجة الحماية IP / التردد / تيار القصر":["e.g. IP Rating / Frequency / Short-Circuit Current","Örn: IP Koruma Sınıfı / Frekans / Kısa Devre Akımı"],"مثال: IP55 / 50Hz / 36kA":["e.g. IP55 / 50Hz / 36kA","Örn: IP55 / 50Hz / 36kA"],"يرجى إدخال اسم البند والقيمة":["Please enter both item name and value","Lütfen kalem adını ve değerini girin"],"تعديل سجل الفحص":["Edit Inspection Record","Kontrol Kaydını Düzenle"],"إضافة فحص فني جديد للوحة":["Add New Technical Inspection","Yeni Teknik Pano Kontrolü Ekle"],"أي ملاحظات أثناء الفحص...":["Any notes during inspection...","Kontrol sırasındaki notlar..."],"ملاحظات الفحص الشهري...":["Monthly inspection notes...","Aylık kontrol notları..."],"فحص لوحة":["Panel Inspection","Pano Kontrolü"],"فحص درجة الحرارة":["Temperature Check","Sıcaklık Kontrolü"],"صورة فحص الحرارة":["Temperature Photo","Sıcaklık Kontrol Fotoğrafı"],"فحص الأمبير (A~)":["Current Check (A~)","Akım Kontrolü (A~)"],"صورة فحص الأمبير":["Current Photo","Akım Kontrol Fotoğrafı"],"فحص الفولت (380V~)":["Line Voltage Check (380V~)","Faz-Faz Gerilim Kontrolü (380V~)"],"صورة فحص الفولت":["Voltage Photo","Gerilim Kontrol Fotoğrafı"],"فحص النيوترال (220V~)":["Neutral Voltage Check (220V~)","Faz-Nötr Kontrolü (220V~)"],"صورة فحص النيوترال":["Neutral Photo","Nötr Kontrol Fotoğrafı"],"فحص الإيرث والتأريض":["Earthing Check","Topraklama Kontrolü"],"صورة فحص الإيرث":["Earthing Photo","Topraklama Kontrol Fotoğrafı"],"صورة فحص التربيط":["Bolts Tightness Photo","Cıvata Sıkılık Fotoğrafı"],"شاشة الحرارة (°C)":["Temperature Meter (°C)","Sıcaklık Ekranı (°C)"],"شاشة قياس L1 (A)":["L1 Meter Screen (A)","L1 Ölçüm Ekranı (A)"],"شاشة قياس L2 (A)":["L2 Meter Screen (A)","L2 Ölçüm Ekranı (A)"],"شاشة قياس L3 (A)":["L3 Meter Screen (A)","L3 Ölçüm Ekranı (A)"],"شاشة قياس L1-L2":["L1-L2 Meter Screen","L1-L2 Ölçüm Ekranı"],"شاشة قياس L1-L3":["L1-L3 Meter Screen","L1-L3 Ölçüm Ekranı"],"شاشة قياس L3-L2":["L3-L2 Meter Screen","L3-L2 Ölçüm Ekranı"],"شاشة قياس L1-N":["L1-N Meter Screen","L1-N Ölçüm Ekranı"],"شاشة قياس L2-N":["L2-N Meter Screen","L2-N Ölçüm Ekranı"],"شاشة قياس L3-N":["L3-N Meter Screen","L3-N Ölçüm Ekranı"],"شاشة قياس L-E":["L-E Meter Screen","L-E Ölçüm Ekranı"],"شاشة قياس N-E":["N-E Meter Screen","N-E Ölçüm Ekranı"],"شاشة قياس المقاومة Ω":["Resistance Meter Screen (Ω)","Direnç Ölçüm Ekranı (Ω)"],"المقاومة Ω":["Resistance Ω","Direnç Ω"],"حالة الربط / البسبارات":["Fastening / Busbars Status","Bağlantı / Bara Durumu"],"فحص سابق":["Previous Inspection","Önceki Kontrol"],"توجد صور شاشة القياس":["Meter screen photos attached","Ölçüm ekranı fotoğrafları mevcut"],"تم إرفاق صورة الفحص":["Inspection photo attached","Kontrol fotoğrafı eklendi"],"تصوير شاشة القياس":["Capture Meter Screen","Ölçüm Ekranını Çek"],"درجة حرارة القاطع (°C) مثال: 42.5":["Breaker temp (°C) e.g. 42.5","Şalter sıcaklığı (°C) Örn: 42.5"],"تعذر حفظ الفحص الشهري:":["Failed to save monthly inspection:","Aylık kontrol kaydedilemedi:"],"رقم المحول والغرفة":["Transformer & Room No.","Trafo ve Oda No."],"رقم المحول":["Transformer No.","Trafo No."],"رقم الغرفة":["Room No.","Oda No."],"الرمز / التيار":["Code / Current","Kod / Akım"],"مقاس / رقم الكابل":["Cable Size / Code","Kablo Kesiti / No."],"عنصر تغذية":["Feeder Element","Besleme Öğesi"],"حذف الصورة":["Delete Photo","Fotoğrafı Sil"],"اكتب ملاحظة توضيحية تحت هذه الصورة...":["Write a caption/note under this photo...","Bu fotoğrafın altına açıklayıcı not yazın..."],"اكتب ملاحظة تحت هذه الصورة (مثال: واجهة اللوحة ومكان تركيبها)...":["Write a note under this photo (e.g. panel front & mounting location)...","Fotoğraf altına not yazın (Örn: Pano ön görünümü ve montaj yeri)..."],"اكتب ملاحظة تحت هذه الصورة (مثال: القواطع والبسبارات والمكونات الداخلية)...":["Write a note under this photo (e.g. breakers, busbars & internal components)...","Fotoğraf altına not yazın (Örn: Şalterler, baralar ve iç bileşenler)..."],"حفظ صور الخطوة":["Save Step Photos","Adım Fotoğraflarını Kaydet"],"تعديل بيانات الربط وبئر الأرضي":["Edit Connection & Earthing Pit Details","Bağlantı ve Topraklama Kuyusu Bilgilerini Düzenle"],"وصف حالة بئر الأرضي وكابل التأريض...":["Describe earthing pit condition & grounding cable...","Topraklama kuyusu ve kablo durumunu açıklayın..."],"حفظ التغذية والأرضي":["Save Feeding & Earthing","Besleme ve Topraklamayı Kaydet"],"مثال: خط إنتاج الغزل 1 / إنارة":["e.g. Spinning Line 1 / Lighting","Örn: İplik Üretim Hattı 1 / Aydınlatma"],"أي تفاصيل إضافية...":["Any additional details...","Ek detaylar..."],"يرجى إدخال رمز القاطع وسعته واسم الدائرة":["Please enter breaker code, rating, and circuit name","Lütfen şalter kodunu, kapasitesini ve devre adını girin"],"تعديل اسم المحول متاح لحساب الأدمن فقط":["Editing transformer name is restricted to Admin only","Trafo adını düzenleme yalnızca Yönetici hesabına açıktır"],"يرجى كتابة الاسم الرئيسي للمحول":["Please enter the primary transformer name","Lütfen ana trafo adını yazın"],"مستخدم النظام":["System User","Sistem Kullanıcısı"],"JADE TEXTILE EGYPT — تقرير حالة وبيانات اللوحة الكهربائية":["JADE TEXTILE EGYPT — Electrical Panel Status & Data Report","JADE TEXTILE EGYPT — Elektrik Panosu Durum ve Veri Raporu"],"أولاً: البيانات الأساسية والفنية للوحة":["1. Basic & Technical Panel Specifications","1. Panonun Temel ve Teknik Bilgileri"],"ثانياً: مسار التغذية والربط":["2. Feeding Path & Connection","2. Besleme Hattı ve Bağlantı"],"رابعاً: مواصفات وحدود الإنذار المعتمدة لهذه اللوحة":["4. Approved Alarm Thresholds for This Panel","4. Bu Pano İçin Onaylı Alarm Limitleri"],"سادساً: السجلات وبلاغات الأعطال والملاحظات والصور":["6. Logs, Fault Reports, Technical Notes & Photos","6. Kayıtlar, Arıza Bildirimleri, Teknik Notlar ve Fotoğraflar"],"• لا توجد قواطع فرعية مسجلة حالياً.":["• No branch breakers recorded currently.","• Şu anda kayıtlı tali şalter bulunmuyor."],"• لا يوجد فحص شهري مسجل لهذه اللوحة حتى الآن.":["• No monthly inspection recorded for this panel yet.","• Bu pano için henüz aylık kontrol kaydı yok."],"✅ تم نسخ التقرير الشامل لحالة وبيانات اللوحة إلى الحافظة بنجاح — يمكنك لصقه الآن مباشرة.":["✅ Comprehensive panel report copied to clipboard — ready to paste.","✅ Kapsamlı pano raporu panoya kopyalandı — doğrudan yapıştırabilirsiniz."],"ℹ️ تم تحديد نص التقرير بالكامل — اضغط مطولاً واختر «نسخ».":["ℹ️ Full report text selected — long-press and choose 'Copy'.","ℹ️ Rapor metni seçildi — basılı tutup 'Kopyala' seçin."],"✅ تم نسخ تقرير اللوحة بالكامل للحافظة":["✅ Full panel report copied to clipboard","✅ Tam pano raporu panoya kopyalandı"],"تم تحديد نص التقرير للنسخ":["Report text selected for copying","Rapor metni kopyalamak için seçildi"],"تم تحديث بيانات التقرير":["Report data refreshed","Rapor verileri güncellendi"],"اسم الحساب":["Account Name","Hesap Adı"],"الحساب الحالي":["Current Account","Mevcut Hesap"],"لا يمكن تعديل هذا السجل إلا بواسطة الحساب الذي قام بإضافته":["This record can only be edited by the account that created it","Bu kayıt yalnızca ekleyen hesap tarafından düzenlenebilir"],"لا يمكن تعديل هذا السجل إلا بواسطة الحساب الذي قام به":["This record can only be edited by the account that created it","Bu kayıt yalnızca oluşturan hesap tarafından düzenlenebilir"],"لا يمكن حذف هذا السجل إلا بواسطة صاحبه أو الأدمن":["This record can only be deleted by its author or Admin","Bu kayıt yalnızca sahibi veya Yönetici tarafından silinebilir"],"تعديل سجل الصورة / المخطط":["Edit Photo / Diagram Record","Fotoğraf / Şema Kaydını Düzenle"],"إضافة سجل جديد — الصور والمخططات":["Add New Record — Photos & Diagrams","Yeni Kayıt Ekle — Fotoğraf ve Şemalar"],"مثال: مخطط Single Line / لوحة البيانات":["e.g. Single Line Diagram / Data Plate","Örn: Tek Hat Şeması / Etiket Plakası"],"وصف مختصر للصورة أو المخطط...":["Brief description of photo or diagram...","Fotoğraf veya şema için kısa açıklama..."],"يرجى إدخال عنوان الصورة أو المخطط":["Please enter a title for the photo or diagram","Lütfen fotoğraf veya şema başlığını girin"],"يرجى اختيار صورة":["Please select a photo","Lütfen bir fotoğraf seçin"],"حفظ في السجل":["Save to Log","Kayda Ekle"],"تعديل سجل الملاحظة الفنية":["Edit Technical Note Record","Teknik Not Kaydını Düzenle"],"تعديل سجل بلاغ العطل":["Edit Fault Report Record","Arıza Bildirim Kaydını Düzenle"],"تعديل سجل الصيانة":["Edit Maintenance Record","Bakım Kaydını Düzenle"],"إضافة سجل جديد — الملاحظات الفنية":["Add New Record — Technical Notes","Yeni Kayıt Ekle — Teknik Notlar"],"إضافة سجل جديد — بلاغات الأعطال":["Add New Record — Fault Reports","Yeni Kayıt Ekle — Arıza Bildirimleri"],"إضافة سجل صيانة":["Add Maintenance Record","Bakım Kaydı Ekle"],"عنوان الملاحظة الفنية *":["Technical Note Title *","Teknik Not Başlığı *"],"عنوان بلاغ العطل *":["Fault Report Title *","Arıza Bildirim Başlığı *"],"عنوان أعمال الصيانة *":["Maintenance Work Title *","Bakım İşi Başlığı *"],"مثال: توصية مراجعة حمل خط الغزل":["e.g. Check spinning line load balance","Örn: İplik hattı yük kontrolü önerisi"],"مثال: ارتفاع حرارة قاطع QF-02":["e.g. Breaker QF-02 overheating","Örn: QF-02 şalterinde aşırı ısınma"],"مثال: صيانة وقائية ونظافة وتربيط":["e.g. Preventive maintenance, cleaning & tightening","Örn: Önleyici bakım, temizlik ve sıkma"],"درجة الأهمية":["Severity / Priority","Öncelik Derecesi"],"نوع الدورية":["Schedule Type","Periyot Tipi"],"اكتب التفاصيل بوضوح...":["Write details clearly...","Detayları açıkça yazın..."],"يرجى إدخال العنوان والتفاصيل":["Please enter both title and details","Lütfen başlık ve detayları girin"],"صورة / مخطط":["Photo / Diagram","Fotoğraf / Şema"],"تعديل الصورة أو الوصف":["Edit Photo or Description","Fotoğrafı veya Açıklamayı Düzenle"],"حذف من السجل":["Delete from Log","Kayıttan Sil"],"تعديل الملاحظة":["Edit Note","Notu Düzenle"],"حذف الملاحظة":["Delete Note","Notu Sil"],"تعديل البلاغ":["Edit Report","Bildirimi Düzenle"],"حذف البلاغ":["Delete Report","Bildirimi Sil"],"⚡ القاطع الرئيسي المكتشف:":["⚡ Detected Main Breaker:","⚡ Algılanan Ana Şalter:"],"🚨 تم إرسال معاينة الإنذار رقم 5 للأدمن بنجاح:":["🚨 Alarm #5 preview sent to Admin successfully:","🚨 Alarm #5 önizlemesi Yöneticiye başarıyla gönderildi:"],"فتح مركز إشعارات وإنذارات الأدمن الآن ⬅":["Open Admin Notifications & Alarms Center Now ⬅","Yönetici Bildirim ve Alarm Merkezini Şimdi Aç ⬅"],"⏳ جاري تحميل الإشعارات المهمة...":["⏳ Loading important notifications...","⏳ Önemli bildirimler yükleniyor..."],"⚙️ تخصيص الإشعارات المهمة الـ 5 (تفعيل / إيقاف):":["⚙️ Customize Top 5 Notifications (On / Off):","⚙️ Önemli 5 Bildirimi Özelleştir (Aç / Kapat):"],"👤 بواسطة:":["👤 By:","👤 Yapan:"],"✓ مقروء":["✓ Read","✓ Okundu"],"لا توجد إشعارات ضمن هذا التصنيف حالياً.":["No notifications in this category currently.","Şu anda bu kategoride bildirim yok."],"مقتصر على الأحداث التشغيلية الـ 5 الأهم فقط لمنع الإزعاج":["Limited to the 5 most critical operational events to avoid alert fatigue","Gereksiz uyarıları önlemek için yalnızca en önemli 5 operasyonel olayla sınırlıdır"],"⚙️ إعداد الـ 5 إشعارات":["⚙️ Configure 5 Alerts","⚙️ 5 Bildirim Ayarı"],"✓ تحديد الكل كمقروء":["✓ Mark All Read","✓ Tümünü Okundu İşaretle"],"🗑️ مسح المقروء":["🗑️ Clear Read","🗑️ Okunanları Temizle"],"1. تم إنشاء لوحة جديدة":["1. New Panel Created","1. Yeni Pano Oluşturuldu"],"2. تم حذف لوحة":["2. Panel Deleted","2. Pano Silindi"],"3. تم تعديل مسار لوحة":["3. Panel Feeding Path Updated","3. Pano Besleme Hattı Güncellendi"],"4. تم تعديل في مخطط مسار محول":["4. Transformer Path Diagram Modified","4. Trafo Hat Şeması Düzenlendi"],"5. إنذار بفحص غير مناسب للمواصفات":["5. Out-of-Spec Inspection Alarm","5. Limit Dışı Kontrol Alarmı"],"فئة لوحة قوى فرعية":["Power Sub-Panel Tier","Tali Güç Panosu Sınıfı"],"فئة لوحة محول رئيسية":["Main Transformer Panel Tier","Ana Trafo Panosu Sınıfı"],"فئة لوحة توزيع رئيسية/وسيطة":["Main/Intermediate Dist. Panel Tier","Ana/Ara Dağıtım Panosu Sınıfı"],"فئة لوحة إنارة وأحمال خفيفة":["Lighting & Light Loads Panel Tier","Aydınlatma ve Hafif Yük Panosu Sınıfı"],"+ حماية تسريب أرضي":["+ Earth Leakage Protection","+ Toprak Kaçak Koruması"],"تعذر حفظ المواصفات":["Failed to save thresholds","Limitler kaydedilemedi"],"تم حفظ مواصفات وحدود الإنذار المخصصة لهذه اللوحة بنجاح":["Custom alarm specifications & thresholds saved for this panel","Bu pano için özel alarm limitleri başarıyla kaydedildi"],"تعذر استعادة الحدود التلقائية":["Failed to restore auto-calibrated thresholds","Otomatik limitler geri yüklenemedi"],"تعذر إرسال محاكاة الإنذار":["Failed to send alarm simulation","Alarm simülasyonu gönderilemedi"],"🚨 تم إرسال معاينة الإنذار رقم 5 (فحص غير مناسب للمواصفات) إلى إشعارات الأدمن":["🚨 Alarm #5 preview (Out-of-Spec Inspection) sent to Admin notifications","🚨 Alarm #5 önizlemesi (Limit Dışı Kontrol) Yönetici bildirimlerine gönderildi"],"✅ طلبات الاعتماد المعلقة من الفنيين (تتطلب رمز PIN للأدمن)":["✅ Pending Technician Approval Requests (Requires Admin PIN)","✅ Bekleyen Teknisyen Onay Talepleri (Yönetici PIN Gerekir)"],"🔍 مراجعة فحص اللوحة":["🔍 Review Panel Inspection","🔍 Pano Kontrolünü İncele"],"⚡ إنشاء لوحة جديدة (ربط تلقائي بالمحول)":["⚡ Create New Panel (Auto-Link to Transformer)","⚡ Yeni Pano Oluştur (Trafoya Otomatik Bağla)"],"اختر المحول ⬅ نوع اللوحة ⬅ القاطع المغذي ويتم ربط المسار أوتوماتيك":["Select Transformer ⬅ Panel Type ⬅ Feeder Breaker and the path links automatically","Trafo ⬅ Pano Tipi ⬅ Besleyici Şalter seçin, hat otomatik bağlansın"],"✅ تم حفظ اللوحة وتفعيل رمز QR وربط المسار بنجاح!":["✅ Panel saved, QR code activated, and feeding path linked!","✅ Pano kaydedildi, QR kodu etkinleştirildi ve hat bağlandı!"],"⚡ مسار التغذية المربوط أوتوماتيك حتى المحول:":["⚡ Auto-Linked Feeding Path to Transformer:","⚡ Trafoya Kadar Otomatik Bağlanan Besleme Hattı:"],"ملصق الباركود الاحترافي للوحة (جاهز للمسح والطباعة)":["Professional Panel QR Sticker (Ready to Scan & Print)","Profesyonel Pano QR Etiketi (Tarama ve Baskıya Hazır)"],"⬇ تحميل ملصق PNG":["⬇ Download PNG Sticker","⬇ PNG Etiket İndir"],"🖨 طباعة الملصق":["🖨 Print Sticker","🖨 Etiketi Yazdır"],"طباعة الملصق":["Print Sticker","Etiketi Yazdır"],"تحميل PNG":["Download PNG","PNG İndir"],"⏳ جاري تحميل المحولات والقواطع المسجلة...":["⏳ Loading transformers & recorded breakers...","⏳ Trafolar ve kayıtlı şalterler yükleniyor..."],"ما هو رقم المحول؟":["Which Transformer?","Trafo Numarası Nedir?"],"🔒 غير متاح بعد":["🔒 Not Available Yet","🔒 Henüz Mevcut Değil"],"✍️ اكتب نوع اللوحة (مسمى أخرى) *":["✍️ Enter Custom Panel Type *","✍️ Özel Pano Tipini Yazın *"],"+ تسجيل قاطع جديد باللوحة الأم":["+ Register New Breaker in Parent Panel","+ Üst Panoya Yeni Şalter Kaydet"],"💡 القاطع الواحد يمكن أن يغذي لوحة أو 2 أو 3 لوحات من نفس الخروج.":["💡 A single breaker output can feed 1, 2, or 3 shared panels.","💡 Tek bir şalter çıkışı 1, 2 veya 3 ortak panoyu besleyebilir."],"سجّل القاطع الخارج هنا أولاً ليتم ربط اللوحة الجديدة عليه أوتوماتيك:":["Register the outgoing breaker here first to auto-link the new panel to it:","Yeni panoyu otomatik bağlamak için önce çıkış şalterini buraya kaydedin:"],"حفظ القاطع واختياره":["Save & Select Breaker","Şalteri Kaydet ve Seç"],"✅ المسار التلقائي الكامل حتى المحول:":["✅ Complete Automatic Path to Transformer:","✅ Trafoya Kadar Tam Otomatik Hat:"],"ربط المسار على قاطع مسجل مسبقاً":["Link Path to Pre-Registered Breaker","Hattı Kayıtlı Şaltere Bağla"],"بيانات اللوحة وملصق الباركود (QR) والقواطع":["Panel Details, QR Barcode Sticker & Breakers","Pano Bilgileri, QR Barkod Etiketi ve Şalterler"],"(اقتراح تلقائي)":["(Auto-Suggested)","(Otomatik Öneri)"],"🔳 رمز QR التلقائي للوحة (متوافق فوراً مع الماسح):":["🔳 Automatic Panel QR Code (Scanner-Ready):","🔳 Otomatik Pano QR Kodu (Tarayıcı Uyumlu):"],"▣ رمز QR التلقائي للوحة (مفعل فوريا):":["▣ Automatic Panel QR Code (Instantly Active):","▣ Otomatik Pano QR Kodu (Anında Etkin):"],"جاري تحضير المعاينة...":["Preparing preview...","Önizleme hazırlanıyor..."],"⬇ تحميل ملصق QR":["⬇ Download QR Sticker","⬇ QR Etiketi İndir"],"⬇ تحميل صورة QR":["⬇ Download QR Image","⬇ QR Görseli İndir"],"معاينة QR":["QR Preview","QR Önizleme"],"+ قاطع":["+ Breaker","+ Şalter"],"+ 4 قواطع سريعة":["+ 4 Quick Breakers","+ 4 Hızlı Şalter"],"سجّل القواطع الخارجة الآن (أو لاحقاً من بطاقة القواطع) لتتمكن اللوحات التالية من الربط عليها.":["Register outgoing breakers now (or later from the Breakers card) so downstream panels can link to them.","Alt panoların bağlanabilmesi için çıkış şalterlerini şimdi (veya daha sonra Şalterler kartından) kaydedin."],"نقطة البداية للمحول المختار":["Root starting panel for selected transformer","Seçilen trafo için başlangıç ana panosu"],"تُربط على قاطع مسجل في اللوحة الرئيسية للمحول":["Links to a breaker in the Main Transformer Panel","Ana Trafo Panosundaki kayıtlı bir şaltere bağlanır"],"تُربط على قاطع مسجل في لوحة المحول الرئيسية أو لوحة توزيع":["Links to a breaker in the Main Transformer Panel or a Distribution Panel","Ana Trafo Panosu veya Dağıtım Panosundaki bir şaltere bağlanır"],"تُربط على قاطع مسجل في لوحة توزيع (داخل أو خارج الغرفة)":["Links to a breaker in a Distribution Panel (inside or outside room)","Oda içi veya dışı Dağıtım Panosundaki bir şaltere bağlanır"],"تُربط على قاطع مسجل في لوحة فرعية أو لوحة توزيع حتى المحول تلقائياً":["Links automatically to a breaker in a Sub-Panel or Distribution Panel up to the transformer","Tali Pano veya Dağıtım Panosundaki bir şaltere trafoya kadar otomatik bağlanır"],"اكتب كود اللوحة لتوليد ملصق الباركود فوراً":["Type panel code to generate QR sticker instantly","QR etiketini anında oluşturmak için pano kodunu yazın"],"اكتب كود اللوحة لتوليد الباركود تلقائياً":["Type panel code to generate QR barcode automatically","QR barkodu otomatik oluşturmak için pano kodunu yazın"],"جاري توليد ملصق الباركود الاحترافي...":["Generating professional QR sticker...","Profesyonel QR etiketi oluşturuluyor..."],"✓ ملصق QR جاهز ومفعل للمسح والطباعة":["✓ QR sticker ready for scanning & printing","✓ QR etiketi tarama ve yazdırmaya hazır"],"✓ رمز QR جاهز ومفعل للمسح والطباعة":["✓ QR code ready for scanning & printing","✓ QR kodu tarama ve yazdırmaya hazır"],"تعذر تحميل بيانات المحولات واللوحات":["Failed to load transformers & panels data","Trafo ve pano verileri yüklenemedi"],"مثال: لوحة ماكينة، لوحة تكييف، لوحة إنارة...":["e.g. Machine Panel, HVAC Panel, Lighting Panel...","Örn: Makine Panosu, Klima Panosu, Aydınlatma Panosu..."],"رمز القاطع (مثال: -Q2)":["Breaker Code (e.g. -Q2)","Şalter Kodu (Örn: -Q2)"],"السعة (مثال: 3P / MCCB / 250A)":["Rating (e.g. 3P / MCCB / 250A)","Kapasite (Örn: 3P / MCCB / 250A)"],"اسم الخروج / الدائرة (اختياري)":["Output / Circuit Name (Optional)","Çıkış / Devre Adı (İsteğe Bağlı)"],"بيان الخروج":["Output Label","Çıkış Açıklaması"],"إخفاء القسم والدور والصور ▲":["Hide Department, Floor & Photos ▲","Bölüm, Kat ve Fotoğrafları Gizle ▲"],"القسم والدور وإرفاق صور للوحة ▼":["Department, Floor & Attach Panel Photos ▼","Bölüm, Kat ve Pano Fotoğrafları Ekle ▼"],"✅ حفظ اللوحة وربط المسار تلقائياً":["✅ Save Panel & Auto-Link Path","✅ Panoyu Kaydet ve Hattı Otomatik Bağla"],"صلاحيات الفني التشغيلية (8 صلاحيات)":["Technician Operational Permissions (8 Permissions)","Teknisyen Operasyonel Yetkileri (8 Yetki)"],"🔑 تغيير كلمة مرور حساب المدير":["🔑 Change Administrator Password","🔑 Yönetici Hesap Şifresini Değiştir"],"تحديث كلمة المرور الرئيسية لحساب مدير النظام (تشفير Argon2id القياسي).":["Update primary System Administrator password (standard Argon2id encryption).","Sistem Yöneticisi ana şifresini güncelleyin (standart Argon2id şifreleme)."],"كلمة المرور القوية الجديدة (8 خانات فأكثر)":["New Strong Password (8+ characters)","Yeni Güçlü Şifre (en az 8 karakter)"],"حفظ كلمة المرور الجديدة":["Save New Password","Yeni Şifreyi Kaydet"],"🛡️ سياسات الحماية النشطة في النظام":["🛡️ Active System Security Policies","🛡️ Aktif Sistem Güvenlik Politikaları"],"لا توجد صلاحيات تعديل (وضع قراءة ومشاهدة فقط — جميع أزرار الإضافة والتعديل مخفية)":["No edit permissions (Read-Only mode — all add & edit buttons are hidden)","Düzenleme yetkisi yok (Salt Okunur mod — tüm ekleme ve düzenleme düğmeleri gizlidir)"],"لا يوجد نطاق مخصص (محجوب)":["No assigned scope (Blocked)","Atanmış kapsam yok (Engelli)"],"بدون نطاق (محجوب)":["No Scope (Blocked)","Kapsam Yok (Engelli)"],"🚫 بدون نطاق (محجوب)":["🚫 No Scope (Blocked)","🚫 Kapsam Yok (Engelli)"],"✅ بيانات الدخول المؤقتة للحساب":["✅ Temporary Account Login Credentials","✅ Geçici Hesap Giriş Bilgileri"],"انسخ كلمة المرور المؤقتة وسلمها للمستخدم (سيُطلب منه تغييرها تلقائياً عند أول دخول):":["Copy the temporary password and share it with the user (they will be prompted to change it on first login):","Geçici şifreyi kopyalayıp kullanıcıya verin (ilk girişte değiştirmesi istenecektir):"],"📋 نسخ البيانات":["📋 Copy Credentials","📋 Bilgileri Kopyala"],"تصنيف الحساب (فني / زائر)":["Account Role (Technician / Visitor)","Hesap Sınıfı (Teknisyen / Ziyaretçi)"],"🔧 حساب فني (Technician — بصلاحيات تشغيل وفحص قابلة للتخصيص)":["🔧 Technician Account (Customizable inspection & operations permissions)","🔧 Teknisyen Hesabı (Özelleştirilebilir kontrol ve işletme yetkileri)"],"👁️ حساب زائر (Visitor — مشاهدة وقراءة فقط بدون أي أزرار تعديل)":["👁️ Visitor Account (Read-only viewing without any edit controls)","👁️ Ziyaretçi Hesabı (Düzenleme düğmeleri olmadan salt görüntüleme)"],"🔒 حساب الزائر مخصص لعرض البيانات الفنية للوحة فقط":["🔒 Visitor account is restricted to viewing panel technical data only","🔒 Ziyaretçi hesabı yalnızca pano teknik verilerini görüntülemek içindir"],"👁️ حساب الزائر مخصص للمشاهدة والمتابعة فقط — يتم إخفاء كافة أزرار الإضافة والتعديل والحذف تلقائياً.":["👁️ Visitor account is for viewing & monitoring only — all add, edit, and delete controls are hidden automatically.","👁️ Ziyaretçi hesabı yalnızca izleme içindir — tüm ekleme, düzenleme ve silme düğmeleri otomatik gizlenir."],"يشمل تحرير مخطط مسار المحول (SLD)، إضافة ونقل وحذف المربعات وربط التفريعات وصورها":["Includes editing Transformer SLD diagram, adding/moving/deleting boxes, and linking branches & photos","Trafo hat şemasını (SLD) düzenleme, kutu ekleme/taşıma/silme ve dalları fotoğraflarıyla bağlamayı kapsar"],"يشمل معالج إضافة لوحة جديدة، تحديد مسار تغذيتها، تصوير اللوحة، وتوليد كود QR":["Includes new panel creation wizard, setting feeder path, panel photos, and QR code generation","Yeni pano oluşturma sihirbazı, besleme hattı seçimi, pano fotoğrafları ve QR kod üretimini kapsar"],"يشمل تعديل البيانات الفنية، القواطع، مسارات التغذية والأرضي، وتحديث صور اللوحات":["Includes editing technical specs, breakers, feeding & earthing paths, and updating panel photos","Teknik verileri, şalterleri, besleme ve topraklama hatlarını düzenleme ve fotoğrafları güncellemeyi kapsar"],"يشمل أرشفة أو حذف أي لوحة كهربائية نهائياً داخل نطاق الوصول المسموح للحساب":["Includes archiving or permanently deleting any electrical panel within the account's allowed scope","Hesabın izin verilen kapsamındaki herhangi bir elektrik panosunu arşivleme veya kalıcı silmeyi kapsar"],"يشمل تسجيل الفحص الشهري، قراءات الحرارة والأمبير والفولت والأرضي، التصوير بالكاميرا، والصيانة":["Includes recording monthly inspections, temp/amp/volt/earth readings, camera photos, and maintenance","Aylık kontrol kaydı, sıcaklık/akım/gerilim/toprak okumaları, kamera çekimi ve bakımı kapsar"],"يشمل تعديل قراءات وصور الفحص الدوري الذي قام نفس الحساب بتسجيله مسبقاً":["Includes editing readings & photos of periodic inspections previously recorded by the same account","Aynı hesap tarafından daha önce kaydedilen periyodik kontrol okuma ve fotoğraflarını düzenlemeyi kapsar"],"يشمل فتح بلاغ عطل، تحديد درجة الأهمية والحالة، إرفاق صور العطل، وتعديل بلاغات الحساب":["Includes opening fault reports, setting priority & status, attaching photos, and editing own reports","Arıza bildirimi açma, öncelik ve durum belirleme, fotoğraf ekleme ve kendi bildirimlerini düzenlemeyi kapsar"],"يشمل إضافة الملاحظات والتوصيات الفنية للوحة وإرفاق الصور التوضيحية وتعديل ملاحظات الحساب":["Includes adding technical notes & recommendations with photos and editing own notes","Panoya fotoğraflı teknik not ve öneri ekleme ile kendi notlarını düzenlemeyi kapsar"],"🔍 بحث باسم الفني أو الزائر أو @username...":["🔍 Search by technician, visitor, or @username...","🔍 Teknisyen, ziyaretçi adı veya @username ile ara..."],"بحث باسم اللوحة أو الكود أو QR...":["Search by panel name, code, or QR...","Pano adı, kodu veya QR ile ara..."],"▣ بحث بـ QR":["▣ Search by QR","▣ QR ile Ara"],"📹 كاميرا مباشرة":["📹 Live Camera","📹 Canlı Kamera"],"📷 مسح من صورة / كاميرا":["📷 Scan from Image / Camera","📷 Görselden / Kameradan Tara"],"اضغط لعرض موقع اللوحة في مخطط مسار المحول":["Tap to locate panel in Transformer Path Diagram","Panoyu Trafo Hat Şemasında görmek için dokunun"],"JADE TEXTILE CAIRO. ELECTRICAL PANELS. — تقرير حالة وبيانات اللوحة الكهربائية":["JADE TEXTILE CAIRO. ELECTRICAL PANELS. — Electrical Panel Status & Data Report","JADE TEXTILE CAIRO. ELECTRICAL PANELS. — Elektrik Panosu Durum ve Veri Raporu"],"📋 جولة الشهر: الكل":["📋 Monthly Round: All","📋 Aylık Tur: Tümü"],"⏳ لم تُفحص هذا الشهر":["⏳ Not Inspected This Month","⏳ Bu Ay Kontrol Edilmedi"],"✅ فُحصت هذا الشهر":["✅ Inspected This Month","✅ Bu Ay Kontrol Edildi"],"🚨 إنذار أو عطل مفتوح":["🚨 Active Alarm or Open Fault","🚨 Aktif Alarm veya Açık Arıza"],"🚨 عطل مفتوح":["🚨 Open Fault","🚨 Açık Arıza"],"🚨 إنذار مواصفات نشط":["🚨 Active Spec Alarm","🚨 Aktif Limit Alarmı"],"لا توجد لوحات مطابقة لفلتر الفحص المحدد حالياً.":["No panels match the selected inspection filter currently.","Seçilen kontrol filtresine uyan pano bulunmuyor."],"🖨️ طباعة ملصقات QR (A4)":["🖨️ Print QR Stickers (A4)","🖨️ QR Etiketleri Yazdır (A4)"],"🖨️ طباعة مجمّعة لملصقات الـ QR على ورق A4":["🖨️ Batch Print QR Stickers on A4 Sheet","🖨️ A4 Kağıda Toplu QR Etiket Yazdırma"],"نطاق اللوحات المطلوب طباعتها:":["Panels Scope to Print:","Yazdırılacak Pano Kapsamı:"],"المصنع بالكامل (كل اللوحات النشطة)":["Entire Factory (All Active Panels)","Tüm Fabrika (Tüm Aktif Panolar)"],"محول 1 (TR-1)":["Transformer 1 (TR-1)","Trafo 1 (TR-1)"],"محول 2 (TR-2)":["Transformer 2 (TR-2)","Trafo 2 (TR-2)"],"محول 3 (TR-3)":["Transformer 3 (TR-3)","Trafo 3 (TR-3)"],"محول 4 (TR-4)":["Transformer 4 (TR-4)","Trafo 4 (TR-4)"],"محول 5 (TR-5)":["Transformer 5 (TR-5)","Trafo 5 (TR-5)"],"محول 6 (TR-6)":["Transformer 6 (TR-6)","Trafo 6 (TR-6)"],"مقاس وتوزيع الملصقات في صفحة A4:":["Sticker Size & Grid Layout on A4:","A4 Sayfasında Etiket Boyutu ve Düzeni:"],"9 ملصقات في الصفحة A4 (3 × 3 قياسي)":["9 Stickers per A4 Page (3 × 3 Standard)","A4 Sayfa Başına 9 Etiket (3 × 3 Standart)"],"6 ملصقات في الصفحة A4 (2 × 3 كبير للوحات الرئيسية)":["6 Stickers per A4 Page (2 × 3 Large)","A4 Sayfa Başına 6 Etiket (2 × 3 Büyük)"],"12 ملصق في الصفحة A4 (3 × 4 مدمج)":["12 Stickers per A4 Page (3 × 4 Compact)","A4 Sayfa Başına 12 Etiket (3 × 4 Kompakt)"],"🖨️ تجهيز وطباعة شيت A4":["🖨️ Generate & Print A4 Sheet","🖨️ A4 Sayfası Hazırla ve Yazdır"],"لا توجد لوحات نشطة ضمن هذا النطاق للطباعة":["No active panels in this scope to print","Bu kapsamda yazdırılacak aktif pano yok"],"يرجى السماح بفتح نافذة الطباعة في المتصفح":["Please allow pop-up window for printing","Lütfen yazdırma penceresine izin verin"],"امسح QR أو اكتب كود أو اسم اللوحة (يعمل أونلاين وأوفلاين)...":["Scan QR or type panel code/name (works online & offline)...","QR tarayın veya pano kodu/adı yazın (çevrimiçi ve çevrimdışı çalışır)..."],"يرجى كتابة كود اللوحة أو مسح رمز QR":["Please enter a panel code or scan a QR code","Lütfen pano kodunu yazın veya QR kodu tarayın"],"لم يتم العثور على لوحة مطابقة لهذا الكود في نطاق صلاحياتك":["No matching panel found for this code within your scope","Yetki kapsamınızda bu kodla eşleşen pano bulunamadı"],"جاري قراءة رمز QR من الصورة...":["Decoding QR code from image...","Görselden QR kodu okunuyor..."],"📷 تم فتح كاميرا الهاتف لمسح رمز QR مباشرة":["📷 Opening phone camera to scan QR directly","📷 Doğrudan QR taraması için telefon kamerası açıldı"],"📡 فتح التطبيق والكاميرا على موبايلات الفنيين (HTTPS Wi-Fi)":["📡 Open App & Live Camera on Technician Phones (HTTPS Wi-Fi)","📡 Teknisyen Telefonlarında Uygulama ve Canlı Kamerayı Aç (HTTPS Wi-Fi)"],"امسح الباركود أو انسخ رابط HTTPS لفتح التطبيق على أي موبايل آخر بنفس الشبكة مع تفعيل كاميرا QR المباشرة والعمل أوفلاين:":["Scan this QR or copy the HTTPS link to open the app on any other phone on the same Wi-Fi with live QR camera & full offline mode:","Aynı ağdaki diğer telefonlarda canlı QR kamera ve tam çevrimdışı mod ile açmak için QR kodu tarayın veya HTTPS bağlantısını kopyalayın:"],"📋 نسخ الرابط":["📋 Copy Link","📋 Bağlantıyı Kopyala"],"✓ تم نسخ رابط HTTPS لموبايلات الفنيين":["✓ HTTPS link copied for technician phones","✓ Teknisyen telefonları için HTTPS bağlantısı kopyalandı"],"🌍 رابط فتح التطبيق من أي دولة في العالم (Global HTTPS)":["🌍 Global Access Link from Any Country (Cloudflare HTTPS)","🌍 Herhangi Bir Ülkeden Küresel Erişim Bağlantısı (Global HTTPS)"],"يفتح التطبيق ومزايا مسح كاميرا الـ QR المباشرة من أي موبايل أو شبكة في أي دولة بدون نفس الواي فاي:":["Opens the app & live QR camera from any phone or mobile network in any country:","Aynı Wi-Fi ağına gerek kalmadan herhangi bir ülkedeki telefondan uygulamayı ve canlı QR kamerayı açar:"],"🟢 متصل عالمياً الآن":["🟢 Global Link Active","🟢 Küresel Bağlantı Aktif"],"⏳ جاري إنشاء الرابط العالمي...":["⏳ Generating global link...","⏳ Küresel bağlantı oluşturuluyor..."],"⚪ البث العالمي متوقف":["⚪ Global Tunnel Stopped","⚪ Küresel Bağlantı Durduruldu"],"⚠️ أداة cloudflared غير مثبتة بعد على Termux":["⚠️ cloudflared is not installed in Termux yet","⚠️ cloudflared henüz Termux üzerinde kurulu değil"],"📲 مشاركة الرابط":["📲 Share Link","📲 Bağlantıyı Paylaş"],"🔄 رابط جديد":["🔄 New Link","🔄 Yeni Bağlantı"],"⏹️ إيقاف البث الخارجي":["⏹️ Stop Global Link","⏹️ Dış Bağlantıyı Durdur"],"▶️ تشغيل البث العالمي":["▶️ Start Global Link","▶️ Küresel Bağlantıyı Başlat"],"✓ تم نسخ الرابط العالمي للحافظة":["✓ Global HTTPS link copied to clipboard","✓ Küresel HTTPS bağlantısı kopyalandı"],"⏳ جاري توليد رابط عالمي جديد...":["⏳ Generating a new global HTTPS link...","⏳ Yeni küresel HTTPS bağlantısı oluşturuluyor..."],"⏹️ تم إيقاف الرابط الخارجي (الشبكة الداخلية ما زالت تعمل)":["⏹️ Global link stopped (local Wi-Fi network remains active)","⏹️ Küresel bağlantı durduruldu (yerel Wi-Fi ağı aktif)"],"📡 رابط الشبكة الداخلية المحلية (نفس الواي فاي):":["📡 Local Factory Wi-Fi Link (Same Network):","📡 Yerel Fabrika Wi-Fi Bağlantısı (Aynı Ağ):"],"🌍 رابط فتح التطبيق من أي دولة في العالم":["🌍 Open App from Any Country Worldwide","🌍 Uygulamayı Herhangi Bir Ülkeden Aç"],"⏳ جاري الاتصال وتوليد الرابط العالمي...":["⏳ Connecting & generating global HTTPS link...","⏳ Bağlanılıyor ve küresel HTTPS bağlantısı oluşturuluyor..."],"⚠️ تعذر الوصول لخوادم النفق الخارجي — تأكد من اتصال الإنترنت ثم اضغط إعادة المحاولة":["⚠️ Could not reach external tunnel servers — check internet connection and tap Retry","⚠️ Dış tünel sunucularına ulaşılamadı — internet bağlantısını kontrol edip Tekrar Dene'ye dokunun"],"🔄 إعادة المحاولة":["🔄 Retry Now","🔄 Tekrar Dene"],"محرك البث:":["Tunnel Engine:","Tünel Motoru:"],"تلقائي ذكي (موصى به)":["Smart Auto (Recommended)","Akıllı Otomatik (Önerilen)"],"مؤقت الإيقاف التلقائي:":["Auto-Stop Timer:","Otomatik Kapatma:"],"مفتوح (يدوي)":["Continuous (Manual)","Sürekli (Manuel)"],"ساعة واحدة":["1 Hour","1 Saat"],"ساعتان":["2 Hours","2 Saat"],"6 ساعات":["6 Hours","6 Saat"],"🔒 حماية الرابط الخارجي بكود PIN للأدمن قبل شاشة الدخول":["🔒 Protect external link with Admin PIN gate before login screen","🔒 Dış bağlantıyı giriş ekranından önce Yönetici PIN kapısıyla koru"],"✓ تم تفعيل بوابة الحماية الإضافية للرابط الخارجي":["✓ External link PIN security gate enabled","✓ Dış bağlantı PIN güvenlik kapısı etkinleştirildi"],"✓ تم إيقاف بوابة الكود الإضافي (تسجيل الدخول المعتاد نشط)":["✓ Extra gate disabled (standard login remains active)","✓ Ek kapı kapatıldı (standart giriş aktif)"],"📱💻 فحص توافق الجهاز والشاشة والنظام":["📱💻 Device, Screen & OS Compatibility Check","📱💻 Cihaz, Ekran ve Sistem Uyumluluk Testi"],"تقرير فحص التوافق الشامل للجهاز الحالي":["Comprehensive Compatibility Report for Current Device","Mevcut Cihaz İçin Kapsamlı Uyumluluk Raporu"],"نوع الجهاز والنظام":["Device & OS Platform","Cihaz ve İşletim Sistemi"],"مقاس الشاشة والوضع":["Viewport & Orientation","Ekran Boyutu ve Yön"],"محرك المتصفح":["Browser Engine","Tarayıcı Motoru"],"اللمس والماوس والكيبورد":["Touch, Mouse & Keyboard","Dokunmatik, Fare ve Klavye"],"خزنة الأوفلاين (IndexedDB + SW)":["Offline Vault (IndexedDB + SW)","Çevrimdışı Kasa (IndexedDB + SW)"],"مولد وفاحص الباركود (QR)":["QR Generator & Decoder","QR Üretici ve Okuyucu"],"الكاميرا المباشرة / البديلة":["Live / Fallback Camera","Canlı / Yedek Kamera"],"الحافظة والطباعة (PDF / A4)":["Clipboard & Print (PDF / A4)","Pano ve Yazdırma (PDF / A4)"],"معجم اللغات الثلاث (AR/EN/TR)":["3-Language Lexicon (AR/EN/TR)","3 Dilli Sözlük (AR/EN/TR)"],"✅ متوافق ويعمل بكفاءة 100%":["✅ 100% Compatible & Ready","✅ %100 Uyumlu ve Hazır"],"🖨️ طباعة الآن":["🖨️ Print Now","🖨️ Şimdi Yazdır"],"✕ إغلاق والعودة للتطبيق":["✕ Close & Back to App","✕ Kapat ve Uygulamaya Dön"],"الرئيسية":["Home","Ana Sayfa"],"مسح QR":["Scan QR","QR Tara"],"قائمة اللوحات":["Panels List","Pano Listesi"],"الإعدادات":["Settings","Ayarlar"],"متزامن":["Synced","Senkronize"],"✓ متزامن":["✓ Synced","✓ Senkronize"],"غرف المحولات (1 - 6)":["Transformer Rooms (1 - 6)","Trafo Odaları (1 - 6)"],"عرض الصورة":["View Diagram","Şemayı Gör"],"⚡ عرض الصورة":["⚡ View Diagram","⚡ Şemayı Gör"],"البيانات الفنية والفحص":["Technical Data & Inspection","Teknik Veriler ve Kontrol"],"التغذية والربط":["Feeding & Connection","Besleme ve Bağlantı"],"القواطع الخاصة باللوحة":["Panel Circuit Breakers","Pano Şalterleri"],"الصيانة والإنذار والصور والتقارير":["Maintenance, Alarms, Photos & Reports","Bakım, Alarm, Fotoğraf ve Raporlar"],"الصيانة والصور والتقارير":["Maintenance, Photos & Reports","Bakım, Fotoğraflar ve Raporlar"],"السجلات ومواصفات الإنذار ونسخ التقرير":["Logs, Alarm Thresholds & Report Copy","Kayıtlar, Alarm Limitleri ve Rapor Kopyası"],"البيانات الفنية":["Technical Data","Teknik Veriler"],"⚡ البيانات الفنية":["⚡ Technical Data","⚡ Teknik Veriler"],"الفحص الشهري":["Monthly Inspection","Aylık Kontrol"],"📋 الفحص الشهري":["📋 Monthly Inspection","📋 Aylık Kontrol"],"فحص 6 نقاط":["6-Point Inspection","6 Nokta Kontrolü"],"حفظ":["Save","Kaydet"],"حفظ التعديلات":["Save Changes","Değişiklikleri Kaydet"],"إلغاء":["Cancel","İptal"],"إغلاق":["Close","Kapat"],"إغلاق ✕":["Close ✕","Kapat ✕"],"رجوع":["Back","Geri"],"→ رجوع":["← Back","← Geri"],"→ قائمة الإعدادات":["← Settings Menu","← Ayarlar Menüsü"],"التالي":["Next","İleri"],"السابق":["Previous","Önceki"],"تأكيد":["Confirm","Onayla"],"تأكيد وحفظ":["Confirm & Save","Onayla ve Kaydet"],"تأكيد المتابعة":["Confirm & Continue","Onayla ve Devam Et"],"تعديل":["Edit","Düzenle"],"✎ تعديل":["✎ Edit","✎ Düzenle"],"✎ تعديل / + إضافة":["✎ Edit / + Add","✎ Düzenle / + Ekle"],"حذف":["Delete","Sil"],"🗑 حذف":["🗑 Delete","🗑 Sil"],"🗑️ حذف":["🗑️ Delete","🗑️ Sil"],"حذف اللوحة":["Delete Panel","Panoyu Sil"],"🗑 حذف اللوحة":["🗑 Delete Panel","🗑 Panoyu Sil"],"تعديل البطاقة":["Edit Card","Kartı Düzenle"],"فتح اللوحة":["Open Panel","Panoyu Aç"],"فتح بطاقة اللوحة":["Open Panel Card","Pano Kartını Aç"],"فتح صفحة اللوحة الآن":["Open Panel Page Now","Pano Sayfasını Şimdi Aç"],"فتح اللوحة المغذية":["Open Feeder Panel","Besleyici Panoyu Aç"],"فتح ←":["Open →","Aç →"],"عرض":["View","Görüntüle"],"تحديث":["Refresh","Yenile"],"🔄 تحديث":["🔄 Refresh","🔄 Yenile"],"🔄 تحديث فوري للحالة":["🔄 Live Status Refresh","🔄 Anlık Durum Yenile"],"تسجيل الخروج":["Sign Out","Çıkış Yap"],"تم":["Done","Tamam"],"تم — العودة للوحات":["Done — Back to Panels","Tamam — Panolara Dön"],"تم — العودة لمخطط المسار":["Done — Back to Path Diagram","Tamam — Hat Şemasına Dön"],"جاري الحفظ...":["Saving...","Kaydediliyor..."],"جاري الحفظ والربط...":["Saving & Linking...","Kaydediliyor ve Bağlanıyor..."],"⏳ جاري الحفظ والربط...":["⏳ Saving & Linking...","⏳ Kaydediliyor ve Bağlanıyor..."],"جاري التحميل...":["Loading...","Yükleniyor..."],"جاري التنفيذ...":["Processing...","İşleniyor..."],"جاري الحذف...":["Deleting...","Siliniyor..."],"جاري الفحص...":["Checking...","Kontrol Ediliyor..."],"جاري الإرسال...":["Sending...","Gönderiliyor..."],"التفاصيل ▾":["Details ▾","Detaylar ▾"],"+ إنشاء لوحة جديدة":["+ Create New Panel","+ Yeni Pano Oluştur"],"إنشاء لوحة جديدة":["Create New Panel","Yeni Pano Oluştur"],"📄 تقرير PDF":["📄 PDF Report","📄 PDF Raporu"],"مسارات التغذية":["Feeding Paths","Besleme Hatları"],"صور الربط والمسار":["Connection & Path Photos","Bağlantı ve Hat Fotoğrafları"],"صور الخارج":["Exterior Photos","Dış Fotoğraflar"],"صور الداخل":["Interior Photos","İç Fotoğraflar"],"أولاً: بيانات وصور لوحة الحمل":["First: Load Panel Data & Photos","Birinci: Yük Panosu Verileri ve Fotoğrafları"],"🎯 أولاً: بيانات وصور لوحة الحمل":["🎯 First: Load Panel Data & Photos","🎯 Birinci: Yük Panosu Verileri ve Fotoğrafları"],"أولاً: بيانات وصور غرفة ولوحة توزيع المحول":["First: Transformer Room & Distribution Panel Data & Photos","Birinci: Trafo Odası ve Dağıtım Panosu Verileri ve Fotoğrafları"],"🎯 أولاً: بيانات وصور غرفة ولوحة توزيع المحول":["🎯 First: Transformer Room & Distribution Panel Data & Photos","🎯 Birinci: Trafo Odası ve Dağıtım Panosu Verileri ve Fotoğrafları"],"بيانات وصور لوحة الحمل أولاً":["Load Panel Data & Photos First","Önce Yük Panosu Verileri ve Fotoğrafları"],"بداية التتبع من الحمل":["Trace Start from Load","Yükten İzleme Başlangıcı"],"اسم لوحة الحمل":["Load Panel Name","Yük Panosu Adı"],"كود وتعريف اللوحة":["Panel Code & Definition","Pano Kodu ve Tanımı"],"كود وتصنيف اللوحة":["Panel Code & Classification","Pano Kodu ve Sınıfı"],"القاطع الرئيسي / الجهد":["Main Breaker / Voltage","Ana Şalter / Gerilim"],"الموقع / القسم":["Location / Department","Konum / Bölüm"],"وصف اللوحة والكابل":["Panel & Cable Description","Pano ve Kablo Açıklaması"],"لا يوجد وصف مسجل":["No description recorded","Kayıtlı açıklama yok"],"اضغط للتكبير":["Tap to zoom","Büyütmek için dokunun"],"اضغط للتكبير 🔍":["Tap to zoom 🔍","Büyütmek için dokunun 🔍"],"🔍 اضغط للتكبير":["🔍 Tap to zoom","🔍 Büyütmek için dokunun"],"اضغط على الصورة للتكبير 🔍":["Tap photo to zoom 🔍","Büyütmek için fotoğrafa dokunun 🔍"],"✎ تعديل البيانات":["✎ Edit Data","✎ Verileri Düzenle"],"📷 صور اللوحة":["📷 Panel Photos","📷 Pano Fotoğrafları"],"📷 صور الخارج والداخل":["📷 Exterior & Interior Photos","📷 Dış ve İç Fotoğraflar"],"📷 + إضافة صور الخارج والداخل":["📷 + Add Exterior & Interior Photos","📷 + Dış ve İç Fotoğraf Ekle"],"📷 إضافة / تعديل":["📷 Add / Edit","📷 Ekle / Düzenle"],"📷 تعديل / إضافة صور":["📷 Edit / Add Photos","📷 Fotoğraf Düzenle / Ekle"],"📷 + إرفاق صورة الخطوة":["📷 + Attach Step Photo","📷 + Adım Fotoğrafı Ekle"],"📷 + إضافة صورة جديدة لهذه الخطوة":["📷 + Add New Photo for This Step","📷 + Bu Adım İçin Yeni Fotoğraf Ekle"],"+ إضافة صورة للخطوة":["+ Add Step Photo","+ Adım Fotoğrafı Ekle"],"لا توجد صور مرفقة لهذه الخطوة":["No photos attached to this step","Bu adıma eklenmiş fotoğraf yok"],"لا توجد صور مرفقة لهذه الخطوة حالياً.":["No photos attached to this step yet.","Bu adıma henüz fotoğraf eklenmemiş."],"+ إضافة مسار تغذية":["+ Add Feeding Path","+ Besleme Hattı Ekle"],"✎ تعديل المسارات":["✎ Edit Paths","✎ Hatları Düzenle"],"⚡ الربط وبئر الأرضي":["⚡ Connection & Earthing Pit","⚡ Bağlantı ve Topraklama Kuyusu"],"✎ تعريف ووصف اللوحة":["✎ Panel Definition & Description","✎ Pano Tanımı ve Açıklaması"],"🔌 صور التغذية والربط وإدارة مسارات اللوحة":["🔌 Feeding & Connection Photos and Path Management","🔌 Besleme-Bağlantı Fotoğrafları ve Hat Yönetimi"],"👁️ وضع المشاهدة فقط — يمكنك استعراض مسارات التغذية وكافة صور الربط واللوحة حسب صلاحيات حسابك.":["👁️ View-Only Mode — You can browse feeding paths and all connection/panel photos within your permissions.","👁️ Salt Görüntüleme Modu — Yetkiniz dahilinde besleme hatlarını ve tüm pano fotoğraflarını inceleyebilirsiniz."],"✎ تعديل الأرضي":["✎ Edit Earthing","✎ Topraklamayı Düzenle"],"مقاومة الأرضي":["Earth Resistance","Topraklama Direnci"],"وصف الأرضي":["Earthing Description","Topraklama Açıklaması"],"🧭 مسار ذكي بدون تكرار صور: من بعد لوحة الحمل ⬅ غرفة ولوحة توزيع المحول ⬅ غرفة المحول والمحول":["🧭 Smart zero-duplicate path: From Load Panel ⬅ Transformer Room & Dist. Panel ⬅ Transformer Room & Transformer","🧭 Tekrarsız akıllı hat: Yük Panosundan ⬅ Trafo Odası ve Dağıtım Panosu ⬅ Trafo Odası ve Trafo"],"↓ يتغذى من (رجوعاً نحو المحول) ↓":["↓ Fed From (Tracing Back Towards Transformer) ↓","↓ Beslendiği Kaynak (Trafoya Doğru Geri İzleme) ↓"],"البيانات والموقع":["Data & Location","Veriler ve Konum"],"رمز وسعة القاطع":["Breaker Code & Rating","Şalter Kodu ve Kapasitesi"],"موجود داخل اللوحة":["Located Inside Panel","Bulunduğu Pano"],"يغذي اللوحة":["Feeds Panel","Beslediği Pano"],"بيان الدائرة":["Circuit Label","Devre Açıklaması"],"مقاس الكابل":["Cable Size","Kablo Kesiti"],"خروج مشترك يغذي":["Shared Output Feeding","Ortak Çıkış Beslemesi"],"الغرفة / الموقع":["Room / Location","Oda / Konum"],"دورها في المسار":["Role in Path","Hattaki Görevi"],"الغرفة والمحول":["Room & Transformer","Oda ve Trafo"],"بيانات المحول (Data Plate)":["Transformer Data Plate","Trafo Etiket Bilgileri (Data Plate)"],"لوحة بيانات المحول":["Transformer Data Plate","Trafo Etiket Plakası"],"Data Plate المحول":["Transformer Data Plate","Trafo Data Plate"],"يغذي لوحة المحول":["Feeds Transformer Panel","Beslediği Trafo Panosu"],"المسار الرئيسي":["Main Path","Ana Hat"],"مسار رئيسي":["Main Path","Ana Hat"],"مسار احتياطي":["Backup Path","Yedek Hat"],"✎ تعديل المسار":["✎ Edit Path","✎ Hattı Düzenle"],"تعديل المسار":["Edit Path","Hattı Düzenle"],"حذف المسار":["Delete Path","Hattı Sil"],"📝 ملاحظة المسار:":["📝 Path Note:","📝 Hat Notu:"],"ملاحظة:":["Note:","Not:"],"📝 الوصف:":["📝 Description:","📝 Açıklama:"],"لم تتم إضافة خطوات تفصيلية داخل هذا المسار بعد.":["No detailed steps added to this path yet.","Bu hatta henüz detaylı adım eklenmemiş."],"🔌 لم يتم تسجيل مسار تغذية تفصيلي بالخطوات لهذه اللوحة بعد":["🔌 No step-by-step feeding path has been recorded for this panel yet","🔌 Bu pano için henüz adım adım besleme hattı kaydedilmemiş"],"يمكنك ربط اللوحة بمخطط مسار المحول وتوليد صور وخطوات المسار بالترتيب من الحمل حتى المحول تلقائياً.":["You can link this panel to the transformer path tree and automatically generate ordered path steps & photos from load to transformer.","Panoyu trafo hat şemasına bağlayarak yükten trafoya kadar sıralı hat adımlarını ve fotoğraflarını otomatik oluşturabilirsiniz."],"+ إضافة مسار تغذية مرتبط بمخطط مسار المحول":["+ Add Feeding Path Linked to Transformer Diagram","+ Trafo Şemasına Bağlı Besleme Hattı Ekle"],"لوحة رئيسية للمحول":["Main Transformer Panel","Ana Trafo Panosu"],"1. لوحة رئيسية للمحول":["1. Main Transformer Panel","1. Ana Trafo Panosu"],"لوحة عمومي المحول":["Main Transformer Panel","Ana Trafo Panosu"],"لوحة توزيع داخل غرفة المحول":["Distribution Panel Inside Transformer Room","Trafo Odası İçi Dağıtım Panosu"],"2. لوحة توزيع داخل غرفة المحول":["2. Distribution Panel Inside Transformer Room","2. Trafo Odası İçi Dağıtım Panosu"],"لوحة توزيع في غرفة المحول":["Distribution Panel in Transformer Room","Trafo Odasındaki Dağıtım Panosu"],"لوحة توزيع خارج غرفة المحول":["Distribution Panel Outside Transformer Room","Trafo Odası Dışı Dağıtım Panosu"],"3. لوحة توزيع خارج غرفة المحول":["3. Distribution Panel Outside Transformer Room","3. Trafo Odası Dışı Dağıtım Panosu"],"لوحة فرعية":["Sub-Panel","Tali Pano"],"4. لوحة فرعية":["4. Sub-Panel","4. Tali Pano"],"لوحة توزيع فرعية":["Sub-Distribution Panel","Tali Dağıtım Panosu"],"5. أخرى (نوع مخصص)":["5. Other (Custom Type)","5. Diğer (Özel Tip)"],"5. أخرى (مع كتابة نوعها)":["5. Other (Specify Type)","5. Diğer (Tipini Yazın)"],"لوحة توزيع":["Distribution Panel","Dağıtım Panosu"],"لوحة كهربائية":["Electrical Panel","Elektrik Panosu"],"لوحة وسيطة":["Intermediate Panel","Ara Pano"],"لوحة UPS":["UPS Panel","UPS Panosu"],"لوحة المولد":["Generator Panel","Jeneratör Panosu"],"اسم اللوحة":["Panel Name","Pano Adı"],"اسم اللوحة *":["Panel Name *","Pano Adı *"],"كود اللوحة":["Panel Code","Pano Kodu"],"كود اللوحة:":["Panel Code:","Pano Kodu:"],"⚡ كود اللوحة:":["⚡ Panel Code:","⚡ Pano Kodu:"],"نوع اللوحة":["Panel Type","Pano Tipi"],"الموقع":["Location","Konum"],"الموقع / المبنى *":["Location / Building *","Konum / Bina *"],"الموقع / الدور":["Location / Floor","Konum / Kat"],"الموقع / الصالة *":["Location / Hall *","Konum / Salon *"],"الدور":["Floor","Kat"],"الدور *":["Floor *","Kat *"],"القسم":["Department","Bölüm"],"القسم *":["Department *","Bölüm *"],"الجهد المقنن":["Rated Voltage","Nominal Gerilim"],"الجهد المقنن *":["Rated Voltage *","Nominal Gerilim *"],"التيار المقنن":["Rated Current","Nominal Akım"],"التيار المقنن (A)":["Rated Current (A)","Nominal Akım (A)"],"التيار / القاطع":["Current / Breaker","Akım / Şalter"],"القاطع الرئيسي":["Main Breaker","Ana Şalter"],"القاطع الرئيسي *":["Main Breaker *","Ana Şalter *"],"القاطع الرئيسي / الأمبير *":["Main Breaker / Ampere *","Ana Şalter / Amper *"],"الشركة المصنعة":["Manufacturer","Üretici Firma"],"الموديل":["Model","Model"],"الشركة / الموديل":["Manufacturer / Model","Üretici / Model"],"المخزن / المنطقة":["Warehouse / Zone","Depo / Bölge"],"بيانات الكابل والملاحظات الفنية":["Cable Data & Technical Notes","Kablo Bilgileri ve Teknik Notlar"],"+ إضافة بند مواصفة فنية":["+ Add Technical Specification Item","+ Teknik Özellik Kalemi Ekle"],"تعديل البيانات الفنية والأساسية":["Edit Basic & Technical Specifications","Temel ve Teknik Verileri Düzenle"],"تعديل مواصفة فنية":["Edit Technical Specification","Teknik Özelliği Düzenle"],"إضافة مواصفة فنية جديدة":["Add New Technical Specification","Yeni Teknik Özellik Ekle"],"اسم المواصفة / البند *":["Specification / Item Name *","Özellik / Kalem Adı *"],"القيمة *":["Value *","Değer *"],"📋 سجل الفحص الشهري للوحة":["📋 Monthly Panel Inspection Log","📋 Aylık Pano Kontrol Kaydı"],"+ إضافة فحص شهري جديد (6 نقاط بالصور)":["+ Add New Monthly Inspection (6 Points with Photos)","+ Yeni Aylık Kontrol Ekle (Fotoğraflı 6 Nokta)"],"+ إضافة فحص شهري جديد":["+ Add New Monthly Inspection","+ Yeni Aylık Kontrol Ekle"],"لتسجيل قراءات نقاط الفحص الـ 6.":["to record the 6-point inspection readings.","6 noktalı kontrol okumalarını kaydetmek için."],"لا توجد سجلات فحص شهري محفوظة لهذه اللوحة حتى الآن.":["No monthly inspection logs saved for this panel yet.","Bu pano için henüz kayıtlı aylık kontrol yok."],"لا توجد قراءات مسجلة في هذا السجل":["No readings recorded in this log","Bu kayıtta okuma bulunmuyor"],"📝 ملاحظات الفحص:":["📝 Inspection Notes:","📝 Kontrol Notları:"],"🚨 إنذار فحص غير مناسب لمواصفات اللوحة:":["🚨 Out-of-Spec Panel Inspection Alarm:","🚨 Pano Limit Dışı Kontrol Alarmı:"],"وقت وتاريخ الفحص:":["Inspection Date & Time:","Kontrol Tarihi ve Saati:"],"اسم الحساب:":["Account Name:","Hesap Adı:"],"الحساب المسجل:":["Recorded Account:","Kaydeden Hesap:"],"📅 التاريخ:":["📅 Date:","📅 Tarih:"],"🕒 الوقت:":["🕒 Time:","🕒 Saat:"],"التاريخ:":["Date:","Tarih:"],"الوقت:":["Time:","Saat:"],"اضغط لعرض التفاصيل":["Tap to view details","Detayları görmek için dokunun"],"اضغط لطي التفاصيل":["Tap to collapse details","Detayları gizlemek için dokunun"],"اضغط لطي تفاصيل الفحص":["Tap to collapse inspection details","Kontrol detaylarını gizlemek için dokunun"],"اضغط لعرض القراءات والتفاصيل":["Tap to view readings & details","Okumaları ve detayları görmek için dokunun"],"تعديل الفحص":["Edit Inspection","Kontrolü Düzenle"],"حذف الفحص":["Delete Inspection","Kontrolü Sil"],"حفظ الفحص":["Save Inspection","Kontrolü Kaydet"],"حفظ الفحص الشهري في السجل":["Save Monthly Inspection to Log","Aylık Kontrolü Kayda Ekle"],"تعديل الفحص الشهري (6 نقاط)":["Edit Monthly Inspection (6 Points)","Aylık Kontrolü Düzenle (6 Nokta)"],"شهر الفحص الدوري *":["Periodic Inspection Month *","Periyodik Kontrol Ayı *"],"القائم بالفحص":["Inspected By","Kontrolü Yapan"],"اسم المهندس / الفني":["Engineer / Technician Name","Mühendis / Teknisyen Adı"],"1. 🌡️ فحص درجة الحرارة (°C)":["1. 🌡️ Temperature Check (°C)","1. 🌡️ Sıcaklık Kontrolü (°C)"],"2. ⚡ فحص الأمبير L1 / L2 / L3 (A~)":["2. ⚡ Current Check L1 / L2 / L3 (A~)","2. ⚡ Akım Kontrolü L1 / L2 / L3 (A~)"],"3. 🔌 فحص الفولت خط-خط (380V~)":["3. 🔌 Line-to-Line Voltage Check (380V~)","3. 🔌 Faz-Faz Gerilim Kontrolü (380V~)"],"4. ⚖️ فحص النيوترال فاز-نيوترال (220V~)":["4. ⚖️ Phase-to-Neutral Check (220V~)","4. ⚖️ Faz-Nötr Kontrolü (220V~)"],"⚠ تنبيه: عدم اتزان في قراءات النيوترال! يرجى مراجعة ربط النيوترال.":["⚠ Alert: Unbalanced neutral readings! Please check neutral connection.","⚠ Uyarı: Nötr okumalarında dengesizlik! Lütfen nötr bağlantısını kontrol edin."],"5. 🌍 فحص الإيرث والتأريض (L-E / N-E / Ω)":["5. 🌍 Earthing Check (L-E / N-E / Ω)","5. 🌍 Topraklama Kontrolü (L-E / N-E / Ω)"],"6. 🔩 تربيط المسامير والبسبارات والملاحظات":["6. 🔩 Bolts & Busbars Tightening and Notes","6. 🔩 Cıvata ve Bara Sıkılığı ile Notlar"],"اضغط على أي فاز لتغيير حالته بين سليم (✓) أو يحتاج ربط (✗):":["Tap any phase to toggle between Tight/OK (✓) or Needs Tightening (✗):","Herhangi bir فaza dokunarak Sağlam (✓) veya Sıkma Gerekli (✗) olarak değiştirin:"],"جميع المسامير سليمة ✓":["All bolts tight & intact ✓","Tüm cıvatalar sağlam ✓"],"يوجد مسمار يحتاج تربيط ⚠️":["Bolt needs tightening ⚠️","Sıkılması gereken cıvata var ⚠️"],"سليم ومربوط جيداً":["Intact & Tightly Fastened","Sağlam ve Sıkı Bağlı"],"يحتاج إعادة ربط / مراجعة":["Needs Retightening / Review","Yeniden Sıkma / Kontrol Gerekli"],"يحتاج ربط":["Needs Tightening","Sıkma Gerekli"],"يحتاج تربيط":["Needs Tightening","Sıkma Gerekli"],"وجّه الكاميرا مباشرة نحو شاشة القياس — الرفع من معرض الهاتف غير مسموح":["Point camera directly at the meter screen — Gallery upload is not permitted","Kamerayı doğrudan ölçüm ekranına tutun — Galeriden yüklemeye izin verilmez"],"📸 التقاط الصورة":["📸 Capture Photo","📸 Fotoğraf Çek"],"تعذّر فتح الكاميرا داخل التطبيق.":["Unable to open in-app camera.","Uygulama içi kamera açılamadı."],"يرجى السماح بصلاحية الكاميرا للمتصفح ثم المحاولة مجدداً.":["Please grant camera permission to the browser and try again.","Lütfen tarayıcıya kamera izni verin ve tekrar deneyin."],"📷 فتح كاميرا الهاتف مباشرة":["📷 Open Phone Camera Directly","📷 Telefon Kamerasını Doğrudan Aç"],"📷 تصوير شاشة القياس":["📷 Capture Meter Screen","📷 Ölçüm Ekranını Çek"],"📷 تصوير الشاشة":["📷 Capture Screen","📷 Ekranı Çek"],"صورة شاشة القياس (الحرارة)":["Meter Screen Photo (Temperature)","Ölçüm Ekranı Fotoğrafı (Sıcaklık)"],"صورة حالة الربط / البسبارات":["Bolts / Busbars Condition Photo","Bağlantı / Bara Durumu Fotoğrafı"],"لا يمكن تعديل الفحص الشهري إلا بواسطة الحساب الذي قام بتسجيله":["Monthly inspection can only be edited by the account that recorded it","Aylık kontrol yalnızca kaydı oluşturan hesap tarafından düzenlenebilir"],"+ إضافة قاطع جديد للوحة":["+ Add New Breaker to Panel","+ Panoya Yeni Şalter Ekle"],"تعديل بيانات القاطع":["Edit Breaker Details","Şalter Bilgilerini Düzenle"],"إضافة قاطع جديد للوحة":["Add New Breaker to Panel","Panoya Yeni Şalter Ekle"],"رمز / رقم القاطع *":["Breaker Code / Number *","Şalter Kodu / Numarası *"],"نوع وسعة القاطع *":["Breaker Type & Rating *","Şalter Tipi ve Kapasitesi *"],"سعة ونوع القاطع":["Breaker Type & Rating","Şalter Tipi ve Kapasitesi"],"اسم الدائرة / الحمل المغذى *":["Circuit Name / Fed Load *","Devre Adı / Beslenen Yük *"],"اللوحات المغذاة من القاطع (لوحة أو أكثر بفاصلة)":["Panels Fed by Breaker (comma-separated)","Şalterden Beslenen Panolar (virgülle ayırın)"],"مقاس الكابل (اختياري)":["Cable Size (Optional)","Kablo Kesiti (İsteğe Bağlı)"],"ملاحظات الدائرة":["Circuit Notes","Devre Notları"],"صورة القاطع (اختياري)":["Breaker Photo (Optional)","Şalter Fotoğrafı (İsteğe Bağlı)"],"حفظ القاطع":["Save Breaker","Şalteri Kaydet"],"تعديل القاطع":["Edit Breaker","Şalteri Düzenle"],"حذف القاطع":["Delete Breaker","Şalteri Sil"],"دائرة فرعية":["Branch Circuit","Tali Devre"],"سجل الصور والمخططات":["Photos & Diagrams Log","Fotoğraf ve Şema Kayıtları"],"📷 سجل الصور والمخططات":["📷 Photos & Diagrams Log","📷 Fotoğraf ve Şema Kayıtları"],"سجل الملاحظات الفنية":["Technical Notes Log","Teknik Not Kayıtları"],"📝 سجل الملاحظات الفنية":["📝 Technical Notes Log","📝 Teknik Not Kayıtları"],"سجل بلاغات الأعطال":["Fault Reports Log","Arıza Bildirim Kayıtları"],"🚨 سجل بلاغات الأعطال":["🚨 Fault Reports Log","🚨 Arıza Bildirim Kayıtları"],"مواصفات وحدود الإنذار":["Alarm Specs & Thresholds","Alarm Özellikleri ve Limitleri"],"نسخ تقرير حالة اللوحة":["Copy Panel Status Report","Pano Durum Raporunu Kopyala"],"🔧 سجل الصيانة المسجلة سابقاً":["🔧 Previously Recorded Maintenance Log","🔧 Önceki Bakım Kayıtları"],"+ إضافة صورة / مخطط":["+ Add Photo / Diagram","+ Fotoğraf / Şema Ekle"],"+ إضافة ملاحظة فنية":["+ Add Technical Note","+ Teknik Not Ekle"],"+ إضافة بلاغ عطل":["+ Add Fault Report","+ Arıza Bildirimi Ekle"],"لا توجد صور أو مخططات مسجلة في هذا السجل حتى الآن.":["No photos or diagrams recorded in this log yet.","Bu kayıtta henüz fotoğraf veya şema bulunmuyor."],"لا توجد ملاحظات فنية مسجلة في هذا السجل حتى الآن.":["No technical notes recorded in this log yet.","Bu kayıtta henüz teknik not bulunmuyor."],"لا توجد بلاغات أعطال مسجلة في هذا السجل حتى الآن.":["No fault reports recorded in this log yet.","Bu kayıtta henüz arıza bildirimi bulunmuyor."],"جاري تحميل مواصفات وحدود الإنذار...":["Loading alarm specifications & thresholds...","Alarm özellikleri ve limitleri yükleniyor..."],"📋 تقرير شامل عن حالة اللوحة وبياناتها بالكامل":["📋 Comprehensive Panel Status & Full Data Report","📋 Kapsamlı Pano Durumu ve Tam Veri Raporu"],"يشمل البيانات الفنية، مسار التغذية، القواطع، حدود الإنذار، آخر فحص، والسجلات والأعطال":["Includes technical specs, feeding path, breakers, alarm thresholds, latest inspection, logs & faults","Teknik verileri, besleme hattını, şalterleri, alarm limitlerini, son kontrolü, kayıtları ve arızaları kapsar"],"الفحوصات المسجلة":["Recorded Inspections","Kayıtlı Kontroller"],"أعطال قيد المتابعة":["Open Faults","Takip Edilen Arızalar"],"صور وملاحظات":["Photos & Notes","Fotoğraf ve Notlar"],"📋 نسخ تقرير اللوحة بالكامل":["📋 Copy Full Panel Report","📋 Tam Pano Raporunu Kopyala"],"قيد المتابعة":["In Progress / Open","Takip Ediliyor"],"تم الإصلاح":["Repaired","Onarıldı"],"🔍 القاطع الرئيسي المكتشف:":["🔍 Detected Main Breaker:","🔍 Algılanan Ana Şalter:"],"⚙️ حدود معدّلة يدوياً للوحة":["⚙️ Manually Customized Panel Thresholds","⚙️ Manuel Özelleştirilmiş Pano Limitleri"],"⚡ معايرة تلقائية ذكية حسب القاطع":["⚡ Smart Auto-Calibration by Breaker","⚡ Şaltere Göre Akıllı Otomatik Kalibrasyon"],"🔔 الإنذار رقم 5 مفعّل":["🔔 Alarm #5 Enabled","🔔 Alarm #5 Etkin"],"🔕 الإنذار متوقف":["🔕 Alarm Disabled","🔕 Alarm Devre Dışı"],"تفعيل الإرسال الفوري للإنذار رقم 5 («إنذار بفحص غير مناسب للمواصفات») للأدمن عند مخالفة أي حد لهذه اللوحة":["Enable instant Alarm #5 ('Out-of-Spec Inspection Alarm') notification to Admin when any limit of this panel is violated","Bu panonun herhangi bir limiti aşıldığında Yöneticiye anında Alarm #5 ('Limit Dışı Kontrol Alarmı') gönderimini etkinleştir"],"حد الأمان (°C)":["Safe Limit (°C)","Güvenli Limit (°C)"],"حد الإنذار (°C)":["Alarm Limit (°C)","Alarm Limiti (°C)"],"الحد الحرج (°C)":["Critical Limit (°C)","Kritik Limit (°C)"],"حد التحميل الآمن (A~)":["Safe Load Limit (A~)","Güvenli Yük Limiti (A~)"],"أقصى أمبير قبل الإنذار (A~)":["Max Current Before Alarm (A~)","Alarm Öncesi Maks. Akım (A~)"],"🔌 3. حدود 380V~ بين الفازات (L1-L2 / L1-L3 / L3-L2)":["🔌 3. 380V~ Line-to-Line Limits (L1-L2 / L1-L3 / L3-L2)","🔌 3. Fazlar Arası 380V~ Limitleri (L1-L2 / L1-L3 / L3-L2)"],"⚖️ 4. جهد كل فاز 220V~ مع النيوترال (L1-N / L2-N / L3-N)":["⚖️ 4. 220V~ Phase-to-Neutral Limits (L1-N / L2-N / L3-N)","⚖️ 4. Faz-Nötr 220V~ Gerilim Limitleri (L1-N / L2-N / L3-N)"],"🌍 5. حدود الإيرث والنيوترال الأربعة (L-N-E) وتربيط المسامير":["🌍 5. Four Earthing & Neutral Limits (L-N-E) & Bolt Tightness","🌍 5. Dört Topraklama ve Nötr Limiti (L-N-E) ile Cıvata Sıkılığı"],"جهد L-E المسموح (أدنى – أقصى V)":["Allowed L-E Voltage (Min – Max V)","İzin Verilen L-E Gerilimi (Min – Maks V)"],"أقصى فرق عدم اتزان نيوترال (V)":["Max Neutral Unbalance Diff (V)","Maks. Nötr Dengesizlik Farkı (V)"],"أقصى جهد تسريب N-E (فولت)":["Max N-E Leakage Voltage (V)","Maks. N-E Kaçak Gerilimi (V)"],"أقصى مقاومة الإيرث L-N-E (Ω)":["Max L-N-E Earth Resistance (Ω)","Maks. L-N-E Topraklama Direnci (Ω)"],"إطلاق إنذار إذا كان أي مسمار أو بسبار (L1 / L2 / L3 / N / PE) غير مربوط جيداً":["Trigger alarm if any bolt or busbar (L1 / L2 / L3 / N / PE) is not tightly fastened","Herhangi bir cıvata veya bara (L1 / L2 / L3 / N / PE) sıkı bağlı değilse alarm ver"],"🕒 آخر تعديل يدوي خاص لهذه اللوحة:":["🕒 Last manual override for this panel:","🕒 Bu pano için son manuel düzenleme:"],"💾 حفظ مواصفات وحدود هذه اللوحة":["💾 Save Panel Specs & Thresholds","💾 Bu Panonun Özellik ve Limitlerini Kaydet"],"🚨 معاينة / محاكاة الإنذار للأدمن":["🚨 Preview / Simulate Admin Alarm","🚨 Yönetici Alarmını Önizle / Simüle Et"],"↺ إعادة تفعيل المعايرة التلقائية المستمرة للقاطع":["↺ Re-enable Continuous Breaker Auto-Calibration","↺ Sürekli Otomatik Şalter Kalibrasyonunu Etkinleştir"],"👁️ هذه الحدود معتمدة ومعايرة حسب مواصفات القاطع الرئيسي لهذه اللوحة، ويتم فحص القراءات المسجلة عليها تلقائياً بدقة.":["👁️ These thresholds are calibrated to this panel's main breaker specifications, and recorded readings are verified against them automatically.","👁️ Bu limitler panonun ana şalter özelliklerine göre kalibre edilmiştir ve kaydedilen okumalar otomatik olarak hassasiyetle denetlenir."],"✅ تم حفظ الحدود اليدوية المخصصة لهذه اللوحة بنجاح — ويمكنك دائماً استعادة المعايرة التلقائية للقاطع بضغطة زر.":["✅ Custom manual thresholds saved for this panel — you can restore breaker auto-calibration anytime with one tap.","✅ Bu pano için özel manuel limitler kaydedildi — tek dokunuşla otomatik şalter kalibrasyonuna dönebilirsiniz."],"⚡ تم تفعيل المعايرة التلقائية الذكية حسب مواصفات القاطع الرئيسي":["⚡ Smart auto-calibration enabled according to main breaker specifications","⚡ Ana şalter özelliklerine göre akıllı otomatik kalibrasyon etkinleştirildi"],"تعديل اسم المحول (للأدمن فقط)":["Edit Transformer Name (Admin Only)","Trafo Adını Düzenle (Yalnızca Yönetici)"],"تعديل اسم المحول":["Edit Transformer Name","Trafo Adını Düzenle"],"🔒 للأدمن فقط":["🔒 Admin Only","🔒 Yalnızca Yönetici"],"معاينة شكل الكارت في الشاشة الرئيسية:":["Home Screen Card Preview:","Ana Ekran Kart Önizlemesi:"],"الاسم الرئيسي للمحول":["Primary Transformer Name","Ana Trafo Adı"],"الاسم الرئيسي للمحول *":["Primary Transformer Name *","Ana Trafo Adı *"],"الوصف / المبنى أو القسم (اختياري)":["Description / Building or Department (Optional)","Açıklama / Bina veya Bölüm (İsteğe Bağlı)"],"▸ 🌐 الاسم بالإنجليزية والتركية (اختياري)":["▸ 🌐 English & Turkish Name (Optional)","▸ 🌐 İngilizce ve Türkçe Ad (İsteğe Bağlı)"],"🌐 الاسم بالإنجليزية والتركية (اختياري)":["🌐 English & Turkish Name (Optional)","🌐 İngilizce ve Türkçe Ad (İsteğe Bağlı)"],"🌐 الترجمة التلقائية للإنجليزية والتركية (تتحدث تلقائياً ويمكنك تعديلها):":["🌐 Automatic English & Turkish Translation (auto-updates, editable):","🌐 Otomatik İngilizce ve Türkçe Çeviri (otomatik güncellenir, düzenlenebilir):"],"💾 حفظ اسم المحول":["💾 Save Transformer Name","💾 Trafo Adını Kaydet"],"↺ الافتراضي":["↺ Default","↺ Varsayılan"],"✓ تم تحديث اسم المحول بنجاح":["✓ Transformer name updated successfully","✓ Trafo adı başarıyla güncellendi"],"✓ تمت استعادة الاسم الافتراضي للمحول":["✓ Default transformer name restored","✓ Varsayılan trafo adı geri yüklendi"],"+ تزويد في المسار":["+ Add to Path","+ Hatta Ekle"],"تزويد في المسار":["Add to Path","Hatta Ekle"],"إغلاق التزويد":["Close Add Drawer","Eklemeyi Kapat"],"✏️ ترتيب المسار":["✏️ Arrange Path","✏️ Hattı Sırala"],"إغلاق الترتيب":["Close Arrange","Sıralamayı Kapat"],"🗑️ حذف من المسار":["🗑️ Delete from Path","🗑️ Hattan Sil"],"حذف من المسار":["Delete from Path","Hattan Sil"],"إغلاق الحذف":["Close Delete","Silmeyi Kapat"],"💾 حفظ المسار":["💾 Save Path","💾 Hattı Kaydet"],"البسبار الرئيسي للمحول":["Transformer Main Busbar","Trafo Ana Barası"],"البسبار الرئيسي":["Main Busbar","Ana Bara"],"⚡ مباشرة من المحول (البسبار الرئيسي)":["⚡ Direct from Transformer (Main Busbar)","⚡ Doğrudan Trafodan (Ana Bara)"],"⚡ مباشرة من البسبار الرئيسي للمحول":["⚡ Direct from Transformer Main Busbar","⚡ Doğrudan Trafo Ana Barasından"],"✓ المسار النشط في مخطط مسار المحول":["✓ Active in Transformer Path Diagram","✓ Trafo Hat Şemasında Aktif"],"⚡ اعتماد كمسار نشط في مخطط مسار المحول":["⚡ Set as Active Path in Tree","⚡ Ağaçta Aktif Hat Olarak Ayarla"],"ارتباط اللوحة بمخطط مسار المحول":["Panel Linkage to Transformer Diagram","Panonun Trafo Şeması Bağlantısı"],"عرض وتحديد المسار في مخطط مسار المحول":["View & Locate Path in Transformer Diagram","Trafo Şemasında Hattı Göster"],"🔗 تغيير مصدر التغذية في مخطط مسار المحول":["🔗 Change Feeder Source in Tree","🔗 Ağaçta Besleme Kaynağını Değiştir"],"+ إضافة مسار تغذية من مخطط مسار المحول":["+ Add Feeding Path from Tree","+ Hat Şemasından Besleme Hattı Ekle"],"🌐 لغة التطبيق / واجهة الحساب":["🌐 Application Language / Account Interface","🌐 Uygulama Dili / Hesap Arayüzü"],"👤 إعداد الحساب الشخصي":["👤 Personal Account Settings","👤 Kişisel Hesap Ayarları"],"إعداد الحساب الشخصي":["Personal Account Settings","Kişisel Hesap Ayarları"],"📷 اختيار / تغيير الصورة الشخصية":["📷 Choose / Change Profile Photo","📷 Profil Fotoğrafı Seç / Değiştir"],"تظهر الصورة بجانب اسم حسابك":["Photo appears next to your account name","Fotoğraf hesap adınızın yanında görünür"],"تعديل الاسم *":["Edit Name *","Adı Düzenle *"],"إيميل استعادة كلمة المرور":["Password Recovery Email","Şifre Kurtarma E-postası"],"💾 حفظ بيانات الحساب":["💾 Save Account Details","💾 Hesap Bilgilerini Kaydet"],"👤 الحساب:":["👤 Account:","👤 Hesap:"],"المسمى:":["Role Title:","Görev Unvanı:"],"📍 نطاق الوصول:":["📍 Access Scope:","📍 Erişim Kapsamı:"],"📍 النطاق:":["📍 Scope:","📍 Kapsam:"],"📍 نطاق العمل المسموح":["📍 Allowed Work Scope","📍 İzin Verilen Çalışma Kapsamı"],"📍 نطاق المشاهدة المسموح":["📍 Allowed View Scope","📍 İzin Verilen Görüntüleme Kapsamı"],"🪪 التصنيف التشغيلي":["🪪 Operational Classification","🪪 Operasyonel Sınıflandırma"],"🛡️ سجل الصلاحيات الممنوحة للحساب":["🛡️ Account Granted Permissions Log","🛡️ Hesaba Verilen Yetki Kaydı"],"🔑 تعديل الصلاحيات والنطاق":["🔑 Edit Permissions & Scope","🔑 Yetkileri ve Kapsamı Düzenle"],"المصنع بالكامل":["Entire Factory","Tüm Fabrika"],"المصنع بالكامل (TR 1 - TR 6)":["Entire Factory (TR 1 - TR 6)","Tüm Fabrika (TR 1 - TR 6)"],"المصنع بالكامل (Admin)":["Entire Factory (Admin)","Tüm Fabrika (Yönetici)"],"مشرف":["Supervisor","Süpervizör"],"🛡️ مشرف":["🛡️ Supervisor","🛡️ Süpervizör"],"🛡️ مشرف • نشط":["🛡️ Supervisor • Active","🛡️ Süpervizör • Aktif"],"🛡️ مشرف • موقوف":["🛡️ Supervisor • Suspended","🛡️ Süpervizör • Askıda"],"فني":["Technician","Teknisyen"],"🔧 فني":["🔧 Technician","🔧 Teknisyen"],"🔧 فني • نشط":["🔧 Technician • Active","🔧 Teknisyen • Aktif"],"🔧 فني • موقوف":["🔧 Technician • Suspended","🔧 Teknisyen • Askıda"],"زائر":["Visitor","Ziyaretçi"],"👁️ زائر":["👁️ Visitor","👁️ Ziyaretçi"],"👁️ زائر • نشط":["👁️ Visitor • Active","👁️ Ziyaretçi • Aktif"],"👁️ زائر • موقوف":["👁️ Visitor • Suspended","👁️ Ziyaretçi • Askıda"],"زائر قراءة فقط":["Read-Only Visitor","Salt Okunur Ziyaretçi"],"مدير النظام":["System Admin","Sistem Yöneticisi"],"🛡️ مدير النظام • نشط":["🛡️ System Admin • Active","🛡️ Sistem Yöneticisi • Aktif"],"مشرف ميداني":["Field Supervisor","Saha Süpervizörü"],"فني تشغيل وصيانة":["Operations & Maintenance Technician","İşletme ve Bakım Teknisyeni"],"🛡️ ترقية لمشرف":["🛡️ Promote to Supervisor","🛡️ Süpervizörlüğe Yükselt"],"🔧 إرجاع لمسمى فني":["🔧 Revert to Technician","🔧 Teknisyen Unvanına Döndür"],"✅ منح الكل (8)":["✅ Grant All (8)","✅ Tümünü Ver (8)"],"✅ منح الكل":["✅ Grant All","✅ Tümünü Ver"],"🚫 نزع الكل":["🚫 Revoke All","🚫 Tümünü Kaldır"],"🔄 كلمة مرور جديدة":["🔄 New Password","🔄 Yeni Şifre"],"👁️ تحويل لزائر":["👁️ Convert to Visitor","👁️ Ziyaretçiye Dönüştür"],"🔧 ترقية لحساب فني":["🔧 Upgrade to Technician","🔧 Teknisyen Hesabına Yükselt"],"▶️ تفعيل الحساب":["▶️ Activate Account","▶️ Hesabı Etkinleştir"],"⏸️ إيقاف مؤقت":["⏸️ Suspend Temporarily","⏸️ Geçici Durdur"],"1. إضافة أو تعديل أو حذف مسارات المحولات":["1. Add, Edit or Delete Transformer Paths","1. Trafo Hatlarını Ekle, Düzenle veya Sil"],"2. إنشاء لوحة جديدة":["2. Create New Panel","2. Yeni Pano Oluştur"],"3. تعديل في جميع اللوح":["3. Edit All Panels","3. Tüm Panoları Düzenle"],"4. حذف أي لوحة":["4. Delete Any Panel","4. Herhangi Bir Panoyu Sil"],"5. تسجيل الفحص الدوري":["5. Record Periodic Inspection","5. Periyodik Kontrol Kaydet"],"6. تعديل الفحص الدوري":["6. Edit Periodic Inspection","6. Periyodik Kontrolü Düzenle"],"7. الإبلاغ عن الأعطال":["7. Report Faults","7. Arıza Bildir"],"8. إضافة ملاحظات فنية":["8. Add Technical Notes","8. Teknik Not Ekle"],"إضافة أو تعديل أو حذف مسارات المحولات":["Add, Edit or Delete Transformer Paths","Trafo Hatlarını Ekle, Düzenle veya Sil"],"تعديل في جميع اللوح":["Edit All Panels","Tüm Panoları Düzenle"],"حذف أي لوحة":["Delete Any Panel","Herhangi Bir Panoyu Sil"],"تسجيل الفحص الدوري":["Record Periodic Inspection","Periyodik Kontrol Kaydet"],"تعديل الفحص الدوري":["Edit Periodic Inspection","Periyodik Kontrolü Düzenle"],"الإبلاغ عن الأعطال":["Report Faults","Arıza Bildir"],"إضافة ملاحظات فنية":["Add Technical Notes","Teknik Not Ekle"],"⚙️ قائمة إعدادات مدير النظام (Admin)":["⚙️ System Administrator Settings (Admin)","⚙️ Sistem Yöneticisi Ayarları (Admin)"],"اختر القسم المطلوب لإدارة حسابات الفنيين والزوار أو ضبط إعدادات الحماية والتشغيل":["Select a section to manage technician & visitor accounts or configure security and operations","Teknisyen ve ziyaretçi hesaplarını yönetmek veya güvenlik ve işletme ayarlarını yapılandırmak için bölüm seçin"],"إعدادات الحسابات":["Accounts Settings","Hesap Ayarları"],"👥 إعدادات الحسابات (الفنيون والزوار)":["👥 Accounts Settings (Technicians & Visitors)","👥 Hesap Ayarları (Teknisyenler ve Ziyaretçiler)"],"قائمة منفصلة لحسابات الفنيين وحسابات الزوار وتخصيص الصلاحيات ونطاقات المحولات":["Separate lists for technician & visitor accounts with custom permissions and transformer scopes","Teknisyen ve ziyaretçi hesapları için ayrı listeler, yetki ve trafo kapsamı özelleştirme"],"إعدادات الحماية":["Security Settings","Güvenlik Ayarları"],"🔐 إعدادات الحماية والأمان":["🔐 Security & Protection Settings","🔐 Güvenlik ve Koruma Ayarları"],"إعداد رمز التأكيد الأمني (Admin PIN)، بريد الاسترداد، وتغيير كلمة مرور المدير":["Configure security Admin PIN, recovery email, and change Admin password","Güvenlik onay kodu (Admin PIN), kurtarma e-postası ve Yönetici şifresi değiştirme"],"🛡️ Argon2id • رمز PIN رباعي":["🛡️ Argon2id • 4-Digit PIN","🛡️ Argon2id • 4 Haneli PIN"],"إعدادات التشغيل والاعتمادات":["Operations & Approvals Settings","İşletme ve Onay Ayarları"],"⚡ إعدادات التشغيل والاعتمادات":["⚡ Operations & Approvals Settings","⚡ İşletme ve Onay Ayarları"],"ضبط الحدود الحرارية للقواطع، مراجعة واعتماد الفحوصات المعلقة، والتقارير الشهرية":["Configure breaker thermal limits, review & approve pending inspections, and monthly reports","Şalter termal limitlerini ayarlama, bekleyen kontrolleri onaylama ve aylık raporlar"],"صيانة النظام والنسخ الاحتياطي":["System Maintenance & Backup","Sistem Bakımı ve Yedekleme"],"💾 صيانة النظام والنسخ الاحتياطي":["💾 System Maintenance & Backup","💾 Sistem Bakımı ve Yedekleme"],"فحص ربط اللوحات بالمحولات (TR 1-6)، تنظيف الصور اليتيمة، وحفظ نسخة احتياطية فورية":["Verify panel-to-transformer links (TR 1-6), clean orphan photos, and create instant backups","Pano-trafo bağlantılarını (TR 1-6) denetleme, sahipsiz fotoğrafları temizleme ve anlık yedek alma"],"تغيير الصورة الشخصية، تعديل الاسم، وإيميل استعادة كلمة المرور":["Change profile photo, edit display name, and set password recovery email","Profil fotoğrafını değiştirme, adı düzenleme ve şifre kurtarma e-postası ayarlama"],"🔐 الحماية":["🔐 Security","🔐 Güvenlik"],"⚡ التشغيل والاعتمادات":["⚡ Operations & Approvals","⚡ İşletme ve Onaylar"],"💾 الصيانة والنسخ":["💾 Maintenance & Backup","💾 Bakım ve Yedek"],"👤 حسابي":["👤 My Account","👤 Hesabım"],"📧 نسيت كلمة المرور؟ (استعادة عبر الإيميل)":["📧 Forgot Password? (Email Recovery)","📧 Şifrenizi mi Unuttunuz? (E-posta ile Kurtarma)"],"📧 استعادة كلمة المرور عبر الإيميل المسجل":["📧 Password Recovery via Registered Email","📧 Kayıtlı E-posta ile Şifre Kurtarma"],"اسم المستخدم أو الإيميل المسجل *":["Username or Registered Email *","Kullanıcı Adı veya Kayıtlı E-posta *"],"📨 إرسال كود التحقق إلى الإيميل":["📨 Send Verification Code to Email","📨 E-postaya Doğrulama Kodu Gönder"],"كود التحقق (6 أرقام) *":["Verification Code (6 Digits) *","Doğrulama Kodu (6 Haneli) *"],"أدخل الكود المرسل لبريدك":["Enter the code sent to your email","E-postanıza gönderilen kodu girin"],"كلمة المرور الجديدة (8 خانات فأكثر) *":["New Password (8+ characters) *","Yeni Şifre (en az 8 karakter) *"],"اكتب كلمة المرور الجديدة":["Enter new password","Yeni şifreyi yazın"],"إظهار كلمة المرور":["Show Password","Şifreyi Göster"],"✅ تأكيد وحفظ كلمة المرور الجديدة":["✅ Confirm & Save New Password","✅ Yeni Şifreyi Onayla ve Kaydet"],"تغيير الحساب / إعادة إرسال الكود":["Change Account / Resend Code","Hesap Değiştir / Kodu Tekrar Gönder"],"تأكيد رمز PIN الأدمن":["Confirm Admin PIN","Yönetici PIN Onayı"],"أدخل رمز PIN الخاص بالأدمن (4 أرقام) للمتابعة:":["Enter 4-digit Admin PIN to continue:","Devam etmek için 4 haneli Yönetici PIN kodunu girin:"],"يرجى إدخال رمز PIN صحيح مكون من 4 أرقام":["Please enter a valid 4-digit PIN","Lütfen geçerli 4 haneli bir PIN kodu girin"],"إظهار الرمز":["Show PIN","Kodu Göster"],"الإنذارات":["Alarms","Alarmlar"],"الإشعارات":["Notifications","Bildirimler"],"الإنذارات النشطة":["Active Alarms","Aktif Alarmlar"],"الإشعارات وطلبات الاعتماد":["Notifications & Approvals","Bildirimler ve Onaylar"],"لا توجد إنذارات نشطة حالياً":["No active alarms right now","Şu anda aktif alarm yok"],"جميع اللوحات ضمن الحدود الآمنة للمواصفات":["All panels are within safe specification limits","Tüm panolar güvenli spesifikasyon sınırları içinde"],"لا توجد إشعارات جديدة حالياً":["No new notifications right now","Şu anda yeni bildirim yok"],"طلبات اعتماد معلقة من الفنيين":["Pending Technician Approvals","Bekleyen Teknisyen Onayları"],"مراجعة واعتماد الآن":["Review & Approve Now","Şimdi İncele ve Onayla"],"فتح مركز الإنذارات في الإعدادات":["Open Alarms Center in Settings","Ayarlarda Alarm Merkezini Aç"],"فتح مركز الإشعارات في الإعدادات":["Open Notifications Center in Settings","Ayarlarda Bildirim Merkezini Aç"],"تحديد الكل كمقروء":["Mark All as Read","Tümünü Okundu İşaretle"],"مراجعة اللوحة":["Inspect Panel","Panoyu İncele"],"فتح مخطط المحول":["Open Transformer Diagram","Trafo Şemasını Aç"],"بلاغ عطل معلق":["Pending Fault Report","Bekleyen Arıza Bildirimi"],"إنذار فحص خارج المواصفات":["Out-of-Spec Inspection Alarm","Spesifikasyon Dışı Kontrol Alarmı"],"مقروء":["Read","Okundu"],"جديد":["New","Yeni"],"الإنذارات والإشعارات":["Alarms & Notifications","Alarmlar ve Bildirimler"],"الكل":["All","Tümü"],"لا توجد إنذارات أو إشعارات جديدة حالياً":["No new alarms or notifications right now","Şu anda yeni alarm veya bildirim yok"],"مخطط مسار المحول":["Transformer Path Diagram","Trafo Hat Şeması"],"فتح مخطط مسار محول":["Open Transformer Path Diagram","Trafo Hat Şemasını Aç"],"حصر الفحص الدوري الشهري ومطابقة الكود المصري":["Monthly Periodic Inspection Census & Egyptian Code (ECP) Compliance","Aylık Periyodik Kontrol Sayımı ve Mısır Elektrik Kodu (ECP) Uyumu"],"رسم بياني لحالة اللوحات الكهربائية مقارنة بالكود المصري (ECP)":["Electrical Panels Condition Chart vs. Egyptian Electrical Code (ECP)","Mısır Elektrik Koduna (ECP) Göre Elektrik Panoları Durum Grafiği"],"نسبة المطابقة للكود المصري":["ECP Code Compliance Rate","ECP Kod Uyum Oranı"],"مطابق للكود المصري":["ECP Compliant","ECP Uyumlu"],"هامش تنبيه قريب من الحد":["Warning Margin (Near Limit)","Uyarı Sınırına Yakın"],"مخالف للكود أو عطل مفتوح":["ECP Breach or Open Fault","ECP İhlali veya Açık Arıza"],"بانتظار فحص الشهر":["Pending Monthly Inspection","Aylık Kontrol Bekliyor"],"مقارنة بنود الفحص الـ 6 بحدود الكود المصري (ECP / IEC)":["6 Inspection Axes vs. Egyptian Code (ECP / IEC) Limits","6 Kontrol Kriterinin Mısır Kodu (ECP / IEC) Sınırlarıyla Karşılaştırması"],"1. حرارة القواطع والبارات (°C)":["1. Breaker & Busbar Temp (°C)","1. Şalter ve Bara Sıcaklığı (°C)"],"2. نسبة تحميل الفازات (% من In)":["2. Phase Load Ratio (% of In)","2. Faz Yük Oranı (% In)"],"3. جهد الخطوط ثلاثي الأوجه (380/400V)":["3. Line-to-Line Voltage (380/400V)","3. Faz-Faz Hat Gerilimi (380/400V)"],"4. جهد الفاز-نيوترال والاتزان (220/230V)":["4. Phase-Neutral & Balance (220/230V)","4. Faz-Nötr Gerilimi ve Denge (220/230V)"],"5. مقاومة الأرضي وتسريب N-E (Ω / V)":["5. Earthing Ω & N-E Leakage (Ω / V)","5. Topraklama Ω ve N-E Kaçağı (Ω / V)"],"6. إحكام تربيط البسبار والكابلات (L1..PE)":["6. Busbar & Terminal Torque Tightness","6. Bara ve Klemens Sıkılık Durumu"],"مرجع الكود المصري: آمن ≤ 45-50°C | أقصى حد ≤ 55-60°C":["ECP Standard: Safe ≤ 45-50°C | Max ≤ 55-60°C","ECP Standardı: Güvenli ≤ 45-50°C | Maks ≤ 55-60°C"],"مرجع الكود المصري: مستمر ≤ 80% In | إنذار ≤ 90% In":["ECP Standard: Continuous ≤ 80% In | Alarm ≤ 90% In","ECP Standardı: Sürekli ≤ 80% In | Alarm ≤ 90% In"],"مرجع الكود المصري: التفاوت المسموح ±5% إلى -10% (360-415V)":["ECP Standard: Allowed band 360-415V (±5% to -10%)","ECP Standardı: İzin verilen aralık 360-415V"],"مرجع الكود المصري: 200-240V | فرق عدم الاتزان ≤ 12-15V":["ECP Standard: 200-240V | Unbalance ≤ 12-15V","ECP Standardı: 200-240V | Dengesizlik ≤ 12-15V"],"مرجع الكود المصري: مقاومة الأرضي ≤ 0.35-2.5Ω | جهد N-E ≤ 2-5V":["ECP Standard: Earth ≤ 0.35-2.5Ω | N-E ≤ 2-5V","ECP Standardı: Toprak ≤ 0.35-2.5Ω | N-E ≤ 2-5V"],"مرجع الكود المصري: إحكام كامل لجميع أطراف L1, L2, L3, N, PE":["ECP Standard: 100% Tight L1, L2, L3, N, PE Terminals","ECP Standardı: L1, L2, L3, N, PE Tam Sıkılık"],"توزيع حالة اللوحات على المحولات (TR-1 إلى TR-6) وفق الكود المصري":["Panels ECP Compliance Distribution Across Transformers (TR-1 to TR-6)","Trafolara Göre (TR-1 .. TR-6) Pano ECP Uyum Dağılımı"],"تحديث البيانات":["Refresh Data","Verileri Yenile"],"عرض القائمة":["Show List","Listeyi Göster"],"إخفاء القائمة":["Hide List","Listeyi Gizle"],"لا توجد لوحات مفحوصة بعد لحساب نسب البنود التفصيلية (تُعرض الحدود المرجعية للكود المصري)":["No inspected panels yet for axis percentages (showing ECP reference limits)","Henüz kontrol edilmiş pano yok (ECP referans sınırları gösteriliyor)"],"لوحة":["panel(s)","pano"],"مطابق":["Compliant","Uyumlu"]};
    var COMPOUND_PHRASES = [["تحتاج متابعة فنية (يوجد بلاغ مفتوح أو ملاحظة قراءة)","Needs Technical Follow-up (Open Fault or Reading Note)","Teknik Takip Gerekli (Açık Arıza veya Okuma Notu)"],["لم يتم تسجيل فحص شهري بعد (لا توجد أعطال مفتوحة)","No Monthly Inspection Recorded Yet (No Open Faults)","Henüz Aylık Kontrol Kaydı Yok (Açık Arıza Yok)"],["إنذار نشط — تحتاج تدخل ومراجعة فنية فورية","Active Alarm — Needs Immediate Technical Review","Aktif Alarm — Acil Teknik Müdahale Gerekli"],["سليمة ومستقرة (مطابقة للمواصفات)","Healthy & Stable (Within Specs)","Sağlam ve Kararlı (Standartlara Uygun)"],["لوحة انارة، وبور الدرجة التانية","Lighting & Power Panel - 2nd Class","Aydınlatma ve Güç Panosu - 2. Kademe"],["لوحة إنارة وبور الدرجة الثانية","Lighting & Power Panel - 2nd Class","Aydınlatma ve Güç Panosu - 2. Kademe"],["لوحة انارة وبور الدرجة التانية","Lighting & Power Panel - 2nd Class","Aydınlatma ve Güç Panosu - 2. Kademe"],["لوحة توزيع خارج غرفة المحول","Distribution Panel Outside Transformer Room","Trafo Odası Dışı Dağıtım Panosu"],["لوحة توزيع داخل غرفة المحول","Distribution Panel Inside Transformer Room","Trafo Odası İçi Dağıtım Panosu"],["غرفة المحول والمحول الرئيسي","Transformer Room & Main Transformer","Trafo Odası ve Ana Trafo"],["لوحة توزيع في غرفة المحول","Distribution Panel in Transformer Room","Trafo Odasındaki Dağıtım Panosu"],["تربيط المسامير والبسبارات","Bolts & Busbars Tightening","Cıvata ve Bara Sıkılığı"],["صور لوحة الحمل من الخارج","Load Panel Exterior Photos","Yük Panosu Dış Fotoğrafları"],["صور لوحة الحمل من الداخل","Load Panel Interior Photos","Yük Panosu İç Fotoğrafları"],["محول 1 - المبنى الإداري","Transformer 1 - Admin Building","Trafo 1 - İdari Bina"],["محول 1 - المبني الإداري","Transformer 1 - Admin Building","Trafo 1 - İdari Bina"],["محول 3 - الإنتاج الجديد","Transformer 3 - New Production","Trafo 3 - Yeni Üretim"],["محول 4 - الإنتاج القديم","Transformer 4 - Old Production","Trafo 4 - Eski Üretim"],["لوحة توزيع رئيسية/وسيطة","Main/Intermediate Dist. Panel","Ana/Ara Dağıtım Panosu"],["لوحة إنارة وأحمال خفيفة","Lighting & Light Loads Panel","Aydınlatma ve Hafif Yük Panosu"],["ربط المسامير والبسبارات","Bolts & Busbars Fastening","Cıvata ve Bara Bağlantısı"],["غرفة ولوحة توزيع المحول","Transformer Room & Distribution Panel","Trafo Odası ve Dağıtım Panosu"],["محول 2 - القص والطباعة","Transformer 2 - Cutting & Printing","Trafo 2 - Kesim ve Baskı"],["محول 6 - المصنع الجديد","Transformer 6 - New Factory","Trafo 6 - Yeni Fabrika"],["اللوحة الرئيسية للمحول","Main Transformer Panel","Ana Trafo Panosu"],["القاطع الرئيسي / الجهد","Main Breaker / Voltage","Ana Şalter / Gerilim"],["البسبار الرئيسي للمحول","Transformer Main Busbar","Trafo Ana Barası"],["صورة اللوحة من الخارج","Panel Exterior Photo","Pano Dış Fotoğrafı"],["صورة اللوحة من الداخل","Panel Interior Photo","Pano İç Fotoğrafı"],["لوحة الحمل المستهدفة","Target Load Panel","Hedef Yük Panosu"],["مصدر التغذية المباشر","Direct Power Source","Doğrudan Besleme Kaynağı"],["صور اللوحة من الخارج","Panel Exterior Photos","Pano Dış Fotoğrafları"],["صور اللوحة من الداخل","Panel Interior Photos","Pano İç Fotoğrafları"],["غرفة المحول والمحول","Transformer Room & Transformer","Trafo Odası ve Trafo"],["من الحمل حتى المحول","From Load to Transformer","Yükten Trafoya Kadar"],["كلمة المرور المؤقتة","Temporary Password","Geçici Şifre"],["كلمة المرور الحالية","Current Password","Mevcut Şifre"],["كلمة المرور الجديدة","New Password","Yeni Şifre"],["إنارة وأحمال خفيفة","Lighting & Light Loads","Aydınlatma ve Hafif Yükler"],["لوحة توزيع خارج غر","Dist. Panel Outside TR","Oda Dışı Dağıtım Panosu"],["لوحة توزيع داخل غر","Dist. Panel Inside TR","Oda İçi Dağıtım Panosu"],["لوحة رئيسية للمحول","Main Transformer Panel","Ana Trafo Panosu"],["لوحة عمومي المحول","Main Transformer Panel","Ana Trafo Panosu"],["لوحة توزيع المحول","Transformer Distribution Panel","Trafo Dağıtım Panosu"],["لوحة توزيع الدرجة","Class Distribution Panel","Kademe Dağıtım Panosu"],["لوحة توزيع الصالة","Hall Distribution Panel","Salon Dağıtım Panosu"],["عدم اتزان نيوترال","Neutral Unbalance","Nötr Dengesizliği"],["درجة حرارة القاطع","Breaker Temperature","Şalter Sıcaklığı"],["من المحول ⬅ الحمل","From Transformer ⬅ Load","Trafodan ⬅ Yüke"],["سليم ومربوط جيداً","Intact & Tightly Fastened","Sağlam ve Sıkı Bağlı"],["تقرير حالة اللوحة","Panel Status Report","Pano Durum Raporu"],["البريد الإلكتروني","Email Address","E-posta Adresi"],["لوحة انارة، وبور","Lighting & Power Panel","Aydınlatma ve Güç Panosu"],["لوحة إنارة، وبور","Lighting & Power Panel","Aydınlatma ve Güç Panosu"],["محول 5 - الكندية","Transformer 5 - El-Kanadiya","Trafo 5 - El-Kanadiya"],["التعبئة والتغليف","Packing & Packaging","Paketleme ve Ambalaj"],["لوحة توزيع فرعية","Sub-Distribution Panel","Tali Dağıtım Panosu"],["لوحة محول رئيسية","Main Transformer Panel","Ana Trafo Panosu"],["اللوحة المستهدفة","Target Panel","Hedef Pano"],["حماية تسريب أرضي","Earth Leakage Protection","Toprak Kaçak Koruması"],["مخطط مسار المحول","Transformer Path Diagram","Trafo Hat Şeması"],["لا يوجد وصف مسجل","No description recorded","Kayıtlı açıklama yok"],["السطح / البدروم","Roof / Basement","Çatı / Bodrum"],["لوحة انارة وبور","Lighting & Power Panel","Aydınlatma ve Güç Panosu"],["لوحة إنارة وبور","Lighting & Power Panel","Aydınlatma ve Güç Panosu"],["لوحة إنارة وقوى","Lighting & Power Panel","Aydınlatma ve Güç Panosu"],["التكييف المركزي","Central HVAC","Merkezi Klima"],["القواطع الفرعية","Branch Breakers","Tali Şalterler"],["البسبار الرئيسي","Main Busbar","Ana Bara"],["تربيط البسبارات","Busbar Tightening","Bara Sıkılığı"],["الجهد الكهربائي","Electrical Voltage","Elektrik Gerilimi"],["غير مربوط جيداً","Not Tightly Fastened","Sıkı Bağlı Değil"],["يحتاج إعادة ربط","Needs Retightening","Yeniden Sıkma Gerekli"],["النسخ الاحتياطي","Backup","Yedekleme"],["الدرجة الثانية","2nd Class","2. Kademe"],["الدرجة التانية","2nd Class","2. Kademe"],["الدرجه التانيه","2nd Class","2. Kademe"],["الدرجه الثانيه","2nd Class","2. Kademe"],["الدرجة الثالثة","3rd Class","3. Kademe"],["الدرجة التالتة","3rd Class","3. Kademe"],["المبنى الإداري","Admin Building","İdari Bina"],["المبني الإداري","Admin Building","İdari Bina"],["المبني الاداري","Admin Building","İdari Bina"],["المبنى الاداري","Admin Building","İdari Bina"],["الإنتاج الجديد","New Production","Yeni Üretim"],["الانتاج الجديد","New Production","Yeni Üretim"],["الإنتاج القديم","Old Production","Eski Üretim"],["الانتاج القديم","Old Production","Eski Üretim"],["لوحة قوى فرعية","Power Sub-Panel","Tali Güç Panosu"],["اللوحة المغذية","Feeder Panel","Besleyici Pano"],["اللوحة الجديدة","New Panel","Yeni Pano"],["اللوحة الحالية","Current Panel","Mevcut Pano"],["القاطع الرئيسي","Main Breaker","Ana Şalter"],["مسارات التغذية","Feeding Paths","Besleme Hatları"],["بلاغات الأعطال","Fault Reports","Arıza Bildirimleri"],["قاعدة البيانات","Database","Veritabanı"],["الصورة الشخصية","Profile Photo","Profil Fotoğrafı"],["الطابق الأرضي","Ground Floor","Zemin Kat"],["الطابق الارضي","Ground Floor","Zemin Kat"],["الدرجة الأولى","1st Class","1. Kademe"],["الدرجة الاولي","1st Class","1. Kademe"],["الدرجة الاولى","1st Class","1. Kademe"],["القص والطباعة","Cutting & Printing","Kesim ve Baskı"],["القص والطباعه","Cutting & Printing","Kesim ve Baskı"],["المصنع الجديد","New Factory","Yeni Fabrika"],["المصنع القديم","Old Factory","Eski Fabrika"],["معالجة المياه","Water Treatment","Su Arıtma"],["الأمن الصناعي","Industrial Safety","İş Güvenliği"],["لوحة كهربائية","Electrical Panel","Elektrik Panosu"],["مقاومة الأرضي","Earth Resistance","Topraklama Direnci"],["مقاومة الإيرث","Earth Resistance","Topraklama Direnci"],["القاطع المغذي","Feeder Breaker","Besleyici Şalter"],["التيار المقنن","Rated Current","Nominal Akım"],["مجرى الكابلات","Cable Tray","Kablo Tavası"],["نسخة احتياطية","Backup Copy","Yedek Kopya"],["اقتراح تلقائي","Auto Suggestion","Otomatik Öneri"],["الدور الأرضي","Ground Floor","Zemin Kat"],["الدور الارضي","Ground Floor","Zemin Kat"],["الدور الثاني","2nd Floor","2. Kat"],["الدور التاني","2nd Floor","2. Kat"],["الدور الثالث","3rd Floor","3. Kat"],["الدور التالت","3rd Floor","3. Kat"],["الدور الرابع","4th Floor","4. Kat"],["الدور العلوي","Upper Floor","Üst Kat"],["مبنى الإدارة","Admin Building","Yönetim Binası"],["مبنى الإنتاج","Production Building","Üretim Binası"],["حرارة القاطع","Breaker Temperature","Şalter Sıcaklığı"],["درجة الحرارة","Temperature","Sıcaklık"],["الجهد المقنن","Rated Voltage","Nominal Gerilim"],["الجهد المقاس","Measured Voltage","Ölçülen Gerilim"],["درجة الحماية","Protection Degree","Koruma Sınıfı"],["كابل التغذية","Feeder Cable","Besleme Kablosu"],["مصدر التغذية","Power Source","Besleme Kaynağı"],["نقطة التغذية","Feeding Point","Besleme Noktası"],["مسار التغذية","Feeding Path","Besleme Hattı"],["مستقل / مولد","Standalone / Generator","Bağımsız / Jeneratör"],["غير متاح بعد","Not Available Yet","Henüz Mevcut Değil"],["قيد المتابعة","In Progress","Takip Ediliyor"],["صيانة وقائية","Preventive Maintenance","Önleyici Bakım"],["الفحص الشهري","Monthly Inspection","Aylık Kontrol"],["الفحص الدوري","Periodic Inspection","Periyodik Kontrol"],["ملاحظات فنية","Technical Notes","Teknik Notlar"],["اسم المستخدم","Username","Kullanıcı Adı"],["الاسم الكامل","Full Name","Tam Ad"],["شاشة الحرارة","Temperature Screen","Sıcaklık Ekranı"],["الدور الأول","1st Floor","1. Kat"],["الدور الاول","1st Floor","1. Kat"],["انارة، وبور","Lighting & Power","Aydınlatma ve Güç"],["إنارة، وبور","Lighting & Power","Aydınlatma ve Güç"],["محطة المياه","Water Station","Su İstasyonu"],["قسم الصباغة","Dyeing Dept.","Boyahane Bölümü"],["قسم التجهيز","Finishing Dept.","Terbiye Bölümü"],["قسم التريكو","Knitting Dept.","Örme Bölümü"],["قسم الخياطة","Sewing Dept.","Konfeksiyon Bölümü"],["قسم الطباعة","Printing Dept.","Baskı Bölümü"],["قسم الصيانة","Maintenance Dept.","Bakım Bölümü"],["لوحة رئيسية","Main Panel","Ana Pano"],["لوحة ماكينة","Machine Panel","Makine Panosu"],["اللوحة الأم","Parent Panel","Üst Pano"],["بير التأريض","Earthing Pit","Topraklama Kuyusu"],["بئر التأريض","Earthing Pit","Topraklama Kuyusu"],["قواطع فرعية","Branch Breakers","Tali Şalterler"],["مسار الكابل","Cable Route","Kablo Güzergahı"],["غرفة المحول","Transformer Room","Trafo Odası"],["خارج النطاق","Out of Scope","Kapsam Dışı"],["صيانة دورية","Periodic Maintenance","Periyodik Bakım"],["ملاحظة فنية","Technical Note","Teknik Not"],["كلمة المرور","Password","Şifre"],["كتابة يدوية","Manual Entry","Manuel Giriş"],["صورة خارجية","Exterior Photo","Dış Fotoğraf"],["صورة داخلية","Interior Photo","İç Fotoğraf"],["درجة ثانية","2nd Class","2. Kademe"],["درجة تانية","2nd Class","2. Kademe"],["انارة وبور","Lighting & Power","Aydınlatma ve Güç"],["إنارة وبور","Lighting & Power","Aydınlatma ve Güç"],["إنارة وقوى","Lighting & Power","Aydınlatma ve Güç"],["انارة وقوى","Lighting & Power","Aydınlatma ve Güç"],["قسم النسيج","Weaving Dept.","Dokuma Bölümü"],["قسم الجودة","Quality Dept.","Kalite Bölümü"],["لوحة الحمل","Load Panel","Yük Panosu"],["لوحة فرعية","Sub-Panel","Tali Pano"],["لوحة توزيع","Distribution Panel","Dağıtım Panosu"],["لوحة تغذية","Feeder Panel","Besleme Panosu"],["لوحة وسيطة","Intermediate Panel","Ara Pano"],["لوحة تكييف","HVAC Panel","Klima Panosu"],["لوحة إنارة","Lighting Panel","Aydınlatma Panosu"],["بئر الأرضي","Earthing Pit","Topraklama Kuyusu"],["بير الأرضي","Earthing Pit","Topraklama Kuyusu"],["قاطع عمومي","Main Breaker","Ana Şalter"],["تيار القصر","Short-Circuit Current","Kısa Devre Akımı"],["نقطة تغذية","Feeding Point","Besleme Noktası"],["تم الإصلاح","Repaired","Onarıldı"],["مشاهدة فقط","View Only","Salt Görüntüleme"],["درجة أولى","1st Class","1. Kademe"],["قسم الغزل","Spinning Dept.","İplik Bölümü"],["جهد تسريب","Leakage Voltage","Kaçak Gerilimi"],["عدم اتزان","Unbalance","Dengesizlik"],["قاطع مغذي","Feeder Breaker","Besleyici Şalter"],["كابل مسلح","Armored Cable","Zırhlı Kablo"],["غرفة محول","Transformer Room","Trafo Odası"],["غير مقروء","Unread","Okunmamış"],["ربع سنوية","Quarterly","3 Aylık"],["كلمة السر","Password","Şifre"],["قراءة فقط","Read Only","Salt Okunur"],["شاشة قياس","Meter Screen","Ölçüm Ekranı"],["دور أرضي","Ground Floor","Zemin Kat"],["دور ارضي","Ground Floor","Zemin Kat"],["قسم القص","Cutting Dept.","Kesim Bölümü"],["بئر أرضي","Earthing Pit","Topraklama Kuyusu"],["غير محدد","Unspecified","Belirtilmemiş"],["فحص شهري","Monthly Inspection","Aylık Kontrol"],["بلاغ عطل","Fault Report","Arıza Bildirimi"]];
    var WORD_RAW = {"في":["in","içinde"],"من":["from","den"],"أو":["or","veya"],"او":["or","veya"],"على":["on","üzerinde"],"علي":["on","üzerinde"],"إلى":["to","e"],"الي":["to","e"],"عن":["about","hakkında"],"مع":["with","ile"],"بين":["between","arasında"],"تحت":["under","altında"],"فوق":["above","üstünde"],"بجانب":["beside","yanında"],"بجوار":["next to","yanında"],"أمام":["in front of","önünde"],"خلف":["behind","arkasında"],"داخل":["inside","iç"],"خارج":["outside","dış"],"الداخل":["Interior","İç"],"الخارج":["Exterior","Dış"],"الداخلية":["Internal","İç"],"الخارجية":["External","Dış"],"داخلي":["Internal","İç"],"خارجي":["External","Dış"],"داخلية":["Internal","İç"],"خارجية":["External","Dış"],"خارجيه":["External","Dış"],"الخارجي":["External","Harici"],"عبر":["via","üzerinden"],"خلال":["within","boyunca"],"ضمن":["within","kapsamında"],"حسب":["according to","göre"],"بدون":["without","olmadan"],"بواسطة":["by","tarafından"],"نحو":["towards","doğru"],"حتى":["until","kadar"],"منذ":["since","beri"],"قبل":["before","önce"],"قبلها":["beforehand","öncesinde"],"بعد":["after","sonra"],"أثناء":["during","sırasında"],"عند":["at","sırasında"],"فور":["immediately upon","hemen"],"فورا":["immediately","hemen"],"فوراً":["immediately","hemen"],"فوريا":["instantly","anında"],"حالا":["now","hemen"],"الآن":["now","şimdi"],"حاليا":["currently","şu anda"],"حالياً":["currently","şu anda"],"لاحقا":["later","daha sonra"],"لاحقاً":["later","daha sonra"],"سابقا":["previously","önceden"],"سابقاً":["previously","önceden"],"مسبقا":["previously","önceden"],"مسبقاً":["previously","önceden"],"دائما":["always","her zaman"],"دائماً":["always","her zaman"],"أيضا":["also","ayrıca"],"أيضاً":["also","ayrıca"],"فقط":["only","yalnızca"],"أي":["any","herhangi bir"],"كل":["all","tüm"],"لكل":["per","her"],"جميع":["all","tüm"],"لجميع":["for all","tüm"],"كافة":["all","tüm"],"وكافة":["and all","ve tüm"],"بعض":["some","bazı"],"نفس":["same","aynı"],"نفسه":["itself","kendisi"],"مثل":["such as","gibi"],"مثال":["Example","Örnek"],"هذا":["this","bu"],"هذه":["this","bu"],"لهذا":["for this","bunun için"],"لهذه":["for this","bu"],"بهذا":["with this","bununla"],"بهذه":["in this","bu"],"ذلك":["that","o"],"تلك":["that","o"],"هنا":["here","burada"],"هناك":["there","orada"],"الذي":["which","olan"],"التي":["which","olan"],"ما":["what","ne"],"هل":["do you","mı"],"إذا":["if","eğer"],"لو":["if","eğer"],"إن":["if","eğer"],"أن":["that","ki"],"ألا":["not to","olmaması"],"إلا":["except","hariç"],"ثم":["then","sonra"],"أول":["first","ilk"],"الأول":["1st","1."],"الأولى":["1st","1."],"الاولي":["1st","1."],"أولا":["First","Birinci"],"أولاً":["First","Birinci"],"ثان":["second","ikinci"],"الثاني":["2nd","2."],"الثانية":["2nd","2."],"التانية":["2nd","2."],"ثانيا":["Second","İkinci"],"ثانياً":["Second","İkinci"],"الثالث":["3rd","3."],"الثالثة":["3rd","3."],"التالتة":["3rd","3."],"ثالثا":["Third","Üçüncü"],"ثالثاً":["Third","Üçüncü"],"الرابع":["4th","4."],"الرابعة":["4th","4."],"الأربعة":["Four","Dört"],"رابعا":["Fourth","Dördüncü"],"رابعاً":["Fourth","Dördüncü"],"خامسا":["Fifth","Beşinci"],"خامساً":["Fifth","Beşinci"],"سادسا":["Sixth","Altıncı"],"سادساً":["Sixth","Altıncı"],"آخر":["other","diğer"],"أخرى":["Other","Diğer"],"آخرها":["latest","sonuncusu"],"بآخر":["latest","son"],"لا":["No","Yok"],"لم":["not","henüz"],"لن":["will not","olmayacak"],"غير":["Non-","Değil"],"عدم":["lack of","olmaması"],"لعدم":["to prevent","önlemek için"],"ليس":["is not","değildir"],"وليس":["and not","ve değil"],"تم":["Completed","Tamamlandı"],"تمت":["Completed","Tamamlandı"],"وتم":["and completed","ve tamamlandı"],"يتم":["is performed","yapılır"],"تتم":["is performed","yapılır"],"ويتم":["and is performed","ve yapılır"],"سيتم":["will be","yapılacak"],"ستتم":["will be","yapılacak"],"ليتم":["to be","yapılması için"],"جاري":["In progress:","İşleniyor:"],"يرجى":["Please","Lütfen"],"يمكن":["can","yapılabilir"],"يمكنك":["you can","yapabilirsiniz"],"ويمكنك":["and you can","ve yapabilirsiniz"],"يجب":["must","gereklidir"],"قد":["may","olabilir"],"كان":["was","idi"],"يكون":["be","olmalıdır"],"تكون":["be","olmalıdır"],"يكن":["was","olmadı"],"هو":["is","dir"],"هي":["is","dir"],"لها":["for it","ait"],"لهم":["for them","onlara"],"به":["in it","içinde"],"بها":["in it","içinde"],"منه":["from it","ondan"],"منها":["of which","bunlardan"],"عليه":["on it","üzerine"],"عليها":["on it","üzerinde"],"إليه":["to it","ona"],"لديك":["you have","sahipsiniz"],"أنت":["you","siz"],"الـ":["",""],"ال":["",""],"بالـ":["with ","ile "],"لـ":["for ","için "],"بـ":["by ","ile "],"لوحة":["Panel","Pano"],"لوحه":["Panel","Pano"],"اللوحة":["Panel","Pano"],"اللوحه":["Panel","Pano"],"للوحة":["for Panel","Pano için"],"باللوحة":["in Panel","Panoda"],"بلوحة":["to Panel","Panoya"],"لوحات":["Panels","Panolar"],"اللوحات":["Panels","Panolar"],"للوحات":["for Panels","Panolar için"],"اللوح":["Panels","Panolar"],"لوحتين":["Two Panels","İki Pano"],"ولوحة":["& Panel","ve Pano"],"واللوحة":["& Panel","ve Pano"],"ولوحت":["& Panel","ve Pano"],"ولوحات":["& Panels","ve Panolar"],"واللوحات":["& Panels","ve Panolar"],"محول":["Transformer","Trafo"],"المحول":["Transformer","Trafo"],"للمحول":["for Transformer","Trafo için"],"لمحول":["of Transformer","Trafo"],"بالمحول":["to Transformer","Trafoya"],"محولا":["Transformer","Trafo"],"محولات":["Transformers","Trafolar"],"المحولات":["Transformers","Trafolar"],"بالمحولات":["to Transformers","Trafolara"],"والمحول":["& Transformer","ve Trafo"],"والمحولات":["& Transformers","ve Trafolar"],"بمحولاتها":["to their Transformers","Trafolarına"],"غرفة":["Room","Odası"],"غرفه":["Room","Odası"],"الغرفة":["Room","Oda"],"الغرفه":["Room","Oda"],"والغرفة":["& Room","ve Oda"],"غرف":["Rooms","Odaları"],"توزيع":["Distribution","Dağıtım"],"التوزيع":["Distribution","Dağıtım"],"فرعي":["Sub","Tali"],"الفرعي":["Sub","Tali"],"فرعية":["Sub","Tali"],"فرعيه":["Sub","Tali"],"الفرعية":["Sub","Tali"],"رئيسي":["Main","Ana"],"الرئيسي":["Main","Ana"],"رئيسية":["Main","Ana"],"رئيسيه":["Main","Ana"],"الرئيسية":["Home / Main","Ana Sayfa / Ana"],"الرئيسيه":["Main","Ana"],"عمومي":["Main Distribution","Ana"],"العمومية":["Main","Ana"],"عمومية":["Main","Ana"],"عموم":["General","Genel"],"وسيطة":["Intermediate","Ara"],"الام":["Parent","Ana"],"الأم":["Parent","Üst"],"الأب":["Parent","Üst"],"مسار":["Path","Hat"],"المسار":["Path","Hat"],"لمسار":["to Path","Hatta"],"كمسار":["as Path","Hat olarak"],"مسارات":["Paths","Hatlar"],"المسارات":["Paths","Hatlar"],"ومسار":["& Path","ve Hat"],"والمسار":["& Path","ve Hat"],"ومساره":["& its Path","ve Güzergahı"],"مخطط":["Diagram","Şema"],"المخطط":["Diagram","Şema"],"بمخطط":["to Diagram","Şemaya"],"لمخطط":["for Diagram","Şema için"],"مخططات":["Diagrams","Şemalar"],"والمخططات":["& Diagrams","ve Şemalar"],"تغذية":["Feeding","Besleme"],"تغذيه":["Feeding","Besleme"],"التغذية":["Feeding","Besleme"],"والتغذية":["& Feeding","ve Besleme"],"تغذيتها":["its Feeding","Beslemesi"],"مغذي":["Feeder","Besleyici"],"المغذي":["Feeder","Besleyici"],"مغذية":["Feeder","Besleyici"],"المغذية":["Feeder","Besleyici"],"المغذى":["Fed","Beslenen"],"المغذاة":["Fed","Beslenen"],"يغذي":["Feeds","Besler"],"تغذي":["Feeds","Besler"],"يتغذى":["Fed from","Beslenir"],"تتغذى":["Fed from","Beslenir"],"ربط":["Connection","Bağlantı"],"الربط":["Connection","Bağlantı"],"وربط":["& Link","ve Bağlantı"],"والربط":["& Connection","ve Bağlantı"],"وربطه":["& Link It","ve Bağlama"],"مربوط":["Linked","Bağlı"],"المربوط":["Linked","Bağlı"],"مربوطة":["Linked","Bağlı"],"المربوطة":["Linked","Bağlı"],"ومربوط":["& Fastened","ve Bağlı"],"مرتبط":["Connected","Bağlantılı"],"المرتبطة":["Associated","İlişkili"],"ارتباط":["Linkage","Bağlantı"],"تربيط":["Tightening","Sıkma"],"التربيط":["Tightening","Sıkma"],"وتربيط":["& Tightening","ve Sıkma"],"قاطع":["Breaker","Şalter"],"القاطع":["Breaker","Şalter"],"للقاطع":["for Breaker","Şalter için"],"قواطع":["Breakers","Şalterler"],"القواطع":["Breakers","Şalterler"],"للقواطع":["for Breakers","Şalterler için"],"والقواطع":["& Breakers","ve Şalterler"],"هوائي":["Air (ACB)","Açık Tip (ACB)"],"مقولب":["Molded Case (MCCB)","Kompakt (MCCB)"],"منمنم":["Miniature (MCB)","Minyatür (MCB)"],"ايلسب":["Earth Leakage (ELCB)","Kaçak Akım (ELCB)"],"ليكدج":["Leakage","Kaçak Akım"],"فيوز":["Fuse","Sigorta"],"مصهر":["Fuse","Sigorta"],"كابلر":["Coupler","Kuplaj"],"أقطاب":["Poles","Kutup"],"رباعي":["4-Digit / 4-Pole","4 Haneli / 4 Kutuplu"],"ثنائي":["2-Pole","2 Kutuplu"],"أحادي":["Single-Pole","Tek Kutuplu"],"سنجل":["Single","Tek"],"بسبار":["Busbar","Bara"],"البسبار":["Busbar","Bara"],"بسبارات":["Busbars","Baralar"],"البسبارات":["Busbars","Baralar"],"والبسبارات":["& Busbars","ve Baralar"],"مسمار":["Bolt","Cıvata"],"مسامير":["Bolts","Cıvatalar"],"المسامير":["Bolts","Cıvatalar"],"كابل":["Cable","Kablo"],"الكابل":["Cable","Kablo"],"وكابل":["& Cable","ve Kablo"],"والكابل":["& Cable","ve Kablo"],"كابلات":["Cables","Kablolar"],"الكابلات":["Cables","Kablolar"],"وكابلات":["& Cables","ve Kablolar"],"مسلح":["Armored","Zırhlı"],"مجرى":["Tray","Tavası"],"مقاس":["Size","Kesit"],"المقاس":["Measured / Size","Ölçülen / Kesit"],"دائرة":["Circuit","Devre"],"الدائرة":["Circuit","Devre"],"دوائر":["Circuits","Devreler"],"الدوائر":["Circuits","Devreler"],"والدوائر":["& Circuits","ve Devreler"],"حمل":["Load","Yük"],"الحمل":["Load","Yük"],"أحمال":["Loads","Yükler"],"وأحمال":["& Loads","ve Yükler"],"خفيفة":["Light","Hafif"],"جهد":["Voltage","Gerilim"],"الجهد":["Voltage","Gerilim"],"وجهد":["& Voltage","ve Gerilim"],"فولت":["Volt","Volt"],"الفولت":["Voltage (V)","Gerilim (V)"],"والفولت":["& Voltage","ve Gerilim"],"تيار":["Current","Akım"],"التيار":["Current","Akım"],"أمبير":["Ampere","Amper"],"امبير":["Ampere","Amper"],"الأمبير":["Ampere","Amper"],"والأمبير":["& Ampere","ve Amper"],"سعة":["Rating","Kapasite"],"السعة":["Rating","Kapasite"],"وسعة":["& Rating","ve Kapasite"],"وسعته":["& Its Rating","ve Kapasitesi"],"قدرة":["Capacity","Güç"],"المقنن":["Rated","Nominal"],"التردد":["Frequency","Frekans"],"القصر":["Short-Circuit","Kısa Devre"],"فاز":["Phase","Faz"],"الفازات":["Phases","Fazlar"],"نيوترال":["Neutral","Nötr"],"النيوترال":["Neutral","Nötr"],"والنيوترال":["& Neutral","ve Nötr"],"التعادل":["Neutral","Nötr"],"اتزان":["Balance","Denge"],"أرضي":["Earth","Topraklama"],"الأرضي":["Earthing","Topraklama"],"والأرضي":["& Earthing","ve Topraklama"],"إيرث":["Earth","Toprak"],"الإيرث":["Earthing","Topraklama"],"والإيرث":["& Earthing","ve Topraklama"],"التأريض":["Earthing","Topraklama"],"والتأريض":["& Earthing","ve Topraklama"],"بئر":["Pit","Kuyu"],"البئر":["Pit","Kuyu"],"وبئر":["& Pit","ve Kuyu"],"بير":["Pit","Kuyu"],"وبير":["& Pit","ve Kuyu"],"مقاومة":["Resistance","Direnç"],"المقاومة":["Resistance","Direnç"],"أوم":["Ohm","Ohm"],"الأوم":["Ohm","Ohm"],"تسريب":["Leakage","Kaçak"],"حرارة":["Temperature","Sıcaklık"],"الحرارة":["Temperature","Sıcaklık"],"الحرارية":["Thermal","Termal"],"ارتفاع":["High / Rise","Yükselme"],"تبريد":["Cooling","Soğutma"],"عزل":["Isolation / Insulation","İzolasyon"],"العزل":["Isolation","İzolasyon"],"الباور":["Power","Güç"],"فاكتور":["Factor","Faktörü"],"الجرس":["Continuity Buzzer","Buzzer"],"مولد":["Generator","Jeneratör"],"المولد":["Generator","Jeneratör"],"المولدات":["Generators","Jeneratörler"],"قوى":["Power","Güç"],"بور":["Power","Güç"],"وبور":["& Power","ve Güç"],"إنارة":["Lighting","Aydınlatma"],"انارة":["Lighting","Aydınlatma"],"الإنارة":["Lighting","Aydınlatma"],"الاناره":["Lighting","Aydınlatma"],"إضاءة":["Lighting","Aydınlatma"],"كهربائية":["Electrical","Elektrik"],"الكهربائية":["Electrical","Elektrik"],"الكهربائي":["Electrical","Elektrik"],"جاد":["Jade","Jade"],"مصنع":["Factory","Fabrika"],"المصنع":["Factory","Fabrika"],"مبنى":["Building","Bina"],"مبني":["Building","Bina"],"المبنى":["Building","Bina"],"المبني":["Building","Bina"],"إداري":["Administrative","İdari"],"الإداري":["Admin","İdari"],"الاداري":["Admin","İdari"],"إدارية":["Administrative","İdari"],"الإدارة":["Administration","Yönetim"],"الاداره":["Administration","Yönetim"],"والإدارة":["& Administration","ve Yönetim"],"للإدارة":["for Management","Yönetim için"],"إنتاج":["Production","Üretim"],"الإنتاج":["Production","Üretim"],"الانتاج":["Production","Üretim"],"الكندية":["El-Kanadiya","El-Kanadiya"],"الكنديه":["El-Kanadiya","El-Kanadiya"],"القص":["Cutting","Kesim"],"قص":["Cut / Crop","Kesim"],"الطباعة":["Printing","Baskı"],"والطباعة":["& Printing","ve Baskı"],"والطباعه":["& Printing","ve Baskı"],"الغزل":["Spinning","İplik"],"النسيج":["Weaving","Dokuma"],"التريكو":["Knitting","Örme"],"الحياكة":["Knitting","Örme"],"الصباغة":["Dyeing","Boyahane"],"الصباغه":["Dyeing","Boyahane"],"التجهيز":["Finishing","Terbiye"],"الخياطة":["Sewing","Konfeksiyon"],"التفصيل":["Tailoring","Kesim-Dikim"],"التعبئة":["Packing","Paketleme"],"والتغليف":["& Packaging","ve Ambalaj"],"الإكسسوار":["Accessories","Aksesuar"],"الأقمشة":["Fabrics","Kumaş"],"أقمشة":["Fabrics","Kumaş"],"الجاف":["Dry","Kuru"],"البريستول":["Bristol","Bristol"],"يامور":["Yamur","Yamur"],"الجودة":["Quality","Kalite"],"وجودة":["& Quality","ve Kalite"],"بجودة":["with Quality","Kalitede"],"المخزن":["Warehouse","Depo"],"مخزن":["Warehouse","Depo"],"المخازن":["Warehouses","Depolar"],"مخازن":["Warehouses","Depolar"],"والمخازن":["& Warehouses","ve Depolar"],"الشحن":["Shipping","Sevkiyat"],"اللوجستيك":["Logistics","Lojistik"],"الغلايات":["Boilers","Kazan Dairesi"],"الكمبروسرات":["Compressors","Kompresörler"],"كمبروسر":["Compressor","Kompresör"],"هواء":["Air","Hava"],"التشيلر":["Chiller","Chiller"],"تكييف":["HVAC / AC","Klima"],"التكييف":["HVAC / AC","Klima"],"تكييفات":["AC Units","Klimalar"],"التكييفات":["AC Units","Klimalar"],"المركزي":["Central","Merkezi"],"مراوح":["Fans","Fanlar"],"ومراوح":["& Fans","ve Fanlar"],"الطلمبات":["Pumps","Pompalar"],"محطة":["Station","İstasyon"],"معالجة":["Treatment","Arıtma"],"المياه":["Water","Su"],"مياه":["Water","Su"],"والمياه":["& Water","ve Su"],"إطفاء":["Firefighting","Yangın"],"الإطفاء":["Firefighting","Yangın Söndürme"],"الطوارئ":["Emergency","Acil Durum"],"المرافق":["Utilities","Tesisler"],"والمرافق":["& Utilities","ve Tesisler"],"خدمات":["Services","Hizmetler"],"الإنشاءات":["Construction","İnşaat"],"والإنشاءات":["& Construction","ve İnşaat"],"ماكينة":["Machine","Makine"],"موتور":["Motor","Motor"],"الأمن":["Security","Güvenlik"],"أمن":["Security","Güvenlik"],"أمان":["Safety","Güvenlik"],"الأمان":["Safety","Güvenlik"],"بأمان":["Safely","Güvenle"],"الصناعي":["Industrial","Endüstriyel"],"صناعي":["Industrial","Endüstriyel"],"البوابة":["Gate","Kapı"],"الريسبشن":["Reception","Resepsiyon"],"مكتب":["Office","Ofis"],"التدريب":["Training","Eğitim"],"المسجد":["Mosque","Mescit"],"المطعم":["Restaurant / Canteen","Yemekhane"],"كافتيريا":["Cafeteria","Kafeterya"],"الكافتيريا":["Cafeteria","Kafeterya"],"صالة":["Hall","Salon"],"صاله":["Hall","Salon"],"الصالة":["Hall","Salon"],"صالات":["Halls","Salonlar"],"عنبر":["Ward / Hall","Atölye"],"قسم":["Department","Bölüm"],"القسم":["Department","Bölüm"],"والقسم":["& Department","ve Bölüm"],"أقسام":["Departments","Bölümler"],"دور":["Floor / Role","Kat / Rol"],"الدور":["Floor","Kat"],"والدور":["& Floor","ve Kat"],"أدوار":["Floors","Katlar"],"دورها":["Its Role","Görevi"],"العلوي":["Upper","Üst"],"السطح":["Roof","Çatı"],"البدروم":["Basement","Bodrum"],"الدرجة":["Class / Degree","Kademe / Derece"],"درجة":["Degree / Level","Derece"],"موقع":["Location","Konum"],"الموقع":["Location","Konum"],"والموقع":["& Location","ve Konum"],"مكان":["Place","Yer"],"ومكان":["& Location","ve Yeri"],"منطقة":["Zone","Bölge"],"المنطقة":["Zone","Bölge"],"خط":["Line","Hat"],"الخط":["Line","Hat"],"فحص":["Inspection","Kontrol"],"الفحص":["Inspection","Kontrol"],"بفحص":["Inspection","Kontrol"],"بالفحص":["Inspection","Kontrolde"],"للفحص":["for Inspection","Kontrol için"],"وفحص":["& Inspection","ve Kontrol"],"والفحص":["& Inspection","ve Kontrol"],"فحوصات":["Inspections","Kontroller"],"الفحوصات":["Inspections","Kontroller"],"والفحوصات":["& Inspections","ve Kontroller"],"شهري":["Monthly","Aylık"],"الشهري":["Monthly","Aylık"],"شهرية":["Monthly","Aylık"],"الشهرية":["Monthly","Aylık"],"دوري":["Periodic","Periyodik"],"الدوري":["Periodic","Periyodik"],"دورية":["Periodic","Periyodik"],"الدورية":["Periodic","Periyodik"],"يومية":["Daily","Günlük"],"يوميا":["Daily","Günlük"],"أسبوعية":["Weekly","Haftalık"],"أسبوعيا":["Weekly","Haftalık"],"ربع":["Quarterly / Quarter","Çeyrek"],"سنوية":["Annual","Yıllık"],"وقائية":["Preventive","Önleyici"],"الوقائية":["Preventive","Önleyici"],"صيانة":["Maintenance","Bakım"],"الصيانة":["Maintenance","Bakım"],"وصيانة":["& Maintenance","ve Bakım"],"والصيانة":["& Maintenance","ve Bakım"],"عطل":["Fault","Arıza"],"العطل":["Fault","Arıza"],"أعطال":["Faults","Arızalar"],"الأعطال":["Faults","Arızalar"],"والأعطال":["& Faults","ve Arızalar"],"بلاغ":["Report","Bildirim"],"البلاغ":["Report","Bildirim"],"بلاغات":["Reports","Bildirimler"],"وبلاغات":["& Reports","ve Bildirimler"],"الإبلاغ":["Reporting","Bildirme"],"إصلاح":["Repair","Onarım"],"الإصلاح":["Repaired","Onarıldı"],"إنذار":["Alarm","Alarm"],"الإنذار":["Alarm","Alarm"],"للإنذار":["for Alarm","Alarm için"],"وإنذار":["& Alarm","ve Alarm"],"والإنذار":["& Alarm","ve Alarm"],"إنذارات":["Alarms","Alarmlar"],"الإنذارات":["Alarms","Alarmlar"],"وإنذارات":["& Alarms","ve Alarmlar"],"والإنذارات":["& Alarms","ve Alarmlar"],"إشعارات":["Notifications","Bildirimler"],"الإشعارات":["Notifications","Bildirimler"],"تنبيه":["Alert","Uyarı"],"تحذير":["Warning","Uyarı"],"هام":["Important","Önemli"],"المهمة":["Important","Önemli"],"الأهم":["Top Priority","En Önemli"],"الأهمية":["Priority","Öncelik"],"عاجل":["Urgent","Acil"],"حرج":["Critical","Kritik"],"الحرج":["Critical","Kritik"],"متوسط":["Medium","Orta"],"عادي":["Normal","Normal"],"سليم":["Normal / OK","Sağlam"],"سليمة":["Healthy / OK","Sağlam"],"ومستقرة":["& Stable","ve Kararlı"],"آمن":["Safe","Güvenli"],"الآمن":["Safe","Güvenli"],"مخالف":["Out of Spec","Limit Dışı"],"مخالفة":["Violation","İhlal"],"مخالفات":["Violations","İhlaller"],"المرصودة":["Detected","Tespit Edilen"],"تجاوز":["Exceeded","Aşım"],"تجاوزت":["Exceeded","Aştı"],"حد":["Limit","Limit"],"الحد":["Limit","Limit"],"حدود":["Thresholds","Limitler"],"الحدود":["Thresholds","Limitler"],"وحدود":["& Thresholds","ve Limitler"],"أدنى":["Min","Min"],"أقصى":["Max","Maks"],"الأقصى":["Maximum","Maksimum"],"الأعلى":["Upper / Highest","En Üst"],"أعلى":["Higher","Daha Yüksek"],"أقل":["Less","Daha Az"],"الأقل":["Least","En Az"],"معايرة":["Calibration","Kalibrasyon"],"المعايرة":["Calibration","Kalibrasyon"],"ومعايرة":["& Calibrated","ve Kalibre"],"قراءة":["Reading","Okuma"],"وقراءة":["& Reading","ve Okuma"],"قراءات":["Readings","Okumalar"],"القراءات":["Readings","Okumalar"],"قياس":["Measurement","Ölçüm"],"القياس":["Measurement","Ölçüm"],"شاشة":["Screen / Meter","Ekran"],"الشاشة":["Screen","Ekran"],"ملاحظة":["Note","Not"],"الملاحظة":["Note","Not"],"ملاحظتها":["Its Note","Notu"],"ملاحظات":["Notes","Notlar"],"الملاحظات":["Notes","Notlar"],"وملاحظات":["& Notes","ve Notlar"],"والملاحظات":["& Notes","ve Notlar"],"توصية":["Recommendation","Öneri"],"والتوصيات":["& Recommendations","ve Öneriler"],"تقرير":["Report","Rapor"],"التقرير":["Report","Rapor"],"للتقرير":["for Report","Rapor için"],"تقريرها":["Its Report","Raporu"],"تقارير":["Reports","Raporlar"],"التقارير":["Reports","Raporlar"],"والتقارير":["& Reports","ve Raporlar"],"سجل":["Log","Kayıt"],"السجل":["Log","Kayıt"],"بالسجل":["in Log","Kayıtta"],"وسجل":["& Log","ve Kayıt"],"سجلات":["Logs","Kayıtlar"],"السجلات":["Logs","Kayıtlar"],"والسجلات":["& Logs","ve Kayıtlar"],"سجلاتها":["Its Logs","Kayıtları"],"وسجلاتها":["& Its Logs","ve Kayıtları"],"جرد":["Inventory","Envanter"],"دفتر":["Ledger","Defter"],"الدفتر":["Register","Defter"],"حساب":["Account","Hesap"],"الحساب":["Account","Hesap"],"للحساب":["for Account","Hesap için"],"لحساب":["for Account","Hesap"],"حسابك":["Your Account","Hesabınız"],"لحسابك":["for Your Account","Hesabınız için"],"بحسابك":["to Your Account","Hesabınıza"],"حسابي":["My Account","Hesabım"],"حسابات":["Accounts","Hesaplar"],"الحسابات":["Accounts","Hesaplar"],"لحسابات":["for Accounts","Hesaplar için"],"وحسابات":["& Accounts","ve Hesaplar"],"مستخدم":["User","Kullanıcı"],"المستخدم":["User","Kullanıcı"],"للمستخدم":["to User","Kullanıcıya"],"المستخدمين":["Users","Kullanıcılar"],"أدمن":["Admin","Yönetici"],"الأدمن":["Admin","Yönetici"],"للأدمن":["Admin Only","Yönetici İçin"],"بالأدمن":["Admin","Yönetici"],"مدير":["Admin / Manager","Yönetici"],"المدير":["Admin","Yönetici"],"للمدير":["for Admin","Yönetici için"],"لمدير":["for Manager","Yönetici"],"مشرف":["Supervisor","Süpervizör"],"لمشرف":["to Supervisor","Süpervizör"],"ميداني":["Field","Saha"],"الميداني":["Field","Saha"],"فني":["Technician","Teknisyen"],"الفني":["Technician","Teknisyen"],"للفني":["to Technician","Teknisyene"],"فنية":["Technical","Teknik"],"الفنية":["Technical","Teknik"],"والفنية":["& Technical","ve Teknik"],"فنيين":["Technicians","Teknisyenler"],"الفنيين":["Technicians","Teknisyenler"],"الفنيون":["Technicians","Teknisyenler"],"مهندس":["Engineer","Mühendis"],"المهندس":["Engineer","Mühendis"],"زائر":["Visitor","Ziyaretçi"],"الزائر":["Visitor","Ziyaretçi"],"لزائر":["to Visitor","Ziyaretçiye"],"زوار":["Visitors","Ziyaretçiler"],"الزوار":["Visitors","Ziyaretçiler"],"والزوار":["& Visitors","ve Ziyaretçiler"],"صاحب":["Owner","Sahibi"],"صاحبه":["Its Owner","Sahibi"],"لصاحب":["for Owner","Sahibine"],"صلاحية":["Permission","Yetki"],"الصلاحية":["Validity / Permission","Yetki / Geçerlilik"],"بصلاحية":["with Permission","Yetkisiyle"],"صلاحيتك":["Your Permission","Yetkiniz"],"صلاحيات":["Permissions","Yetkiler"],"الصلاحيات":["Permissions","Yetkiler"],"بصلاحيات":["with Permissions","Yetkilerle"],"للصلاحيات":["of Permissions","Yetkilerin"],"وصلاحيات":["& Permissions","ve Yetkiler"],"والصلاحيات":["& Permissions","ve Yetkiler"],"الممنوحة":["Granted","Verilen"],"المصرح":["Authorized","Yetkili"],"نطاق":["Scope","Kapsam"],"النطاق":["Scope","Kapsam"],"ونطاق":["& Scope","ve Kapsam"],"والنطاق":["& Scope","ve Kapsam"],"ونطاقات":["& Scopes","ve Kapsamlar"],"الوصول":["Access","Erişim"],"حماية":["Security / Protection","Güvenlik / Koruma"],"الحماية":["Security / Protection","Güvenlik / Koruma"],"بحماية":["Protected by","Korumalı"],"الأمني":["Security","Güvenlik"],"الرقابية":["Supervisory","Denetim"],"سياسات":["Policies","Politikalar"],"تشفير":["Encryption","Şifreleme"],"خوارزمية":["Algorithm","Algoritma"],"كلمة":["Word / Password","Şifre / Kelime"],"وكلمة":["& Password","ve Şifre"],"كلمات":["Passwords / Words","Şifreler / Kelimeler"],"مرور":["Password","Şifre"],"المرور":["Password","Şifre"],"السر":["Password","Şifre"],"رمز":["Code / PIN","Kod / PIN"],"الرمز":["Code / Symbol","Kod / Sembol"],"ورمز":["& PIN","ve PIN"],"أكواد":["Codes","Kodlar"],"كود":["Code","Kod"],"الكود":["Code","Kod"],"وكود":["& Code","ve Kod"],"كودا":["Code","Kod"],"جلسة":["Session","Oturum"],"الجلسة":["Session","Oturum"],"الجلسات":["Sessions","Oturumlar"],"جلسته":["Their Session","Oturumu"],"دخول":["Login","Giriş"],"الدخول":["Login","Giriş"],"خروج":["Output / Logout","Çıkış"],"الخروج":["Output / Logout","Çıkış"],"بريد":["Email","E-posta"],"البريد":["Email","E-posta"],"لبريدك":["to Your Email","E-postanıza"],"إيميل":["Email","E-posta"],"الإيميل":["Email","E-posta"],"وإيميل":["& Email","ve E-posta"],"إيما":["Email","E-posta"],"إلكتروني":["Electronic","Elektronik"],"الإلكتروني":["Electronic","Elektronik"],"الوارد":["Inbox","Gelen Kutusu"],"صندوق":["Box / Inbox","Kutu"],"رسالة":["Message","Mesaj"],"الرسالة":["Message","Mesaj"],"جوجل":["Google","Google"],"إنترنت":["Internet","İnternet"],"راوتر":["Router","Modem"],"الواي":["Wi-Fi","Wi-Fi"],"فاي":["",""],"باقة":["Mobile Data","Mobil Veri"],"الموبايل":["Mobile","Mobil"],"الهاتف":["Phone","Telefon"],"الكمبيوتر":["Computer","Bilgisayar"],"حفظ":["Save","Kaydet"],"الحفظ":["Saving","Kaydetme"],"لحفظ":["to Save","Kaydetmek için"],"وحفظ":["& Save","ve Kaydet"],"وحفظها":["& Save Them","ve Kaydetme"],"وحفظهما":["& Save Both","ve İkisini Kaydet"],"احفظه":["Save It","Kaydedin"],"محفوظ":["Saved","Kayıtlı"],"المحفوظ":["Saved","Kayıtlı"],"محفوظة":["Saved","Kayıtlı"],"المحفوظة":["Saved","Kayıtlı"],"إلغاء":["Cancel","İptal"],"إغلاق":["Close","Kapat"],"فتح":["Open","Aç"],"الفتح":["Open","Açma"],"افتح":["Open","Açın"],"مفتوح":["Open","Açık"],"مفتوحة":["Open","Açık"],"مغلق":["Locked / Closed","Kilitli / Kapalı"],"قفل":["Lock","Kilit"],"إضافة":["Add","Ekle"],"الإضافة":["Adding","Ekleme"],"لإضافة":["to Add","Eklemek için"],"بإضافته":["Added It","Ekleyen"],"مضافة":["Added","Eklenmiş"],"إضافية":["Additional","Ek"],"إنشاء":["Create","Oluştur"],"الإنشاء":["Creation","Oluşturma"],"أنشأ":["Created","Oluşturdu"],"تعديل":["Edit","Düzenle"],"التعديل":["Editing","Düzenleme"],"للتعديل":["for Editing","Düzenleme için"],"وتعديل":["& Edit","ve Düzenle"],"والتعديل":["& Editing","ve Düzenleme"],"التعديلات":["Changes","Değişiklikler"],"تعديله":["Edit It","Düzenleyebilirsiniz"],"تعديلها":["Edit Them","Düzenlenebilir"],"بتعديل":["Editing","Düzenliyor"],"يعدل":["Edits","Düzenler"],"تحرير":["Edit","Düzenleme"],"حذف":["Delete","Sil"],"الحذف":["Deletion","Silme"],"للحذف":["Deletable","Silinebilir"],"وحذف":["& Delete","ve Sil"],"والحذف":["& Deletion","ve Silme"],"إزالة":["Remove","Kaldır"],"مسح":["Scan / Clear","Tara / Temizle"],"المسح":["Scan","Tarama"],"بالمسح":["by Scanning","Tarayarak"],"والمسح":["& Scanning","ve Tarama"],"للمسح":["for Scanning","Taramaya"],"مسحه":["Clear It","Temizleyin"],"يمسح":["Clears","Temizler"],"الضوئي":["Optical","Optik"],"الماسح":["Scanner","Tarayıcı"],"تحديث":["Refresh / Update","Güncelle"],"للتحديث":["for Update","Güncelleme için"],"وتحديث":["& Update","ve Güncelle"],"يحدث":["Updates","Günceller"],"يتحدث":["Updates","Güncellenir"],"تتحدث":["Auto-Updates","Güncellenir"],"تغيير":["Change","Değiştir"],"لتغيير":["to Change","Değiştirmek için"],"وتغيير":["& Change","ve Değiştir"],"تغييرها":["Change It","Değiştirmesi"],"استعادة":["Restore / Recovery","Geri Yükle / Kurtarma"],"الاستعادة":["Recovery","Kurtarma"],"لاستعادة":["for Recovery","Kurtarma için"],"والاستعادة":["& Restore","ve Geri Yükleme"],"استعادتها":["Restore It","Geri Yükleyebilirsiniz"],"لاستعادتها":["to Restore It","Geri Yüklemek için"],"الاسترداد":["Recovery","Kurtarma"],"واسترجاع":["& Restore","ve Geri Yükleme"],"أرشفة":["Archive","Arşivle"],"الأرشفة":["Archiving","Arşivleme"],"أرشيف":["Archive","Arşiv"],"الأرشيف":["Archive","Arşiv"],"مؤرشفة":["Archived","Arşivlenmiş"],"نسخ":["Copy / Backups","Kopyala / Yedekler"],"النسخ":["Copy / Backup","Kopyalama / Yedekleme"],"للنسخ":["for Copying","Kopyalamak için"],"ونسخ":["& Copy","ve Kopyala"],"والنسخ":["& Backup","ve Yedekleme"],"انسخ":["Copy","Kopyalayın"],"لصقه":["Paste It","Yapıştırabilirsiniz"],"الحافظة":["Clipboard","Pano"],"للحافظة":["to Clipboard","Panoya"],"نسخة":["Backup / Copy","Yedek / Kopya"],"النسخة":["Backup","Yedek"],"احتياطي":["Backup / Standby","Yedek"],"الاحتياطي":["Backup","Yedekleme"],"احتياطية":["Backup","Yedek"],"الاحتياطية":["Backup","Yedek"],"بديل":["Alternative","Alternatif"],"بديلة":["Alternative","Alternatif"],"تحميل":["Download / Load","İndir / Yükle"],"التحميل":["Loading","Yükleme"],"تنزيل":["Download","İndir"],"وتنزيل":["& Download","ve İndir"],"رفع":["Upload","Yükle"],"الرفع":["Uploading","Yükleme"],"يرفع":["Uploads","Yüklenir"],"وسيرفع":["& Will Upload","ve Yüklenecek"],"طباعة":["Print","Yazdır"],"طباعته":["Print It","Yazdırabilirsiniz"],"تصدير":["Export","Dışa Aktar"],"التصدير":["Export","Dışa Aktarma"],"لتصدير":["to Export","Dışa Aktarmak için"],"وتصدير":["& Export","ve Dışa Aktar"],"استخراج":["Extraction","Oluşturulma"],"استخراجه":["Generate It","Oluşturabilirsiniz"],"مستخرج":["Generated By","Oluşturan"],"إرسال":["Send","Gönder"],"الإرسال":["Sending","Gönderim"],"المرسل":["Sent","Gönderilen"],"ترسل":["Sends","Gönderir"],"عرض":["View","Görüntüle"],"لعرض":["to View","Görüntülemek için"],"استعراض":["Browse","İnceleme"],"مشاهدة":["View","Görüntüleme"],"المشاهدة":["View","Görüntüleme"],"للمشاهدة":["View-Only","Görüntüleme İçin"],"ومشاهدة":["& View","ve Görüntüleme"],"والمشاهدة":["& Viewing","ve İzleme"],"معاينة":["Preview","Önizleme"],"المعاينة":["Preview","Önizleme"],"بالمعاينة":["in Preview","Önizlemede"],"بحث":["Search","Ara"],"البحث":["Search","Arama"],"للبحث":["for Search","Arama için"],"ابحث":["Search","Arayın"],"العثور":["Finding","Bulma"],"رجوع":["Back","Geri"],"رجوعا":["Backwards","Geriye Doğru"],"العودة":["Return","Dön"],"عودة":["Return","Dönüş"],"إرجاع":["Revert","Geri Al"],"لإرجاع":["to Revert","Geri Almak için"],"التراجع":["Undo","Geri Alma"],"التالي":["Next","İleri"],"التالية":["Next / Following","Sonraki"],"السابق":["Previous","Önceki"],"سابق":["Previous","Önceki"],"تأكيد":["Confirm","Onayla"],"التأكيد":["Confirmation","Onay"],"لتأكيد":["to Confirm","Onaylamak için"],"تأكد":["Make Sure","Emin Olun"],"متأكد":["Sure","Emin"],"اعتماد":["Approve","Onayla"],"الاعتماد":["Approval","Onay"],"واعتماد":["& Approve","ve Onay"],"والاعتمادات":["& Approvals","ve Onaylar"],"موافقة":["Approval","Onay"],"لموافقة":["for Approval","Onayı için"],"موافقتك":["Your Approval","Onayınız"],"معتمد":["Approved","Onaylı"],"معتمدة":["Approved","Onaylı"],"المعتمدة":["Approved","Onaylı"],"مقبول":["Accepted","Kabul Edildi"],"رفض":["Rejected","Reddedildi"],"المعلقة":["Pending","Bekleyen"],"بانتظار":["Awaiting","Bekliyor"],"الانتظار":["Waiting","Bekleme"],"انتظر":["Wait","Bekleyin"],"صورة":["Photo","Fotoğraf"],"الصورة":["Photo","Fotoğraf"],"للصورة":["of Photo","Fotoğrafın"],"صورتان":["2 Photos","2 Fotoğraf"],"صور":["Photos","Fotoğraflar"],"الصور":["Photos","Fotoğraflar"],"وصور":["& Photos","ve Fotoğraflar"],"والصور":["& Photos","ve Fotoğraflar"],"بالصور":["with Photos","Fotoğraflı"],"صورها":["Its Photos","Fotoğrafları"],"وصورها":["& Its Photos","ve Fotoğrafları"],"مصورة":["Illustrated","Fotoğraflı"],"تصوير":["Capture Photo","Fotoğraf Çek"],"التصوير":["Photography","Fotoğraf Çekimi"],"التقاط":["Capture","Çek"],"لالتقاط":["to Capture","Çekmek için"],"كاميرا":["Camera","Kamera"],"الكاميرا":["Camera","Kamera"],"بالكاميرا":["with Camera","Kamerayla"],"معرض":["Gallery","Galeri"],"إرفاق":["Attach","Ekle"],"لإرفاق":["to Attach","Eklemek için"],"وإرفاق":["& Attach","ve Ekle"],"مرفق":["Attached","Ekli"],"مرفقة":["Attached","Ekli"],"تكبير":["Zoom In","Büyüt"],"للتكبير":["to Zoom","Büyütmek için"],"تصغير":["Zoom Out","Küçült"],"زوم":["Zoom","Yakınlaştırma"],"لطي":["to Collapse","Gizlemek için"],"ملصق":["Sticker","Etiket"],"الملصق":["Sticker","Etiket"],"للملصق":["to Sticker","Etikete"],"وملصق":["& Sticker","ve Etiket"],"باركود":["Barcode","Barkod"],"الباركود":["Barcode","Barkod"],"والباركود":["& Barcode","ve Barkod"],"بطاقة":["Card","Kart"],"البطاقة":["Card","Kart"],"الكارت":["Card","Kart"],"بيانات":["Data","Veriler"],"البيانات":["Data","Veriler"],"وبيانات":["& Data","ve Veriler"],"والبيانات":["& Data","ve Veriler"],"وبياناتها":["& Its Data","ve Verileri"],"الداتا":["Data","Veri"],"معلومات":["Information","Bilgiler"],"بيان":["Indicator / Statement","Gösterge / Bilgi"],"البيان":["Description","Açıklama"],"تفاصيل":["Details","Detaylar"],"التفاصيل":["Details","Detaylar"],"والتفاصيل":["& Details","ve Detaylar"],"تفصيلي":["Detailed","Detaylı"],"تفصيلية":["Detailed","Detaylı"],"مواصفة":["Specification","Özellik"],"المواصفة":["Specification","Özellik"],"مواصفات":["Specifications","Özellikler"],"المواصفات":["Specifications","Özellikler"],"للمواصفات":["to Specifications","Standartlara"],"لمواصفات":["to Specifications","Özelliklerine"],"ومواصفات":["& Specifications","ve Özellikler"],"بند":["Item","Kalem"],"البند":["Item","Kalem"],"بنود":["Items","Maddeler"],"البنود":["Items","Maddeler"],"قيمة":["Value","Değer"],"القيمة":["Value","Değer"],"والقيمة":["& Value","ve Değer"],"القيم":["Values","Değerler"],"اسم":["Name","Ad"],"الاسم":["Name","Ad"],"باسم":["by Name","Adıyla"],"واسم":["& Name","ve Ad"],"مسمى":["Title / Label","Unvan / Başlık"],"المسمى":["Title / Label","Unvan / Başlık"],"لمسمى":["to Title","Unvanına"],"الوظيفي":["Job","Görev"],"عنوان":["Title / Address","Başlık / Adres"],"العنوان":["Title","Başlık"],"وصف":["Description","Açıklama"],"الوصف":["Description","Açıklama"],"ووصف":["& Description","ve Açıklama"],"والوصف":["& Description","ve Açıklama"],"تعريف":["Definition","Tanım"],"وتعريف":["& Definition","ve Tanımı"],"معرف":["ID","Kimlik"],"المعرف":["ID","Kimlik"],"الكيان":["Entity","Varlık"],"نوع":["Type","Tip"],"النوع":["Type","Tip"],"ونوع":["& Type","ve Tip"],"نوعها":["Its Type","Tipi"],"فئة":["Category","Kategori"],"تصنيف":["Classification","Sınıf"],"التصنيف":["Classification","Sınıflandırma"],"وتصنيف":["& Classification","ve Sınıfı"],"الشركة":["Manufacturer","Üretici"],"المصنعة":["Manufacturer","Üretici"],"الموديل":["Model","Model"],"إعداد":["Setup","Ayar"],"اعداد":["Setup","Ayar"],"إعدادات":["Settings","Ayarlar"],"اعدادات":["Settings","Ayarlar"],"الإعدادات":["Settings","Ayarlar"],"الاعدادات":["Settings","Ayarlar"],"أعداد":["Settings / Counts","Ayarlar"],"ضبط":["Configure","Ayarla"],"ضبطها":["Configured","Ayarlanarak"],"مضبوط":["Configured","Ayarlı"],"تخصيص":["Customize","Özelleştir"],"للتخصيص":["Customizable","Özelleştirilebilir"],"وتخصيص":["& Customize","ve Özelleştirme"],"مخصص":["Custom","Özel"],"المخصص":["Custom","Özel"],"مخصصة":["Custom","Özel"],"المخصصة":["Custom","Özel"],"تلقائي":["Automatic","Otomatik"],"التلقائي":["Automatic","Otomatik"],"تلقائية":["Automatic","Otomatik"],"التلقائية":["Automatic","Otomatik"],"تلقائيا":["Automatically","Otomatik Olarak"],"أوتوماتيك":["Automatically","Otomatik"],"يدوي":["Manual","Manuel"],"يدوية":["Manual","Manuel"],"اليدوية":["Manual","Manuel"],"يدويا":["Manually","Manuel Olarak"],"ذكي":["Smart","Akıllı"],"الذكي":["Smart","Akıllı"],"ذكية":["Smart","Akıllı"],"الذكية":["Smart","Akıllı"],"الافتراضي":["Default","Varsayılan"],"قياسي":["Standard","Standart"],"القياسي":["Standard","Standart"],"احترافي":["Professional","Profesyonel"],"الاحترافي":["Professional","Profesyonel"],"الرسمي":["Official","Resmi"],"الهندسي":["Engineering","Mühendislik"],"هندسية":["Engineering","Mühendislik"],"الهندسية":["Engineering","Mühendislik"],"هندسيا":["Engineering-wise","Mühendislik Açısından"],"التشغيل":["Operation","İşletme"],"تشغيل":["Operation","İşletme"],"والتشغيل":["& Operations","ve İşletme"],"التشغيلي":["Operational","Operasyonel"],"التشغيلية":["Operational","Operasyonel"],"حالة":["Status","Durum"],"الحالة":["Status","Durum"],"لحالة":["of Status","Durumu"],"للحالة":["of Status","Durum"],"والحالة":["& Status","ve Durum"],"حالته":["Its Status","Durumu"],"حال":["Case","Durum"],"نشط":["Active","Aktif"],"النشط":["Active","Aktif"],"نشطة":["Active","Aktif"],"النشطة":["Active","Aktif"],"نشطا":["Active","Aktif"],"مفعل":["Enabled","Etkin"],"ومفعل":["& Enabled","ve Etkin"],"مفعلة":["Enabled","Etkin"],"مفعّلة":["Enabled","Etkin"],"المفعلة":["Enabled","Etkin"],"مفع":["Enabled","Etkin"],"المفع":["Enabled","Etkin"],"لة":["",""],"تفعيل":["Enable","Etkinleştir"],"التفعيل":["Activation","Etkinleştirme"],"وتفعيل":["& Activate","ve Etkinleştir"],"تفعيله":["Activate It","Etkinleştirme"],"إيقاف":["Suspend / Stop","Durdur"],"متوقف":["Disabled / Stopped","Devre Dışı"],"موقوف":["Suspended","Askıda"],"مؤقت":["Temporary","Geçici"],"المؤقت":["Temporary","Geçici"],"مؤقتة":["Temporary","Geçici"],"المؤقتة":["Temporary","Geçici"],"مؤقتا":["Temporarily","Geçici Olarak"],"محجوب":["Blocked","Engelli"],"حجب":["Block","Engelle"],"يحجب":["Blocks","Engeller"],"متاح":["Available","Mevcut"],"متاحة":["Available","Mevcut"],"المتاحة":["Available","Mevcut"],"متوفر":["Available","Mevcut"],"توفر":["Availability","Mevcut Olması"],"مسموح":["Allowed","İzinli"],"المسموح":["Allowed","İzin Verilen"],"السماح":["Allow","İzin Ver"],"جاهز":["Ready","Hazır"],"وجاهز":["& Ready","ve Hazır"],"شغالة":["Active","Aktif"],"تعمل":["Working","Çalışıyor"],"مكتملة":["Completed","Tamamlandı"],"اكتمل":["Completed","Tamamlandı"],"اكتمال":["Completion","Tamamlanma"],"إتمام":["Completing","Tamamlama"],"لإتمام":["to Complete","Tamamlamak için"],"بنجاح":["Successfully","Başarıyla"],"فشل":["Failed","Başarısız"],"تعذر":["Unable to","Yapılamadı:"],"تعذّر":["Unable to","Yapılamadı:"],"تعذ":["Unable to","Yapılamadı"],"خطأ":["Error","Hata"],"أخطاء":["Errors","Hatalar"],"خاطئة":["Failed / Incorrect","Hatalı"],"اكتب":["Enter / Type","Yazın"],"كتابة":["Typing / Entry","Yazma"],"الكتابة":["Writing","Yazma"],"للكتابة":["to Type","Yazmak için"],"كتابته":["Typing It","Yazılması"],"المكتوب":["Written","Yazılı"],"أدخل":["Enter","Girin"],"إدخال":["Entering","Girme"],"إدراج":["Insert","Ekleme"],"اختر":["Select","Seçin"],"واختر":["& Select","ve Seçin"],"اختيار":["Select","Seç"],"واختياره":["& Select It","ve Seç"],"اختياري":["Optional","İsteğe Bağlı"],"اختيارية":["Optional","İsteğe Bağlı"],"الخيارات":["Options","Seçenekler"],"خيار":["Option","Seçenek"],"حدد":["Select","Belirleyin"],"وحدد":["& Set","ve Belirleyin"],"تحديد":["Select","Seçim"],"التحديد":["Selection","Seçim"],"وتحديد":["& Highlight","ve Seçme"],"محدد":["Specified","Belirtilen"],"المحدد":["Selected","Seçili"],"محددة":["Specific","Belirli"],"المحددة":["Selected","Seçili"],"المختار":["Selected","Seçilen"],"المختارة":["Selected","Seçilen"],"اضغط":["Tap","Dokunun"],"واضغط":["& Press","ve Basın"],"ضغط":["Compress / Tap","Sıkıştırma / Dokunma"],"ضغطة":["Tap","Dokunuş"],"بضغطة":["with One Tap","Tek Dokunuşla"],"اسحب":["Drag","Sürükleyin"],"أفلت":["Drop","Bırakın"],"بإصبعك":["with Your Finger","Parmağınızla"],"مطولا":["Long-Press","Basılı Tutun"],"ملء":["Fill","Doldurma"],"بملء":["Full","Tam"],"تاريخ":["Date","Tarih"],"التاريخ":["Date","Tarih"],"وتاريخ":["& Date","ve Tarih"],"وقت":["Time","Saat"],"الوقت":["Time","Saat"],"والوقت":["& Time","ve Saat"],"شهر":["Month","Ay"],"الشهر":["Month","Ay"],"يناير":["January","Ocak"],"فبراير":["February","Şubat"],"مارس":["March","Mart"],"أبريل":["April","Nisan"],"مايو":["May","Mayıs"],"يونيو":["June","Haziran"],"يوليو":["July","Temmuz"],"أغسطس":["August","Ağustos"],"سبتمبر":["September","Eylül"],"أكتوبر":["October","Ekim"],"نوفمبر":["November","Kasım"],"ديسمبر":["December","Aralık"],"أيام":["Days","Gün"],"ساعة":["Hours","Saat"],"دقيقة":["Minute","Dakika"],"الدقيقة":["Minute","Dakika"],"دقائق":["Minutes","Dakika"],"ثانية":["Seconds","Saniye"],"ثانيتين":["2 Seconds","2 Saniye"],"لمدة":["for","Süreyle"],"مهلة":["Timeout","Süre"],"خمول":["Inactivity","Hareketsizlik"],"خامل":["Idle","Boşta"],"رقم":["No.","No."],"الرقم":["Number","Numara"],"برقم":["with Number","Numaralı"],"ورقمها":["& Its Number","ve Numarası"],"أرقام":["Digits","Rakam"],"رقمية":["Numeric","Sayısal"],"واحد":["One","Bir"],"الواحد":["Single","Tek"],"واحدا":["One","Bir"],"واحدة":["Single / One","Tek / Bir"],"الواحدة":["One","Bir"],"إجمالي":["Total","Toplam"],"عدد":["Count","Sayı"],"النظام":["System","Sistem"],"نظام":["System","Sistem"],"بالنظام":["in System","Sistemde"],"التطبيق":["Application","Uygulama"],"كتطبيق":["as App","Uygulama Olarak"],"تطبيقات":["Apps","Uygulamalar"],"التطبيقات":["Apps","Uygulamalar"],"لغة":["Language","Dil"],"العربية":["Arabic","Arapça"],"للإنجليزية":["to English","İngilizceye"],"والإنجليزية":["& English","ve İngilizce"],"إنجليزيا":["English","İngilizce"],"والتركية":["& Turkish","ve Türkçeye"],"الترجمة":["Translation","Çeviri"],"واجهة":["Interface","Arayüz"],"الواجهة":["Interface","Arayüz"],"قائمة":["List / Menu","Liste / Menü"],"قائمه":["List / Menu","Liste / Menü"],"القائمة":["List","Liste"],"للقائمة":["to List","Listeye"],"خطوة":["Step","Adım"],"الخطوة":["Step","Adım"],"للخطوة":["to Step","Adıma"],"خطوات":["Steps","Adımlar"],"الخطوات":["Steps","Adımlar"],"بالخطوات":["Step-by-Step","Adım Adım"],"وخطوات":["& Steps","ve Adımlar"],"كأول":["as First","İlk Olarak"],"كآخر":["as Last","Son Olarak"],"بداية":["Start","Başlangıç"],"البداية":["Start","Başlangıç"],"نهاية":["End","Bitiş"],"ابدأ":["Start","Başlayın"],"التتبع":["Tracing","İzleme"],"تتبع":["Trace","İzleme"],"تسلسل":["Sequence","Sıralama"],"بالعكس":["in Reverse","Ters Yönde"],"مباشر":["Direct","Doğrudan"],"المباشر":["Direct","Doğrudan"],"مباشرة":["Directly","Doğrudan"],"مشترك":["Shared","Ortak"],"المشترك":["Shared","Ortak"],"مشتركة":["Shared","Ortak"],"مستقل":["Standalone","Bağımsız"],"منفصلة":["Separate","Ayrı"],"جديد":["New","Yeni"],"الجديد":["New","Yeni"],"جديدة":["New","Yeni"],"الجديدة":["New","Yeni"],"جديدا":["New","Yeni"],"قديم":["Old","Eski"],"القديم":["Old","Eski"],"قديمة":["Old","Eski"],"القديمة":["Old","Eski"],"الحالي":["Current","Mevcut"],"الحالية":["Current","Mevcut"],"المستهدفة":["Target","Hedef"],"شامل":["Comprehensive","Kapsamlı"],"الشامل":["Comprehensive","Kapsamlı"],"شاملة":["Full","Kapsamlı"],"كامل":["Full","Tam"],"الكامل":["Full","Tam"],"كاملة":["Full","Tam"],"بالكامل":["Completely / Entire","Tamamen / Tüm"],"عام":["General","Genel"],"العام":["Overall","Genel"],"عامة":["General","Genel"],"العامة":["General","Genel"],"خاص":["Custom / Specific","Özel"],"الخاص":["Specific","Özel"],"خاصة":["Specific","Özel"],"الخاصة":["Dedicated","Özel"],"الأساسية":["Basic","Temel"],"والأساسية":["& Basic","ve Temel"],"مختصر":["Brief","Kısa"],"المختصر":["Short","Kısa"],"توضيحية":["Explanatory","Açıklayıcı"],"التوضيحية":["Explanatory","Açıklayıcı"],"مناسب":["Suitable","Uygun"],"مطابق":["Matching","Uyumlu"],"مطابقة":["Compliant / Matching","Uyumlu"],"متوافق":["Compatible","Uyumlu"],"صحيح":["Valid","Geçerli"],"صالح":["Valid","Geçerli"],"صالحة":["Valid","Geçerli"],"منتهي":["Expired","Süresi Dolmuş"],"انتهت":["Expired","Sona Erdi"],"موجود":["Present / Exists","Mevcut"],"موجودة":["Exists","Mevcut"],"وجود":["Presence","Varlığı"],"يوجد":["Exists","Var"],"توجد":["Exist","Bulunuyor"],"وجدت":["Found","Bulunduysa"],"مسجل":["Recorded","Kayıtlı"],"المسجل":["Registered","Kayıtlı"],"مسجلة":["Recorded","Kayıtlı"],"المسجلة":["Recorded","Kayıtlı"],"تسجيل":["Record / Register","Kayıt"],"لتسجيل":["to Record","Kaydetmek için"],"بتسجيله":["Recorded It","Kaydeden"],"سجّل":["Register","Kaydedin"],"سج":["Register","Kaydedin"],"فارغ":["Empty","Boş"],"فارغا":["Blank","Boş"],"اترك":["Leave","Bırakın"],"اتركه":["Leave It","Bırakın"],"مطلوب":["Required","Gerekli"],"المطلوب":["Desired","İstenen"],"المطلوبة":["Required","Zorunlu"],"يتطلب":["Requires","Gerektirir"],"تتطلب":["Require","Gerektirir"],"تطلب":["Request","Talep Et"],"اطلب":["Request","İsteyin"],"طلب":["Request","Talep"],"طلبات":["Requests","Talepler"],"تحتاج":["Needs","Gerekiyor"],"يحتاج":["Needs","Gerekiyor"],"تريد":["Want","İstiyor"],"المراد":["Intended","İstenen"],"مراجعة":["Review","İnceleme"],"المراجعة":["Audit / Review","Denetim / İnceleme"],"ومراجعة":["& Review","ve İnceleme"],"راجع":["Check","Kontrol Edin"],"متابعة":["Follow-up","Takip"],"المتابعة":["Follow-up / Continue","Takip / Devam"],"للمتابعة":["to Continue","Devam Etmek için"],"ومتابعة":["& Monitoring","ve Takip"],"والمتابعة":["& Follow-up","ve Takip"],"قيد":["Under","Aşamasında"],"تدخل":["Intervention","Müdahale"],"فورية":["Immediate","Acil"],"الفوري":["Instant","Anında"],"فوري":["Instant","Anlık"],"اللحظي":["Real-Time","Anlık"],"الحية":["Live","Canlı"],"الفعلي":["Live / Actual","Gerçek"],"فعليا":["Actually","Gerçekten"],"فعلية":["Actual","Gerçek"],"التجريبية":["Demo / Test","Deneme"],"تجريبية":["Demo / Test","Deneme"],"التجارب":["Test Data","Denemeler"],"للتجربة":["for Testing","Test için"],"اختبار":["Test","Test"],"الاختبار":["Test","Test"],"لاختبار":["to Test","Test Etmek için"],"محاكاة":["Simulation","Simülasyon"],"جرب":["Try","Deneyin"],"وجرب":["& Try","ve Deneyin"],"حاول":["Try","Deneyin"],"محاولة":["Attempt","Deneme"],"المحاولة":["Attempt","Deneme"],"محاولات":["Attempts","Deneme"],"مجددا":["Again","Tekrar"],"مرة":["Time / Once","Kez"],"إعادة":["Reset / Re-","Yeniden"],"لإعادة":["to Reset","Sıfırlamak için"],"وإعادة":["& Re-","ve Yeniden"],"وإعادتها":["& Return It","ve Geri Alma"],"تعيين":["Set / Reset","Sıfırlama"],"التعيين":["Reset","Sıfırlama"],"لتعيين":["to Set","Belirlemek için"],"تصفير":["Reset / Wipe","Sıfırlama"],"وتصفير":["& Reset","ve Sıfırlama"],"تنظيف":["Cleanup","Temizleme"],"وتنظيف":["& Clean","ve Temizleme"],"نظيف":["Clean","Temiz"],"النظيف":["Clean","Temiz"],"ونظافة":["& Cleaning","ve Temizlik"],"يتيم":["Orphan","Sahipsiz"],"يتيمة":["Orphaned","Sahipsiz"],"اليتيمة":["Orphaned","Sahipsiz"],"قاعدة":["Database","Veritabanı"],"القاعدة":["Database","Veritabanı"],"لقاعدة":["of Database","Veritabanı"],"السيرفر":["Server","Sunucu"],"بالسيرفر":["to Server","Sunucuya"],"الخادم":["Server","Sunucu"],"بالخادم":["to Server","Sunucuya"],"لخوادم":["for Servers","Sunucuları için"],"اتصال":["Connection","Bağlantı"],"الاتصال":["Connection","Bağlantı"],"الشبكة":["Network","Ağ"],"الأوفلاين":["Offline","Çevrimdışı"],"مزامنة":["Sync","Senkronizasyon"],"المزامنة":["Sync","Senkronizasyon"],"ومزامنة":["& Sync","ve Senkronizasyon"],"متزامنة":["Synced","Senkronize"],"طابور":["Queue","Kuyruk"],"الطابور":["Queue","Kuyruk"],"كاش":["Cache","Önbellek"],"تفريغ":["Clear","Temizleme"],"وتفريغ":["& Clear","ve Temizleme"],"المتصفح":["Browser","Tarayıcı"],"للمتصفح":["for Browser","Tarayıcıya"],"ملف":["File","Dosya"],"ملفات":["Files","Dosyalar"],"الملفات":["Files","Dosyalar"],"مشروع":["Project","Proje"],"المشروع":["Project","Proje"],"للمشروع":["of Project","Proje"],"شيتات":["Sheets","Tablolar"],"جدول":["Table","Tablo"],"الجدولة":["Schedule","Zamanlama"],"عمود":["Column","Sütun"],"صفحة":["Page","Sayfa"],"الصفحة":["Page","Sayfa"],"بالصفحة":["on Page","Sayfada"],"النافذة":["Window","Pencere"],"شريط":["Bar","Çubuk"],"زر":["Button","Düğme"],"الزر":["Button","Düğme"],"أزرار":["Buttons","Düğmeler"],"وأزرار":["& Buttons","ve Düğmeler"],"خانة":["Field / Digit","Alan / Hane"],"الخانة":["Field","Alan"],"خانات":["Characters / Fields","Karakter / Alan"],"حقل":["Field","Alan"],"الحقل":["Field","Alan"],"الحقول":["Fields","Alanlar"],"حرف":["Character","Karakter"],"حرفا":["Characters","Karakter"],"حرفين":["2 Characters","2 Karakter"],"حروف":["Characters","Karakter"],"فأكثر":["or more","veya daha fazla"],"نص":["Text","Metin"],"النص":["Text","Metin"],"سطر":["Line","Satır"],"لسطر":["for Line","Satır için"],"سطرين":["2 Lines","2 Satır"],"بفاصلة":["Comma-Separated","Virgülle"],"مربع":["Box","Kutu"],"المربع":["Box","Kutu"],"مربعات":["Boxes","Kutular"],"المربعات":["Boxes","Kutular"],"مستطيل":["Box","Kutu"],"سهم":["Arrow","Ok"],"السهم":["Arrow","Ok"],"بسهم":["with Arrow","Okla"],"وسهم":["& Arrow","ve Ok"],"فرع":["Branch","Dal"],"تفريع":["Branching","Dallanma"],"تفرعات":["Branches","Dallar"],"التفرعات":["Branches","Dallar"],"التفريعات":["Branches","Dallar"],"يتفرع":["Branches","Ayrılır"],"ضم":["Attach / Include","Dahil Et"],"لضمها":["to Include It","Eklemek için"],"تزويد":["Add","Ekle"],"التزويد":["Adding","Ekleme"],"ترتيب":["Order / Arrange","Sırala"],"الترتيب":["Ordering","Sıralama"],"بالترتيب":["in Order","Sırayla"],"رتب":["Arrange","Sıralayın"],"رتّب":["Arrange","Sıralayın"],"رت":["Arrange","Sıralayın"],"نقل":["Move","Taşı"],"النقل":["Move","Taşıma"],"لنقل":["to Move","Taşımak için"],"ونقل":["& Move","ve Taşı"],"لأعلى":["Up","Yukarı"],"بالأعلى":["Above","Yukarıdaki"],"أعلاه":["Above","Yukarıdaki"],"لأسفل":["Down","Aşağı"],"أسفل":["Below","Altına"],"بالأسفل":["Below","Aşağıdaki"],"أفقيا":["Horizontally","Yatay"],"وعموديا":["& Vertically","ve Dikey"],"منتصف":["Center","Orta"],"ليتوسط":["Centered in","Ortalamak için"],"تمرير":["Scroll","Kaydırma"],"التمرير":["Scrolling","Kaydırma"],"والتظليل":["& Highlight","ve Vurgulama"],"تمييزها":["Highlight It","Vurgulama"],"رسم":["Drawing","Çizim"],"الرسم":["Diagram","Çizim"],"ورسمه":["& Render It","ve Çizimi"],"ورسمها":["& Draw It","ve Çiz"],"توليد":["Generate","Oluşturma"],"التوليد":["Generation","Oluşturma"],"لتوليد":["to Generate","Oluşturmak için"],"وتوليد":["& Generate","ve Oluştur"],"توليده":["Generated","Oluşturulmuş"],"ديناميكيا":["Dynamically","Dinamik Olarak"],"التفاعلي":["Interactive","Etkileşimli"],"إظهار":["Show","Göster"],"إظهاره":["Display","Göstermek"],"تظهر":["Appears","Görünür"],"لتظهر":["to Appear","Görünmesi için"],"معروض":["Displayed","Görünen"],"المعروض":["Displayed","Görünen"],"معروضة":["Displayed","Gösterilen"],"المعروضة":["Displayed","Gösterilen"],"إخفاء":["Hide","Gizle"],"لإخفاء":["to Hide","Gizlemek için"],"للإخفاء":["for Hiding","Gizlemek için"],"وإخفاء":["& Hide","ve Gizle"],"وإخفاؤها":["& Hide It","ve Gizlenecek"],"مخفية":["Hidden","Gizli"],"منح":["Grant","Ver"],"لمنح":["to Grant","Vermek için"],"منحها":["to Grant","Verilecek"],"نزع":["Revoke","Kaldır"],"لنزع":["to Revoke","Kaldırmak için"],"ونزع":["& Revoke","ve Kaldır"],"ترقية":["Promote","Yükselt"],"لترقية":["to Promote","Yükseltmek için"],"تحويل":["Convert","Dönüştür"],"لتحويل":["to Convert","Dönüştürmek için"],"إصدار":["Issue / Version","Oluşturma / Sürüm"],"الإصدار":["Issue","Yayın"],"لإصدار":["to Issue","Oluşturmak için"],"إنهاء":["Terminate","Sonlandırma"],"وإنهاء":["& Terminate","ve Sonlandır"],"ينهي":["Ends","Sonlandırır"],"إدارة":["Management","Yönetim"],"لإدارة":["to Manage","Yönetmek için"],"وإدارة":["& Manage","ve Yönetimi"],"تنفيذ":["Execute","Uygulama"],"التنفيذ":["Execution","İşlem"],"عملية":["Operation","İşlem"],"العملية":["Operation","İşlem"],"العمليات":["Operations","İşlemler"],"الحساسة":["Sensitive","Hassas"],"حركات":["Actions","Hareketler"],"الحركات":["Actions","Hareketler"],"أعمال":["Works","İşleri"],"العمل":["Work","Çalışma"],"تثبيت":["Install","Yükle"],"التقييم":["Assessment","Değerlendirme"],"مؤشرات":["Indicators","Göstergeler"],"صحة":["Health","Sağlık"],"سلامة":["Integrity / Safety","Bütünlük / Güvenlik"],"وسلامة":["& Integrity","ve Bütünlüğü"],"المساحة":["Space","Alan"],"والمساحة":["& Space","ve Alan"],"وحجم":["& Size","ve Boyutu"],"الحرة":["Free","Boş"],"وحدة":["Unit","Birim"],"التخزين":["Storage","Depolama"],"المضغوطة":["Compressed","Sıkıştırılmış"],"الذري":["Atomic","Atomik"],"الأداء":["Performance","Performans"],"تحسين":["Improvement / PFC","Kompanzasyon / İyileştirme"],"وتحسين":["& Optimize","ve İyileştir"],"وتسريع":["& Speed Up","ve Hızlandır"],"وسرعة":["& Speed","ve Hız"],"سريعة":["Quick","Hızlı"],"السريع":["Quick","Hızlı"],"توفير":["Save / Free","Kazanç"],"وتوفير":["& Freed","ve Kazanıldı"],"الاحتفاظ":["Keeping","Saklama"],"الحفاظ":["Preserving","Koruma"],"الإبقاء":["Keeping","Koruma"],"للإبقاء":["to Keep","Korumak için"],"بقاء":["Keeping","Kalması"],"أخذ":["Take","Alma"],"لأخذ":["to Take","Almak için"],"يأخذ":["Takes","Alır"],"وضع":["Mode","Mod"],"للوضع":["of State","Durumun"],"مستوى":["Level","Seviye"],"المستوى":["Level","Seviye"],"طبيعة":["Type / Nature","Tür"],"شكل":["Layout / Appearance","Görünüm"],"بشكل":["Properly","Şekilde"],"بوضوح":["Clearly","Açıkça"],"واضح":["Clear","Net"],"حادة":["Sharp","Keskin"],"عالي":["High","Yüksek"],"الدقة":["Resolution / Precision","Çözünürlük"],"بدقة":["Accurately","Hassasiyetle"],"بالضبط":["Exactly","Tam Olarak"],"جدا":["Very / Well","Çok / İyi"],"جيدا":["Well / Tightly","İyi / Sıkıca"],"قليلا":["Shortly","Biraz"],"بكثير":["Much","Çok Daha"],"طويل":["Long","Uzun"],"طوله":["Its Length","Uzunluğu"],"كثيرة":["Too Many","Çok Fazla"],"مختلفا":["Different","Farklı"],"متعدد":["Multiple","Çoklu"],"مقسم":["Grouped","Gruplanmış"],"تجميع":["Junction / Grouping","Toplama"],"عنصر":["Item / Element","Öğe"],"عناصر":["Items","Öğeler"],"العناصر":["Items","Öğeler"],"نقطة":["Point","Nokta"],"نقاط":["Points","Nokta"],"مرحبا":["Hello","Merhaba"],"تجاهل":["Ignore","Yok Sayın"],"استخدم":["Use","Kullanın"],"استخدام":["Using","Kullanım"],"يمنع":["Prohibited","Yasaktır"],"لمنع":["to Prevent","Önlemek için"],"إلزام":["Mandatory","Zorunlu"],"الأحداث":["Events","Olaylar"],"حدث":["Occurred / Event","Oluştu / Olay"],"الإزعاج":["Noise / Spam","Gereksiz Bildirim"],"مقتصر":["Limited","Sınırlı"],"حصري":["Exclusive","Özel"],"ميزة":["Feature","Özellik"],"إمكانية":["Capability","Özellik"],"قابل":["Editable / Capable","Uygun"],"قابلة":["Capable","Uygun"],"يملك":["Has","Sahip"],"يدعم":["Supports","Destekler"],"دعم":["Support","Destek"],"رابط":["Link","Bağlantı"],"معالج":["Wizard","Sihirbaz"],"المكون":["Consisting","Oluşan"],"مكون":["Consisting","Oluşan"],"والمكونات":["& Components","ve Bileşenler"],"تركيبها":["Its Installation","Montaj Yeri"],"اقتراح":["Suggestion","Öneri"],"تحضير":["Preparing","Hazırlanıyor"],"بناء":["Build","Oluşturma"],"وبناء":["& Build","ve Oluştur"],"تحتوي":["Contains","İçerir"],"يشمل":["Includes","Kapsar"],"بكل":["with All","Tüm"],"وكل":["& All","ve Tüm"],"لأي":["for Any","Herhangi Bir"],"بأكثر":["with More","Daha Fazla"],"تقل":["Less Than","Az"],"فرق":["Difference","Fark"],"ضعف":["Weakness","Zayıflık"],"انقطاع":["Disconnection","Kopukluk"],"احتمال":["Possible","Olası"],"حلقة":["Loop","Döngü"],"دائرية":["Circular","Dairesel"],"تابع":["Subordinate","Bağlı"],"التابع":["Assigned","Bağlı"],"المكتشف":["Detected","Algılanan"],"معد":["Modified","Ayarlanmış"],"معدلة":["Modified","Düzenlenmiş"],"معدّلة":["Modified","Düzenlenmiş"],"المستمرة":["Continuous","Sürekli"],"إطلاق":["Trigger","Tetikle"],"مركز":["Center","Merkez"],"مقروء":["Read","Okundu"],"المقروء":["Read","Okunanlar"],"كمقروء":["as Read","Okundu Olarak"],"نهائي":["Permanent","Kalıcı"],"النهائي":["Permanent","Kalıcı"],"نهائيا":["Permanently","Kalıcı Olarak"],"توقيع":["Signature","İmza"],"الجهة":["Side / Entity","Taraf"],"جهة":["Side","Taraf"],"طريق":["via","Yoluyla"],"منفذ":["Port","Port"],"منافذ":["Ports","Portlar"],"المنفذين":["Both Ports","Her İki Port"],"تكرار":["Duplication","Tekrar"],"تبادل":["Exchange","Değişim"],"المصدر":["Source","Kaynak"],"مصدر":["Source","Kaynak"],"الخارجة":["Outgoing","Çıkış"],"خارجة":["Outgoing","Çıkış"],"وسلمها":["& Hand It","ve Teslim Edin"],"سلمها":["Hand It","Teslim Edin"],"التعامل":["Action","İşlem"],"قام":["Performed","Yapan"],"يقوم":["Is Performing","Yapıyor"],"لتتمكن":["to Enable","Sağlamak için"],"لتمكين":["to Enable","Etkinleştirmek için"],"وصل":["Arrived","Ulaştı"],"وصلت":["Arrived","Ulaştı"],"نبضة":["Heartbeat","Sinyal"],"نبضات":["Heartbeats","Sinyaller"],"تفاعل":["Interaction","Etkileşim"],"طالما":["as long as","sürece"],"يعتبر":["is considered","sayılır"],"العابرة":["Transient","Geçici"],"بهدوء":["Silently","Sessizce"],"القر":["Close","Yakın"],"قرب":["Bring Closer","Yaklaştırın"],"قرّب":["Bring Closer","Yaklaştırın"],"قر":["Bring Closer","Yaklaştırın"],"حدا":["Limit","Limit"],"حدة":["Separately","Ayrı"],"جزء":["Part","Bölüm"],"التابلت":["Tablet","Tablet"],"المضمونة":["Embedded","Gömülü"],"متبق":["Remaining","Kalan"],"يحمل":["Carries","Taşır"],"وكذلك":["as well as","ve ayrıca"],"دوال":["Functions","Fonksiyonlar"],"يوثق":["Documents","Belgeler"],"يوثّق":["Documents","Belgeler"],"يوث":["Documents","Belgeler"],"يحد":["Updates / Limits","Günceller"],"تُربط":["Connected","Bağlanır"],"تربط":["Connects","Bağlanır"],"وصم":["& Designed","ve Tasarlandı"],"صم":["Designed","Tasarlandı"],"وج":["Direct","Yöneltin"],"وجّه":["Point","Tutun"],"وسي":["& Will","ve"],"سي":["Will",""],"طب":["Applied","Uygulanır"],"يُطبّق":["Applied","Uygulanır"],"أإآ":["",""],"لام":["lam","lam"],"أحمد":["Ahmed","Ahmed"],"احمد":["Ahmed","Ahmed"],"محمد":["Mohamed","Muhammed"],"محمود":["Mahmoud","Mahmud"],"مصطفى":["Mostafa","Mustafa"],"مصطفي":["Mostafa","Mustafa"],"حسين":["Hussein","Hüseyin"],"حسن":["Hassan","Hasan"],"إبراهيم":["Ibrahim","İbrahim"],"ابراهيم":["Ibrahim","İbrahim"],"إسماعيل":["Ismail","İsmail"],"اسماعيل":["Ismail","İsmail"],"عبدالله":["Abdullah","Abdullah"],"عبدالرحمن":["Abdelrahman","Abdurrahman"],"عبدالعزيز":["Abdelaziz","Abdülaziz"],"عبدالحميد":["Abdelhamid","Abdülhamid"],"عمر":["Omar","Ömer"],"عمرو":["Amr","Amr"],"خالد":["Khaled","Halid"],"طارق":["Tarek","Tarık"],"ياسر":["Yasser","Yasir"],"هشام":["Hesham","Hişam"],"رامي":["Ramy","Rami"],"كريم":["Karim","Kerim"],"تامر":["Tamer","Tamer"],"أيمن":["Ayman","Eymen"],"ايمن":["Ayman","Eymen"],"شريف":["Sherif","Şerif"],"هاني":["Hany","Hani"],"وليد":["Walid","Velid"],"سعيد":["Said","Said"],"سعد":["Saad","Saad"],"جمال":["Gamal","Cemal"],"كمال":["Kamal","Kemal"],"عادل":["Adel","Adil"],"عصام":["Essam","İsam"],"علاء":["Alaa","Alaa"],"حسام":["Hossam","Hüsam"],"أسامة":["Osama","Üsame"],"اسامة":["Osama","Üsame"],"سامح":["Sameh","Sameh"],"أشرف":["Ashraf","Eşref"],"اشرف":["Ashraf","Eşref"],"مجدي":["Magdy","Mecdi"],"مدحت":["Medhat","Midhat"],"نبيل":["Nabil","Nebil"],"صلاح":["Salah","Salah"],"يوسف":["Youssef","Yusuf"],"يحيى":["Yehia","Yahya"],"زكريا":["Zakaria","Zekeriya"],"بلال":["Bilal","Bilal"],"مازن":["Mazen","Mazen"],"مروان":["Marwan","Mervan"],"زياد":["Ziad","Ziyad"],"إسلام":["Islam","İslam"],"اسلام":["Islam","İslam"],"واكد":["Waked","Waked"],"لاشين":["Lasheen","Laşin"],"درش":["Darsh","Darsh"],"كرداسة":["Kerdasa","Kerdasa"],"القاهرة":["Cairo","Kahire"],"الجيزة":["Giza","Gize"],"العاشر":["10th of Ramadan","10 Ramazan"],"مصر":["Egypt","Mısır"],"شمال":["North / Left","Kuzey / Sol"],"جنوب":["South","Güney"],"شرق":["East","Doğu"],"غرب":["West","Batı"],"يمين":["Right","Sağ"],"يسار":["Left","Sol"],"وسط":["Center / Middle","Orta"],"علوي":["Upper","Üst"],"سفلي":["Lower","Alt"],"السفلي":["Lower","Alt"],"أمامي":["Front","Ön"],"الأمامي":["Front","Ön"],"خلفي":["Rear","Arka"],"الخلفي":["Rear","Arka"],"جانبي":["Side","Yan"],"الجانبي":["Side","Yan"],"أحمر":["Red","Kırmızı"],"أصفر":["Yellow","Sarı"],"أزرق":["Blue","Mavi"],"أخضر":["Green","Yeşil"],"أسود":["Black","Siyah"],"أبيض":["White","Beyaz"],"رمادي":["Gray","Gri"],"برتقالي":["Orange","Turuncu"],"بني":["Brown","Kahverengi"],"سخونة":["Overheating","Isınma"],"ساخن":["Hot","Sıcak"],"بارد":["Cold","Soğuk"],"شرز":["Sparking / Arcing","Kıvılcım / Ark"],"شرارة":["Spark","Kıvılcım"],"دخان":["Smoke","Duman"],"احتراق":["Burn / Scorching","Yanma"],"محروق":["Burned","Yanmış"],"رائحة":["Odor / Smell","Koku"],"صوت":["Noise / Sound","Ses"],"اهتزاز":["Vibration","Titreşim"],"تلف":["Damage","Hasar"],"تالف":["Damaged","Hasarlı"],"تالفة":["Damaged","Hasarlı"],"كسر":["Breakage","Kırık"],"مكسور":["Broken","Kırık"],"مكسورة":["Broken","Kırık"],"صدأ":["Rust / Corrosion","Pas / Korozyon"],"رطوبة":["Moisture / Humidity","Nem"],"غبار":["Dust","Toz"],"أتربة":["Dust","Toz"],"نظافة":["Cleaning","Temizlik"],"استبدال":["Replacement","Değişim"],"تبديل":["Swap / Replace","Değiştirme"],"تركيب":["Installation","Montaj"],"فك":["Disassembly","Sökme"],"شد":["Tightening","Sıkma"],"ارتخاء":["Looseness","Gevşeklik"],"مرخي":["Loose","Gevşek"],"مفكوك":["Loose","Gevşek"],"كونتاكتور":["Contactor","Kontaktör"],"ريلاي":["Relay","Röle"],"تايمر":["Timer","Zaman Rölesi"],"ترانس":["Transformer","Trafo"],"عداد":["Meter","Sayaç"],"انفرتر":["Inverter / VFD","İnvertör"],"درايف":["Drive","Sürücü"],"كابستور":["Capacitor","Kondansatör"],"مكثف":["Capacitor","Kondansatör"],"مكثفات":["Capacitors","Kondansatörler"],"معامل":["Factor","Faktör"],"القدرة":["Power","Güç"],"شفاط":["Exhaust Fan","Aspiratör"],"شفاطات":["Exhaust Fans","Aspiratörler"],"سخان":["Heater","Isıtıcı"],"سخانات":["Heaters","Isıtıcılar"],"غسالة":["Washer","Yıkama Makinesi"],"مجفف":["Dryer","Kurutma Makinesi"],"مكبس":["Press","Pres"],"سير":["Conveyor Belt","Konveyör Bant"],"ونش":["Crane / Hoist","Vinç"],"أسانسير":["Elevator","Asansör"],"مصعد":["Elevator","Asansör"],"ممر":["Corridor","Koridor"],"سلم":["Stairs","Merdiven"],"مدخل":["Entrance","Giriş"],"مخرج":["Exit / Outlet","Çıkış"],"ورشة":["Workshop","Atölye"],"الورشة":["Workshop","Atölye"],"معمل":["Laboratory","Laboratuvar"],"المعمل":["Laboratory","Laboratuvar"],"عيادة":["Clinic","Revir"],"العيادة":["Clinic","Revir"],"جراج":["Garage","Garaj"],"مظلة":["Canopy","Sundurma"],"خزان":["Tank","Depo / Tank"],"طلمبة":["Pump","Pompa"],"مضخة":["Pump","Pompa"],"منخفض":["Low","Alçak / Düşük"],"مرتفع":["High","Yüksek"],"رابع":["4th","4."],"خامس":["5th","5."],"سادس":["6th","6."],"سابع":["7th","7."],"ثامن":["8th","8."],"تاسع":["9th","9."],"عاشر":["10th","10."],"بريزة":["Socket / Outlet","Priz"],"برايز":["Sockets / Outlets","Prizler"],"كشاف":["Luminaire / Floodlight","Projektör / Armatür"],"كشافات":["Luminaires / Floodlights","Armatürler"],"لمبة":["Lamp / Indicator","Lamba"],"لمبات":["Lamps / Indicators","Lambalar"],"مفتاح":["Switch","Anahtar"],"مفاتيح":["Switches","Anahtarlar"],"سكينة":["Disconnect Switch","Ayırıcı Şalter"],"قلاب":["Changeover Switch","Enversör Şalter"],"أوتوماتيكي":["Automatic","Otomatik"],"تمام":["OK / Good","Tamam"],"ممتاز":["Excellent","Mükemmel"],"جيد":["Good","İyi"],"ضعيف":["Weak","Zayıf"],"مفصول":["Disconnected / Off","Devre Dışı / Açık"],"شغال":["Running / On","Çalışıyor"],"واقف":["Stopped","Durmuş"]};

  var TASHKEEL_RE = /[\u064B-\u065F\u0670\u0640]/g;
  var ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  var ARABIC_TOKEN_SPLIT_RE = /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)/g;

  function stripTashkeel(s) {
    return String(s || "").replace(TASHKEEL_RE, "");
  }

  function normAr(s) {
    return stripTashkeel(s)
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normArLoose(s) {
    return normAr(s).replace(/ة(?=\s|$)/g, "ه");
  }

  // Build normalized fast-lookup maps
  var EXACT_MAP = Object.create(null);
  var EXACT_NORM_MAP = Object.create(null);
  var REVERSE_TO_AR = Object.create(null);

  Object.keys(EXACT_RAW).forEach(function (arKey) {
    var pair = EXACT_RAW[arKey];
    var cleanKey = stripTashkeel(arKey).replace(/\s+/g, " ").trim();
    EXACT_MAP[cleanKey] = pair;
    var nk = normAr(arKey);
    if (!EXACT_NORM_MAP[nk]) EXACT_NORM_MAP[nk] = pair;
    if (pair[0]) REVERSE_TO_AR[pair[0].toLowerCase()] = arKey;
    if (pair[1]) REVERSE_TO_AR[pair[1].toLowerCase()] = arKey;
  });

  var WORD_MAP = Object.create(null);
  var WORD_NORM_MAP = Object.create(null);
  var WORD_LOOSE_MAP = Object.create(null);

  Object.keys(WORD_RAW).forEach(function (wKey) {
    var pair = WORD_RAW[wKey];
    var cw = stripTashkeel(wKey).trim();
    WORD_MAP[cw] = pair;
    var nw = normAr(wKey);
    if (!WORD_NORM_MAP[nw]) WORD_NORM_MAP[nw] = pair;
    var lw = normArLoose(wKey);
    if (!WORD_LOOSE_MAP[lw]) WORD_LOOSE_MAP[lw] = pair;
    if (pair[0] && !REVERSE_TO_AR[pair[0].toLowerCase()]) REVERSE_TO_AR[pair[0].toLowerCase()] = wKey;
    if (pair[1] && !REVERSE_TO_AR[pair[1].toLowerCase()]) REVERSE_TO_AR[pair[1].toLowerCase()] = wKey;
  });

  // Pre-compile normalized compound phrase matchers (sorted longest-first)
  var COMPILED_PHRASES = COMPOUND_PHRASES.map(function (row) {
    var arP = row[0];
    var enP = row[1];
    var trP = row[2];
    if (enP && !REVERSE_TO_AR[enP.toLowerCase()]) REVERSE_TO_AR[enP.toLowerCase()] = arP;
    if (trP && !REVERSE_TO_AR[trP.toLowerCase()]) REVERSE_TO_AR[trP.toLowerCase()] = arP;
    // Build flexible Arabic regex allowing optional diacritics, hamza variants, alef-maqsura, teh-marbuta, and spaces
    var pat = stripTashkeel(arP)
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      .replace(/[أإآٱا]/g, "[أإآٱا]")
      .replace(/[يى]/g, "[يى]")
      .replace(/[ةه]/g, "[ةه]")
      .replace(/،/g, "[،,]?")
      .replace(/\s+/g, "\\s+");
    // Boundary: must not start or end mid-Arabic-word
    var re = new RegExp("(?<![\\u0600-\\u06FF])" + pat + "(?![\\u0600-\\u06FF])", "g");
    return { re: re, en: enP, tr: trP };
  });

  // Sync window.JADE_I18N keys for seamless setLang() integration
  function enrichBaseI18n() {
    if (!window.JADE_I18N) window.JADE_I18N = { ar: { dir: "rtl" }, en: { dir: "ltr" }, tr: { dir: "ltr" } };
    var ar = window.JADE_I18N.ar || (window.JADE_I18N.ar = { dir: "rtl" });
    var en = window.JADE_I18N.en || (window.JADE_I18N.en = { dir: "ltr" });
    var tr = window.JADE_I18N.tr || (window.JADE_I18N.tr = { dir: "ltr" });
    ar.dir = "rtl"; en.dir = "ltr"; tr.dir = "ltr";

    var extraKeys = {
      hub_t1_title: ["البيانات الفنية والفحص", "Technical Data & Inspection", "Teknik Veriler ve Kontrol"],
      hub_t1_sub: ["المواصفات الفنية وسجل الفحص الشهري (6 نقاط)", "Technical specs & 6-point monthly inspection log", "Teknik özellikler ve 6 noktalı aylık kontrol kaydı"],
      hub_t2_title: ["التغذية والربط", "Feeding & Connection", "Besleme ve Bağlantı"],
      hub_t2_sub: ["مسار التغذية من الحمل للمحول وبئر الأرضي والصور", "Load-to-transformer feeding path, earthing pit & photos", "Yükten trafoya besleme hattı, topraklama ve fotoğraflar"],
      hub_t3_title: ["القواطع الخاصة باللوحة", "Panel Circuit Breakers", "Pano Şalterleri"],
      hub_t3_sub: ["القواطع الفرعية والدوائر المغذاة والكابلات", "Branch circuit breakers, fed circuits & cables", "Tali şalterler, beslenen devreler ve kablolar"],
      hub_t4_title: ["الصيانة والإنذار والصور والتقارير", "Maintenance, Alarms, Photos & Reports", "Bakım, Alarm, Fotoğraf ve Raporlar"],
      hub_t4_sub: ["السجلات ومواصفات الإنذار ونسخ التقرير الشامل", "Logs, alarm thresholds & full panel report copy", "Kayıtlar, alarm limitleri ve tam pano raporu"],
      nav_home: ["الرئيسية", "Home", "Ana Sayfa"],
      nav_qr: ["مسح QR", "Scan QR", "QR Tara"],
      nav_panels: ["قائمة اللوحات", "Panels List", "Pano Listesi"],
      nav_settings: ["الإعدادات", "Settings", "Ayarlar"],
      tr_rooms_title: ["غرف المحولات (1 - 6)", "Transformer Rooms (1 - 6)", "Trafo Odaları (1 - 6)"],
      synced: ["متزامن", "Synced", "Senkronize"],
      edit_card_short: ["تعديل البطاقة", "Edit Card", "Kartı Düzenle"],
      back_lbl: ["رجوع", "Back", "Geri"],
      back_to_hub: ["رجوع", "Back", "Geri"],
      close_btn: ["إغلاق", "Close", "Kapat"],
      save_btn: ["حفظ", "Save", "Kaydet"],
      logout_btn: ["تسجيل الخروج", "Sign Out", "Çıkış Yap"]
    };
    Object.keys(extraKeys).forEach(function (k) {
      var v = extraKeys[k];
      if (!ar[k]) ar[k] = v[0];
      en[k] = v[1];
      tr[k] = v[2];
    });
  }
  enrichBaseI18n();

  // Eastern Arabic / Persian digits & punctuation normalizer for EN/TR
  var DIGIT_MAP = {
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
    "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
    "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
    "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9"
  };

  function convertArabicDigitsAndPunct(s) {
    return String(s || "")
      .replace(/[٠-٩۰-۹]/g, function (d) { return DIGIT_MAP[d] || d; })
      .replace(/،/g, ",")
      .replace(/؛/g, ";")
      .replace(/؟/g, "?")
      .replace(/٪/g, "%")
      .replace(/«/g, '"')
      .replace(/»/g, '"');
  }

  // Tier 4: Complete Letter-by-Letter Phonetic Transliteration Fallback (EN & TR)
  var CHAR_MAP_EN = {
    "ا": "a", "أ": "A", "إ": "I", "آ": "A", "ٱ": "a", "ء": "'", "ؤ": "o", "ئ": "e",
    "ب": "b", "پ": "p", "ت": "t", "ث": "th", "ج": "g", "چ": "ch", "ح": "h", "خ": "kh",
    "د": "d", "ذ": "dh", "ر": "r", "ز": "z", "ژ": "zh", "س": "s", "ش": "sh", "ص": "s",
    "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ڤ": "v", "ق": "q",
    "ك": "k", "ک": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ه": "h", "ة": "a",
    "و": "w", "ي": "y", "ى": "a", "ی": "y", "لا": "la"
  };
  var CHAR_MAP_TR = {
    "ا": "a", "أ": "A", "إ": "İ", "آ": "A", "ٱ": "a", "ء": "'", "ؤ": "u", "ئ": "i",
    "ب": "b", "پ": "p", "ت": "t", "ث": "s", "ج": "c", "چ": "ç", "ح": "h", "خ": "h",
    "د": "d", "ذ": "z", "ر": "r", "ز": "z", "ژ": "j", "س": "s", "ش": "ş", "ص": "s",
    "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "ğ", "ف": "f", "ڤ": "v", "ق": "k",
    "ك": "k", "ک": "k", "گ": "g", "ل": "l", "م": "m", "ن": "n", "ه": "h", "ة": "e",
    "و": "v", "ي": "y", "ى": "a", "ی": "y", "لا": "la"
  };

  function transliterateArabicWord(word, langIdx) {
    var clean = stripTashkeel(word);
    if (!clean) return "";
    var cmap = langIdx === 1 ? CHAR_MAP_TR : CHAR_MAP_EN;
    // Single Arabic letter (e.g. avatar initial "أ" -> "A", "م" -> "M")
    if (clean.length === 1) {
      var single = cmap[clean];
      if (single) return single.charAt(0).toUpperCase() + single.slice(1);
    }
    // Strip leading "ال" -> "El-" for unknown proper nouns
    var prefix = "";
    if (clean.length >= 4 && (clean.slice(0, 2) === "ال")) {
      prefix = "El-";
      clean = clean.slice(2);
    }
    var out = "";
    for (var i = 0; i < clean.length; i++) {
      var ch = clean.charAt(i);
      if (cmap[ch] !== undefined) {
        out += cmap[ch];
      } else if (DIGIT_MAP[ch] !== undefined) {
        out += DIGIT_MAP[ch];
      } else if (!ARABIC_CHAR_RE.test(ch)) {
        out += ch;
      }
    }
    if (!out) return prefix ? "El" : "";
    return prefix + out.charAt(0).toUpperCase() + out.slice(1);
  }

  // Tier 3: Word Lookup + Arabic Morphological Stemmer (Proclitics + Suffixes)
  var PROCLITICS = [
    ["وال", "& ", "ve "],
    ["بال", "with ", "ile "],
    ["لل", "for ", "için "],
    ["كال", "like ", "gibi "],
    ["فال", "then ", "ise "],
    ["ال", "", ""],
    ["و", "& ", "ve "],
    ["ب", "with ", "ile "],
    ["ل", "for ", "için "],
    ["ف", "", ""],
    ["ك", "as ", "gibi "]
  ];

  var SUFFIXES = [
    ["ات", "s", "lar"],
    ["ين", "s", "ler"],
    ["ون", "s", "lar"],
    ["ان", " (2)", " (2)"],
    ["ها", "", ""],
    ["هم", "", ""],
    ["كم", "", ""],
    ["نا", "", ""],
    ["ية", "", ""],
    ["يه", "", ""],
    ["ة", "", ""],
    ["ه", "", ""],
    ["ي", "", ""]
  ];

  function lookupWordDirect(w) {
    var cw = stripTashkeel(w);
    if (WORD_MAP[cw]) return WORD_MAP[cw];
    var nw = normAr(cw);
    if (WORD_NORM_MAP[nw]) return WORD_NORM_MAP[nw];
    var lw = normArLoose(cw);
    if (WORD_LOOSE_MAP[lw]) return WORD_LOOSE_MAP[lw];
    return null;
  }

  function translateSingleArabicWord(token, langIdx) {
    var hit = lookupWordDirect(token);
    if (hit) return hit[langIdx];

    var nw = normAr(token);
    // Try proclitics + stem (+ optional suffixes)
    for (var p = 0; p < PROCLITICS.length; p++) {
      var pref = PROCLITICS[p][0];
      if (nw.length - pref.length >= 2 && nw.slice(0, pref.length) === pref) {
        var stem = nw.slice(pref.length);
        var pLabel = PROCLITICS[p][langIdx + 1];
        var stemHit = lookupWordDirect(stem) || (pref === "لل" ? lookupWordDirect("ا" + stem) : null);
        if (stemHit) {
          return (pLabel + stemHit[langIdx]).trim();
        }
        for (var s = 0; s < SUFFIXES.length; s++) {
          var suf = SUFFIXES[s][0];
          if (stem.length - suf.length >= 2 && stem.slice(-suf.length) === suf) {
            var base = stem.slice(0, -suf.length);
            var bHit = lookupWordDirect(base) || lookupWordDirect(base + "ة") || lookupWordDirect("ال" + base);
            if (bHit) {
              return (pLabel + bHit[langIdx]).trim();
            }
          }
        }
      }
    }

    // Try suffixes directly without proclitic
    for (var s2 = 0; s2 < SUFFIXES.length; s2++) {
      var suf2 = SUFFIXES[s2][0];
      if (nw.length - suf2.length >= 2 && nw.slice(-suf2.length) === suf2) {
        var base2 = nw.slice(0, -suf2.length);
        var bHit2 = lookupWordDirect(base2) || lookupWordDirect(base2 + "ة") || lookupWordDirect("ال" + base2);
        if (bHit2) {
          return bHit2[langIdx];
        }
      }
    }

    // Tier 4 fallback: phonetic transliteration (guarantees 0 untranslated Arabic chars!)
    return transliterateArabicWord(token, langIdx);
  }

  // Tier 1B: Parameterized Regex Templates for Dynamic UI & Report Lines
  var REGEX_TEMPLATES = [
    // Card 2 dynamic photo headers & step titles (from 249253.jpg!)
    {
      re: /^((?:📷\s*)?)صور لوحة الحمل من الخارج\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Yük Panosu Dış Fotoğrafları (" + m[2] + ")" : "Load Panel Exterior Photos (" + m[2] + ")"); }
    },
    {
      re: /^((?:📷\s*)?)صور لوحة الحمل من الداخل\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Yük Panosu İç Fotoğrafları (" + m[2] + ")" : "Load Panel Interior Photos (" + m[2] + ")"); }
    },
    {
      re: /^((?:📷\s*)?)صور الخارج\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Dış Fotoğraflar (" + m[2] + ")" : "Exterior Photos (" + m[2] + ")"); }
    },
    {
      re: /^((?:📷\s*)?)صور الداخل\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "İç Fotoğraflar (" + m[2] + ")" : "Interior Photos (" + m[2] + ")"); }
    },
    {
      re: /^((?:📸\s*)?)صورة الخطوة\s*#(\d+)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Adım Fotoğrafı #" + m[2] : "Step Photo #" + m[2]); }
    },
    {
      re: /^((?:📸\s*)?)صور الربط والتغذية لهذه الخطوة\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Bu Adımın Bağlantı ve Besleme Fotoğrafları (" + m[2] + ")" : "Connection & Feeding Photos for This Step (" + m[2] + ")"); }
    },
    {
      re: /^((?:🔌\s*)?)ثانياً:\s*صور ومسار التغذية\s*[—\-]\s*(.+)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "İkinci: Besleme Hattı ve Fotoğrafları — " : "Second: Feeding Path & Photos — ") + tr(m[2]); }
    },
    {
      re: /^غرفة المحول والمحول الرئيسي رقم\s*(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Trafo Odası ve Ana Trafo No. " + m[1] : "Transformer Room & Main Transformer No. " + m[1]; }
    },
    {
      re: /^غرفة محول\s*(\d+)\s*\(TR\s*(\d+)\)$/i,
      fn: function (m, tr, l) { return l === 1 ? "Trafo Odası " + m[1] + " (TR " + m[2] + ")" : "Transformer Room " + m[1] + " (TR " + m[2] + ")"; }
    },
    {
      re: /^غرفة محول\s*(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Trafo Odası " + m[1] : "Transformer Room " + m[1]; }
    },
    {
      re: /^محول\s*(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Trafo " + m[1] : "Transformer " + m[1]; }
    },
    {
      re: /^عمومي محول\s*(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Trafo " + m[1] + " Ana Panosu" : "Main Panel TR-" + m[1]; }
    },
    {
      re: /^المسار رقم\s*(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Hat No. " + m[1] : "Path #" + m[1]; }
    },
    {
      re: /^الخطوة\s*(\d+):\s*(.+)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Adım " + m[1] + ": " : "Step " + m[1] + ": ") + tr(m[2]); }
    },
    {
      re: /^صور الخطوة\s*(\d+):\s*(.+)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Adım " + m[1] + " Fotoğrafları: " : "Step " + m[1] + " Photos: ") + tr(m[2]); }
    },
    {
      re: /^صورة بئر الأرضي\s*#(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Topraklama Kuyusu Fotoğrafı #" + m[1] : "Earthing Pit Photo #" + m[1]; }
    },
    {
      re: /^((?:⚡\s*)?)بيانات بئر الأرضي(?:\s*\(([^)]+)\))?$/,
      fn: function (m, tr, l) {
        var p = (m[1] || "") + (l === 1 ? "Topraklama Kuyusu Verileri" : "Earthing Pit Data");
        return m[2] ? p + " (" + tr(m[2]) + ")" : p;
      }
    },

    // Card 1, Card 3 & Card 4 Dynamic Counts & Logs
    {
      re: /^((?:⚡\s*)?)البيانات الفنية الأساسية\s*\(([^)]+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Temel Teknik Veriler (" + m[2] + ")" : "Basic Technical Specifications (" + m[2] + ")"); }
    },
    {
      re: /^((?:▣\s*)?)إدارة القواطع والدوائر\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Şalter ve Devre Yönetimi (" + m[2] + ")" : "Breakers & Circuits Management (" + m[2] + ")"); }
    },
    {
      re: /^(\d+)\s*فحص مسجل$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Kayıtlı Kontrol" : m[1] + " Recorded Inspection(s)"; }
    },
    {
      re: /^(\d+)\s*سجل$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Kayıt" : m[1] + " Record(s)"; }
    },
    {
      re: /^(\d+)\s*لوحة$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Pano" : m[1] + " Panel(s)"; }
    },
    {
      re: /^•\s*(\d+)\s*لوحات$/,
      fn: function (m, tr, l) { return l === 1 ? "• " + m[1] + " Pano" : "• " + m[1] + " Panels"; }
    },
    {
      re: /^(\d+)\s*لوحات$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Pano" : m[1] + " Panels"; }
    },
    {
      re: /^(\d+)\s*صور$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Fotoğraf" : m[1] + " Photos"; }
    },
    {
      re: /^(\d+)\s*قاطع مسجل$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Kayıtlı Şalter" : m[1] + " Recorded Breaker(s)"; }
    },
    {
      re: /^تفاصيل بنود الفحص المسجلة\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return l === 1 ? "Kayıtlı Kontrol Kalemleri (" + m[1] + ")" : "Recorded Inspection Items (" + m[1] + ")"; }
    },
    {
      re: /^((?:📷\s*)?)مرفق\s*\((\d+)\)\s*صور قياس\s*[—\-]\s*(.+)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "(" + m[2] + ") Ölçüm Fotoğrafı Ekli — " : "(" + m[2] + ") Meter Photos Attached — ") + tr(m[3]);
      }
    },
    {
      re: /^((?:📅\s*)?)فحص شهر\s+([\u0600-\u06FF]+)\s+(\d{4})$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? tr(m[2]) + " " + m[3] + " Kontrolü" : tr(m[2]) + " " + m[3] + " Inspection");
      }
    },
    {
      re: /^صورة \/ مخطط\s*#(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Fotoğraf / Şema #" + m[1] : "Photo / Diagram #" + m[1]; }
    },
    {
      re: /^ملاحظة فنية\s*#(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Teknik Not #" + m[1] : "Technical Note #" + m[1]; }
    },
    {
      re: /^بلاغ عطل\s*#(\d+)\s*\(([^)]+)\)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Arıza Bildirimi #" + m[1] : "Fault Report #" + m[1]) + " (" + tr(m[2]) + ")"; }
    },
    {
      re: /^صيانة\s*#(\d+)\s*\(([^)]+)\)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Bakım #" + m[1] : "Maintenance #" + m[1]) + " (" + tr(m[2]) + ")"; }
    },
    {
      re: /^((?:🔧\s*)?)سجل الصيانة المسجلة سابقاً\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Önceki Bakım Kayıtları (" + m[2] + ")" : "Previously Recorded Maintenance Log (" + m[2] + ")"); }
    },
    {
      re: /^الحالة:\s*(.+)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Durum: " : "Status: ") + tr(m[1]); }
    },
    {
      re: /^((?:✎\s*)?)آخر تعديل:\s*(.+)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Son Düzenleme: " : "Last Modified: ") + tr(m[2]); }
    },

    // Card 4: Auto-Calibration & Alarm Thresholds (v87 / v104)
    {
      re: /^((?:🎯\s*)?)مواصفات وحدود الفحص والإنذار الخاصة باللوحة\s*\(([^)]+)\)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "Panoya Özel Kontrol ve Alarm Limitleri (" + m[2] + ")" : "Panel Inspection & Alarm Thresholds (" + m[2] + ")");
      }
    },
    {
      re: /^((?:🌡️\s*)?)1\.\s*حدود درجة حرارة القاطع\s*\(([^)]+)\)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "1. Şalter Sıcaklık Limitleri (" + tr(m[2]) + ")" : "1. Breaker Temperature Limits (" + tr(m[2]) + ")");
      }
    },
    {
      re: /^((?:⚡\s*)?)2\.\s*حدود الأمبير لكل فاز على حدة\s*\(L1 \/ L2 \/ L3\)\s*حسب القاطع\s*\(([^)]+)\)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "2. Şaltere Göre Faz Başına Akım Limitleri (L1 / L2 / L3) (" + m[2] + ")" : "2. Per-Phase Current Limits (L1 / L2 / L3) by Breaker (" + m[2] + ")");
      }
    },
    {
      re: /^تلقائي للقاطع:\s*آمن\s*([0-9.]+)\s*A\s*\|\s*إنذار\s*([0-9.]+)\s*A$/i,
      fn: function (m, tr, l) {
        return l === 1
          ? "Şalter Otomatik: Güvenli " + m[1] + "A | Alarm " + m[2] + "A"
          : "Breaker Auto: Safe " + m[1] + "A | Alarm " + m[2] + "A";
      }
    },
    {
      re: /^تلقائي للقاطع:\s*(.+)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Şalter Otomatik: " : "Breaker Auto: ") + tr(m[1]); }
    },
    {
      re: /^تلقائي:\s*(.+)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Otomatik: " : "Auto: ") + tr(m[1]); }
    },
    {
      re: /^((?:⚡\s*)?)ملء القيم التلقائية حسب القاطع\s*\((.+)\)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "Şaltere Göre Otomatik Değerleri Doldur (" : "Auto-Fill Values by Breaker (") + tr(m[2]) + ")";
      }
    },

    // RBAC, Accounts & Permissions Dynamic Counters (249200.jpg & 249202.jpg!)
    {
      re: /^((?:🛡️\s*)?)الصلاحيات المفعّ?لة\s*\((\d+)\s*من\s*(\d+)\)(:?)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "Etkin Yetkiler (" + m[2] + " / " + m[3] + ")" : "Enabled Permissions (" + m[2] + " of " + m[3] + ")") + (m[4] || "");
      }
    },
    {
      re: /^(\d+)\s*من\s*(\d+)\s*صلاحيات$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " / " + m[2] + " Yetki" : m[1] + " of " + m[2] + " Permissions"; }
    },
    {
      re: /^(\d+)\s*\/\s*(\d+)\s*مفعّ?لة$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " / " + m[2] + " Etkin" : m[1] + " / " + m[2] + " Enabled"; }
    },
    {
      re: /^مشرف ميداني\s*\((\d+)\s*من\s*(\d+)\)$/,
      fn: function (m, tr, l) { return l === 1 ? "Saha Süpervizörü (" + m[1] + " / " + m[2] + ")" : "Field Supervisor (" + m[1] + " of " + m[2] + ")"; }
    },
    {
      re: /^فني تشغيل وصيانة\s*\((\d+)\s*من\s*(\d+)\)$/,
      fn: function (m, tr, l) { return l === 1 ? "İşletme ve Bakım Teknisyeni (" + m[1] + " / " + m[2] + ")" : "Operations & Maintenance Tech (" + m[1] + " of " + m[2] + ")"; }
    },
    {
      re: /^((?:👥\s*)?)الحسابات\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Hesaplar (" + m[2] + ")" : "Accounts (" + m[2] + ")"); }
    },
    {
      re: /^((?:🔧\s*)?)الفنيون(:?)\s*\(?(\d+)\)?$/,
      fn: function (m, tr, l) {
        var sep = m[2] ? ": " + m[3] : " (" + m[3] + ")";
        return (m[1] || "") + (l === 1 ? "Teknisyenler" : "Technicians") + sep;
      }
    },
    {
      re: /^((?:👁️\s*)?)الزوار(:?)\s*\(?(\d+)\)?$/,
      fn: function (m, tr, l) {
        var sep = m[2] ? ": " + m[3] : " (" + m[3] + ")";
        return (m[1] || "") + (l === 1 ? "Ziyaretçiler" : "Visitors") + sep;
      }
    },
    {
      re: /^((?:⏸️\s*)?)موقوف(:?)\s*(\d+)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Askıda: " : "Suspended: ") + m[3]; }
    },
    {
      re: /^((?:🛡️\s*)?)المدير\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Yönetici (" + m[2] + ")" : "Admin (" + m[2] + ")"); }
    },
    {
      re: /^الكل مقسم\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return l === 1 ? "Tümü Gruplu (" + m[1] + ")" : "All Grouped (" + m[1] + ")"; }
    },
    {
      re: /^((?:🔧\s*)?)قائمة حسابات الفنيين\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Teknisyen Hesapları Listesi (" + m[2] + ")" : "Technician Accounts List (" + m[2] + ")"); }
    },
    {
      re: /^((?:👁️\s*)?)قائمة حسابات الزوار\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Ziyaretçi Hesapları Listesi (" + m[2] + ")" : "Visitor Accounts List (" + m[2] + ")"); }
    },
    {
      re: /^((?:🛡️\s*)?)حساب مدير النظام\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Sistem Yöneticisi Hesabı (" + m[2] + ")" : "System Admin Account (" + m[2] + ")"); }
    },
    {
      re: /^(\d+)\s*فني$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Teknisyen" : m[1] + " Technician(s)"; }
    },
    {
      re: /^(\d+)\s*زائر$/,
      fn: function (m, tr, l) { return l === 1 ? m[1] + " Ziyaretçi" : m[1] + " Visitor(s)"; }
    },
    {
      re: /^((?:▣\s*)?)اللوحات النشطة\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Aktif Panolar (" + m[2] + ")" : "Active Panels (" + m[2] + ")"); }
    },
    {
      re: /^((?:📦\s*)?)الأرشيف\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Arşiv (" + m[2] + ")" : "Archive (" + m[2] + ")"); }
    },
    {
      re: /^((?:🔔\s*)?)مركز الإشعارات المهمة والإنذارات\s*\((\d+)\s*غير مقروء\)$/,
      fn: function (m, tr, l) {
        return (m[1] || "") + (l === 1 ? "Önemli Bildirimler ve Alarm Merkezi (" + m[2] + " okunmamış)" : "Important Notifications & Alarms Center (" + m[2] + " unread)");
      }
    },
    {
      re: /^الكل\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return l === 1 ? "Tümü (" + m[1] + ")" : "All (" + m[1] + ")"; }
    },
    {
      re: /^غير مقروء\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return l === 1 ? "Okunmamış (" + m[1] + ")" : "Unread (" + m[1] + ")"; }
    },
    {
      re: /^((?:🚨\s*)?)إنذارات الفحص\s*\((\d+)\)$/,
      fn: function (m, tr, l) { return (m[1] || "") + (l === 1 ? "Kontrol Alarmları (" + m[2] + ")" : "Inspection Alarms (" + m[2] + ")"); }
    },
    {
      re: /^يغذي\s*\((\d+)\)\s*لوحات مشتركة$/,
      fn: function (m, tr, l) { return l === 1 ? "(" + m[1] + ") Ortak Panoyu Besler" : "Feeds (" + m[1] + ") Shared Panels"; }
    },
    {
      re: /^فتح اللوحة\s+(.+)$/,
      fn: function (m, tr, l) { return (l === 1 ? "Panoyu Aç: " : "Open Panel ") + tr(m[1]); }
    },
    {
      re: /^فتح مخطط (?:مسار )?محول\s+(\d+)$/,
      fn: function (m, tr, l) { return l === 1 ? "Trafo " + m[1] + " Hat Şemasını Aç" : "Open TR-" + m[1] + " Path Diagram"; }
    }
  ];

  // Delimiter-preserving rich segment translator
  var SEGMENT_SPLIT_RE = /(\s*\|\s*|\s+—\s+|\s+•\s+|\s+⬅\s+|\s+←\s+|\s+→\s+|\s+\/\s+|[()\[\]]|:\s+)/g;

  function translateLineCore(line, targetLang) {
    if (!line || !ARABIC_CHAR_RE.test(line)) return line;
    var langIdx = targetLang === "tr" ? 1 : 0;

    // Preserve leading/trailing whitespace
    var leadMatch = line.match(/^\s*/);
    var trailMatch = line.match(/\s*$/);
    var lead = leadMatch ? leadMatch[0] : "";
    var trail = trailMatch ? trailMatch[0] : "";
    var core = line.slice(lead.length, line.length - trail.length);
    if (!core) return line;

    var cleanCore = stripTashkeel(core).replace(/\s+/g, " ").trim();
    // 1. Tier 1A: Exact UI string lookup
    if (EXACT_MAP[cleanCore]) {
      return lead + EXACT_MAP[cleanCore][langIdx] + trail;
    }
    var normCore = normAr(cleanCore);
    if (EXACT_NORM_MAP[normCore]) {
      return lead + EXACT_NORM_MAP[normCore][langIdx] + trail;
    }

    // Strip leading emoji/symbol prefix if present and retry exact lookup
    var symMatch = cleanCore.match(/^([^\u0600-\u06FFa-zA-Z0-9]+\s*)([\s\S]+)$/);
    if (symMatch && ARABIC_CHAR_RE.test(symMatch[2])) {
      var symPref = symMatch[1];
      var restBody = symMatch[2].trim();
      if (EXACT_MAP[restBody]) {
        return lead + symPref + EXACT_MAP[restBody][langIdx] + trail;
      }
      var nRest = normAr(restBody);
      if (EXACT_NORM_MAP[nRest]) {
        return lead + symPref + EXACT_NORM_MAP[nRest][langIdx] + trail;
      }
    }

    // Strip trailing symbol/emoji suffix (e.g. "اضغط للتكبير 🔍" or "اسم اللوحة *") and retry exact lookup
    var trailSymMatch = cleanCore.match(/^([\s\S]*[\u0600-\u06FF])(\s*[^\u0600-\u06FFa-zA-Z0-9()]+)$/);
    if (trailSymMatch) {
      var bPart = trailSymMatch[1].trim();
      var tPart = trailSymMatch[2];
      if (EXACT_MAP[bPart]) {
        return lead + EXACT_MAP[bPart][langIdx] + tPart + trail;
      }
      var nbPart = normAr(bPart);
      if (EXACT_NORM_MAP[nbPart]) {
        return lead + EXACT_NORM_MAP[nbPart][langIdx] + tPart + trail;
      }
    }

    // 2. Tier 1B: Parameterized Regex Templates
    var recurse = function (sub) { return translateRichText(sub, targetLang); };
    for (var r = 0; r < REGEX_TEMPLATES.length; r++) {
      var m = cleanCore.match(REGEX_TEMPLATES[r].re);
      if (m) {
        return lead + REGEX_TEMPLATES[r].fn(m, recurse, langIdx) + trail;
      }
    }

    // 3. Structured delimiter split ("المبني الإداري | الدور الأرضي | الدرجة التانية", "LV PANEL Q10 (لوحة فرعية)")
    var parts = core.split(SEGMENT_SPLIT_RE);
    if (parts.length > 1) {
      var rebuilt = "";
      for (var i = 0; i < parts.length; i++) {
        var seg = parts[i];
        if (!seg) continue;
        if (i % 2 === 1) {
          // Delimiter token
          rebuilt += seg;
        } else {
          rebuilt += translateAtomicChunk(seg, targetLang, langIdx);
        }
      }
      return lead + rebuilt + trail;
    }

    return lead + translateAtomicChunk(core, targetLang, langIdx) + trail;
  }

  function translateAtomicChunk(chunk, targetLang, langIdx) {
    if (!chunk || !ARABIC_CHAR_RE.test(chunk)) return chunk;

    var lMatch = chunk.match(/^\s*/);
    var tMatch = chunk.match(/\s*$/);
    var lWs = lMatch ? lMatch[0] : "";
    var tWs = tMatch ? tMatch[0] : "";
    var mid = chunk.slice(lWs.length, chunk.length - tWs.length);
    if (!mid) return chunk;

    var cMid = stripTashkeel(mid).replace(/\s+/g, " ").trim();
    if (EXACT_MAP[cMid]) return lWs + EXACT_MAP[cMid][langIdx] + tWs;
    var nMid = normAr(cMid);
    if (EXACT_NORM_MAP[nMid]) return lWs + EXACT_NORM_MAP[nMid][langIdx] + tWs;

    // Check regex templates on sub-chunk too
    var recurse = function (sub) { return translateRichText(sub, targetLang); };
    for (var r = 0; r < REGEX_TEMPLATES.length; r++) {
      var m = cMid.match(REGEX_TEMPLATES[r].re);
      if (m) return lWs + REGEX_TEMPLATES[r].fn(m, recurse, langIdx) + tWs;
    }

    // Tier 2: Replace longest multi-word compound phrases first (using protective placeholders so words don't re-mutate)
    var work = mid;
    var slots = [];
    for (var p = 0; p < COMPILED_PHRASES.length; p++) {
      if (!ARABIC_CHAR_RE.test(work)) break;
      var cp = COMPILED_PHRASES[p];
      cp.re.lastIndex = 0;
      if (cp.re.test(work)) {
        cp.re.lastIndex = 0;
        work = work.replace(cp.re, function () {
          var idx = slots.length;
          slots.push(langIdx === 1 ? cp.tr : cp.en);
          return "\uE000" + idx + "\uE001";
        });
      }
    }

    // Tier 3 & Tier 4: Translate every remaining Arabic word/letter + convert digits & punctuation
    if (ARABIC_CHAR_RE.test(work)) {
      work = convertArabicDigitsAndPunct(work);
      work = work.replace(ARABIC_TOKEN_SPLIT_RE, function (arTok) {
        return translateSingleArabicWord(arTok, langIdx);
      });
    } else {
      work = convertArabicDigitsAndPunct(work);
    }

    // Restore protected compound phrase slots
    if (slots.length > 0) {
      work = work.replace(/\uE000(\d+)\uE001/g, function (_, idxStr) {
        return slots[Number(idxStr)] || "";
      });
    }

    // Clean up double spaces around punctuation
    work = work.replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
    return lWs + work + tWs;
  }

  function translateToArabicReverse(text) {
    if (!text) return text;
    var trimmed = String(text).trim();
    if (!trimmed) return text;
    var hit = REVERSE_TO_AR[trimmed.toLowerCase()];
    if (hit) {
      var l = text.match(/^\s*/)[0];
      var t = text.match(/\s*$/)[0];
      return l + hit + t;
    }
    return text;
  }

  function translateRichText(input, targetLang) {
    if (input === null || input === undefined) return input;
    var str = String(input);
    if (!str) return str;
    var lang = (targetLang || getActiveLang()).toLowerCase();
    if (lang === "ar") {
      return ARABIC_CHAR_RE.test(str) ? str : translateToArabicReverse(str);
    }
    if (lang !== "en" && lang !== "tr") return str;
    if (!ARABIC_CHAR_RE.test(str)) return str;

    // Multi-line support (preserves exact line breaks for reports, tooltips, alerts)
    if (str.indexOf("\n") !== -1) {
      return str.split("\n").map(function (ln) {
        return translateLineCore(ln, lang);
      }).join("\n");
    }
    return translateLineCore(str, lang);
  }

  function getActiveLang() {
    try {
      if (window.__JADE_BRIDGE__ && typeof window.__JADE_BRIDGE__.getState === "function") {
        var st = window.__JADE_BRIDGE__.getState();
        if (st && (st.lang === "ar" || st.lang === "en" || st.lang === "tr")) return st.lang;
      }
    } catch (_) {}
    try {
      var ls = localStorage.getItem("jade_active_lang") || localStorage.getItem("jade_lang") || document.documentElement.lang || "ar";
      ls = String(ls).toLowerCase();
      if (ls === "en" || ls === "tr") return ls;
    } catch (_) {}
    return "ar";
  }

  // Public global API
  window.jadeTranslateText = function (text, targetLang) {
    return translateRichText(text, targetLang || getActiveLang());
  };

  window.JADE_LEXICON_V107 = {
    version: "107.0",
    translate: window.jadeTranslateText,
    getActiveLang: getActiveLang,
    exactCount: Object.keys(EXACT_MAP).length,
    phraseCount: COMPILED_PHRASES.length,
    wordCount: Object.keys(WORD_MAP).length
  };

  // ==========================================================================
  // Lossless Reversible DOM Translation Engine (WeakMap Canonical Tracking)
  // ==========================================================================
  var origTextMap = new WeakMap();
  var lastTextMap = new WeakMap();
  var origAttrMap = new WeakMap();
  var lastAttrMap = new WeakMap();
  var origValMap = new WeakMap();
  var lastValMap = new WeakMap();

  var SKIP_TAGS = {
    SCRIPT: 1,
    STYLE: 1,
    NOSCRIPT: 1,
    TEMPLATE: 1,
    CODE: 0
  };

  var TRANSLATABLE_ATTRS = ["placeholder", "title", "aria-label"];
  var _isApplyingDom = false;
  var _rafPending = false;

  function shouldSkipElement(el) {
    if (!el || el.nodeType !== 1) return false;
    if (SKIP_TAGS[el.tagName]) return true;
    if (el.hasAttribute("data-jade-no-i18n") || el.hasAttribute("data-jad-lang")) return true;
    if (el.classList && (el.classList.contains("lang-btn") || el.classList.contains("jad-hdr-lang-btn"))) return true;
    if (el.isContentEditable) return true;
    // Keep native language names inside the 3 language switcher buttons ("العربية (AR)", "English (EN)", "Türkçe (TR)")
    if (el.tagName === "BUTTON" && el.closest && el.closest("#jade-profile-lang-box-v100, #login-lang-switch, #settings-lang-switch")) {
      return true;
    }
    // Keep @username monospace badges untouched
    if (el.tagName === "CODE") {
      var ct = (el.textContent || "").trim();
      if (!ARABIC_CHAR_RE.test(ct)) return true;
    }
    return false;
  }

  function hasSkippedAncestor(node) {
    var cur = node.parentElement;
    while (cur) {
      if (shouldSkipElement(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  function processTextNode(tNode, lang) {
    if (!tNode || hasSkippedAncestor(tNode)) return;
    // Never mutate text inside editable <textarea>
    var pEl = tNode.parentElement;
    if (pEl && pEl.tagName === "TEXTAREA" && !pEl.readOnly) return;

    var cur = tNode.nodeValue;
    if (cur === null || cur === undefined) return;

    var last = lastTextMap.get(tNode);
    var canonical;
    if (last && last.text === cur) {
      if (last.lang === lang) return;
      canonical = origTextMap.has(tNode) ? origTextMap.get(tNode) : cur;
    } else {
      // External JS or HTML created/updated this text node!
      canonical = cur;
      origTextMap.set(tNode, canonical);
    }

    if (lang === "ar") {
      if (cur !== canonical) {
        tNode.nodeValue = canonical;
      }
      lastTextMap.set(tNode, { lang: "ar", text: canonical });
      return;
    }

    if (!ARABIC_CHAR_RE.test(canonical)) {
      lastTextMap.set(tNode, { lang: lang, text: cur });
      return;
    }

    var translated = translateRichText(canonical, lang);
    if (translated !== cur) {
      tNode.nodeValue = translated;
    }
    lastTextMap.set(tNode, { lang: lang, text: translated });
  }

  function processElementNode(el, lang) {
    if (!el || el.nodeType !== 1 || shouldSkipElement(el)) return;

    // 1. Translate placeholder, title, aria-label
    var oAttrs = origAttrMap.get(el);
    var lAttrs = lastAttrMap.get(el);
    for (var i = 0; i < TRANSLATABLE_ATTRS.length; i++) {
      var attr = TRANSLATABLE_ATTRS[i];
      if (!el.hasAttribute(attr)) continue;
      var curVal = el.getAttribute(attr) || "";
      if (!oAttrs) { oAttrs = Object.create(null); origAttrMap.set(el, oAttrs); }
      if (!lAttrs) { lAttrs = Object.create(null); lastAttrMap.set(el, lAttrs); }

      var lastA = lAttrs[attr];
      var canonA;
      if (lastA && lastA.text === curVal) {
        if (lastA.lang === lang) continue;
        canonA = oAttrs[attr] !== undefined ? oAttrs[attr] : curVal;
      } else {
        canonA = curVal;
        oAttrs[attr] = canonA;
      }

      if (lang === "ar") {
        if (curVal !== canonA) el.setAttribute(attr, canonA);
        lAttrs[attr] = { lang: "ar", text: canonA };
      } else if (ARABIC_CHAR_RE.test(canonA)) {
        var trA = translateRichText(canonA, lang);
        if (trA !== curVal) el.setAttribute(attr, trA);
        lAttrs[attr] = { lang: lang, text: trA };
      }
    }

    // 2. Translate <input type="button|submit|reset">.value and readonly <textarea>.value (e.g. Full Panel Report!)
    var isBtnInput = el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type || "");
    var isReadonlyTa = el.tagName === "TEXTAREA" && el.readOnly;
    if (isBtnInput || isReadonlyTa) {
      var curV = el.value || "";
      var lastV = lastValMap.get(el);
      var canonV;
      if (lastV && lastV.text === curV) {
        if (lastV.lang === lang) return;
        canonV = origValMap.has(el) ? origValMap.get(el) : curV;
      } else {
        canonV = curV;
        origValMap.set(el, canonV);
      }
      if (lang === "ar") {
        if (curV !== canonV) el.value = canonV;
        lastValMap.set(el, { lang: "ar", text: canonV });
      } else if (ARABIC_CHAR_RE.test(canonV)) {
        var trV = translateRichText(canonV, lang);
        if (trV !== curV) el.value = trV;
        lastValMap.set(el, { lang: lang, text: trV });
      }
    }
  }

  function syncDocumentDirection(lang) {
    var html = document.documentElement;
    if (!html) return;
    var wantDir = lang === "ar" ? "rtl" : "ltr";
    if (html.getAttribute("lang") !== lang) html.setAttribute("lang", lang);
    if (html.getAttribute("dir") !== wantDir) html.setAttribute("dir", wantDir);
  }

  function ensureLtrAlignmentStylesV107() {
    if (typeof document === "undefined" || document.getElementById("jade-i18n-ltr-css-v107")) return;
    var st = document.createElement("style");
    st.id = "jade-i18n-ltr-css-v107";
    st.textContent = [
      'html[dir="ltr"] body,',
      'html[dir="ltr"] .card,',
      'html[dir="ltr"] .jw-card,',
      'html[dir="ltr"] .jw-shell,',
      'html[dir="ltr"] .jc-overlay,',
      'html[dir="ltr"] .jc-log-sec-v94,',
      'html[dir="ltr"] .jc-c4-tabs-v94,',
      'html[dir="ltr"] .jml-subtabs-bar,',
      'html[dir="ltr"] .jep86-overlay,',
      'html[dir="ltr"] .jep86-sheet,',
      'html[dir="ltr"] #jade-panel-specs-mount-v87,',
      'html[dir="ltr"] #jade-ops-notif-card-v87,',
      'html[dir="ltr"] #jade-ops-notif-modal-v87,',
      'html[dir="ltr"] #jade-admin-hub-shell,',
      'html[dir="ltr"] #jade-my-rbac-summary,',
      'html[dir="ltr"] #jade-my-profile-card,',
      'html[dir="ltr"] #jc-full-panel-report-ta-v97,',
      'html[dir="ltr"] #view-panel-detail [style*="direction:rtl"]:not([dir="rtl"]),',
      'html[dir="ltr"] #view-panel-detail [style*="direction: rtl"]:not([dir="rtl"]),',
      'html[dir="ltr"] #tab-settings [style*="direction:rtl"]:not([dir="rtl"]),',
      'html[dir="ltr"] #tab-settings [style*="direction: rtl"]:not([dir="rtl"]),',
      'html[dir="ltr"] #tab-panels [style*="direction:rtl"]:not([dir="rtl"]),',
      'html[dir="ltr"] #tab-panels [style*="direction: rtl"]:not([dir="rtl"]) {',
      '  direction: ltr !important;',
      '}',
      'html[dir="ltr"] input[dir="rtl"] {',
      '  direction: rtl !important;',
      '  text-align: right !important;',
      '}'
    ].join("\n");
    (document.head || document.documentElement).appendChild(st);
  }

  function translateSubtree(root, lang) {
    if (!root || _isApplyingDom) return;
    var activeLang = lang || getActiveLang();
    _isApplyingDom = true;
    try {
      syncDocumentDirection(activeLang);
      if (root.nodeType === 3) {
        processTextNode(root, activeLang);
        return;
      }
      if (root.nodeType === 1) {
        if (shouldSkipElement(root)) return;
        processElementNode(root, activeLang);
      }
      if (typeof document !== "undefined" && document.createTreeWalker) {
        var tw = document.createTreeWalker(root, 5 /* SHOW_ELEMENT | SHOW_TEXT */, null, false);
        var n = tw.nextNode();
        while (n) {
          if (n.nodeType === 3) {
            processTextNode(n, activeLang);
          } else if (n.nodeType === 1) {
            processElementNode(n, activeLang);
          }
          n = tw.nextNode();
        }
      }
    } finally {
      _isApplyingDom = false;
    }
  }

  window.jadeApplyFullDomTranslationV107 = function (forcedLang) {
    if (typeof document === "undefined" || !document.body) return;
    ensureLtrAlignmentStylesV107();
    translateSubtree(document.body, forcedLang || getActiveLang());
  };

  function scheduleFullDomPass() {
    if (_rafPending) return;
    _rafPending = true;
    var run = function () {
      _rafPending = false;
      window.jadeApplyFullDomTranslationV107();
    };
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(run);
    } else {
      setTimeout(run, 16);
    }
  }

  // Hook global functions (setLang, jadeSwitchProfileLangV100, showToast, alert, confirm, prompt)
  function installGlobalHooks() {
    if (typeof window.setLang === "function" && !window.setLang.__jadeV107Wrapped) {
      var origSetLang = window.setLang;
      var wrappedSetLang = function (lang) {
        enrichBaseI18n();
        var res = origSetLang.apply(this, arguments);
        window.jadeApplyFullDomTranslationV107(lang);
        setTimeout(function () { window.jadeApplyFullDomTranslationV107(lang); }, 45);
        setTimeout(function () { window.jadeApplyFullDomTranslationV107(lang); }, 180);
        return res;
      };
      wrappedSetLang.__jadeV107Wrapped = true;
      window.setLang = wrappedSetLang;
    }

    if (typeof window.jadeSwitchProfileLangV100 === "function" && !window.jadeSwitchProfileLangV100.__jadeV107Wrapped) {
      var origProfLang = window.jadeSwitchProfileLangV100;
      var wrappedProfLang = function (code) {
        var res = origProfLang.apply(this, arguments);
        window.jadeApplyFullDomTranslationV107(code);
        setTimeout(function () { window.jadeApplyFullDomTranslationV107(code); }, 60);
        return res;
      };
      wrappedProfLang.__jadeV107Wrapped = true;
      window.jadeSwitchProfileLangV100 = wrappedProfLang;
    }

    if (typeof window.showToast === "function" && !window.showToast.__jadeV107Wrapped) {
      var origToast = window.showToast;
      var wrappedToast = function (msg) {
        var activeL = getActiveLang();
        var outMsg = (activeL !== "ar" && typeof msg === "string") ? translateRichText(msg, activeL) : msg;
        return origToast.call(this, outMsg);
      };
      wrappedToast.__jadeV107Wrapped = true;
      window.showToast = wrappedToast;
    }

    ["alert", "confirm", "prompt"].forEach(function (fnName) {
      if (typeof window[fnName] === "function" && !window[fnName].__jadeV107Wrapped) {
        var origDialog = window[fnName];
        var wrappedDialog = function (msg, defVal) {
          var activeL = getActiveLang();
          var outMsg = (activeL !== "ar" && typeof msg === "string") ? translateRichText(msg, activeL) : msg;
          return arguments.length > 1 ? origDialog.call(window, outMsg, defVal) : origDialog.call(window, outMsg);
        };
        wrappedDialog.__jadeV107Wrapped = true;
        window[fnName] = wrappedDialog;
      }
    });
  }

  // Also intercept navigator.clipboard.writeText so copied reports in EN/TR copy the translated report!
  function installClipboardHook() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function" && !navigator.clipboard.writeText.__jadeV107Wrapped) {
        var origWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
        var wrappedWrite = function (txt) {
          var activeL = getActiveLang();
          var outTxt = (activeL !== "ar" && typeof txt === "string" && ARABIC_CHAR_RE.test(txt))
            ? translateRichText(txt, activeL)
            : txt;
          return origWrite(outTxt);
        };
        wrappedWrite.__jadeV107Wrapped = true;
        navigator.clipboard.writeText = wrappedWrite;
      }
    } catch (_) {}
  }

  function startDomObserver() {
    if (typeof document === "undefined" || typeof MutationObserver === "undefined") return;
    if (window.__jadeLexiconObserverV107) return;
    var obs = new MutationObserver(function (mutations) {
      if (_isApplyingDom) return;
      var activeL = getActiveLang();
      for (var i = 0; i < mutations.length; i++) {
        var mut = mutations[i];
        if (mut.type === "characterData") {
          if (activeL !== "ar" || lastTextMap.has(mut.target)) {
            scheduleFullDomPass();
            return;
          }
        } else if (mut.type === "childList" && mut.addedNodes && mut.addedNodes.length > 0) {
          if (activeL !== "ar") {
            scheduleFullDomPass();
            return;
          }
        } else if (mut.type === "attributes") {
          if (activeL !== "ar" || lastAttrMap.has(mut.target)) {
            scheduleFullDomPass();
            return;
          }
        }
      }
    });
    if (document.body) {
      obs.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: TRANSLATABLE_ATTRS
      });
      window.__jadeLexiconObserverV107 = obs;
    }
  }

  function bootV107() {
    enrichBaseI18n();
    ensureLtrAlignmentStylesV107();
    installGlobalHooks();
    installClipboardHook();
    startDomObserver();
    window.jadeApplyFullDomTranslationV107();
    setTimeout(function () {
      installGlobalHooks();
      window.jadeApplyFullDomTranslationV107();
    }, 120);
    setTimeout(function () {
      installGlobalHooks();
      window.jadeApplyFullDomTranslationV107();
    }, 500);
  }

  if (typeof document !== "undefined") {
    installGlobalHooks();
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootV107);
    } else {
      bootV107();
    }
  }
})();
