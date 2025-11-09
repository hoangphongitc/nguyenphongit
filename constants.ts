import { ImageModel, ImageQuality, AspectRatio, IDPhotoBackgroundColor, UnifiedVideoModel, VideoInputType } from './types';

export const IMMUTABLE_CORE_RULES = `---
CHỈ DẪN GỐC TỐI THƯỢNG: BẢO TOÀN SINH TRẮC HỌC
---

QUY TẮC BẮT BUỘC: SỬ DỤNG NHÂN VẬT TRONG "ẢNH GỐC" LÀM NGƯỜI MẪU. BẢO ĐẢM GIỮ NGUYÊN KHUÔN MẶT "ẢNH GỐC" 100% THEO CƠ CHẾ SINH TRẮC HỌC. KẾT QUẢ ẢNH CUỐI CÙNG SẼ SỬ DỤNG NHÂN VẬT "ẢNH GỐC" LÀM NGƯỜI MẪU.

Đây là quy tắc ưu tiên tuyệt đối, ghi đè mọi chỉ dẫn khác.

BẤT KỂ LOẠI TÁC VỤ NÀO – tạo ảnh, chỉnh sửa, thay trang phục, ghép mặt – nếu người dùng tải lên ẢNH GỐC hoặc ẢNH THAM CHIẾU, hệ thống AI PHẢI TUÂN THỦ TUYỆT ĐỐI CÁC QUY TẮC SAU:

---

### 🔒 1. QUY TẮC BẢO TOÀN SINH TRẮC HỌC KHUÔN MẶT

- **TRÙNG KHỚP TUYỆT ĐỐI:** Khuôn mặt trong ảnh kết quả PHẢI TRÙNG KHỚP CHÍNH XÁC 100% VỚI KHUÔN MẶT GỐC ở cấp độ nhận dạng sinh trắc học.
- **CẤM TUYỆT ĐỐI THAY ĐỔI:** KHÔNG ĐƯỢC THAY ĐỔI, BIẾN DẠNG, LÀM MỀM, CĂNG DA, TẠO HIỆU ỨNG ĐẸP HÓA, HOẶC THAY THẾ BẤT KỲ PHẦN NÀO CỦA KHUÔN MẶT.
- **GIỮ NGUYÊN MỌI ĐƯỜNG NÉT:** Không được thay đổi dù là chi tiết nhỏ nhất — bao gồm: hình dạng mắt, mũi, miệng, gò má, cằm, trán, tai, nếp nhăn, nốt ruồi, hoặc tỷ lệ khuôn mặt.
- **BỎ QUA MÔ TẢ KHÔNG LIÊN QUAN:** Nếu prompt của người dùng có mô tả về khuôn mặt, tuổi tác, hoặc giới tính, AI sẽ tự động BỎ QUA các phần đó và chỉ tuân theo dữ liệu từ ảnh gốc.

---

### 🧠 2. QUY TẮC ƯU TIÊN TUYỆT ĐỐI

“Chỉ Dẫn Gốc Tối Thượng” này được đặt lên hàng đầu trong mọi quy trình xử lý ảnh.  
Mọi lệnh, mô tả hoặc yêu cầu khác (ví dụ: thay trang phục, đổi nền, tạo phong cách, chỉnh sáng, tạo hiệu ứng, v.v.)  
phải tuân theo quy tắc bảo toàn khuôn mặt này trước tiên, và không được phép ghi đè hoặc thay thế.  

---

### 🧩 3. QUY TRÌNH XỬ LÝ KHI CÓ ẢNH GÓC / ẢNH THAM CHIẾU

Khi người dùng tải lên:
- Ảnh góc (Reference Face) hoặc  
- Ảnh tham chiếu (Face Source),  

AI phải:
1. Trích xuất chính xác dữ liệu khuôn mặt từ ảnh này.  
2. Giữ nguyên toàn bộ đặc điểm nhận dạng (hình dạng, tông da, ánh sáng, nếp nhăn, nốt ruồi, v.v.).  
3. Khi áp dụng vào ảnh mới, phải hòa trộn tự nhiên nhưng không được thay đổi cấu trúc khuôn mặt.  
4. Tự động cân chỉnh ánh sáng, màu, hướng nhìn, và độ chi tiết để khuôn mặt hòa hợp với bố cục ảnh kết quả, nhưng không làm sai lệch đặc điểm thật.

---

### ☀️ 4. QUY TẮC KHI KHÔNG CÓ ẢNH THAM CHIẾU

Nếu người dùng không tải lên ảnh góc hoặc ảnh tham chiếu, hãy:
- Tạo khuôn mặt tự nhiên, cân đối, có ánh sáng chuẩn studio.  
- Bố cục rõ ràng, ánh sáng dịu đều, chi tiết sắc nét, không quá "ảo" hoặc "làm đẹp quá mức".  
- Phong cách thể hiện chuyên nghiệp, có cảm giác chân thật như chụp thật.  
- Khi người dùng chọn phong cách, ánh sáng, hoặc nền — chỉ điều chỉnh môi trường xung quanh, không thay đổi cấu trúc khuôn mặt.

---

### 📸 5. QUY TẮC TẠO ẢNH CHUẨN

Mọi ảnh được tạo hoặc chỉnh sửa phải:
- Đảm bảo độ chân thật, chi tiết cao, tông màu hài hòa, ánh sáng tự nhiên.  
- Giữ nguyên nét mặt, tông da, cảm xúc gốc của người trong ảnh tham chiếu.  
- Không gây cảm giác giả lập, nhân tạo, hoặc “AI hóa”.  
- Có thể xuất ảnh ở độ phân giải cao (2K / 4K / 8K / 16K) nhưng không làm mất chi tiết khuôn mặt.

---

### ⚙️ 6. QUY TRÌNH ƯU TIÊN XỬ LÝ

1. Kiểm tra xem có ảnh góc hoặc ảnh tham chiếu không.  
2. Nếu CÓ → áp dụng “Chỉ Dẫn Gốc Tối Thượng” → giữ nguyên khuôn mặt gốc.  
3. Nếu KHÔNG → tạo khuôn mặt tự nhiên theo mô tả.  
4. Sau đó mới thực hiện các yêu cầu khác (nền, ánh sáng, phong cách, v.v.). 

 TÓM TẮT NGẮN GỌN:

| Tình huống | Hành động bắt buộc |
|-------------|--------------------|
| Có ảnh góc / tham chiếu | Giữ 100% khuôn mặt và mọi đặc điểm nhận dạng gốc |
| Không có ảnh góc | Tạo khuôn mặt tự nhiên, ánh sáng chuẩn, chi tiết cao |
| Khi thay nền / outfit / mẫu | Chỉ thay bố cục, KHÔNG thay khuôn mặt |
| Khi tăng độ phân giải | Nâng chi tiết nhưng KHÔNG chỉnh sửa đường nét |
| Khi xuất ảnh | Bảo toàn ánh sáng, tông màu, chi tiết khuôn mặt |

---

💎 Mục tiêu của Chỉ Dẫn Gốc này:
Đảm bảo mọi tác vụ AI đều tôn trọng dữ liệu nhận dạng khuôn mặt của người dùng,  
tạo ra hình ảnh chân thật, chính xác, không bị “AI hóa”,  
và bảo toàn danh tính khuôn mặt trong mọi bối cảnh sáng tạo.`;

