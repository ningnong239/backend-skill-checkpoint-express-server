// โค้ดนี้เป็น Express.js REST API สำหรับระบบ Q&A (ถาม-ตอบ) ที่เชื่อมต่อกับฐานข้อมูล PostgreSQL
// มีฟีเจอร์หลัก: จัดการคำถาม/คำตอบ, โหวต, ค้นหา, และจัดหมวดหมู่

import express from "express";
import connectionPool from "./utils/db.mjs";

const app = express();
const port = 4000;

app.use(express.json());

// ฟังก์ชันสำหรับสร้างตาราง questions และ answers ในฐานข้อมูล (ถ้ายังไม่มี)
async function initializeDatabase() {
  try {
    // สร้างตาราง questions สำหรับเก็บคำถาม
    await connectionPool.query(`
      CREATE TABLE IF NOT EXISTS questions (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT NOT NULL,
        category VARCHAR(100) NOT NULL,
        votes INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // สร้างตาราง answers สำหรับเก็บคำตอบ (โยงกับ questions)
    await connectionPool.query(`
      CREATE TABLE IF NOT EXISTS answers (
        id SERIAL PRIMARY KEY,
        question_id INTEGER REFERENCES questions(id) ON DELETE CASCADE,
        content VARCHAR(300) NOT NULL,
        votes INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("Database tables initialized successfully");
  } catch (error) {
    console.error("Error initializing database:", error);
  }
}

// เรียกฟังก์ชันสร้างตารางเมื่อเซิร์ฟเวอร์เริ่มทำงาน
initializeDatabase();

/*
  =========================
  ส่วนของ API Endpoints
  =========================
*/

// POST /questions - สร้างคำถามใหม่
app.post("/questions", async (req, res) => {
  try {
    const { title, description, category } = req.body;

    // ตรวจสอบข้อมูลที่ส่งมาว่าครบถ้วนหรือไม่
    if (!title || !description || !category) {
      return res.status(400).json({ message: "Invalid request data." });
    }

    // เพิ่มคำถามใหม่ลงในฐานข้อมูล
    const result = await connectionPool.query(`
      INSERT INTO questions (title, description, category) 
      VALUES ($1, $2, $3) 
      RETURNING id, title, description, category, votes
    `, [title, description, category]);

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error creating question:", error);
    res.status(500).json({ message: "Unable to create question." });
  }
});

// GET /questions - ดึงคำถามทั้งหมด
app.get("/questions", async (req, res) => {
  try {
    const result = await connectionPool.query(`
      SELECT id, title, description, category, votes 
      FROM questions 
      ORDER BY created_at DESC
    `);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching questions:", error);
    res.status(500).json({ message: "Unable to fetch questions." });
  }
});

// GET /questions/:questionId - ดึงคำถามตาม id
app.get("/questions/:questionId", async (req, res) => {
  try {
    const { questionId } = req.params;
    const result = await connectionPool.query(`
      SELECT id, title, description, category, votes 
      FROM questions 
      WHERE id = $1
    `, [questionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Error fetching question:", error);
    res.status(500).json({ message: "Unable to fetch questions." });
  }
});

// PUT /questions/:questionId - แก้ไขคำถาม
app.put("/questions/:questionId", async (req, res) => {
  try {
    const { questionId } = req.params;
    const { title, description, category } = req.body;

    if (!title || !description || !category) {
      return res.status(400).json({ message: "Invalid request data." });
    }

    const result = await connectionPool.query(`
      UPDATE questions 
      SET title = $1, description = $2, category = $3 
      WHERE id = $4 
      RETURNING id
    `, [title, description, category, questionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    res.status(200).json({ message: "Question updated successfully." });
  } catch (error) {
    console.error("Error updating question:", error);
    res.status(500).json({ message: "Unable to fetch questions." });
  }
});

// DELETE /questions/:questionId - ลบคำถาม
app.delete("/questions/:questionId", async (req, res) => {
  try {
    const { questionId } = req.params;
    const result = await connectionPool.query(`
      DELETE FROM questions 
      WHERE id = $1 
      RETURNING id
    `, [questionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    res.status(200).json({ message: "Question post has been deleted successfully." });
  } catch (error) {
    console.error("Error deleting question:", error);
    res.status(500).json({ message: "Unable to delete question." });
  }
});

// GET /questions/search - ค้นหาคำถามด้วย title หรือ category
app.get("/questions/search", async (req, res) => {
  try {
    const { title, category } = req.query;

    if (!title && !category) {
      return res.status(400).json({ message: "Invalid search parameters." });
    }

    // สร้าง query ตามเงื่อนไขที่รับมา
    let query = "SELECT id, title, description, category, votes FROM questions WHERE ";
    let params = [];
    let paramCount = 0;

    if (title) {
      paramCount++;
      query += `title ILIKE $${paramCount}`;
      params.push(`%${title}%`);
    }

    if (category) {
      if (title) query += " AND ";
      paramCount++;
      query += `category ILIKE $${paramCount}`;
      params.push(`%${category}%`);
    }

    query += " ORDER BY created_at DESC";

    const result = await connectionPool.query(query, params);
    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error searching questions:", error);
    res.status(500).json({ message: "Unable to fetch a question." });
  }
});

// POST /questions/:questionId/answers - เพิ่มคำตอบให้คำถาม
app.post("/questions/:questionId/answers", async (req, res) => {
  try {
    const { questionId } = req.params;
    const { content } = req.body;

    // ตรวจสอบความยาวคำตอบไม่เกิน 300 ตัวอักษร
    if (!content || content.length > 300) {
      return res.status(400).json({ message: "Invalid request data." });
    }

    // ตรวจสอบว่าคำถามนี้มีอยู่จริงหรือไม่
    const questionCheck = await connectionPool.query(`
      SELECT id FROM questions WHERE id = $1
    `, [questionId]);

    if (questionCheck.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    // เพิ่มคำตอบใหม่
    await connectionPool.query(`
      INSERT INTO answers (question_id, content) 
      VALUES ($1, $2)
    `, [questionId, content]);

    res.status(201).json({ message: "Answer created successfully." });
  } catch (error) {
    console.error("Error creating answer:", error);
    res.status(500).json({ message: "Unable to create answers." });
  }
});

// GET /questions/:questionId/answers - ดึงคำตอบทั้งหมดของคำถาม
app.get("/questions/:questionId/answers", async (req, res) => {
  try {
    const { questionId } = req.params;

    // ตรวจสอบว่าคำถามนี้มีอยู่จริงหรือไม่
    const questionCheck = await connectionPool.query(`
      SELECT id FROM questions WHERE id = $1
    `, [questionId]);

    if (questionCheck.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    // ดึงคำตอบทั้งหมดของคำถามนี้
    const result = await connectionPool.query(`
      SELECT id, content, votes 
      FROM answers 
      WHERE question_id = $1 
      ORDER BY created_at DESC
    `, [questionId]);

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching answers:", error);
    res.status(500).json({ message: "Unable to fetch answers." });
  }
});

// DELETE /questions/:questionId/answers - ลบคำตอบทั้งหมดของคำถาม
app.delete("/questions/:questionId/answers", async (req, res) => {
  try {
    const { questionId } = req.params;

    // ตรวจสอบว่าคำถามนี้มีอยู่จริงหรือไม่
    const questionCheck = await connectionPool.query(`
      SELECT id FROM questions WHERE id = $1
    `, [questionId]);

    if (questionCheck.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    // ลบคำตอบทั้งหมดของคำถามนี้
    await connectionPool.query(`
      DELETE FROM answers WHERE question_id = $1
    `, [questionId]);

    res.status(200).json({ message: "All answers for the question have been deleted successfully." });
  } catch (error) {
    console.error("Error deleting answers:", error);
    res.status(500).json({ message: "Unable to delete answers." });
  }
});

// POST /questions/:questionId/vote - โหวตคำถาม (vote = 1 หรือ -1)
app.post("/questions/:questionId/vote", async (req, res) => {
  try {
    const { questionId } = req.params;
    const { vote } = req.body;

    // ตรวจสอบว่าค่า vote ถูกต้องหรือไม่
    if (vote !== 1 && vote !== -1) {
      return res.status(400).json({ message: "Invalid vote value." });
    }

    // อัปเดตคะแนนโหวตของคำถาม
    const result = await connectionPool.query(`
      UPDATE questions 
      SET votes = votes + $1 
      WHERE id = $2 
      RETURNING id
    `, [vote, questionId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Question not found." });
    }

    res.status(200).json({ message: "Vote on the question has been recorded successfully." });
  } catch (error) {
    console.error("Error voting on question:", error);
    res.status(500).json({ message: "Unable to vote question." });
  }
});

// POST /answers/:answerId/vote - โหวตคำตอบ (vote = 1 หรือ -1)
app.post("/answers/:answerId/vote", async (req, res) => {
  try {
    const { answerId } = req.params;
    const { vote } = req.body;

    if (vote !== 1 && vote !== -1) {
      return res.status(400).json({ message: "Invalid vote value." });
    }

    // อัปเดตคะแนนโหวตของคำตอบ
    const result = await connectionPool.query(`
      UPDATE answers 
      SET votes = votes + $1 
      WHERE id = $2 
      RETURNING id
    `, [vote, answerId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Answer not found." });
    }

    res.status(200).json({ message: "Vote on the answer has been recorded successfully." });
  } catch (error) {
    console.error("Error voting on answer:", error);
    res.status(500).json({ message: "Unable to vote answer." });
  }
});

// GET /test - ทดสอบว่า API ทำงานหรือไม่
app.get("/test", (req, res) => {
  return res.json("Server API is working 🚀");
});

// เริ่มต้นเซิร์ฟเวอร์ที่ port 4000
app.listen(port, () => {
  console.log(`Server is running at ${port}`);
});
