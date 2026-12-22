<div align="center">

# 🎄 Noel Atelier — Đêm Giáng Sinh & Thiệp Chúc Mừng 3D

**Trang web đón Giáng Sinh tương tác với cây thông ánh sáng 3D, tuyết rơi tinh thể, Ông Già Noel bay vòng mang thiệp cá nhân hóa và khung ảnh Polaroid xoay 360°.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-christmas--xi--navy.vercel.app-0f766e?style=for-the-badge&logo=vercel&logoColor=white)](https://christmas-xi-navy.vercel.app/)
[![React](https://img.shields.io/badge/React-19-1e293b?style=for-the-badge&logo=react&logoColor=61dafb)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-1e293b?style=for-the-badge&logo=typescript&logoColor=3178c6)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-1e293b?style=for-the-badge&logo=vite&logoColor=fde047)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-1e293b?style=for-the-badge&logo=tailwindcss&logoColor=38bdf8)](https://tailwindcss.com/)

<br />

👉 **[Mở trải nghiệm trực tiếp ngay trên điện thoại & máy tính](https://christmas-xi-navy.vercel.app/)** 👈

</div>

---

## ✨ Tính năng nổi bật

- **🎅 Mở đầu cá nhân hóa theo mối quan hệ:** Người xem nhập tên và chọn mối quan hệ (*Bố, Mẹ, Anh, Chị, Em, Bạn bè* hoặc **Khác — tự nhập bất kỳ vai vế nào**) trong hộp thoại 3D phủ tuyết & lá thông kèm chữ thư pháp *Giáng Sinh An Lành* hiện dần từng nét.
- **🎄 Cây thông ánh sáng 3D & Hiệu ứng bầu trời đêm:** Hàng nghìn hạt ánh sáng kết thành cây thông 3D xoay mượt 360°, kết hợp dải cực quang phương Bắc, sao băng, bướm phát sáng, hộp quà 3D, tuyết rơi dày và bông tuyết tinh thể 6 cánh xoay chậm.
- **🦌 Ông Già Noel mang thiệp riêng:** Chạm cây thông lần đầu để đón Ông Già Noel cùng đàn tuần lộc bay vòng từ xa tới, mở thiệp gõ chữ với lời chúc và chữ ký tự động theo đúng vai vế (hỗ trợ phát lại và tải thiệp ảnh PNG).
- **🖼️ Treo 2–6 ảnh Polaroid lên cây thông 3D:** Sau khi xem thiệp, chạm vào cây thông lần nữa để chọn 2–6 ảnh kỷ niệm từ máy — ảnh được treo trực tiếp quanh thân cây thông với chiều sâu 3D trước/sau, xoay ngắm thoải mái và chạm từng ảnh để phóng to.
- **🎵 Nhạc nền Giáng Sinh & Đồng hồ đếm ngược:** Tự động phát nhạc Giáng Sinh mặc định (`christmas.mp3`) cùng thanh đếm ngược gọn nhẹ, tối ưu hiển thị tràn màn hình trên cả máy tính, Safari iOS và trình duyệt Zalo.

---

## 🧭 Hành trình trải nghiệm

| Bước | Tương tác | Điều kỳ diệu diễn ra |
| :---: | :--- | :--- |
| **1** | Nhập **Tên** & chọn **Bạn là ai** → bấm **OK** | Nhạc Giáng Sinh vang lên, hạt sáng tụ lại thành cây thông 3D giữa bầu trời tuyết rơi |
| **2** | **Chạm cây thông lần 1** | Ông Già Noel & đàn tuần lộc bay vòng từ xa tới mang thiệp chúc mừng cá nhân hóa |
| **3** | Đóng thiệp → **Chạm cây thông lần 2** | Chọn **2–6 ảnh từ máy** để gắn thành khung Polaroid treo quanh cây thông 3D |
| **4** | **Kéo ngang / Chạm vào ảnh** | Xoay cây thông 360° ngắm ảnh kỷ niệm, chạm vào ảnh để phóng to hoặc đổi ảnh bất kỳ lúc nào |

---

## 🛠️ Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Đồ họa & Hiệu ứng:** HTML5 Canvas 2D (3D Projection, Particle Tree, Rotating Crystal Snowflakes, Aurora Borealis, 3D Polaroid Depth Occlusion)
- **Âm thanh:** HTML5 Audio (`public/audio/christmas.mp3`) kết hợp Web Audio API Synth cho tiếng chuông tuần lộc
- **Build & Deploy:** Vite 8 + Vercel

---

## 📂 Cấu trúc dự án

```text
├── public/
│   └── audio/christmas.mp3          # Nhạc nền Giáng Sinh mặc định
├── src/
│   ├── audio/christmasSynth.ts      # Bộ phát nhạc MP3 & hiệu ứng chuông Web Audio
│   ├── components/
│   │   ├── CalligraphicHeading.tsx  # Tiêu đề thư pháp xuất hiện dần từng nét
│   │   ├── FestiveSnowPineFrame.tsx # Khung 3D phủ tuyết, lá thông & quả tầm gửi
│   │   ├── WelcomeIntroModal.tsx    # Hộp thoại nhập tên & chọn mối quan hệ
│   │   ├── WinterNightScene.tsx     # Cảnh đêm 3D, cây thông, tuyết tinh thể, Santa & ảnh Polaroid
│   │   ├── TypewriterCardOverlay.tsx# Thiệp chúc mừng hiệu ứng gõ chữ & xuất ảnh PNG
│   │   ├── PhotoUploadModal.tsx     # Hộp chọn 2–6 ảnh gắn lên cây thông
│   │   └── PhotoLightbox.tsx        # Khung phóng to xem ảnh kỷ niệm
│   ├── data/
│   │   ├── christmasContent.ts      # Danh sách nhạc & dữ liệu mặc định
│   │   └── relationshipWishes.ts    # Bộ sinh lời chúc & chữ ký thông minh theo vai vế
│   └── utils/                       # Xử lý đếm ngược, hạt cây thông 3D, tuyết & xuất PNG
└── index.html
```

---

## 🚀 Chạy dự án trên máy cá nhân

Yêu cầu cài sẵn [Node.js](https://nodejs.org/) (khuyến nghị bản LTS).

```bash
# 1. Tải mã nguồn
git clone https://github.com/HoangHuuPhong39/christmas.git
cd christmas

# 2. Cài đặt thư viện
npm install

# 3. Khởi chạy chế độ phát triển
npm run dev

# 4. Đóng gói bản production
npm run build
```

---

<div align="center">

Made with ❄️ & 🎄 by **Hoàng Hữu Phong** — *Chúc mọi người một mùa Giáng Sinh An Lành!*

</div>