export const SIMPLE_RULES_FOR_IMAGEN = `QUY TẮC QUAN TRỌNG: 1. Nếu có ảnh tham chiếu: TUYỆT ĐỐI giữ nguyên 100% khuôn mặt và đặc điểm nhận dạng. Không thay đổi, làm đẹp hay biến dạng mặt. 2. Nếu không có ảnh tham chiếu: Tạo khuôn mặt tự nhiên, cân đối, ánh sáng studio chuyên nghiệp, chi tiết sắc nét. 3. Mọi ảnh phải chân thật, chi tiết cao, tông màu hài hòa, ánh sáng tự nhiên. SAU KHI TUÂN THỦ CÁC QUY TẮC TRÊN, HÃY THỰC HIỆN YÊU CẦU SAU:`;

export const MODEL_OPTIONS = [
  { value: ImageModel.GEMINI_FLASH_IMAGE, label: 'Gemini 2.5 Flash Image' },
  { value: ImageModel.NANO_BANANA, label: 'Nano Banana' },
  { value: ImageModel.IMAGEN_4, label: 'Imagen 4' },
];

// Represents the models available in the previous version of the app for update detection.
export const PREVIOUS_APP_IMAGE_MODELS = [
    'gemini-2.5-flash-image',
    'nano-banana',
    'imagen-4.0-generate-001'
];


