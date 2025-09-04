# ระบบ Q&A Backend API

ระบบถาม-ตอบที่ครบครันที่สร้างด้วย Express.js และ PostgreSQL API นี้ช่วยให้ผู้ใช้สามารถสร้าง จัดการ และโต้ตอบกับคำถามและคำตอบ รวมถึงฟีเจอร์การโหวต

## ฟีเจอร์หลัก

- **การจัดการคำถาม**: สร้าง อ่าน แก้ไข และลบคำถาม
- **ระบบคำตอบ**: เพิ่มคำตอบให้กับคำถาม (จำกัด 300 ตัวอักษร)
- **ฟีเจอร์ค้นหา**: ค้นหาคำถามตามหัวข้อหรือหมวดหมู่
- **ระบบโหวต**: โหวตคำถามและคำตอบ (โหวตขึ้น/โหวตลง)
- **การจัดหมวดหมู่**: จัดกลุ่มคำถามตามหมวดหมู่ (ซอฟต์แวร์ อาหาร การเดินทาง วิทยาศาสตร์ ฯลฯ)
- **การเชื่อมต่อฐานข้อมูล**: PostgreSQL พร้อมการสร้างตารางอัตโนมัติ

## ความต้องการของระบบ

- Node.js (เวอร์ชัน 14 หรือสูงกว่า)
- ฐานข้อมูล PostgreSQL
- npm หรือ yarn package manager

## การติดตั้ง

1. Clone repository:
```bash
git clone <repository-url>
cd backend-skill-checkpoint-express-server
```

2. ติดตั้ง dependencies:
```bash
npm install
```

3. ตั้งค่าฐานข้อมูล PostgreSQL:
   - สร้างฐานข้อมูลชื่อ "Backend Skill Checkpoint"
   - อัปเดต connection string ใน `utils/db.mjs` หากจำเป็น

4. เริ่มต้นเซิร์ฟเวอร์:
```bash
npm start
```

เซิร์ฟเวอร์จะทำงานที่ `http://localhost:4000`

## API Endpoints

### คำถาม (Questions)

#### สร้างคำถาม
- **POST** `/questions`
- **คำอธิบาย**: สร้างคำถามใหม่
- **Body**: `{ "title": "string", "description": "string", "category": "string" }`
- **Response**: วัตถุคำถามที่สร้างขึ้นพร้อม id, title, description, category และ votes
- **Error**: 400 สำหรับข้อมูลไม่ถูกต้อง

#### ดูคำถามทั้งหมด
- **GET** `/questions`
- **คำอธิบาย**: ดึงข้อมูลคำถามทั้งหมด
- **Response**: อาร์เรย์ของวัตถุคำถามพร้อม id, title, description, category และ votes

#### ดูคำถามตาม ID
- **GET** `/questions/{questionId}`
- **คำอธิบาย**: ดึงข้อมูลคำถามเฉพาะตาม ID
- **Response**: วัตถุคำถามเดียว
- **Error**: 404 หากไม่พบคำถาม

#### แก้ไขคำถาม
- **PUT** `/questions/{questionId}`
- **คำอธิบาย**: แก้ไขหัวข้อ คำอธิบาย หรือหมวดหมู่ของคำถาม
- **Body**: `{ "title": "string", "description": "string", "category": "string" }`
- **Response**: ข้อความสำเร็จ
- **Errors**: 400 สำหรับข้อมูลไม่ถูกต้อง, 404 หากไม่พบคำถาม

#### ลบคำถาม
- **DELETE** `/questions/{questionId}`
- **คำอธิบาย**: ลบคำถาม (จะลบคำตอบที่เกี่ยวข้องทั้งหมดด้วย)
- **Response**: ข้อความสำเร็จ
- **Error**: 404 หากไม่พบคำถาม

#### ค้นหาคำถาม
- **GET** `/questions/search?title={title}&category={category}`
- **คำอธิบาย**: ค้นหาคำถามตามหัวข้อหรือหมวดหมู่ (หรือทั้งสองอย่าง)
- **Query Parameters**: 
  - `title` (ไม่บังคับ): ค้นหาในหัวข้อคำถาม
  - `category` (ไม่บังคับ): กรองตามหมวดหมู่
- **Response**: อาร์เรย์ของคำถามที่ตรงกัน
- **Error**: 400 หากไม่มีพารามิเตอร์การค้นหา

#### โหวตคำถาม
- **POST** `/questions/{questionId}/vote`
- **คำอธิบาย**: โหวตคำถาม (โหวตขึ้นหรือโหวตลง)
- **Body**: `{ "vote": 1 }` (โหวตขึ้น) หรือ `{ "vote": -1 }` (โหวตลง)
- **Response**: ข้อความสำเร็จ
- **Errors**: 400 สำหรับค่าโหวตไม่ถูกต้อง, 404 หากไม่พบคำถาม