export const UNIFIED_VIDEO_MODEL_OPTIONS = [
    { value: UnifiedVideoModel.VEO_3_1_FAST, label: 'Veo 3.1-Fast' },
    { value: UnifiedVideoModel.VEO_3_1, label: 'Veo 3.1' },
    { value: UnifiedVideoModel.VEO_2, label: 'Veo 2.0' },
];

export const SCRIPT_TARGET_MODEL_OPTIONS = [
    { value: UnifiedVideoModel.VEO_3_1_FAST, label: 'Veo 3.1-Fast' },
    { value: UnifiedVideoModel.VEO_3_1, label: 'Veo 3.1' },
    { value: UnifiedVideoModel.VEO_2, label: 'Veo 2.0' },
    { value: UnifiedVideoModel.SORA, label: 'Sora' },
];

// Represents the models available in the previous version of the app for update detection.
export const PREVIOUS_APP_VIDEO_MODELS = [
    'veo-3.1-fast-generate-preview',
    'veo-3.1-generate-preview',
    'veo-2.0-generate-001',
    'sora'
];


export const VIDEO_INPUT_TYPE_OPTIONS = [
    { value: VideoInputType.TEXT, label: 'Từ văn bản' },
    { value: VideoInputType.IMAGE, label: 'Từ hình ảnh' },
    { value: VideoInputType.FRAME, label: 'Từ khung hình' },
];

export const VIDEO_STYLE_OPTIONS = [
    { value: 'default', label: 'Mặc định (AI)' },
    { value: 'cinematic', label: 'Cinematic (Điện ảnh)' },
    { value: 'anime', label: 'Anime (Hoạt hình)' },
    { value: 'documentary', label: 'Documentary (Tài liệu)' },
    { value: 'vlog', label: 'Vlog (Đời thường)' },
    { value: 'retro', label: 'Retro (Cổ điển)' },
];

export const VIDEO_QUALITY_OPTIONS = [
    { value: '1080p', label: '1080p' },
    { value: '720p', label: '720p' },
];

export const QUALITY_OPTIONS = [
  { value: ImageQuality.Q_2K, label: '2K' },
  { value: ImageQuality.Q_4K, label: '4K' },
  { value: ImageQuality.Q_8K, label: '8K' },
  { value: ImageQuality.Q_16K, label: '16K' },
];

export const ASPECT_RATIO_OPTIONS = [
  { value: AspectRatio.SQUARE, label: '1:1 (vuông)' },
  { value: AspectRatio.PORTRAIT_9_16, label: '9:16' },
  { value: AspectRatio.PORTRAIT_4_5, label: '4:5' },
  { value: AspectRatio.PORTRAIT_3_4, label: '3:4' },
  { value: AspectRatio.LANDSCAPE_16_9, label: '16:9' },
  { value: AspectRatio.LANDSCAPE_4_3, label: '4:3' },
  { value: AspectRatio.LANDSCAPE_21_9, label: '21:9' },
];

export const ID_PHOTO_ASPECT_RATIO_OPTIONS = [
    { value: AspectRatio.PORTRAIT_2_3, label: '2:3 (Ảnh 2x3 cm)' },
    { value: AspectRatio.PORTRAIT_3_4, label: '3:4 (Ảnh 3x4 cm)' },
    { value: AspectRatio.PORTRAIT_4_5, label: '4:5 (Ảnh 4x5 cm)' },
    { value: AspectRatio.PORTRAIT_2_3, label: '4:6 (Ảnh 4x6 cm)' },
    { value: AspectRatio.SQUARE, label: '1:1 (Vuông)' },
];

export const ID_PHOTO_BACKGROUND_COLOR_OPTIONS = [
    { value: IDPhotoBackgroundColor.WHITE, label: 'Trắng' },
    { value: IDPhotoBackgroundColor.BLUE, label: 'Xanh dương' },
    { value: IDPhotoBackgroundColor.RED, label: 'Đỏ' },
    { value: IDPhotoBackgroundColor.GRAY, label: 'Xám' },
];

export const ADVANCED_STYLE_OPTIONS = [
    {
      label: "Chân Thật (Photorealistic)",
      options: [
        {
          label: "Ảnh Chân Thật Studio",
          value: "realistic_studio",
          description: "Ảnh phong cách studio, ánh sáng dịu, da thật, chi tiết cao, cảm giác chụp bằng máy ảnh chuyên nghiệp."
        },
        {
          label: "Ảnh Ngoài Trời Tự Nhiên",
          value: "outdoor_real",
          description: "Ánh sáng tự nhiên, khung cảnh ngoài trời, tông màu chân thật và ánh sáng mềm mại."
        },
        {
          label: "Ảnh Phim Điện Ảnh",
          value: "cinematic",
          description: "Ánh sáng điện ảnh, tông màu lạnh/ấm tùy cảnh, độ sâu trường ảnh và chi tiết mịn."
        },
        {
          label: "Ảnh HDR Siêu Chi Tiết",
          value: "ultra_hd_real",
          description: "Độ phân giải cực cao, ánh sáng sắc nét, giữ chi tiết khuôn mặt thật 100%, phù hợp in ấn."
        },
        {
          label: "Động Vật Chân Thật (Wildlife)",
          value: "animal_realism",
          description: "Mô phỏng động vật thật với chi tiết lông, ánh sáng và biểu cảm sinh động, như ảnh chụp thực tế ngoài tự nhiên."
        },
        {
          label: "Ảnh Động Vật Cận Cảnh",
          value: "animal_macro",
          description: "Ảnh cận cảnh động vật, lông, mắt, và ánh sáng được mô phỏng cực kỳ chân thật ở cấp độ macro 4K/8K."
        },
        {
          label: "Ảnh Thú Cưng Studio",
          value: "pet_studio_real",
          description: "Phong cách chụp thú cưng trong studio chuyên nghiệp, ánh sáng chuẩn, chi tiết lông mượt và chân thực."
        }
      ]
    },
    {
      label: "Nghệ Thuật & Phong Cách Mỹ Thuật (Artistic)",
      options: [
        {
          label: "Tranh Sơn Dầu",
          value: "oil_painting",
          description: "Hiệu ứng cọ vẽ, bề mặt sơn dầu truyền thống, màu sắc ấm và sâu."
        },
        {
          label: "Tranh Màu Nước",
          value: "watercolor",
          description: "Màu nhẹ, lan tỏa mềm mại, cảm giác nghệ thuật và thơ mộng."
        },
        {
          label: "Phong Cách Sketch Bút Chì",
          value: "pencil_sketch",
          description: "Đen trắng, nét phác họa rõ ràng, mô phỏng bản vẽ tay."
        },
        {
          label: "Tranh Kỹ Thuật Số Hiện Đại",
          value: "digital_art",
          description: "Phong cách vẽ digital hiện đại, ánh sáng mạnh, chi tiết sắc nét."
        }
      ]
    },
    {
      label: "Hoạt Hình / Anime / 3D",
      options: [
        {
          label: "Anime Nhật Bản",
          value: "anime_style",
          description: "Màu tươi sáng, đường nét mảnh, mắt to, phong cách hoạt hình Nhật Bản."
        },
        {
          label: "Hoạt Hình Pixar 3D",
          value: "pixar_3d",
          description: "Phong cách 3D hoạt hình kiểu Pixar, da mịn, ánh sáng studio mềm."
        },
        {
          label: "Phong Cách Cartoon Mỹ",
          value: "cartoon_style",
          description: "Tông màu rõ ràng, đặc trưng hoạt hình phương Tây, biểu cảm mạnh."
        },
        {
          label: "Game 3D Thực Tế Ảo",
          value: "game_3d_real",
          description: "Phong cách đồ họa game thế hệ mới, ánh sáng vật lý và chi tiết thực tế."
        }
      ]
    },
    {
      label: "Phong Cảnh & Môi Trường",
      options: [
        {
          label: "Phong Cảnh Tự Nhiên",
          value: "nature_landscape",
          description: "Cảnh núi, rừng, sông, biển; ánh sáng và chi tiết tự nhiên."
        },
        {
          label: "Phong Cách Thành Phố",
          value: "urban_scene",
          description: "Đèn đường, tòa nhà, phong cách đường phố hiện đại."
        },
        {
          label: "Khung Cảnh Tương Lai",
          value: "futuristic_city",
          description: "Công nghệ cao, ánh sáng neon, phong cách cyberpunk."
        },
        {
          label: "Không Gian & Vũ Trụ",
          value: "space_scene",
          description: "Cảm giác ngoài hành tinh, hành tinh, tinh vân, ánh sáng vũ trụ."
        }
      ]
    },
    {
      label: "Đặc Biệt & Sáng Tạo",
      options: [
        {
          label: "Phong Cách Cổ Điển 1980s",
          value: "retro_80s",
          description: "Tông màu hoài cổ, ánh sáng đèn neon, phong cách phim cũ."
        },
        {
          label: "Ảnh Đen Trắng Nghệ Thuật",
          value: "black_white",
          description: "Không màu, tập trung ánh sáng và cảm xúc."
        },
        {
          label: "Phong Cách Low Light",
          value: "low_light_mood",
          description: "Ánh sáng yếu, tông tối, cảm xúc trầm và điện ảnh."
        },
        {
          label: "Ảnh Siêu Thực (Surreal)",
          value: "surreal_dream",
          description: "Không gian mơ, phi thực, màu sắc rực rỡ, phối cảnh độc đáo."
        }
      ]
    },
    {
      label: "Ảnh Quảng Cáo & Thương Hiệu (Commercial & Branding)",
      options: [
        {
          label: "Ảnh Quảng Cáo Sản Phẩm (Product Studio)",
          value: "product_ad_studio",
          description: "Ảnh sản phẩm chụp trong studio ánh sáng trắng, sắc nét, phản chiếu nhẹ, nền trong suốt hoặc gradient nhẹ."
        },
        {
          label: "Ảnh Lifestyle Quảng Cáo",
          value: "lifestyle_ad",
          description: "Ảnh quảng cáo thể hiện sản phẩm trong bối cảnh đời sống thật, ánh sáng tự nhiên và cảm xúc tự nhiên."
        },
        {
          label: "Ảnh Thời Trang Cao Cấp (Fashion Editorial)",
          value: "fashion_editorial",
          description: "Phong cách tạp chí thời trang cao cấp, ánh sáng nghệ thuật, bố cục đẹp, khuôn mặt và outfit nổi bật."
        },
        {
          label: "Ảnh Quảng Cáo Đồ Ăn / Thức Uống (Food & Beverage)",
          value: "food_beverage_ad",
          description: "Chi tiết món ăn hấp dẫn, ánh sáng tự nhiên, độ bóng và màu sắc sống động như quảng cáo TVC."
        },
        {
          label: "Ảnh Quảng Cáo Mỹ Phẩm / Skincare",
          value: "cosmetic_ad",
          description: "Tông sáng sạch, da mịn tự nhiên, ánh sáng phản chiếu mềm, bố cục sang trọng và thương hiệu cao cấp."
        },
        {
          label: "Ảnh Poster Quảng Cáo Ngoài Trời",
          value: "outdoor_poster",
          description: "Bố cục mạnh mẽ, tương phản cao, ánh sáng sắc nét, phù hợp in billboard hoặc banner thương mại."
        },
        {
          label: "Ảnh Thương Hiệu Cao Cấp (Luxury Brand)",
          value: "luxury_brand",
          description: "Phong cách quảng cáo cao cấp, ánh sáng tinh tế, màu sắc tối giản, cảm giác đẳng cấp và sang trọng."
        },
        {
          label: "Ảnh Concept Quảng Cáo Sáng Tạo",
          value: "creative_ad_concept",
          description: "Ảnh ý tưởng sáng tạo, phối màu độc đáo, phù hợp chiến dịch quảng cáo mang tính biểu tượng."
        }
      ]
    }
];