### คำตอบ (Answers)

#### สร้างคำตอบ
- **POST** `/questions/{questionId}/answers`
- **คำอธิบาย**: สร้างคำตอบสำหรับคำถามเฉพาะ
- **Body**: `{ "content": "string" }` (สูงสุด 300 ตัวอักษร)
- **Response**: ข้อความสำเร็จ
- **Errors**: 400 สำหรับข้อมูลไม่ถูกต้อง, 404 หากไม่พบคำถาม

#### ดูคำตอบของคำถาม
- **GET** `/questions/{questionId}/answers`
- **คำอธิบาย**: ดึงข้อมูลคำตอบทั้งหมดของคำถามเฉพาะ
- **Response**: อาร์เรย์ของวัตถุคำตอบพร้อม id, content และ votes
- **Error**: 404 หากไม่พบคำถาม

#### ลบคำตอบทั้งหมดของคำถาม
- **DELETE** `/questions/{questionId}/answers`
- **คำอธิบาย**: ลบคำตอบทั้งหมดของคำถามเฉพาะ
- **Response**: ข้อความสำเร็จ
- **Error**: 404 หากไม่พบคำถาม

#### โหวตคำตอบ
- **POST** `/answers/{answerId}/vote`
- **คำอธิบาย**: โหวตคำตอบเฉพาะ
- **Body**: `{ "vote": 1 }` (โหวตขึ้น) หรือ `{ "vote": -1 }` (โหวตลง)
- **Response**: ข้อความสำเร็จ
- **Errors**: 400 สำหรับค่าโหวตไม่ถูกต้อง, 404 หากไม่พบคำตอบ

## โครงสร้างฐานข้อมูล

### ตาราง Questions
- `id` (SERIAL PRIMARY KEY)
- `title` (VARCHAR(255) NOT NULL)
- `description` (TEXT NOT NULL)
- `category` (VARCHAR(100) NOT NULL)
- `votes` (INTEGER DEFAULT 0)
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

### ตาราง Answers
- `id` (SERIAL PRIMARY KEY)
- `question_id` (INTEGER REFERENCES questions(id) ON DELETE CASCADE)
- `content` (VARCHAR(300) NOT NULL)
- `votes` (INTEGER DEFAULT 0)
- `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP)

## การจัดการข้อผิดพลาด

API จะส่งคืน HTTP status codes และข้อความข้อผิดพลาดที่เหมาะสม:

- **200 OK**: การดำเนินการสำเร็จ
- **201 Created**: สร้างทรัพยากรสำเร็จ
- **400 Bad Request**: ข้อมูลคำขอไม่ถูกต้องหรือพารามิเตอร์ไม่ถูกต้อง
- **404 Not Found**: ไม่พบทรัพยากร
- **500 Internal Server Error**: ข้อผิดพลาดของเซิร์ฟเวอร์

## ตัวอย่างการใช้งาน

### สร้างคำถาม
```bash
curl -X POST http://localhost:4000/questions \
  -H "Content-Type: application/json" \
  -d '{
    "title": "กรุงปารีสคือเมืองหลวงของประเทศอะไร?",
    "description": "คำถามภูมิศาสตร์พื้นฐานเกี่ยวกับเมืองหลวงของประเทศฝรั่งเศส",
    "category": "ภูมิศาสตร์"
  }'
```

### เพิ่มคำตอบ
```bash
curl -X POST http://localhost:4000/questions/1/answers \
  -H "Content-Type: application/json" \
  -d '{
    "content": "กรุงปารีสคือเมืองหลวงของประเทศฝรั่งเศส"
  }'
```

### ค้นหาคำถาม
```bash
curl "http://localhost:4000/questions/search?category=ภูมิศาสตร์"
```

## เทคโนโลยีที่ใช้

- **Express.js**: Web framework สำหรับ Node.js
- **PostgreSQL**: ฐานข้อมูลเชิงสัมพันธ์
- **pg**: PostgreSQL client สำหรับ Node.js
- **ES6 Modules**: ระบบโมดูล JavaScript แบบใหม่

## การพัฒนา

เซิร์ฟเวอร์ใช้ nodemon สำหรับการรีสตาร์ทอัตโนมัติระหว่างการพัฒนา ตารางฐานข้อมูลจะถูกสร้างอัตโนมัติเมื่อเซิร์ฟเวอร์เริ่มทำงาน

## ลิขสิทธิ์

โปรเจกต์นี้ได้รับอนุญาตภายใต้ ISC License