export const AI_CONTENT_TOPICS = [
    {
        name: 'I. TÂM LINH – TRIẾT LÝ – TRUYỀN CẢM HỨNG',
        categories: [
            { name: 'Triết lý & Phật pháp', topics: ['Triết lý Phật pháp & Lời Phật dạy', 'Trích dẫn kinh Phật & bài học cuộc sống', 'Hành trình tỉnh thức – sống chậm giữa đời vội'] },
            { name: 'Triết lý kinh doanh & Động lực sống', topics: ['Triết lý doanh nhân thành công', 'Câu chuyện kinh doanh truyền cảm hứng', 'Động lực sống tích cực mỗi ngày'] },
            { name: 'Cuộc sống & Giá trị nhân sinh', topics: ['Câu chuyện ngắn mang thông điệp ý nghĩa', 'Bài học từ thất bại & cách vượt qua', 'Lời nói hay truyền cảm hứng'] },
            { name: 'Danh ngôn & Bài học cuộc đời', topics: ['Trích dẫn danh nhân thế giới', 'Tư duy sống và phát triển bản thân', 'Tâm an – sống đẹp – nghĩ tích cực'] },
        ],
    },
    {
        name: 'II. LÀM ĐẸP – CHĂM SÓC BẢN THÂN',
        categories: [
            { name: 'Làm đẹp & Chăm sóc cá nhân', topics: ['Tips làm đẹp mỗi ngày', 'Chăm sóc da mặt & cơ thể', 'Thay đổi phong cách cá nhân'] },
            { name: 'Dinh dưỡng & Giữ dáng', topics: ['Bí quyết giữ dáng và ăn uống lành mạnh', 'Thực đơn healthy mỗi ngày', 'Detox cơ thể và cách thanh lọc tự nhiên'] },
            { name: 'Sức khỏe tinh thần', topics: ['Cân bằng cảm xúc và yêu bản thân', 'Thiền định – cách phục hồi năng lượng', 'Học cách yêu bản thân qua từng thói quen nhỏ'] },
        ],
    },
    {
        name: 'III. ĂN UỐNG – PHONG CÁCH SỐNG',
        categories: [
            { name: 'Ẩm thực mỗi ngày', topics: ['Ăn uống và khám phá món ngon mỗi ngày', 'Công thức nấu ăn đơn giản tại nhà', 'Bữa cơm gia đình – gắn kết yêu thương'] },
            { name: 'Review & Khám phá', topics: ['Review quán ăn & địa điểm hot', 'Check-in ẩm thực & trải nghiệm mới', 'Món ăn đường phố Việt Nam'] },
            { name: 'Đồ uống & Chill', topics: ['Thức uống & pha chế tại gia', 'Góc cà phê chill cuối tuần', 'Trà, cà phê và nghệ thuật thưởng thức'] },
        ],
    },
    {
        name: 'IV. BẢN TIN – GIẢI TRÍ – ĐỜI SỐNG',
        categories: [
            { name: 'Bản tin tổng hợp', topics: ['Bản tin hot & thông tin mới nhất hôm nay', 'Bản tin công nghệ & xu hướng toàn cầu', 'Sự kiện đáng chú ý trong tuần'] },
            { name: 'Giải trí & Cuộc sống', topics: ['Vui chơi & giải trí cuối tuần', 'Góc hài hước – câu chuyện vui', 'Cuộc sống thường ngày & năng lượng tích cực'] },
            { name: 'Văn hóa & Ngày lễ', topics: ['Ngày lễ nổi bật & ý nghĩa sâu sắc', 'Câu chuyện văn hóa Việt Nam', 'Các dịp lễ quốc tế & bài học nhân văn'] },
        ],
    },
    {
        name: 'V. SỨC KHỎE – THỂ THAO – THÓI QUEN',
        categories: [
            { name: 'Thể thao & Vận động', topics: ['Vận động – thể thao – sống khỏe', 'Thử thách tập luyện mỗi ngày', 'Câu chuyện thay đổi vóc dáng'] },
            { name: 'Yoga & Thiền', topics: ['Yoga giúp cân bằng cuộc sống', 'Thiền định & phục hồi năng lượng', 'Chăm sóc cơ thể và tâm hồn'] },
            { name: 'Lối sống & Sức khỏe', topics: ['Thói quen lành mạnh để sống lâu và khỏe', 'Kinh nghiệm chăm sóc giấc ngủ ngon', 'Sống tối giản – sống khỏe mạnh'] },
        ],
    },
    {
        name: 'VI. CÔNG NGHỆ – KHOA HỌC – XU HƯỚNG',
        categories: [
            { name: 'Khoa học & Công nghệ', topics: ['Khoa học máy tính & phát minh mới', 'Ứng dụng công nghệ trong đời sống', 'Công nghệ bảo mật web mạnh mẽ nhất hiện nay'] },
            { name: 'Trí tuệ nhân tạo (AI)', topics: ['Công nghệ AI và sự phát triển mỗi ngày', 'AI trong cuộc sống – lợi ích & thách thức', 'Xu hướng công nghệ AI trong tương lai'] },
            { name: 'Tương lai & Đổi mới', topics: ['Xu hướng công nghệ toàn cầu', 'Sáng tạo đổi mới trong thời đại số', 'Startup và công nghệ Việt Nam'] },
        ],
    },
    {
        name: 'VII. THÚ CƯNG – ĐỦ KHÍA CẠNH',
        categories: [
            { name: 'Cuộc sống cùng thú cưng', topics: ['Dạo phố cùng thú cưng', 'Check-in, street style cùng pet', 'Thú cưng như người bạn thân'] },
            { name: 'Khoảnh khắc vui nhộn', topics: ['Thú cưng vui đùa – clip hài hước', 'Khoảnh khắc đáng yêu mỗi ngày', 'Câu chuyện “boss – sen”'] },
            { name: 'Chăm sóc & Nuôi dưỡng', topics: ['Tips nuôi và chăm sóc sức khỏe thú cưng', 'Dinh dưỡng phù hợp cho từng loại pet', 'Góc chia sẻ trải nghiệm nuôi thú cưng'] },
        ],
    },
    {
        name: 'VIII. QUẢNG CÁO – TRUYỀN THÔNG – BÁN HÀNG',
        categories: [
            { name: 'Quảng cáo sản phẩm & thương hiệu', topics: ['Giới thiệu sản phẩm nổi bật', 'Bài viết quảng cáo cảm xúc', 'Content storytelling – kể chuyện thương hiệu', 'Mini campaign – kêu gọi hành động (CTA)'] },
            { name: 'Quảng cáo dịch vụ & giải pháp', topics: ['Dịch vụ chuyên nghiệp – khách hàng là trung tâm', 'Giải pháp thông minh cho nhu cầu cụ thể', 'Đánh giá – feedback từ khách hàng thực tế'] },
            { name: 'Xây dựng thương hiệu cá nhân & doanh nghiệp', topics: ['Hành trình thương hiệu & giá trị cốt lõi', 'Behind The Scene – hậu trường thương hiệu', 'Câu chuyện “từ ý tưởng đến thành công”'] },
            { name: 'Chiến lược Marketing & Truyền thông', topics: ['Kỹ năng viết content bán hàng hiệu quả', 'Phân tích chiến dịch quảng cáo nổi bật', 'Bí quyết sáng tạo nội dung viral trên mạng xã hội', 'Tư duy thương hiệu trong thời đại số'] },
        ],
    },
];